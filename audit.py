from langgraph.graph import StateGraph, START, END
import ast
import hashlib
import json
import re
from pathlib import Path
from html.parser import HTMLParser
from typing import TypedDict
from scoring import score

CATEGORIES = "Code quality|Architecture|Folder structure|Security|Authentication|Authorization|Database|Data integrity|API design|Performance|Scalability|Visual design|User experience|Responsiveness|Accessibility|SEO|Error handling|Testing|DevOps|Infrastructure|Observability|Disaster recovery|Privacy|Compliance readiness|Dependencies|Documentation|Business logic|Product completeness|Business readiness|Cost".split(
    "|"
)
QUESTIONS = "Maintainability|Module boundaries|Feature grouping|Security review|Sign-in recovery|Record ownership|Backup schedule|Concurrent edits|API compatibility|Page speed|Capacity|Contrast|Empty states|Small screens|Keyboard navigation|Search indexing|Retry behavior|Regression coverage|Release workflow|Environment parity|Service alerts|Restore drill|Deletion requests|Sector review|Dependency maintenance|Release notes|Duplicate submissions|Complete user journey|Support contact|Usage limits".split(
    "|"
)
FILES = ("index.html", "package.json", "tsconfig.json", "README.md", "app.py", "app.ts")


def snapshot(ref):
    if ref not in ("original", "revised"):
        raise ValueError()
    root = Path(__file__).parent / "fixtures" / ref
    result = {}
    if root.is_symlink():
        raise ValueError()
    for name in FILES:
        p = root / name
        if p.is_symlink() or not p.is_file():
            raise ValueError()
        with p.open("rb") as f:
            data = f.read(32769)
        if len(data) > 32768 or not data.strip() or b"\0" in data:
            raise ValueError()
        result[name] = data.decode()
    return result


def digest(files):
    return hashlib.sha256(json.dumps(files, sort_keys=True).encode()).hexdigest()


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.tags = []
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs), self.getpos()[0]))


# ID, category, target, criterion, impact, acceptance
RULES = [
    (
        "LANG",
        15,
        "html",
        "Declare the page language",
        "Screen readers may pronounce words incorrectly.",
        "Set lang to the language of the page and listen to a sample.",
    ),
    (
        "ALT",
        15,
        "img",
        "Describe images for people who cannot see them",
        "Readers may miss information in photos.",
        "Add alt text or an empty alt for decoration. Check with images off.",
    ),
    (
        "SIZE",
        10,
        "img",
        "Reserve space for images",
        "Content can jump as photos load.",
        "Set positive width and height attributes and preview on a slow connection.",
    ),
    (
        "BUTTON",
        15,
        "button",
        "Give buttons a clear name",
        "Someone using voice controls may struggle to choose an action.",
        "Add visible action text and check the accessible name.",
    ),
    (
        "LINK",
        15,
        "a",
        "Explain link destinations",
        "Readers may have to guess where a link goes.",
        "Give each link meaningful text and review the links in isolation.",
    ),
    (
        "SEARCH",
        15,
        "input",
        "Label the search field",
        "People using assistive technology may miss the purpose of the field.",
        "Connect a visible label or aria-label and check the announced name.",
    ),
    (
        "MAIN",
        15,
        "body",
        "Mark the main content",
        "Keyboard users may have to navigate repeated content.",
        "Provide one main landmark and test landmark navigation.",
    ),
    (
        "HEADING",
        13,
        "body",
        "Introduce the page with a heading",
        "Visitors may lose their place.",
        "Add one descriptive h1 and review the heading list.",
    ),
    (
        "VIEW",
        14,
        "head",
        "Fit the page to a phone",
        "Phone visitors may see tiny text.",
        "Include width=device-width in the viewport setting and preview at 360px.",
    ),
    (
        "TITLE",
        13,
        "head",
        "Name the browser tab",
        "People may struggle to find this tab again.",
        "Supply a nonempty title and check it with multiple tabs open.",
    ),
    (
        "DESC",
        16,
        "head",
        "Summarize the page for search results",
        "Potential visitors may lack context.",
        "Add a concise meta description and inspect the rendered head.",
    ),
    (
        "STRICT",
        1,
        "strict",
        "Check data types more carefully",
        "Unexpected values can reach customers unnoticed.",
        "Enable strict checking incrementally and run a local type check.",
    ),
    (
        "RETURN",
        1,
        "noImplicitReturns",
        "Check missing results",
        "A feature could return nothing unexpectedly.",
        "Enable noImplicitReturns and check every branch locally.",
    ),
    (
        "TEST",
        18,
        "scripts.test",
        "Make tests easy to start",
        "Contributors may skip checks before release.",
        "Define a test script and verify it starts the intended local suite.",
    ),
    (
        "BUILD",
        19,
        "scripts.build",
        "Document a repeatable build command",
        "Release preparation may differ between machines.",
        "Provide a build script and confirm a clean local build.",
    ),
    (
        "NODE",
        20,
        "engines.node",
        "Specify the supported Node version",
        "Contributors may use incompatible tools.",
        "Document the supported Node range under engines and compare with local setup.",
    ),
    (
        "SETUP",
        26,
        "Setup",
        "Explain how to get started",
        "A new teammate may struggle to start the app.",
        "Add a Setup section and ask a teammate to follow it locally.",
    ),
    (
        "PY",
        1,
        "python",
        "Check Python syntax",
        "A syntax mistake can prevent startup.",
        "Correct the reported syntax and verify parsing locally.",
    ),
]


