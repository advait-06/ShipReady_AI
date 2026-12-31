# Browser AI review v2

## Scope and data

An explicit click starts a disposable worker. It runs quantized all-MiniLM-L6-v2 using ONNX Runtime Web on a single CPU thread. Loading the model downloads static assets from the site. GitHub mode separately requests public files from GitHub. No hosted inference endpoint, customer account, token or new AWS service is required. Amplify bandwidth charges may apply. The browser may cache assets. Clearing a review or starting another stops the worker. Copying a plan into an external service is the user's decision.

People can ask open-ended questions in English. Each question can include up to 1,000 characters. The previous question provides context for one follow-up in the same review. Avoid personal data and credentials. Downloads can include questions and generated answers.

## Decisions and limits

The search considers review findings and up to 4,000 lines per file, with overlapping passages starting within the first 1,200 characters per line. Word matches narrow the search to 24 candidates. MiniLM ranks those by cosine similarity using up to 94 content tokens per input. Up to six passages with similarity of at least 0.24 or multiple word matches are retained. These are heuristic matches. Comments, documentation, unselected files and unused code can mislead the model.

Where supported, the browser LanguageModel API generates an English answer from the question, previous question and matching passages. Users can decline the browser model download by choosing file search. If semantic search fails during generation, simple word matches provide context. Without generation the UI explicitly labels search results. The app displays model output as text and never runs it. Answers can be wrong. The assistant cannot interact with a running project. Copyable prompts include questions and references without automatically embedding file excerpts.

## Reproduce

Run python model_assets.py for local development. The static build does this automatically. Sources, pinned versions and SHA-256 digests are in model_assets.py. Generated binaries stay outside Git. Notices are under web/model. Serve dist over HTTPS or localhost. Run SHIPREADY_TEST_URL=http://127.0.0.1:8080/ python coach_e2e.py against the static build with Chromium installed. Tests exercise real MiniLM inference, a simulated browser generation API, follow-up context, report download, restricted network requests, cancellation and failed downloads. These examples do not establish general accuracy.
