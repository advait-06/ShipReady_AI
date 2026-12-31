# Browser AI review v1

## Scope and data

An explicit click starts a disposable worker. It runs quantized all-MiniLM-L6-v2 using ONNX Runtime Web on a single CPU thread. Loading the model downloads static assets from the site. GitHub mode separately requests public files from GitHub. No hosted inference endpoint, customer account, token or new AWS service is required. Amplify bandwidth charges may apply. The browser may cache assets. Clearing a review or starting another stops the worker. Copying a plan into an external service is the user's decision.

Model inputs are the optional English goal or bounded file summaries, six fixed task descriptions and their step descriptions. README comes first in the automatic summary. Up to 12 nonempty candidate lines per file contribute up to 150 characters per file and 650 overall. The English WordPiece adapter truncates at 94 content tokens. Avoid personal details and credentials. No raw text is included in the generated plan. Fixed file names, digests and a GitHub commit when available identify the scope.

## Decisions and limits

Mean-pooled normalized embeddings rank shopping, bookings, notes/tasks, enquiries, search and AI assistant journeys by cosine similarity. Below 0.23 or with a top-two margin under 0.035 the user chooses. These thresholds are heuristics, not calibrated probabilities. Unsupported journeys may be misclassified. Users can override the selection. No arbitrary instructions or tool calls can come from the model.

The selected journey determines follow-up checks. For each step the app looks for relevant wording across the first 4,000 lines per file, up to 1,200 characters each. It prefers references from app files over description-only mentions. It prioritizes steps without app evidence, then ranks by goal similarity. Comments, unused code, different wording and omitted files can mislead it. This is not a running-app test or proof of a defect. Advice and investigation prompts use curated templates, including related basic checks. No model output changes the basic check results.

## Reproduce

Run python model_assets.py for local development. The static build does this automatically. Sources, pinned versions and SHA-256 digests are in model_assets.py. Generated binaries stay outside Git. Notices are under web/model. Serve dist over HTTPS or localhost. Run SHIPREADY_TEST_URL=http://127.0.0.1:8080/ python coach_e2e.py against the static build with Chromium installed. Tests exercise real inference, user corrections, report download, restricted network requests, cancellation and failed downloads. These examples do not establish general accuracy.