def catalog():
    rows = []
    for i, (cat, q) in enumerate(zip(CATEGORIES, QUESTIONS), 1):
        rows.append(dict(id=f"AREA{i}", category=i, title=q, path=None))
    for j, (key, c, target, title, impact, action) in enumerate(RULES):
        rows.append(
            dict(
                id=key,
                category=c,
                title=title,
                target=target,
                impact=impact,
                action=action,
                path=FILES[
                    0
                    if j < 11
                    else 2
                    if j < 13
                    else 1
                    if j < 16
                    else 3
                    if j == 16
                    else 4
                ],
            )
        )
    for r in rows:
        r.update(
            area=CATEGORIES[r["category"] - 1],
            weight=2 if r["id"] in ("BUTTON", "ALT", "SEARCH") else 1,
            status="not_checked",
            reason="Outside this source pack" if not r["path"] else "Pending",
            version=1,
        )
    return rows


def observe(r, files):
    k, t, path = r["id"], r["target"], r["path"]
    s = files[path]
    if path == "index.html":
        tags = Page(s).tags
        targets = [
            (a, n)
            for tag, a, n in tags
            if tag == t and (k != "SEARCH" or a.get("type") == "search")
        ]
        if not targets:
            return "not_applicable", None, "No matching element"

        def check(a, n):
            if k == "LANG":
                return bool(a.get("lang"))
            if k == "ALT":
                return "alt" in a
            if k == "SIZE":
                return all(
                    re.fullmatch("[1-9][0-9]*", a.get(x) or "")
                    for x in ["width", "height"]
                )
            if k in ("LINK", "BUTTON", "SEARCH"):
                if a.get("aria-label"):
                    return True
                if k == "SEARCH":
                    return False
                return bool(
                    re.search(
                        rf"<{t}\b[^>]*>\s*[^\s<][^<]*</{t}>", s.splitlines()[n - 1]
                    )
                )
            if k in ("VIEW", "DESC"):
                return any(
                    tag == "meta"
                    and b.get("name") == ("viewport" if k == "VIEW" else "description")
                    and (
                        ("width=device-width" in (b.get("content") or ""))
                        if k == "VIEW"
                        else b.get("content")
                    )
                    for tag, b, _ in tags
                )
            if k == "TITLE":
                return bool(re.search(r"<title>\s*[^\s<]", s))
            return (
                sum(tag == ("main" if k == "MAIN" else "h1") for tag, _, _ in tags) == 1
            )

        for a, n in targets:
            if not check(a, n):
                return (
                    (
                        "needs_review"
                        if k in ("LINK", "BUTTON", "SEARCH", "SIZE")
                        else "fail"
                    ),
                    n,
                    "Expected markup missing in the fixture. Other ways to achieve this may exist.",
                )
        return "pass", targets[0][1], "Markup condition present"
    if k == "PY":
        try:
            ast.parse(s)
        except SyntaxError as e:
            return "fail", e.lineno, "Python could not parse the file"
        return "pass", 1, "Parsed successfully"
    if k == "SETUP":
        ok = bool(re.search("^## Setup$", s, re.M))
    elif path == "tsconfig.json":
        opts = json.loads(s)
        if "extends" in opts:
            return "needs_review", 1, "Inherited settings require review"
        ok = opts.get("compilerOptions", {}).get(t) is True
    else:
        group, key = t.split(".")
        value = json.loads(s).get(group, {}).get(key)
        ok = isinstance(value, str) and bool(value.strip())
    return (
        ("pass" if ok else "fail"),
        1,
        (
            "Declaration present"
            if ok
            else "Expected declaration missing from this file"
        ),
    )


