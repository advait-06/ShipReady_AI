# ShipReady AI · browser reviews and guided demo

Review the fictional Field Notes project, see why each check matters and copy a scoped improvement prompt. Compare two bundled snapshots. You can also check selected local files directly in the browser. No repository connection, URL, credentials or server upload is required.

## Try the on-device AI review

Select **Check my own app** and choose **Try a sample booking app**, or start a file review. Click **Run AI review** after checking the scope. Optionally describe one customer goal in English. The first run fetches about 34 MB of assets from this site. No model account or API key is needed. Select another task if the suggestion is off. Save the plan or review a message before copying it to a coding assistant.

MiniLM compares descriptions with six supported journeys and ranks steps. Rules then check wording in the selected files and distinguish documentation from app files. This is a task-specific semantic model with curated advice. It does not generate free-form answers or operate a live site. See [model and evidence limits](docs/AI_REVIEW.md).

## Run locally

From this directory with Python 3.12 on Linux or macOS, use a clean environment without tracing or provider credentials.

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python model_assets.py
SHIPREADY_MODE=fixture python -m uvicorn main:app --host 127.0.0.1 --port 8000 --no-access-log
```

Open http://127.0.0.1:8000/ and keep using the same browser and host. The only supported mode is fixture. A local session cookie lasts 24 hours. Use fictional labels. There is no password, public server mode, external service setup or payment integration. Run one worker. The database is created automatically in local.db.

1. Select **Try a demo audit**. No files or choices are needed.
2. Open **Show a message for my AI** on any example. These messages describe Field Notes only.
3. Choose **See the improved version** to compare two prepared examples.
4. Choose **Check my own app** to review files or a public GitHub project. Download a simple text report or open technical details for JSON.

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

Run `python build_preview.py` with the local dependencies installed to generate `amplify-preview.zip`. This manual deployment package includes HTML, CSS, JavaScript, the WASM runtime, model weights, tokenizer and notices. Reports for the two synthetic versions, two scopes and two applicability settings are computed during packaging. Browser session storage holds project history, saved prompts and feedback. No FastAPI endpoint, database, credentials or user records are shipped. The fixture reports remain precomputed. The separate local review runs fresh in the browser. Regenerate and redeploy after fixture or code changes. Git pushes alone do not refresh a manual deployment.

To test locally, run `python -m http.server 8080 --bind 127.0.0.1 --directory dist` then `SHIPREADY_TEST_URL=http://127.0.0.1:8080/ python e2e.py` in another terminal.


## Browser file review

Choose up to twelve authorized UTF-8 files (256 KiB each), one each of index.html, package.json, tsconfig.json and README.md plus App, main, index and page with .jsx or .tsx extensions. Only the AI review considers the React files. Use strict JSON without comments. The browser checks 20 signals for page structure, button names, form labels, link names, embedded frames, caption tracks, table headers, search summaries, image attributes, scripts, runtime declarations, compiler settings and setup headings. Only directly declared settings are checked. It does not run project commands, render pages or assess production readiness.

Select the same project's revised files to compare with the preceding successful review. Clear before changing projects. The investigation prompt and JSON report include file digests and fixed rule descriptions. Review them before sharing. No file contents are stored in browser storage or sent to a server by this feature.

Run `SHIPREADY_TEST_URL=http://127.0.0.1:8080/ python local_e2e.py` against the static test server. The original design and phase notes describe the earlier fixture-only milestone.

## Direct public GitHub review

Select **Public GitHub**, enter an authorized public repository URL or owner/repository, optionally enter a branch, tag or full commit and a folder up to three levels deep, confirm permission and start the review. Try advait-06/ShipReady_AI with folder fixtures/original to reproduce the ten review items in the example. Repeat on another revision of the same folder to compare. Clearing the review forgets the previous comparison.

The browser contacts api.github.com directly. GitHub receives your IP address and requested public references. Never enter credentials or private project details. The browser requests a commit, traverses its trees without recursion, then reads only matching regular file blobs by SHA. No installation token, server upload, code execution or additional AWS resources. The public API has shared rate limits. Use local files if requests are throttled.

Up to twenty requests per review, 30 seconds, 1 MiB per response and 4 MiB total JSON. Each decoded file must be at most 256 KiB. Links, submodules and oversized files are skipped. No archives or redirects. The same 20 browser checks apply, including strict JSON parsing. The report identifies the revision, folder, excluded files and hashes. React files can also come from src, app or src/app below the chosen folder. Only the first match for each allowed filename is used.

Run `SHIPREADY_TEST_URL=http://127.0.0.1:8080/ python github_e2e.py` against the static build for mocked desktop and mobile tests.

## Step 2 · Optional hosted accounts

The Amplify preview now includes **Sign in** and **My reports**. Save up to 10 check summaries each day and reopen them for 30 days. Source files and AI messages stay out of report storage. The optional account dashboard uses a separate AWS stack. The Python development server continues to work without AWS credentials. See [account setup, limits and tests](cloud/README.md).

## Step 3 · Visual checks

Open **Check how your website looks on phones and computers**. The sample measures a fixed example at 375, 768 and 1280 CSS pixels. To check a public HTTPS page you control, download the Chrome extension from the hosted build, unzip it and load the folder through Developer mode at chrome://extensions. Click the extension on the open page and save the result. Repeat after resizing. Import up to three result files together. Use the same page for meaningful comparisons. The extension is distributed as an unpacked developer preview.

Only activeTab and scripting permissions are requested. The measurement reads the current top-level document. It does not click, submit, navigate, store page text or capture a screenshot. Reports carry counts, dimensions and observation time only. They cannot prove page identity, deployed version or compliance. No arbitrary URL service is enabled.

The first 1,500 body elements are sampled. Contrast uses computed foreground and opaque background colors and skips unsupported colors. Gradients, opacity, images, overlays, shadow DOM, frames and dynamic states can limit results. Size checks are review prompts. Test keyboard behavior, zoom and actual touch devices separately.

Run python visual_check.py after building and serving dist on port 8099. The popup export test substitutes the Chrome tab APIs. The sample and imported reports run in Chromium.

## Free beta

The home page routes visitors to public GitHub, local file and website checks. Sign in before checking if you want to keep basic results. My reports shows the daily allowance, report filters and a comparison tool once two summaries are ready. Choose the same project manually. No project names are stored. A newly present marker is evidence of a file change only. The beta feedback form downloads three answers for voluntary sharing. No feedback is automatically submitted. No billing or paid subscription is enabled.
