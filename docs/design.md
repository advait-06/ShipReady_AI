# Design decisions and contracts

## Local architecture

One FastAPI process serves static HTML, CSS and JavaScript to keep this offline demo executable without a frontend build or cross-origin API. SQLite transactions replace Postgres leases for a single local instance. BackgroundTasks runs the worker. Every inspection boundary writes a job snapshot with cumulative events and call count. Restart converts interrupted work to partial results. There is no automatic retry, lease recovery or distributed execution.

The local adapter reads six fixed files under either original or revised. Files are capped at 32 KiB each and hashed together. The digest identifies fixture contents, never a Git commit. The planner prioritizes important checks. LangGraph routes inspect → optional linked-label follow-up → verify → inspect until completion or stop. The verifier rereads the fixture, checks revision, repeats the observation and validates line bounds. It shares rule logic with the observer and cannot detect systematic mistakes in that logic. One inspection or follow-up costs one unit. Verification is included. The graph has a 50-step ceiling. No model is needed.

## API and storage

GET / issues a random local session. Only a digest identifies its owner in SQLite. Non-GET requests require the X-Local header set to 1. Use the local host and port in README. JSON errors use detail. The migration in migrations/001.sql is idempotent.

- GET or POST /projects lists the latest 100 or creates a project with Profile. DELETE /projects/{p} cascades to jobs, prompts and feedback.
- GET or POST /projects/{p}/jobs lists history or starts a job with Start. Supply ref, true consent, 1–20 budget and unique retry key. The first request wins for each project/key. Maximum 50 jobs per project.
- GET /projects/{p}/jobs/{j} returns state, events, usage, outcomes and report. Optional previous is another job in this project. The UI exports the returned data locally.
- POST under that job at /cancel requests a stop, /feedback records helpful as a boolean and /prompt accepts Selection. GET /prompts returns the ten latest texts. Prompt template v1 uses server-owned strings, enumerated context and verified finding IDs. No arbitrary project label or source snippet enters prompts. Investigation overrides editing for uncertain findings. Review all output before copying.

## Score and comparison v1

Each rule is its own group. ALT, BUTTON and SEARCH weigh two, other rows one. Only pass and fail count as assessed. Divide passed weight by assessed weight for score and assessed by applicable weight for coverage. Exclude justified N/A. Domains use the blueprint weights in scoring.py. Scores normalize over assessed domains, coverage includes domains with no evidence. Unknown readiness below 70% coverage or missing identity/data assessment. Essential failure overrides numerical results. No current fixture rule claims essential impact. P1 denotes medium impact before release and P2 lower impact. Static confidence applies to the narrow declaration checked.

Rule version, ID and file identify a fixture observation. Only a matching pass supports resolution. A new observation need not be a newly introduced problem. This granularity cannot track separate controls in a changing component tree.

## Threat model and deployment gates

Inputs could contain misleading instructions, private material or malicious content. Only the bundled trusted corpus is supported. No arbitrary path, command, URL, archive, external provider or GitHub token input. No source text is echoed. Keep tracing disabled. Browser tests are separate from audit workers. The UI uses textContent for labels and a same-origin content policy. Findings rendered as markup rely on fixed server vocabulary. Switch to escaped rendering for every field before expanding inputs.

Local users with filesystem access can read the unencrypted database. Project access expires after 24 hours or when the session expires, whichever comes first. Expired projects are purged on startup. Deletion is logical, without secure erasure of disk pages or downloaded copies. Session cookies are local development credentials only. Request throttling, process isolation, scheduled purge and production authentication remain open.

Before any deployment, require separate approval, managed authentication, tenant isolation tests, encrypted storage and retention, a Postgres queue with transactional leases and limits, independent worker isolation, verified read-only grants and revocation, sanitized observability and tested rollback. Keep live browsing unavailable until a dedicated network boundary is demonstrated. No infrastructure was provisioned.