class AuditState(TypedDict):
    revision: str
    rows: list[dict]
    events: list[str]
    used: int
    status: str
    cursor: int
    candidate: tuple
    reason: str


def run(ref, product, budget, checkpoint):
    files = snapshot(ref)
    state: AuditState = dict(
        revision=digest(files),
        rows=catalog(),
        events=["Snapshot pinned · HTML, TypeScript, Node and Python"],
        used=0,
        cursor=0,
        candidate=(),
        reason="",
        status="running",
    )
    rows = state["rows"]
    for r in rows:
        if product == "Internal" and r["category"] == 16:
            r.update(status="not_applicable", reason="Internal product")
    plan = sorted(
        [r for r in rows if r["path"] and r["status"] == "not_checked"],
        key=lambda r: -r["weight"],
    )

    def stop(state):
        if not checkpoint(state):
            state["status"] = "canceled"
            return True
        if state["used"] >= budget:
            state["status"] = "partial"
            return True
        return False

    state["events"].append(f"Planned {len(plan)} checks")
    order = [rows.index(r) for r in plan]

    def current(state):
        return state["rows"][order[state["cursor"]]]

    def inspect(state):
        if state["cursor"] == len(order):
            return {"status": "complete"}
        if stop(state):
            return state
        candidate = observe(current(state), files)
        return dict(candidate=candidate, reason=candidate[2], used=state["used"] + 1)

    def route(state):
        if state["status"] != "running":
            return END
        if state["candidate"][0] == "needs_review" and current(state)["id"] == "SEARCH":
            return "follow"
        return "verify"

    def follow(state):
        line = state["candidate"][1]
        state["events"].append("Checking for a linked text label")
        if stop(state):
            return state
        state["used"] += 1
        tags = Page(files["index.html"]).tags
        ids = {a.get("for") for tag, a, _ in tags if tag == "label" and a.get("for")}
        if any(
            tag == "input" and n == line and a.get("id") in ids for tag, a, n in tags
        ):
            state["reason"] = "Linked label found. Confirm its text describes search."

        return state

    def verify(state):
        r = current(state)
        state["cursor"] += 1
        candidate = state["candidate"]
        status, line, _ = candidate
        reason = state["reason"]
        fresh = snapshot(ref)
        if (
            digest(fresh) != state["revision"]
            or candidate != observe(r, fresh)
            or (
                line is not None and not 1 <= line <= len(fresh[r["path"]].splitlines())
            )
        ):
            r.update(status="blocked", reason="Evidence changed")
            return state
        r.update(
            status=status,
            line=line,
            reason=reason,
            fingerprint="v1/" + r["id"] + "/" + r["path"],
        )
        if status in ("fail", "needs_review"):
            review = status == "needs_review"
            r.update(
                priority="P1" if r["weight"] == 2 else "P2",
                confidence="Medium" if review else "High",
                kind="Investigate" if review else "Verified static gap",
                risk="Medium" if r["path"] == "tsconfig.json" else "Low",
                effort="Medium" if r["path"] == "tsconfig.json" else "Small",
                severity="Medium" if r["weight"] == 2 else "Low",
            )
        state["events"].append(r["area"] + " · " + r["id"] + " · " + status)

        return state

    graph = StateGraph(AuditState)
    graph.add_node("inspect", inspect)
    graph.add_node("follow", follow)
    graph.add_node("verify", verify)
    graph.add_edge(START, "inspect")
    graph.add_conditional_edges("inspect", route)
    graph.add_conditional_edges(
        "follow", lambda s: "verify" if s["status"] == "running" else END
    )
    graph.add_edge("verify", "inspect")
    state = graph.compile().invoke(state, {"recursion_limit": 50})
    for field in ("candidate", "cursor", "reason"):
        state.pop(field)
    for r in state["rows"]:
        if r["reason"] == "Pending":
            r["reason"] = "Stopped before assessment"
    state.update(score(state["rows"]))
    return state
