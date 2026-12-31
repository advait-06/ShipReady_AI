# Implementation status

This repository started with two design documents. The current build demonstrates a local workflow. It is unsuitable for customer data or release decisions.

| Phase | Status | Evidence and limits |
|---|---|---|
| 0 | Local foundations complete | Typed inputs, SQLite schema, fixtures, deterministic score tests, design notes |
| 1 | Partial | 18 static checks and 30 explicitly unimplemented area questions. LangGraph, checkpoint snapshots, polling, cancel, partial reports. No GitHub adapter, general repository ingestion, TSX analysis, model gateway, advisory service or production queue. |
| 2 | Local workflow complete | Evidence details, seven prompt formats, individual and grouped plans, verify and investigate modes, history, JSON/Markdown, comparison. No accepted-risk tracking, dependency inference or user study. |
| 3 | Unavailable | No URL input, live observations or customer browser worker. Network isolation unproven. |
| 4 | Partial | Local feedback, per-job usage, history and deletion. No production identity, paid credits, encrypted storage, scheduled cleanup or deployment. |

## Rule pack v1

The executable catalog lives in audit.py. The generated sample.json records every question, rule ID, area, weight, outcome and limitation. AREA1–AREA30 remain unassessed except justified exclusions. These are planning questions, not implemented checks.

| Evidence | IDs | What counts |
|---|---|---|
| Static index.html | LANG ALT SIZE BUTTON LINK SEARCH MAIN HEADING VIEW TITLE DESC | Language declaration, alt attribute, positive image dimensions, simple accessible name signals, main/h1 counts, viewport width, title, description |
| tsconfig.json | STRICT RETURN | Explicit true compiler options. Inheritance needs review. |
| package.json | TEST BUILD NODE | Nonempty script and engine declarations. No command runs. |
| README.md | SETUP | Exact level-two Setup heading |
| app.py | PY | Parses with the local Python grammar |

Only the known fixture structure is supported. Configuration references start at file line 1. A heading or declaration cannot establish correctness, actual usability or test quality. The HTML heuristics assume simple single-line controls. No browser DOM, stylesheet or runtime rendering is inspected. Internal products skip SEO. Other product contexts tailor prompts only.

## Validation

Six unittest cases cover weights, blockers, fixture expectations, uncertain prompts, revision mismatch, budget, cancellation, history, cross-session isolation, idempotency and deletion. Chromium exercised the real local server at 1280 and 375 pixels including clipboard, grouped plan, feedback, rescan, partial report and deletion. Ruff and JavaScript syntax checks passed. No separate frontend compile step. No static type checker, full accessibility assessment, live services or external targets tested.

Original yielded seven failed checks and three reviews. Revised passed all 18 installed checks. No high or critical examples, so precision and recall at those levels are undefined. No usability results yet. Ask five first-time builders to explain the first finding, choose a prompt, describe a safe test and identify an unknown. Record misunderstandings and require at least four successful explanations before pilot consideration.

## Next milestone

Expand the benign UI fixture corpus to cover component markup, nested controls, labels, multiple pages, repeated elements, alternative implementations and ambiguous cases. Require independent evidence tests and per-component comparison before generalizing beyond these fixtures. Keep external acquisition and live inspection unavailable pending separate authorization and isolation work.

## Browser AI milestone (supersedes the earlier local-only status)

The Amplify preview now includes direct public GitHub reads, 20 basic checks and an optional on-device semantic model for six workflows. See [AI review](AI_REVIEW.md) for exact limits. The Python service is still local. Private repositories, full codebase analysis, cloud history and live website testing remain out of scope.

## Step 2 · Account services

The hosted build now includes optional Cognito sign-in, per-account report history, daily save limits, background summary processing, expiry and deletion. See [account boundaries](../cloud/README.md). This supersedes earlier references to missing cloud history. Real customer onboarding and end-to-end email verification are not release-tested.

## Step 4 · Free pilot

Guided starting points, a free-plan explanation, usage dashboard, saved report comparisons and downloadable beta feedback are available. Paid subscriptions remain disabled. For a pilot, ask five nontechnical builders to run the demo, describe one problem, find a next step and compare two versions. Collect their voluntary feedback files and record how many can explain the first action unaided. This study has not been conducted.
