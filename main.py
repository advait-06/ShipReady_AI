import hashlib
import json
import os
import secrets
import sqlite3
import contextlib
from uuid import uuid4
from typing import Literal
from fastapi import FastAPI, Request, HTTPException, BackgroundTasks
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel, Field
import audit
import prompts

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
DB = "local.db"


def uid():
    return str(uuid4())


@contextlib.contextmanager
def db():
    with contextlib.closing(sqlite3.connect(DB)) as c:
        c.row_factory = sqlite3.Row
        c.execute("pragma foreign_keys=on")
        with c:
            yield c


@app.on_event("startup")
def setup():
    if os.getenv("SHIPREADY_MODE") != "fixture":
        raise RuntimeError("Fixture mode only")
    with db() as c:
        with open("migrations/001.sql") as f:
            c.executescript(f.read())
        c.execute("delete from projects where created < unixepoch()-86400")
        for j in c.execute(
            "select * from jobs where json_extract(state,'$.status') in ('running','queued')"
        ).fetchall():
            s = json.loads(j["state"])
            s.update(status="partial", **audit.score(s["rows"]))
            s["events"].append("Stopped on server restart")
            c.execute("update jobs set state=? where id=?", (json.dumps(s), j["id"]))


@app.middleware("http")
async def local(req: Request, call_next):
    host = req.headers.get("host", "")
    if (
        host not in ("localhost:8000", "127.0.0.1:8000")
        or req.headers.get("origin", "http://" + host) != "http://" + host
    ):
        return JSONResponse({"detail": "Local access only"}, 403)
    token = req.cookies.get("session")

    def owner_id(value):
        return hashlib.sha256((value or "").encode()).hexdigest()

    with db() as c:
        new = not c.execute(
            "select 1 from sessions where owner=? and expires>unixepoch()",
            (owner_id(token),),
        ).fetchone()
    if new:
        if req.url.path != "/":
            return JSONResponse({"detail": "Reload to start a session"}, 401)
        token = secrets.token_hex(32)
        with db() as c:
            c.execute("delete from sessions where expires<=unixepoch()")
            c.execute(
                "insert into sessions values(?,unixepoch()+86400)", (owner_id(token),)
            )
    req.state.owner = owner_id(token)
    if req.method != "GET" and req.headers.get("x-local") != "1":
        return JSONResponse({"detail": "Local request required"}, 403)
    res = await call_next(req)
    if new:
        res.set_cookie(
            "session", token, httponly=True, samesite="strict", max_age=86400
        )
    res.headers["Cache-Control"] = "no-store"
    res.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self' https://api.github.com; frame-ancestors 'none'; base-uri 'none'"
    )
    return res


@app.exception_handler(RequestValidationError)
async def invalid(req, exc):
    return JSONResponse({"detail": "Check the selected options and consent."}, 422)


@app.get("/")
def home():
    return FileResponse("web/index.html")


app.mount("/web", StaticFiles(directory="web"))


class Profile(BaseModel):
    audience: Literal["Visitors", "Members", "Team"] = "Visitors"
    preserve: Literal["Note history", "Search behavior", "Page layout"] = "Note history"
    maturity: Literal["Prototype", "Simulate existing users"] = "Prototype"
    name: str = Field(min_length=1, max_length=50, pattern=r"^[\w .-]+$")
    product: Literal["Web", "Internal", "Portfolio", "SaaS"]
    platform: str = Field(max_length=24)


class Start(BaseModel):
    ref: Literal["original", "revised"]
    consent: Literal[True]
    budget: int = Field(ge=1, le=20)
    key: str = Field(min_length=1, max_length=64)


def own(c, req, p):
    row = c.execute(
        "select profile from projects where id=? and owner=? and created>unixepoch()-86400",
        (p, req.state.owner),
    ).fetchone()
    if not row:
        raise HTTPException(404, "Project unavailable")
    return json.loads(row[0])


def job(c, p, j):
    row = c.execute(
        "select state from jobs where project=? and id=?", (p, j)
    ).fetchone()
    if not row:
        raise HTTPException(404, "Audit unavailable")
    return json.loads(row[0])


@app.get("/projects")
def projects(req: Request):
    with db() as c:
        return [
            dict(id=r["id"], **json.loads(r["profile"]))
            for r in c.execute(
                "select * from projects where owner=? and created>unixepoch()-86400 order by rowid desc limit 100",
                (req.state.owner,),
            )
        ]


@app.post("/projects")
def create(req: Request, data: Profile):
    if data.platform not in prompts.PLATFORMS:
        raise HTTPException(422, "Unknown platform")
    p = uid()
    with db() as c:
        c.execute(
            "insert into projects(id,owner,profile) values(?,?,?)",
            (p, req.state.owner, data.model_dump_json()),
        )
    return p


@app.delete("/projects/{p}")
def delete(req: Request, p: str):
    with db() as c:
        own(c, req, p)
        c.execute("delete from projects where id=?", (p,))


