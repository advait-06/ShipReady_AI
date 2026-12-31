# ShipReady AI · local fixture edition

Review the fictional Field Notes project, see why each check matters and copy a scoped improvement prompt. Compare two bundled snapshots. This build accepts no customer repositories, URLs, credentials or uploads.

## Run locally

From this directory with Python 3.12 on Linux or macOS, use a clean environment without tracing or provider credentials.

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
SHIPREADY_MODE=fixture python -m uvicorn main:app --host 127.0.0.1 --port 8000 --no-access-log
```

Open http://127.0.0.1:8000/ and keep using the same browser and host. The only supported mode is fixture. A local session cookie lasts 24 hours. Use fictional labels. There is no password, public server mode, external service setup or payment integration. Run one worker. The database is created automatically in local.db.

1. Choose Original and approve the fixture scope. Try the four-call budget for a partial result.
2. Open source evidence, select a group or a single finding and review the generated prompt. You decide whether to copy it. Never share real customer information.
3. Choose Re-audit and run Revised. Review what was reassessed. The fixture versions are independent examples. No code is edited by the app.
4. Download JSON for detailed outcomes or Markdown for a summary. Delete the local project when finished.

## Verify

```sh
python -m pip install -r requirements-dev.txt
python -m unittest -v
ruff check *.py
node --check web/app.js
python sample.py
# With the server running and Chromium installed at /usr/bin/chromium
python e2e.py
```

The browser test is only for this trusted local UI. It runs Chromium without its sandbox in the isolated development environment. Never point it at other sites.

[Sample report](docs/sample.md) · [Machine-readable outcomes](docs/sample.json) · [Implementation and remaining gates](docs/IMPLEMENTATION_STATUS.md) · [Design](docs/design.md)

## Amplify Hosting preview

Run `python build_preview.py` with the local dependencies installed to generate `amplify-preview.zip`. This manual deployment package includes only HTML, CSS and JavaScript. Reports for the two synthetic versions, two scopes and two applicability settings are computed during packaging. Browser session storage holds project history, saved prompts and feedback. No FastAPI endpoint, database, credentials or user records are shipped. This preview cannot run new audits. Regenerate and redeploy after fixture or code changes. Git pushes alone do not refresh a manual deployment.

To test locally, run `python -m http.server 8080 --bind 127.0.0.1 --directory dist` then `SHIPREADY_TEST_URL=http://127.0.0.1:8080/ python e2e.py` in another terminal.
