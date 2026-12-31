# ShipReady AI · local fixture edition

Review the fictional Field Notes project, see why each check matters and copy a scoped improvement prompt. Compare two bundled snapshots. You can also check selected local files directly in the browser. No repository connection, URL, credentials or server upload is required.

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

Run `python build_preview.py` with the local dependencies installed to generate `amplify-preview.zip`. This manual deployment package includes only HTML, CSS and JavaScript. Reports for the two synthetic versions, two scopes and two applicability settings are computed during packaging. Browser session storage holds project history, saved prompts and feedback. No FastAPI endpoint, database, credentials or user records are shipped. The fixture reports remain precomputed. The separate local review runs fresh in the browser. Regenerate and redeploy after fixture or code changes. Git pushes alone do not refresh a manual deployment.

To test locally, run `python -m http.server 8080 --bind 127.0.0.1 --directory dist` then `SHIPREADY_TEST_URL=http://127.0.0.1:8080/ python e2e.py` in another terminal.


## Browser file review

Choose up to four authorized UTF-8 files (256 KiB each), one each of index.html, package.json, tsconfig.json and README.md. Use strict JSON without comments. The browser checks 13 signals for page structure, image attributes, scripts, runtime declarations, compiler settings and setup headings. Only directly declared settings are checked. It does not run project commands, render pages or assess production readiness.

Select the same project's revised files to compare with the preceding successful review. Clear before changing projects. The investigation prompt and JSON report include file digests and fixed rule descriptions. Review them before sharing. No file contents are stored in browser storage or sent to a server by this feature.

Run `SHIPREADY_TEST_URL=http://127.0.0.1:8080/ python local_e2e.py` against the static test server. The original design and phase notes describe the earlier fixture-only milestone.

## Direct public GitHub review

Select **Public GitHub**, enter an authorized public repository URL or owner/repository, optionally enter a branch, tag or full commit and a folder up to three levels deep, confirm permission and start the review. Try advait-06/ShipReady_AI with folder fixtures/original to reproduce the seven review items in the example. Repeat on another revision of the same folder to compare. Clearing the review forgets the previous comparison.

The browser contacts api.github.com directly. GitHub receives your IP address and requested public references. Never enter credentials or private project details. The browser requests a commit, traverses its trees without recursion, then reads only matching regular file blobs by SHA. No installation token, model, server upload, code execution or additional AWS resources. The public API has shared rate limits. Use local files if requests are throttled.

Up to nine requests per review, 30 seconds, 1 MiB per response and 4 MiB total JSON. Each decoded file must be at most 256 KiB. Links, submodules and oversized files are skipped. No archives or redirects. The same 13 browser checks apply, including strict JSON parsing. The report identifies the revision, folder, excluded files and hashes. A review covers one folder only.

Run `SHIPREADY_TEST_URL=http://127.0.0.1:8080/ python github_e2e.py` against the static build for mocked desktop and mobile tests.