def worker(j, data, profile):
    def save(s, final=False):
        with db() as c:
            if final:
                c.execute(
                    "update jobs set state=? where id=? and canceled=0",
                    (json.dumps(s), j),
                )
                c.execute(
                    "update jobs set state=? where id=? and canceled=1",
                    (json.dumps(dict(s, status="canceled")), j),
                )
            else:
                return bool(
                    c.execute(
                        "update jobs set state=? where id=? and canceled=0",
                        (json.dumps(s), j),
                    ).rowcount
                )

    try:
        s = audit.run(data.ref, profile["product"], data.budget, save)
    except Exception:
        s = dict(
            status="blocked",
            events=["Could not verify fixture"],
            rows=[],
            used=0,
            **audit.score([]),
        )
    save(s, True)


@app.post("/projects/{p}/jobs")
def start(req: Request, p: str, data: Start, bg: BackgroundTasks):
    with db() as c:
        c.execute("begin immediate")
        profile = own(c, req, p)
        existing = c.execute(
            "select id from jobs where project=? and key=?", (p, data.key)
        ).fetchone()
        if existing:
            return existing[0]
        if (
            c.execute("select count(*) from jobs where project=?", (p,)).fetchone()[0]
            >= 50
        ):
            raise HTTPException(429, "Project limit reached")
        j = uid()
        c.execute(
            "insert into jobs(id,project,request,state,key) values(?,?,?,?,?)",
            (
                j,
                p,
                data.model_dump_json(),
                json.dumps(dict(status="queued", events=["Queued"], rows=[], used=0)),
                data.key,
            ),
        )
        bg.add_task(worker, j, data, profile)
        return j


@app.get("/projects/{p}/jobs")
def history(req: Request, p: str):
    with db() as c:
        own(c, req, p)
        return [
            dict(id=r[0], ref=r[1], status=r[2], used=r[3])
            for r in c.execute(
                "select id,json_extract(request,'$.ref'),json_extract(state,'$.status'),json_extract(state,'$.used') from jobs where project=? order by rowid desc",
                (p,),
            )
        ]


route = "/projects/{p}/jobs/{j}"


@app.get(route)
def report(req: Request, p: str, j: str, previous: str | None = None):
    with db() as c:
        own(c, req, p)
        s = job(c, p, j)
        if previous and "score" in s:
            old = job(c, p, previous)
            before = {
                r.get("fingerprint"): r
                for r in old["rows"]
                if r["status"] in ("fail", "needs_review")
            }
            after = {r.get("fingerprint"): r for r in s["rows"] if r.get("fingerprint")}
            s["comparison"] = {
                r["id"]: (
                    "Not reassessed"
                    if k not in after
                    else "Resolved"
                    if after[k]["status"] == "pass"
                    else "Still present"
                    if after[k]["status"] in ("fail", "needs_review")
                    else "Not reassessed"
                )
                for k, r in before.items()
            }
            s["comparison"].update(
                {
                    r["id"]: "New observation"
                    for k, r in after.items()
                    if k not in before and r["status"] in ("fail", "needs_review")
                }
            )
        return s


@app.post(route + "/cancel")
def cancel(req: Request, p: str, j: str):
    with db() as c:
        own(c, req, p)
        job(c, p, j)
        if not c.execute(
            "update jobs set canceled=1 where id=? and json_extract(state,'$.status') in ('running','queued')",
            (j,),
        ).rowcount:
            raise HTTPException(409, "Audit already ended")


@app.post(route + "/prompt")
def generate(req: Request, p: str, j: str, data: prompts.Selection):
    with db() as c:
        profile = own(c, req, p)
        s = job(c, p, j)
        if "score" not in s:
            raise HTTPException(409, "Wait for completion")
        ref = json.loads(
            c.execute("select request from jobs where id=?", (j,)).fetchone()[0]
        )["ref"]
        try:
            if audit.digest(audit.snapshot(ref)) != s.get("revision"):
                raise HTTPException(409, "Snapshot changed. Re-audit first.")
            body = prompts.render(j, profile, s, data)
        except ValueError:
            raise HTTPException(422, "Choose current findings")
        c.execute("insert into prompts values(?,?,?)", (uid(), j, body))
        return body


class Feedback(BaseModel):
    helpful: bool


@app.post(route + "/feedback")
def feedback(req: Request, p: str, j: str, data: Feedback):
    with db() as c:
        own(c, req, p)
        job(c, p, j)
        c.execute("insert or replace into feedback values(?,?)", (j, data.helpful))
    return {"saved": True}


@app.get(route + "/prompts")
def saved(req: Request, p: str, j: str):
    with db() as c:
        own(c, req, p)
        job(c, p, j)
        return [
            r[0]
            for r in c.execute(
                "select body from prompts where job=? order by rowid desc limit 10",
                (j,),
            )
        ]
