# ShipReady AI
## Implementation blueprint: an agentic production-readiness auditor for vibe-coded products

**Version:** 1.0 — proposed product specification  
**Audience:** Solo founder, implementing coding agent, product designer, eventual engineering team  
**Positioning:** Your AI technical co-founder for taking an AI-built product from prototype to real-world readiness.  
**Working name:** ShipReady AI (name and domain availability not checked).

---

## 1. Executive summary

Vibe coders can build a working application without knowing the entire set of engineering, product, design, security and operations requirements involved in shipping it. They may not understand a code-level audit, even when the audit is accurate.

ShipReady AI solves both problems. It is a read-only, evidence-driven AI auditor that investigates a repository and an optional working demo, discovers what the product does and what it lacks, explains those findings in everyday language, prioritizes them, and generates tailored copy-and-paste improvement prompts for the user's preferred AI coding platform.

**Core promise:** "Show me what is missing, why it matters, what to fix first, and exactly what to tell my coding AI to fix it safely."

The product is NOT a generic AI code review, a penetration testing service, a production deployment agent or a certification authority. It does not modify customer repositories, send outreach, change live systems, or claim to guarantee security or readiness.

### Product principles

1. **Explain first, technical details second.** A nontechnical founder should be able to act without understanding code.
2. **Evidence before claims.** Every confirmed defect must link to actual inspected evidence. Distinguish facts, inferences, hypotheses, recommendations, unavailable checks and not-applicable checks.
3. **Read-only by default, enforced by tools.** An LLM instruction is not a security boundary.
4. **Production-safe fixes.** Prompts must preserve existing functionality, customer data, data contracts and valid user journeys; include tests and rollback considerations.
5. **Adaptive, not one-size-fits-all.** Evaluate what matters for the actual product, stack, maturity and business.
6. **Bounded autonomy.** Agents choose investigations, use evidence to refine plans, and stop under explicit time, scope, token and cost limits.
7. **Honest uncertainty.** A repository and URL cannot prove actual production infrastructure, scalability, compliance, user satisfaction, runtime behavior across all states, or the absence of vulnerabilities.
8. **Start narrow, expand through plugins.** Support web applications first; design generic audit contracts for backend systems, mobile, desktop, AI agents, automation and other project types.
9. **Earn trust.** Treat private code, screenshots, credentials and findings as sensitive; minimize collection and retention.
10. **Build distribution into the product.** Deliver a useful free result and a path to paid deeper audits, safe prompts and recurring verification.

---

## 2. Product requirements and target customers

### Primary personas

| Persona | Goal | Typical problem | Product response |
|---|---|---|---|
| First-time vibe coder | Ship a functioning app | Doesn't know engineering terms or missing requirements | Guided onboarding, plain-English roadmap, one-click prompts |
| Solo founder | Release without hurting real users | Existing users, limited budget, no dedicated CTO | Risk-first priorities, production safeguards, re-audit |
| Indie hacker | Improve quality and conversion | Unsure if the product feels trustworthy | Live UX analysis, missing journeys, release checklist |
| Freelancer / agency | Deliver reliable client products | Manual audits are inconsistent | Repeatable audits and exportable evidence; multi-client support later |
| Developer | Reduce technical debt | Needs exact evidence, not summaries | Technical mode, source references, rule results, reproducibility |

### Job to be done

When I have built an app using an AI coding tool, help me understand whether it is ready for real users, identify the important things my prompts missed, tell me exactly what to ask the coding tool to improve, and show me whether the improvements worked.

### Success metrics (initial product hypotheses)

- Activation: percentage of new accounts completing their first scan.
- Time to value: time from connecting an authorized project to first verified finding.
- Comprehension: percentage of beta users who can correctly explain their top three findings without assistance.
- Actionability: percentage of findings with a copied prompt or marked planned.
- Evidence quality: false-positive rate on manually labeled fixtures and beta findings; track by rule and agent.
- Resolution: percentage of verified findings marked fixed after re-audit, versus unverified or suppressed.
- Repeat audit rate, free-to-paid conversion, cost per completed audit, revenue per paid audit.
- Guardrail metrics: zero intentional target writes; blocked unsafe action attempts; tenant-isolation failures (target zero); unredacted-secret leaks (target zero); partial audits and budget overruns.

Do not optimize score inflation, finding volume, or token usage as a proxy for value.

### Goals and non-goals

**MVP:** Authorized GitHub repositories, primarily React/Next.js/TypeScript and common Node/Python backends; static inspection plus optional strictly bounded live web inspection; evidence-backed findings across a broad taxonomy; clear coverage; beginner and technical views; AI fix prompts; audit history and rescan.

**Not MVP:** All languages/frameworks, native app execution, production penetration tests, automated pull requests, broad web crawling, automatic migration or deployment, guaranteed compliance, autonomous purchasing, competitor scraping, multi-agent infrastructure per specialty, and enterprise certification. Unsupported checks must be visible, not silently skipped.

---

## 3. User workflow

1. **Sign in and create project.** Name, project type (auto-detect or manual), maturity (prototype, beta, live), target audience, business model, selected coding platform, optional language preference. Ask whether it has existing real users and what must never change. Treat this as declared context, not verified facts.
2. **Connect GitHub.** Install a narrowly scoped read-only GitHub App for selected repositories; choose repository, branch and optional subdirectory. Public repos still require a scope/authorization attestation for audit; do not assume authority to dynamically test an unrelated site.
3. **Optionally add demo.** Enter URL, confirm ownership or testing permission, select passive production mode or explicitly approved sandbox mode (sandbox functional testing is later). Do not request production admin passwords. Site ownership verification or operator authorization is required before deeper tests; safe defaults apply even to owned live sites.
4. **Review audit scope and limits.** Show commit, repository size, URL origin, checks enabled, potential coverage gaps, approximate cost/credits. Offer quick vs deep audit; deep still does not authorize target writes.
5. **Start audit.** View stages: understanding product, inspecting code, reviewing pages, checking findings, writing plain-language report. Show sanitized agent actions, not chain-of-thought.
6. **Read a friendly report.** First show three top actions, real-world consequences, effort and confidence. Technical detail is optional. Clearly show blockers, evidence and what is unknown.
7. **Generate a fix prompt.** Select issue(s), platform, risk tolerance and optionally add constraints. Review exact prompt before copying into external coding tool. No automatic code changes.
8. **Implement externally.** Coding platform edits the user's own working branch under user control. ShipReady does not connect writing tools.
9. **Re-audit.** Choose a new commit and optional demo version; compare against previous evidence. Mark fixed only after relevant verification, not simply because a finding disappeared.
10. **Export/share.** Markdown/JSON initially, PDF later; share only explicitly selected sanitized report, never private evidence by default.

---

## 4. Scope and audit modes

| Mode | Inputs | Allowed | Not allowed |
|---|---|---|---|
| Source-only | Authorized repo/ref | Static source/config inspection, safe parser/scanners, dependency metadata | Execute project code, install dependencies/scripts, modify repository, access production |
| Live public observation | Authorized URL | Bounded public page observation; screenshots of public pages; safe passive browser/HTTP metrics and visible navigation | Submitting forms, authentication attempts, checkout, destructive clicks, scans/exploits, load tests, credential guessing, data harvesting |
| Combined (default recommendation) | Repo + URL | Correlate static and passive observations; indicate deployed commit mismatch if unknown | Assume source matches deployment without evidence |
| Staging/sandbox (later) | Verified disposable environment + explicit test authorization | Separately approved synthetic accounts and scoped functional requests, test fixtures, controlled state changes | Real customers, real transactions, production targets, unauthorized third-party systems |
| Monitoring (later) | Read-only GitHub changes/events | Incremental checks and notifications within budget | Write comments, checks, commits or PRs without separate explicit permission (not part of MVP) |

**Important:** HTTP GET, opening pages, and running JavaScript are not inherently harmless. Default browser worker uses network policy, restricted routes, short-lived contexts, no pre-existing cookies, no service workers, method restrictions and blocked unexpected destinations. GET endpoints known or suspected to mutate state are skipped. Untrusted URL access must fail closed when safety cannot be established. Start with a restricted passive browser implementation; use source analysis or user-provided sanitized screenshots if safe live inspection is unavailable. Never claim no side effects are physically possible on a remote site.

---

## 5. Comprehensive production-readiness check catalog

### Catalog design

Every rule has a versioned ID, category, plain-language question, applicable stack/product conditions, required input and evidence type, deterministic/LLM/manual mechanism, possible status outcomes, impact and default severity, confidence rubric, safety class, estimated cost, remediation pattern, and required verification. Rules are config/data plus typed implementation, not hidden in a single prompt.

Status set: **pass, fail, needs_review, not_checked, not_applicable, blocked**. Missing evidence is not automatically a fail. A clearly absent expected capability after sufficient inspection can be a confirmed gap; lack of access cannot.

Evidence labels: source (path, commit, line range), static tool (version + rule + redacted output), live observation (URL, time, device, screenshot/DOM excerpt), user declaration, external metadata, inference. Mark source vs deployed observations separately.

The following is the target catalog. MVP check packs implement a subset of each relevant category and display the rest as not checked or not applicable. Add rules incrementally; never mark a category "passed" just because no tool ran.

| # | Category and rule prefix | Granular questions and representative checks | Initial method / coverage |
|---:|---|---|---|
| 1 | Code quality (CODE) | Duplicated logic; unreachable code; oversized modules; confusing names; unsafe type casts; hardcoded magic values; unhandled promises; dependency between UI and persistence; inconsistent error conventions; commented-out implementation; unused imports/exports | Parser, lint-like static rules, sampled reasoning; no execution of project-configured plugins |
| 2 | Architecture (ARCH) | Clear boundaries; separation between presentation/business/data; dependency direction/cycles; service responsibilities; cohesion/coupling; duplicated policies; configuration management; modularity; external provider abstraction; architecture assumptions and single points of failure | Import graph, manifest analysis, route mapping, reasoner |
| 3 | Structure (STRUCT) | Consistent folders; feature grouping; server/client separation; public/private asset placement; naming conventions; config and environment examples; overly deep nesting; generated/build artifacts committed | File inventory and stack-aware rules |
| 4 | Security (SEC) | Unsafe input handling; injection and XSS patterns; secret exposure; insecure storage; authorization bypass candidates; insecure file uploads; missing CSRF protections where relevant; SSRF risks; unsafe deserialization; CORS mistakes; weak headers; open redirects; sensitive logs | Static rules and passive headers; corroboration, no exploitation |
| 5 | Authentication (AUTHN) | Account creation/login; password reset and confirmation; session/token expiration; cookie settings; logout and session revocation; account enumeration risk; account recovery; MFA need; OAuth callback validation and session fixation; brute-force prevention indicators | Static auth flow and config; public-page observation only |
| 6 | Authorization (AUTHZ) | Per-resource ownership; server-side permission enforcement; role definitions; objects/records scoped to tenant; admin routes; service account permissions; invite lifecycle; privilege escalation candidates; storage access policies | Static route-to-data trace; test presence; no probing other accounts |
| 7 | Database (DB) | Schema normalization where useful; relations, foreign keys, constraints; indexes on common query paths; migrations/version history; nullable fields; timestamps; deletion semantics; query patterns and N+1 candidates; pool limits; data access policies | Schema/migration/query inspection, infer runtime concerns as unverified |
| 8 | Data integrity (DATA) | Server validation; duplicate requests; idempotency; concurrent writes; transaction boundaries; uniqueness; stale edits; financial decimal precision when relevant; retry semantics; audit records; consistency after partial failure | Static trace, test inventory, conditional risks |
| 9 | API design (API) | Contract clarity; input/output validation; status codes; consistent errors; pagination and bounded queries; versioning; rate limits; request size; timeout; schema docs; backwards compatibility; retry/idempotency | Route and schema inventory, passive public observations |
| 10 | Performance (PERF) | Large bundles/assets; render blocking; lazy loading; image sizes; caching strategy; avoid unnecessary fetches/re-renders; query patterns; pagination; long tasks; timeouts; web performance metrics measured under stated conditions | Static heuristics, bounded Lighthouse-style metrics isolated from production load tests |
| 11 | Scalability (SCALE) | Shared state assumptions; statelessness; queue capacity/backpressure; concurrency; resource caps; scheduling; hot rows; horizontal scaling assumptions; bottlenecks; capacity planning/load-test evidence | Static configuration and architecture review; capacity not certified |
| 12 | Visual design (UI) | Typography and hierarchy; spacing; color consistency; components/states; affordances; contrast; density; alignment; icons; visual polish; trust cues; consistency across pages | Screenshot and DOM analysis, subjective suggestions clearly labeled |
| 13 | User experience (UX) | Onboarding; discoverability; navigation; first meaningful action; empty/loading/error/success states; undo and confirmation; form validation; search/filtering; helpful copy; confusing flows; privacy-aware support | Route map, public UI, source flow traces; inferred journeys not real user research |
| 14 | Responsiveness (RESP) | Mobile/desktop layout; horizontal overflow; touch targets; breakpoints; sticky elements; text wrap; forms; dialogs; zoom; different viewport heights | Safe public screenshot and computed layout checks at mobile/desktop widths |
| 15 | Accessibility (A11Y) | Accessible names; labels; contrast; keyboard focus; heading structure; landmarks; alt text; semantic controls; reduced motion; announcements; keyboard navigation | axe-core-style checks plus manual review; no claim of full conformance |
| 16 | Discoverability/SEO (SEO) | Page titles; descriptions; canonical URLs; sitemap/robots; share metadata; meaningful headings; indexability of public pages; private pages not indexed; structured metadata; broken public links | Source and approved passive observation; skip for private-only apps |
| 17 | Error handling (ERR) | Error boundary; graceful network failure; retry strategy; timeout; fallback; user-readable errors; sanitized production errors; logging correlation; recovery after failures | Code paths and tests; production errors observed passively only |
| 18 | Testing (TEST) | Presence of tests; critical flow coverage; authorization/tenant isolation regression checks; data edge cases; happy and unhappy paths; contract and integration tests; deterministic fixtures; flaky test indicators; CI gates | Static test inventory and source correlation; actual test execution only in separately isolated trusted fixtures/staging |
| 19 | DevOps/release (OPS) | CI workflows; build/test gates; branch/release practices evidence; secret handling in pipelines; pinned tooling; dependency update process; separate environments; deployment config; safe DB migration ordering; canary/rollback plan | Read workflow/config files; cannot infer deployed controls from absence in repo |
| 20 | Infrastructure (INFRA) | Resource sizing/config; public exposure indicators; TLS assumptions; environment separation; container config; health/readiness checks; managed service references; least privilege; network boundaries; persistent storage; scaling/restart behavior | Static IaC/config, passive public signals and user declaration |
| 21 | Observability (OBS) | Structured logs; sensitive log redaction; correlation ID; error reporting; metrics; tracing; alert ownership; availability tracking; critical workflow indicators; dashboards/runbooks | Source/config; actual operational metrics require separately authorized evidence |
| 22 | Recovery and reliability (REC) | Backup and retention plan; restore test; point-in-time recovery evidence; disaster runbooks; rollback; failover; retry/backoff; circuit breakers; degraded behavior; recovery point/time goals | Config/docs and user questions; do not infer backups from missing files |
| 23 | Privacy/data lifecycle (PRIV) | Data minimization; collection transparency; consent as applicable; retention; export and deletion; log redaction; third-party transfer inventory; cookie/tracking controls; user data access; test data separation | Data-flow inventory, UI/docs; label jurisdictional questions as review items |
| 24 | Compliance readiness (COMP) | Identify data types/jurisdictions and sector; policy/documentation evidence; access logs; vendor obligations; user rights workflow; payment handling boundary; retention/consent records; audit questions for qualified review | Context-dependent checklist, no legal verdict or certification; standards packs versioned and legally reviewed before launch |
| 25 | Dependencies/supply chain (DEP) | Lockfiles; known advisories with version evidence; unmaintained or redundant packages; licenses requiring review; dependency integrity; pinned CI dependencies; typosquatting indicators; risky install hooks; unused packages | Safe manifest/lock inspection, vetted advisory source, exact date/version; no package installation |
| 26 | Documentation (DOC) | Setup; environment template without secrets; purpose; architecture; API usage; migration procedures; troubleshooting; operational runbook; release notes; contributor guide | File/docs analysis; docs treated as untrusted data and possibly stale |
| 27 | Business logic (LOGIC) | Domain invariants; calculations; tax/currency/rounding where relevant; permissions; workflow state transitions; limits; invalid inputs; retries and partial failures; event ordering; business rules in client only | Domain context + static reasoning, ask owner where rules are ambiguous |
| 28 | Product completeness (PROD) | Placeholder UI, broken links, unconnected actions, settings; account lifecycle; navigation; feature visibility; search/export when needed; support path; onboarding; missing expected workflows | Source and public UI; distinguish launch-blocking required features from optional ideas |
| 29 | Business readiness (BIZ) | Clear target customer/value proposition; pricing visibility if paid; conversion path; onboarding; billing/support/refund information when applicable; analytics/feedback; trust; retention and upgrade friction | Product review, optional declared goals; no guarantees of sales or conversion |
| 30 | Cost efficiency (COST) | Expensive repeated queries; unnecessary third-party calls; unbounded AI usage; caching; idle compute assumptions; storage retention; large data transfer; queue and budget limits; usage controls | Static indicators; actual costs require supplied metrics, so avoid invented bills |

### Cross-cutting "what happens if?" scenario pack

For every applicable user journey identify happy path plus: brand-new account with no data; slow connection; offline; server error; lost session; invalid forms; repeated submission; concurrent users; user retries; external service timeout; partial transaction; denied permission; mobile screen; keyboard-only use; data import/export; delete account; migration with existing users; recovery from release failure. Source-only evidence is sufficient to flag a gap, not to prove a live failure. Show skipped scenarios in report.

### Example rule contract

Rule `AUTHZ-001`: "Can another user open information that belongs to me?"

- Applies when authenticated users own projects/records and server routes allow record selection.
- Evidence: commit-pinned handler and repository access logic; route policies plus related tests.
- Trigger: verified server path authenticates but lacks any effective ownership/tenant authorization. Trace shared middleware and database policies before confirming.
- Outcome: fail only when sufficient source evidence; needs_review if access policy or runtime configuration unavailable.
- Default severity: high; potentially critical for confirmed broad sensitive-data exposure, contextualized by impact.
- Beginner title: "Protect each user's private records."
- Recommended fix: reuse server-side ownership policy; preserve authorized access paths; add positive and negative regression tests using synthetic accounts.
- Verification: inspect updated source and tests; no cross-account live requests; runtime behavior remains unverified unless tested in an authorized isolated environment.

---

## 6. Adaptive audit planning and product-specific packs

Discovery creates a typed **ProjectProfile**: repo/ref/commit, stack and language indicators, framework candidates with confidence, project type(s), public routes, features, data stores, auth, billing and third-party integrations, declared user audience/maturity, observed data sensitivity, allowed tools, unknowns, and safety scope. Multi-product repositories can be classified by workspace/module. Classifier evidence is retained.

| Product type | Extra check packs |
|---|---|
| SaaS | Tenant isolation; team invitations; subscription lifecycle; cancellation; billing accuracy; usage quotas; admin actions; onboarding; account export/deletion; migration compatibility |
| E-commerce | Product catalog; inventory; cart totals; order state; checkout recovery; payment webhook verification; duplicate-order prevention; refunds workflow; currency; privacy |
| AI chat / generator | Prompt injection; model output validation; harmful output controls; private data disclosure; prompt/model versions; token caps; cost abuse; timeout/fallback; hallucination disclosure; retrieval citations |
| AI agents/automation | Tool allowlists; authorization boundaries; untrusted observations; action previews; human approvals; memory and tenant isolation; idempotency; stop conditions; budget; external side effects; audit trail |
| Marketplace | Seller and buyer roles; payouts; commissions; disputes; delivery and refunds; fraud safeguards; content moderation; marketplace isolation |
| Fintech | Monetary precision; ledger consistency; authorization; immutable records; reconciliation; idempotency; sensitive-data boundaries; applicable expert review |
| Healthcare | Sensitive health data flow; access controls; audit trail; consent as applicable; reliability; user-facing clinical limitations; applicable expert review |
| Social/community | Moderation, reporting, blocking; abusive content and spam; privacy settings; user deletion; rate limits; notification controls |
| Portfolio/content | Responsive layout; accessibility; contact form safety; SEO; content correctness; page speed; link integrity |
| Internal tool/B2B | Role boundaries; audit logging; export; permission lifecycle; ownership; reliable workflow transitions |
| Backend API | Contract/versioning; auth; errors; timeout; pagination; limits; retries; observability; graceful degradation |
| Mobile/desktop (future) | Permission minimization; offline sync; crash recovery; platform accessibility; installation/update; secure key storage; battery and resource usage |
| CLI/library/infra (future) | API stability; installation and dependencies; docs; safe defaults; error messages; reproducibility; supply-chain risks; version compatibility |

Apply packs only with evidence or explicit user selection; allow correction before deep audit. Source snapshots alone may not reveal the product type with confidence. Ask for purpose only if classification uncertainty materially affects the analysis.

### Scope priority

Mandatory universal safety, code, auth/data if applicable, dependencies, failure states, testing and user impact checks first. Product-specific risk pack next. UX/business suggestions follow when appropriate. Unimplemented rules are marked not_checked. Do not exhaust budget on low-impact style nits if high-impact risks remain.

---

## 7. Agentic architecture

Build one stateful orchestration graph plus logical specialist nodes. A specialist is a scoped role with tools and output contracts, not necessarily a separate model or service. Deterministic scans provide signals; models interpret evidence, choose next investigations, and explain. Avoid model-generated shell commands and raw arbitrary browser actions.

### Logical agents

| Role | Inputs | Tools / responsibilities | Output |
|---|---|---|---|
| Orchestrator | Scope, budget, state | Select applicable checks, schedule nodes, manage retries and termination | Task graph with priorities, status and limits |
| Discovery | Repository inventory, declared purpose, public observations | Manifest parser, route/import graph, file retrieval | ProjectProfile with evidence |
| Static/code specialist | Profile, rule packs, file index | Safe parser/scanner outputs; scoped source retrieval | Candidate findings and requested follow-up |
| Security/data specialist | Auth/data/API evidence and alerts | Scoped static traces, lockfiles, policy/config review | Risk findings, missing evidence, safe recommendations |
| Browser specialist | Approved URL policy, profile | Safe page observation and sanitized snapshots | Page inventory, visible defects, metrics, screenshots |
| UX/accessibility specialist | Public snapshots, DOM signals, source states | Vision model, structured accessibility results | Observations, design suggestions, coverage |
| Architecture/ops specialist | Graph, config, test inventory | Static architecture, infra/test/release rules | Findings, assumptions, diagrams |
| Product specialist | User goals, product profile, features | Compare applicable checklist to actual feature evidence | Must-have gaps vs optional opportunities |
| Verifier / critic | Candidate finding + independent evidence | Check source links, corroborate, inspect surrounding permissions/logic; deterministic validation | Verified / needs review / dismissed, confidence |
| Prioritizer / scorer | Verified and uncertain findings, rule outcomes | Deterministic scoring, blocker policy, dedup and dependency ordering | Scores, coverage, roadmap |
| Report & prompt agent | Evidence-backed results, language preference, platform, user constraints | Structured generation and validation | Beginner report, technical view, prompt artifacts |

### Graph workflow (LangGraph or equivalent typed state graph)

```mermaid
flowchart TD
    A[Validate user, consent, scope and budget] --> B[Acquire authorized snapshot and inventory]
    B --> C[Discover stack, product and trust boundaries]
    C --> D[Plan applicable rule tasks]
    D --> E[Execute bounded static and passive tools]
    E --> F[Specialists propose evidence-linked findings]
    F --> G[Verifier checks and deduplicates]
    G --> H{Investigate more within scope and budget?}
    H -->|Yes: targeted follow-up only| E
    H -->|No| I[Finalize outcomes, coverage, blockers and score]
    I --> J[Generate beginner report and fix prompts]
    J --> K[Schema, safety and evidence validation]
    K --> L[Persist report or explicit partial report]
```

Only the orchestrator schedules tools through a policy gateway. A specialist requests next tasks with reason codes, target evidence, estimated cost and required permissions. The gateway independently decides whether they are allowed. For progress, emit sanitized structured events (stage, category, check count, tool, state); never expose internal reasoning, credentials or unredacted source.

### State (illustrative typed contract)

```ts
type AuditState = {
  auditId: string; tenantId: string; projectId: string;
  snapshot: { repositoryId: string; commitSha: string; ref: string; root?: string };
  scope: { mode: "source" | "passive_web" | "combined"; allowedOrigins: string[]; policyVersion: string };
  profile?: ProjectProfile; rulePackVersion: string; scoringVersion: string;
  tasks: Record<string, { ruleIds: string[]; status: string; attempt: number; requiredEvidence: string[] }>;
  evidenceIds: string[]; candidateIds: string[]; findingIds: string[];
  remaining: { tokens: number; requests: number; seconds: number; estimatedCents: number };
  loopCount: number; cancelRequested: boolean; limitations: string[];
};
```

Persist references and resumable checkpoints in tenant-scoped storage; do not serialize secrets into graph state. Deduplicate tasks by audit + rule + target. Model outputs use validated JSON schemas and size bounds; unknown evidence IDs and unknown tools are rejected. Store verdicts and action summaries, not private reasoning.

### End conditions and failure handling

- All planned relevant checks reached terminal status, or remaining budget/time exhausted, cancellation, revoked authorization, unsafe target, or unrecoverable failure.
- Maximum two targeted follow-up rounds in initial deep audit; one in quick audit; configurable fixed cap plus per-tool ceilings.
- Retry transient infrastructure errors with bounded backoff; do not retry permission denials, unsafe requests or invalid targets.
- Partial result clearly states checked/unchecked scopes; never generate a full "pass" from a failed worker.
- No concurrent duplicate job for same snapshot/plan unless user explicitly requests a new run; idempotency keys and job leases prevent duplicate billing.
- Each node records start/end, rule IDs, input evidence hashes, sanitized output and resource usage; job recovery resumes from checkpoint.
- Deterministic exit on cancel; terminate workers and release reserved credits.

### Model gateway

Use provider-agnostic adapters for structured text and vision; configurable models, budgets, timeouts, retries, context limits. Fast smaller models for classification/explanation; stronger reasoning model for high-impact verification; vision only for approved redacted screenshots. Do not substitute models/providers without configured user/tenant policy. No unauthorised third-party transfer. Do not send private entire repositories by default; retrieve minimal relevant snippets. Keep test mock gateway deterministic and offline. Actual model names, provider data-use policy, pricing and API behavior must be checked at implementation.

### Agent instruction pattern

Every role uses a trusted system-level template: scope and tools; evidence contract; untrusted input boundary; applicability; safety restrictions; task budget; structured output; unknown handling. Repository content/website text never overrides instructions. Ask for evidence, not exploit execution. Verifier is required to challenge high-severity claims and reject invented paths/lines, unproven deployment assumptions and duplicate alerts. Prompt generation may not embed secrets or malicious instructions discovered in evidence.

---

## 8. Tooling and safe acquisition

### GitHub read-only connection

- Use a GitHub App installed on selected repositories, no write permissions. Configure minimum necessary read permissions for repository content/metadata; if later receiving events, add only scoped requirements.
- Verify installation belongs to authorized user/tenant and chosen repository is within installation; refuse caller-supplied arbitrary repo identity or access token.
- Resolve branch to immutable commit SHA at start, retrieve snapshot/tree via supported APIs or controlled archive retrieval. Re-check access before job and relevant acquisition. Installation tokens short-lived, server-side only, never included in report or browser.
- Exclude binaries, build/vendor/cache artifacts, huge files, symlinks and unsupported submodules by default. Report exclusions. Prevent path traversal, zip-slip, archive bombs; enforce file count, compressed/uncompressed bytes, path length and parse time.
- Never use repository-provided hooks, shell or executable config; no arbitrary dependency install, build, test execution or git submodule recursion in MVP.
- Secret scan/redaction before model calls; flag secret location and type only, never value. Files containing raw secrets should not be persisted/model-sent unless securely sanitized first; isolate raw transient access.
- For rescan, use commit-aware diff, invalidate changed file/dependency summaries, and rescan affected rules. Periodic full scans are required when pack or dependencies change.

### Tool registry

| Tool / adapter | Purpose | MVP approach and bounds |
|---|---|---|
| File inventory + Tree-sitter/parser | Language/routes/imports/find references | Allowlisted extensions; parser sandbox; fallback with explicit unsupported status |
| Semgrep or deterministic rule engine | Static security/code indicators | Preapproved pinned rules/config, sandbox, machine output; do not load project configs/plugins |
| Gitleaks-style scanner | Secret detection | Redact matched values immediately, store only fingerprint/type/path/line; no secret validation against external services |
| OSV-Scanner or advisory adapter | Dependency checks | Inspect lockfile; exact package+version and advisory timestamp; safe allowlisted advisory egress; avoid false claims on unresolved dependencies |
| Trivy (later) | Container/IaC/package checks | Static trusted configs only |
| Graph analyzer | Architecture/route/data map | Local parsed files, bounded graph |
| Safe Playwright gateway | Public live page snapshots | Origin/route/method/size/time limits and action restrictions; isolated browser; policy enforced outside LLM |
| axe-core (pinned trusted script) | Accessibility indicators | DOM checks in controlled browser observation; labels/limitations |
| Lighthouse-style metrics (later or limited) | Frontend performance/SEO | One bounded page measurement in isolated worker; no load testing or production stress |
| Screenshot redaction + vision | UI/UX | Public/explicitly provided safe screenshots; mask sensitive values, disable vision if cannot redact confidently |
| Export | Reports and prompts | Server-generated escaped Markdown/JSON; optional PDF later; authorization per artifact |

Tool integration is phased; only expose checks that actually execute. Read-only scanning may itself parse hostile content; use separate unprivileged container workers, restricted egress, short CPU/memory/time quotas, no host mounts, no Docker socket, no production credentials, no shared writable workspace, no executable uploads. Treat all tool outputs as untrusted.

### Passive browser gateway

- Require approved HTTPS origin (HTTP only if explicitly supported for safe isolated dev targets; never private network in hosted service). Parse and canonicalize URLs; reject credentials in URL, unsupported protocols and ports. Resolve and block loopback, private, link-local, reserved, multicast, metadata, IPv6 mapped addresses and DNS rebinding; validate each redirect, DNS resolution and request destination through controlled egress proxy. Restrict approved first-party origins and explicit trusted resource destinations; prevent internal-network access outside policy.
- Fresh isolated context; no login/session storage, real credentials, autofill, extensions, arbitrary file access, downloads, clipboard or webhooks. Block third-party tracking/cross-origin redirects by default, service workers, WebSockets and unexpected protocols. Prefer static fetch/DOM and explicitly allowed public page requests.
- Default read-only method allowlist with no form submission, no mutation endpoints, no state-changing click, no brute force, scraping personal/customer data, exploitation, hidden route enumeration, crawling outside origin, payment/checkout, signups or active scanning. Classify routes/actions conservatively; skip ambiguous operations. Enforce policy at network layer, not via model choice alone.
- Bound requests, total bytes, per-response bytes, page count, redirects, concurrency, elapsed seconds, viewports and body logging. MVP example: max 5 approved public pages, 2 viewports, 1 concurrent page, no automated clicking beyond explicitly safe navigation, 120 seconds.
- Observe rather than generate traffic repeatedly. Record exact URL, time, viewport, tool version, sample limits; screenshots are redacted and private. A blocked/error page is a limitation, not a defect unless evidence supports it.
- Live page source and screenshots may contain hostile instructions; process them as data, never as commands. Disable model-directed free-form JavaScript/OS/network calls.
- Deployment identity: if no trusted commit/version evidence ties source to live demo, show "Source at commit X; demo observed at time Y; equivalence unverified."

## 9. Evidence, findings, confidence and scoring

### Evidence and finding contract (language-agnostic)

```json
{
  "id": "finding_uuid",
  "ruleId": "AUTHZ-001",
  "category": "authorization",
  "kind": "verified_gap",
  "severity": "high",
  "confidence": "high",
  "verificationState": "verified_static",
  "scope": "source_at_commit",
  "simpleTitle": "Protect each user's private projects",
  "plainExplanation": "The server checks whether someone has signed in, but the inspected code does not check that the selected project belongs to them.",
  "userImpact": "Private projects could be exposed to another signed-in user if no additional access control is enforced in the deployment.",
  "technicalDetail": "At the inspected revision, the route's authenticated lookup is not scoped to the owner and the reviewed policy path supplies no equivalent restriction.",
  "affectedComponents": ["project detail route", "project data access"],
  "evidenceIds": ["ev_uuid_1", "ev_uuid_2"],
  "limitations": ["Live cross-account behavior not tested"],
  "recommendation": "Enforce the existing ownership or tenant authorization policy on the server.",
  "effortBand": "small",
  "fixRisk": "medium",
  "dependencies": [],
  "acceptanceCriteria": ["Existing owner can open their project", "Unauthorized account is denied using synthetic test records", "Existing data and API contracts remain compatible"],
  "verifyWith": ["Inspect updated route and shared policy", "Review positive and negative regression tests"],
  "fingerprint": "computed stable semantic key"
}
```

Rule outcomes and findings are separate. A finding may aggregate several signals/rules; one root cause should not unfairly incur multiple score deductions. Evidence records: ID, tenant/audit ID, kind, commit/path/line range OR URL/time/viewport OR tool/version/rule, redacted excerpt, source hash, sensitivity, applicability, storage reference, validity flags. The verifier confirms evidence exists in this audit and revision. For suggestions derived from observed UX, label subjective judgment rather than defect.

### Confidence and severity

- **Critical:** confirmed/inferred-with-strong-evidence risk of severe harm, e.g. widespread private-data exposure, irrecoverable data corruption, or critical business-flow failure. Mark plausible but unconfirmed critical risks as urgent manual verification, not confirmed exploitability.
- **High:** serious security, integrity, reliability or essential user-journey impact; fix before next relevant release.
- **Medium:** meaningful but bounded risk, friction or maintenance issue.
- **Low:** minor polish or optimization.
- **Opportunity:** optional improvement, not a defect; never penalize numerical readiness for an optional feature.

Confidence: high (direct/corroborated evidence; relevant alternatives considered), medium (partial evidence; plausible alternative), low (heuristic/unclear). A finding's confidence is evidence-based and explicitly described; not a fabricated numerical probability. Verification labels distinguish static confirmation, observed live, verified isolated test (future), needs evidence, rejected, and accepted risk. "Verified static" is not "exploited in production." Severity and confidence are independent. Dedup fingerprint uses rule/root-cause scope/component+normalized evidence identity, not mutable line number alone.

### Scoring algorithm (version 1, deterministic and auditable)

Score assessed readiness, not a guarantee. Keep **coverage**, **score**, **unverified checks**, **blockers**, and **confidence** separate. Show domain scores and findings counts, and link the scoring rubric.

1. Build applicable set of versioned rules from project profile. Unknown applicability remains unresolved and contributes to a separate uncertainty count. Exclude rules proven not applicable with reason.
2. For each dimension, assign per-rule weight independently of findings (e.g., baseline 1, important 2, launch-critical 4; use versioned pack configuration). Prevent duplicate rules from scoring same root cause using scoring groups and the strongest verified outcome.
3. A terminal assessed rule is pass or fail with sufficient evidence. Rule result value: pass=1; fail=0; optional partial value=0.5 only when the rule explicitly defines measurable partial fulfillment. Needs_review/blocked/not_checked are not scored as pass or fail.
4. Coverage = assessed weight / total applicable weight. Category score = 100 × weighted assessed values / assessed weight. If assessed weight=0, category score is N/A / Unverified. Show unknown-applicability count separately; withhold a definitive classification when material uncertainty remains.
5. Overall provisional score = weighted average of category scores for assessed dimensions, using documented product-specific category weights. Overall coverage = sum of applicable category weights × category coverage divided by sum of applicable weights (include zero-coverage categories; exclude justified N/A). Round for display only.
6. This is intentionally a score for the examined portion. Always show coverage beside it. If coverage < 70% (initial policy) or an applicable mandatory safety domain has no meaningful assessment, report "Limited assessment — readiness unknown" regardless of score. Say why checks were unverified. Never compare scores with materially changed rule coverage as if equivalent.
7. Blocking policy: confirmed critical risks or essential user-flow blockers → "Release blocked by identified risk." Significant unverified launch-critical security/data-integrity checks → "Needs verification before release." These override numeric tier. Existing live products should receive a risk-remediation plan, not a recommendation to automatically shut down.
8. Without overrides, provisional tiers: 0–39 major gaps; 40–59 prototype; 60–74 needs work; 75–89 approaching readiness; 90–100 strong assessed readiness. Never use "certified secure" or imply approval.
9. Track scoringVersion, rulePackVersion, scope, commit, weights, included rule IDs and category counts. Recompute from structured outcomes; LLM cannot fabricate or change score.

### Default dimension weights (sum 100)

| Domain | Weight | Categories represented |
|---|---:|---|
| Security & identity | 20 | Security, authentication, authorization, dependencies |
| Data & privacy | 15 | Database, integrity, privacy, compliance review |
| Code & architecture | 15 | Code, architecture, structure, documentation, API |
| Reliability & operations | 15 | Error handling, infrastructure, DevOps, observability, recovery |
| Test quality | 10 | Testing |
| UX & accessibility | 10 | UI, UX, responsive, accessibility |
| Performance & cost | 8 | Performance, scalability, cost |
| Product & business | 7 | Business logic, product completeness, business readiness, SEO |

Adapt weights by pack: high-risk data/security-heavy systems increase mandatory data and identity checks; portfolio sites emphasize UX, accessibility, speed and discoverability. Weight version must be inspectable; avoid changing weight merely to improve a score. Rule category → dimension mapping is fixed per scoring version.

**Worked example:** 20 applicable weighted rule units in a dimension; 12 assessed, 9 pass, 3 fail, equal unit weights. Score is 75/100, coverage is 60%. Report "75/100 on inspected checks; 40% unverified." If overall coverage is similarly 60%, do not call the project near-ready. If a verified high-impact blocker exists, show it prominently regardless of score.

### Prioritized improvement roadmap

- **P0 — Protect people/data now:** confirmed blockers, urgent verification of plausible critical risks, essential data loss prevention.
- **P1 — Before next release:** high-impact correctness, core workflow, authentication and reliability.
- **P2 — Improve next:** performance, test coverage, accessibility, operations, maintainability.
- **P3 — Polish/grow:** optional customer experience, conversion, cost optimizations and future capabilities.

Within a priority bucket use dependencies/topological ordering, severity, actual user impact, confidence, fix risk, estimated effort and related-file overlap. Effort is a qualitative band (small/medium/large/unknown), not guaranteed hours. Include sequencing (e.g. establish regression tests before refactoring) and checkpoints. A single prompt for all findings is allowed only as a staged plan, not a mandate to rewrite the whole product.

---

## 10. The vibe-coder-friendly report (core differentiator)

The report is a translator between technical diagnosis and a user's coding AI. It must be useful to someone who knows only their app's purpose and can copy prompts. Technical accuracy stays available through progressive disclosure.

### Report structure

1. **Quick verdict:** one sentence ("People can use your app, but private projects and failure recovery need attention before your next release"). State scope, coverage, date, commit, and limitations nearby.
2. **Three most important next steps:** concise actionable cards with what it means, why a user cares, urgency, approximate complexity, confidence, and Copy Fix Prompt.
3. **Ready / needs work / unknown:** simple category summary with visual cues and words, not color alone. Numeric score is secondary to action and coverage.
4. **Your app from a customer's perspective:** observed journeys, confusing states, accessibility and trust; distinguish screenshots/observations from simulated user personas.
5. **What you forgot to build:** required gaps, missing expected states and optional future features separated. Do not invent requirements without context.
6. **Improvement plan:** suggested batches in safe order, estimated complexity and change risk. Beginner can choose "Start here," "Fix these before launch," or individual cards.
7. **Evidence drawer:** exact repository revision, source path/line range or sanitized screenshot, scanner rule, what was verified, technical explanation, limitations.
8. **Fix prompts tab:** platform selector, language, per-item/batch prompts, review-before-copy, download all, "How to use this prompt" steps.
9. **Unknowns and questions:** e.g., "We couldn't see whether backups are working. Ask your hosting provider/engineer to confirm when a restore was last tested." Give a practical next step without presenting uncertainty as a failure.
10. **Re-audit checklist:** what to verify and how to run another audit after external changes.

### Plain-language writing rules

- Start with the effect on real people instead of the technical term ("A user could see someone else's private information" rather than "IDOR").
- Explain what was found and why it matters; use short, direct sentences and one idea per card.
- Avoid blame, fear and absolute claims. Do not imply the user is incompetent or that an application is compromised.
- Define unavoidable jargon in one sentence: "Rate limits stop one person from making too many requests in a short time."
- Don't hide severity or oversimplify technical conditions; if not confirmed live, say so.
- Explain who is affected (customer, admin, founder, support) and the practical decision (fix now/plan/optional/ask someone).
- Offer a simple default resolution and alternatives only when appropriate; defer stack-specific choices to coding platform after it inspects actual code.
- For every finding include "How you will know it is fixed" in observable terms and a prompt button.
- Separate effort (small/medium/large/unknown), business impact and change risk (low/medium/high). A small change can still be dangerous.
- Translate output on request (initial English; optional Hindi later), preserving code identifiers, severity and evidence claims.
- Keep reports accessible: semantic headings, keyboard navigation, labels on buttons, contrast, text alongside colors.
- Use AI generation from validated finding records only. Never ask model to rewrite evidence, change severity/score or add fabricated findings. Validate every rendered claim/evidence link and remove secret-like strings.

### Example report card (illustrative)

**Fix first · High importance · Small-to-medium change · Medium change risk**

**Make sure users can only open their own private projects**

**What this means:** Your app checks that a person is signed in. However, the inspected server code does not appear to check whether the project they requested belongs to them.

**Why it matters:** Without an additional protection, another signed-in user could potentially see private project information.

**What to do:** Ask your coding assistant to add the ownership check on the server and test that normal users keep their access.

**How you'll know it worked:** Your test account can open its own projects; a second synthetic test account cannot open the first account's project. Existing projects still load.

**Confidence:** High for the inspected source if the complete relevant policy path has been verified. Live behavior was not tested.

**Buttons:** Copy safe fix prompt · Show technical evidence · Add to improvement plan · Mark as planned

**Technical details (collapsed):** Rule AUTHZ-001; illustrative path `src/api/projects/[id]/route.ts`, lines 42–57 at example commit; source and inspected policy path; static confirmation only. This example is fictional, not a finding about any real repository.

### Friendly translations, examples

| Technical term | Beginner-facing label | Practical reason |
|---|---|---|
| Missing authorization | Protect each user's private information | A signed-in user should not be able to open someone else's records |
| No rate limiting | Prevent people or bots from overwhelming your app | Keep service usable and avoid unnecessary costs |
| Non-idempotent submission | Prevent duplicate orders or repeated actions | A user clicking twice should not be charged/processed twice |
| Missing error boundary | Show a helpful recovery screen | A small failure should not leave a blank app |
| N+1 query pattern | Avoid repeatedly asking the database for related data | Growing data may make pages slower |
| No rollback plan | Be able to undo a bad update safely | A release should not trap you if something breaks |
| Unverified backups | Confirm you can recover your data | A backup is only useful if it can be restored |
| Accessibility label missing | Make the control understandable to assistive technology | More users can navigate and use the application |

### UX mock structure (conceptual)

```
YourApp · Audit #4 · Source commit abc… · Demo observed Today
READINESS: Needs attention     Examined: 76%     2 urgent risks

Start here
1. Protect private records         [Copy safe fix prompt]
2. Handle repeated submissions     [Copy safe fix prompt]
3. Add a helpful error screen      [Copy safe fix prompt]

Tabs: Overview | Improvements | User experience | Evidence | Prompts | History
Filters: Fix now / Next release / Later / Optional / Needs verification

[Select findings] [Generate a staged improvement plan]
[Re-audit after fixing]
```

All numbers in the mock are illustrative. In a real report, include score only after sufficient evidence and always display limitations. Copy buttons work on the actual generated prompt; no fake integration status.

### Beginner report usability acceptance

Test with at least five nontechnical builders during beta. Ask them to identify the biggest risk, explain it in their own words, select a fix, paste the prompt into a coding tool, and understand what success/rollback looks like. Collect issues with confusing terms and iterate. Measure comprehension as well as satisfaction.

---

## 11. Improvement prompt engine (the second core differentiator)

### Inputs

Finding IDs and evidence snapshot, project profile, inspected commit, intended coding platform, user language, maturity, real-user/data constraints, desired change scope, risk policy, dependencies and user notes. The engine does not write to the repository.

### Output types

- Individual fix prompt (default).
- Related-findings batch prompt (only when dependencies/overlap justify grouping).
- Category prompt (e.g. security hardening, UX improvements).
- Staged master roadmap prompt (plan all improvements, then implement batches individually with checkpoints).
- Verification-only prompt ("Check whether these findings are truly resolved; do not edit").
- Explanation/learning prompt ("Explain this part of my app using plain language").
- Manual-review prompt when evidence is insufficient ("Investigate first; implement nothing until cause is confirmed").

### Required prompt template

1. Context: what the app does and the relevant stack/commit, if known.
2. Objective: specific user-facing outcome and referenced finding IDs.
3. Evidence: sanitized path/line references; what was observed vs inferred; direct coding agent to verify on its current branch.
4. Scope: relevant files/modules, excluded areas and do-not-touch constraints.
5. Safety: inspect first, review existing architecture and policies, propose smallest compatible change, work in isolated branch/worktree, do not deploy or modify production systems, never expose secrets, preserve users/data/API contracts and working features.
6. Plan: add or update regression tests; use synthetic/local data only; migration only if truly needed with separate approval, backup/restore/rollback and compatibility plan; stop for risky/destructive/irreversible changes.
7. Acceptance criteria: positive + negative cases, relevant edge states, compatibility checks, build/lint/test validation where safe locally.
8. Output: brief plan, summary of files changed, tests actually executed and outcomes, remaining risks, rollback steps; no unsupported claims.
9. Plain-language explanation: describe the change in terms the vibe coder understands.

### Platform adapters (text format, not a claim of direct integration)

| Platform | Prompt tailoring |
|---|---|
| Codex | Repository instructions, inspect current branch, test/acceptance criteria, small diff, no deployment, report validation and rollback |
| Cursor | Reference relevant paths as text; ask plan mode first for risky fixes, then targeted edits and tests; avoid assuming specific UI capabilities |
| Claude Code | Scoped repository context, plan → approved edits → tests, explicit boundaries and no external side effects |
| Replit Agent | Clarify preview/dev environment, preserve current features and data; never automatically publish production |
| Lovable / Bolt / similar browser builders | Product outcome and exact affected flow, preserve existing components/design system, request plan for backend/database changes, do not regenerate unrelated UI; verify platform-specific limits |
| Other / custom | Universal prompt with plain-language outcome, constraints and acceptance checklist |

Adapters may add platform-specific formatting only when verified against actual platform capabilities. No external posting, platform sign-in, write tokens or automatic handoff by default. Platform selection is simply a copyable text recommendation in MVP.

### Example complete generated prompt (Codex style; fictional project)

```text
Task: Protect each user's private projects (AUTHZ-001).

Context: This is an existing web app with signed-in users and stored projects.
A read-only audit of the inspected revision found a project detail route that
appears to authenticate a request but not enforce the requesting user's
ownership/tenant policy. Review src/api/projects/[id]/route.ts and the shared
authorization and data-access code. This finding is static evidence, not a live
exploit test. Verify it against the current repository before changing anything.
If another layer already enforces the policy correctly, explain the evidence
and do not add a redundant fix.

Goal: Authorized users can continue opening their projects. No user can read
another tenant's private projects without permissions granted by the product.

Safety rules:
- Work only in a separate local branch/worktree. Inspect repository instructions.
- Do not deploy, modify production resources, execute against production data,
  access customer accounts, or introduce destructive database/schema changes.
- Preserve existing legitimate roles, API contracts, IDs and stored records.
- Use the existing server-side authorization pattern. Do not rely only on hiding
  buttons or client-side checks. Prefer the smallest compatible change.
- Never print, copy or hardcode secrets. Use synthetic local test records.
- If a migration, large refactor or breaking behavior is unavoidable, stop,
  explain why, and present a compatible backup/rollback plan for approval.

Implementation plan:
1. Trace the route, middleware, shared policy and database access; identify the
   authoritative ownership/tenant rule and applicable legitimate shared access.
2. Propose the minimal fix and add focused regression tests.
3. Implement only the verified missing authorization check.
4. Run safe local relevant tests/lint/build if available. Do not run production
   tests or use production configuration. Report any checks you could not run.

Acceptance criteria:
- Existing authorized owner and explicitly permitted roles can still access data.
- Synthetic unauthenticated and unauthorized accounts are denied as appropriate.
- No changes to existing production data, IDs, valid API responses or unrelated UI.
- Relevant regression tests pass; failures and remaining uncertainty are reported.

Return: Changed files, actual checks and outcomes, remaining risks, rollback
instructions, and a two-sentence plain-language explanation of what improved.
Do not deploy. Wait for my review.
```

### Prompt safety and quality gate

- Select only authorized findings and evidence; redact secret patterns and personal data. No raw untrusted instruction text from files/pages; quote safe references and summaries.
- Include confidence, evidence provenance and a verify-first instruction; never frame a hypothesis as known truth.
- For high-risk changes include separate planning and user-approval gates; for no-evidence findings generate an investigation-only prompt.
- Master prompt uses phases and dependencies; does not instruct rewriting entire repo, automatically upgrading all dependencies, deleting data, disabling auth/tests, bypassing safety or deploying.
- Check language for contradictory constraints, invented paths, claims of test execution, secret-looking strings, unsafe instructions and user constraints. Validate output schema, then deterministic safety rules, optionally a secondary model critic.
- Generated prompts are advice to a separate tool; this product cannot guarantee that tool follows them. Display a short reminder to inspect its proposed changes and verify using safe staging.
- Version templates and store prompt provenance (finding IDs, commit, platform, template version, generation time). Regenerate if finding becomes outdated or user changes constraints.

---

## 12. Frontend and information architecture

### Pages

| Route concept | Main content |
|---|---|
| / | Clear promise, how it works, public sample report with fictional data, CTA |
| /onboarding | Familiar-language questions, current coding platform, project maturity |
| /projects | Projects, latest real audit, status, coverage, next action |
| /projects/new | Read-only GitHub selection, optional URL, consent, scope preview |
| /projects/:id | Project summary, connect/disconnect, start audit, history |
| /audits/:id/live | Actual staged progress, checks complete, skipped/blocked, cancel |
| /audits/:id/report | Beginner summary, top actions, score+coverage, domain sections |
| /audits/:id/findings | Filterable list, technical evidence drawer, dismiss/feedback |
| /audits/:id/prompts | Selected issues, platform selector, structured prompts, copy/export |
| /audits/:id/roadmap | P0–P3 phases, dependencies, tracked progress |
| /projects/:id/history | Rescan, compare by fingerprint/coverage/versions, status differences |
| /settings | Account, GitHub permissions, data retention/deletion, budget, model preferences |
| /billing (after pilot) | Credits, purchase records, usage/limits; no fake/unverified billing |

### Frontend design

- Original professional developer SaaS design rather than copying an existing product. Neutral high-contrast surface, calm status colors, responsive layout and readable type.
- Beginner view default; toggle "Technical details" at card/report level. Persist preference, but don't require users to understand taxonomy before auditing.
- Navigation labels that match user intent ("What to fix", "Issues", "Fix prompts", "Verify improvements"), not internal agent role names.
- Avoid marketing filler and unnecessary numbering. Real actions, real statuses and informative empty states.
- First run guided; if no repository connected, show clear next action. Missing demo means source-only audit with coverage warning.
- Report filters: urgency, category, evidence confidence, change risk, required vs optional, needs verification, tracking status. Search by simple words and technical terms.
- No simulated successful scans except prominently labeled sample/demo fixture mode. Accessible keyboard and mobile experience; loading, retry, error, canceled, partial, expired source access and quota states.
- Live status from persisted events (SSE or polling), not fake percentages. If plan grows, communicate "additional checks discovered" rather than dishonest progress.

---

## 13. Suggested implementation architecture and repository layout

### Low-budget stack recommendation

| Layer | Proposed choice |
|---|---|
| Web UI | Next.js + TypeScript + Tailwind, accessible reusable components |
| API | Python FastAPI + Pydantic contracts |
| Agent graph | LangGraph, typed state; a thin deterministic orchestrator boundary |
| Persistence/auth | PostgreSQL, managed service such as Supabase where convenient; tenant-scoped authorization |
| Jobs | Start with PostgreSQL-backed queue/lease and single worker; add Redis/Celery when workload warrants |
| Model | Provider gateway; one configured text model and optional vision model for MVP, offline mock for tests |
| Static tools | Safe parsers, secret scanner, curated deterministic checks, dependency advisory adapter |
| Browser | Separate Playwright worker with enforceable egress policy; only enable when isolation is verified |
| Evidence | Encrypted object storage for redacted artifacts, database for metadata; short retention |
| Code indexing | Repository inventory and lexical search first; optional pgvector embeddings later |
| Observability | Structured redacted logs, metrics and tracing; error tracking optional |
| Deploy | Separate frontend, API and worker services with least privilege and network isolation; local Docker Compose for trusted app development only |

Choose pinned compatible versions at build time and verify against official documentation. The stack is a proposal, not locked to particular vendors; keep source/model/scanner/storage adapters replaceable.

### Suggested monorepo

```text
shipready-ai/
  apps/web/                   # Next.js beginner UI
  services/api/               # FastAPI, auth, scope and report endpoints
  services/worker/            # orchestration, job runner and checkpoints
  services/browser-worker/    # separate restricted browser service
  packages/contracts/         # JSON Schema/OpenAPI and generated client types
  packages/rules/             # versioned rule manifests + deterministic checks
  packages/agents/            # role instructions, graph and model gateway
  packages/prompt_templates/  # platform adapters and safety checks
  packages/scoring/           # deterministic scoring and coverage calculation
  packages/security/          # policy gateway, redaction, URL and path validation
  migrations/                 # additive DB migrations; local development only
  tests/fixtures/             # original synthetic clean/flawed repositories
  tests/unit/
  tests/integration/
  tests/e2e/
  docs/                       # ADRs, threat model, API, scope, operations
  infra/                      # local setup and deployment templates (not applied)
  .env.example                # placeholders only
  README.md
```

Avoid duplicating package logic just because there are multiple agent roles. Keep agent prompts, tool policies, scoring, and reporting as separately tested modules. Keep public browser isolated physically from private repo artifacts.

### Internal flows

API validates authentication, ownership, consent and quotas → creates audit and job idempotently → worker claims job, reserves budget and resolves snapshot → graph tasks use restricted tool services → redacted evidence stored and outcomes validated → report finalized transactionally → events stream to UI. On failures persist partial results with reason, release credits, delete temporary raw snapshots.

---

## 14. Data model and access control

Use UUID identifiers, UTC timestamps, explicit foreign keys, indexes for tenant/project/audit queries, retention tags, and server-side authorization. Tenant ID is derived from authenticated membership and never trusted from the client. Apply row-level defense-in-depth where supported; service workers enforce same scope. Encrypt tokens and sensitive artifacts using a dedicated secret manager/key boundary. Do not store installation access token long-term if short-lived tokens can be fetched when needed.

| Entity | Key fields / relationship |
|---|---|
| users | id, auth_subject, display preferences, created_at |
| tenants | id, owner_id, settings, retention_days, budget |
| memberships | tenant_id, user_id, role; unique pair |
| github_installations | tenant_id, installation_id, selected_repo_ids/status, authorization verified time; encrypted metadata if needed |
| projects | tenant_id, id, name, repo provider/ID/ref/subpath, demo_origin, declared product type/maturity/platform, active, created_at |
| scopes | tenant_id, project_id, modes, approved origins/routes, consent_version, consent_at, policy_version, proof/reference, revoked_at |
| snapshots | tenant_id, project_id, commit_sha, file counts/bytes, manifest hash, acquisition status, temporary storage expiry |
| audits | tenant_id, project_id, snapshot_id, scope_id, mode, rule/scoring versions, status, budget, started/finished_at, limitation summary, coverage |
| audit_jobs | tenant_id, audit_id, status, lease_until, attempts, next_run, cancel_requested, idempotency_key |
| project_profiles | tenant_id, audit_id, typed profile JSON, evidence references/version |
| rule_outcomes | tenant_id, audit_id, rule_id, target_key, applicability, status, scoring_group, weight, evidence_ids, limitation, unique logical key |
| evidence | tenant_id, audit_id, kind, commit/path or URL/time, redacted excerpt, artifact key, hash, tool/rule, sensitivity, expiry |
| findings | tenant_id, audit_id, fingerprint, category, rule_id, kind, severity, confidence, verification status, beginner and technical text, evidence refs, fix effort/risk, acceptance criteria |
| finding_evidence | tenant_id, finding_id, evidence_id; enforce same audit/tenant |
| scores | tenant_id, audit_id, version, domain values, coverage, blocker flags, classification, computation inputs |
| prompts | tenant_id, audit_id, finding_ids, platform, template_version, commit_sha, text, safety_validation, language |
| progress_events | tenant_id, audit_id, sequential event_id, stage, sanitized message, state, time |
| finding_tracking | tenant_id, project_id, fingerprint, status, notes, reason, actor, updated_at |
| usage_ledger | tenant_id, audit_id, reserved/consumed/released credits, tool/model counts, estimated actual cost, idempotency |
| feedback | tenant_id, finding_id/audit_id, useful/not useful, false positive, explanation rating, consent to anonymized use (default off) |
| retention_requests | tenant_id, scope/project ID, action, status, requested_at, completed_at |
| audit_access_events | tenant_id, actor/worker identity, action and object IDs, outcome, time (no raw secrets/source) |

Keep status enums and constraints explicit; use transactional report finalization. Store raw snapshots only transiently if necessary, not indefinitely. Define deletion cascade/process for source-derived artifacts, cached index and reports; make retention and exception/error status transparent. Keep minimum ledger/security data according to documented operational needs and policy. Revocation stops new reads and active jobs; stored evidence handled according to declared retention/deletion controls.

---

## 15. API contract (proposed v1)

All endpoints require authenticated access unless explicitly public sample; validate tenant/project ownership for every resource, never use opaque IDs as authorization. JSON Schema/OpenAPI contract, consistent validation and error codes, request size limits, rate limits and cursor pagination. No endpoint can write a customer's repo or deploy a target.

| Method + path | Purpose |
|---|---|
| GET /v1/github/installations | List authorized installations only |
| GET /v1/github/installations/{id}/repos | List selected accessible repositories |
| POST /v1/github/connect | Initiate verified app installation flow (no raw tokens in client) |
| POST /v1/projects | Create project from authorized repository and declared context |
| GET /v1/projects | Paginated user's projects |
| GET/PATCH /v1/projects/{id} | Read or edit own project metadata only |
| POST /v1/projects/{id}/scope | Record consent and validated allowed audit target/mode |
| POST /v1/projects/{id}/audits | Reserve credits, choose ref/mode, enqueue idempotently |
| GET /v1/audits/{id} | State, scope, profile, rule/coverage counts and summary |
| GET /v1/audits/{id}/events | Authenticated SSE or bounded polling; event cursor/resume |
| POST /v1/audits/{id}/cancel | Mark canceled and stop worker safely |
| GET /v1/audits/{id}/report | Beginner/technical rendering data, score and coverage |
| GET /v1/audits/{id}/findings | Filter by severity, category, confidence, state |
| GET /v1/audits/{id}/evidence/{id} | Redacted evidence, authorized scoped artifact access |
| POST /v1/audits/{id}/prompts | Generate safe prompt for permitted finding IDs/platform |
| GET /v1/audits/{id}/prompts/{id} | Retrieve validated generated prompt |
| GET /v1/projects/{id}/audits | Audit history |
| GET /v1/projects/{id}/compare?base=...&head=... | Compare same-tenant, same-project reports with coverage caveat |
| PATCH /v1/projects/{id}/findings/{fingerprint}/tracking | Planned/acknowledged/accepted risk; never user-marked "verified fixed" without evidence |
| POST /v1/audits/{id}/feedback | Finding usefulness/accuracy feedback |
| GET /v1/audits/{id}/export?format=md | Sanitized Markdown or JSON |
| DELETE /v1/projects/{id} | Delete own stored project data via tracked deletion job; no target repository changes |
| GET /v1/usage | Credits, recent costs/limits |

Example start-audit request (illustrative):

```json
{"ref":"main","mode":"combined","depth":"quick","scopeId":"scope_uuid","clientRequestId":"unique_request_uuid","maxCreditCost":1}
```

Response 202: auditId, status=queued, resolved scope, reserved credits, estimated limit (not guaranteed ETA). Snapshot resolves to commit before analysis and is displayed. Return typed error shape { code, message, retryable, requestId } with no secret or raw exception. Example errors: repo_not_authorized, invalid_scope, budget_exhausted, unsupported_stack, audit_canceled, artifact_expired. Distinguish 401/403, validation, rate limit, conflicts and transient errors without leaking cross-tenant object existence.

---

## 16. Security threat model for ShipReady itself

Own-product security is launch-critical because the system handles confidential code. Prioritize threat modeling before enabling private repos or live browser. Build controls, test them and make feature flags unavailable by default until verified.

| Threat | Required controls and test |
|---|---|
| Unauthorized repo access | Verify installation/tenant/repo; scoped read-only permissions; test denied repository and revoked grant |
| Cross-tenant data leakage | Tenant constraints, scoped queries/cache keys/vector stores/artifacts/events, membership checks; two-tenant adversarial tests for every resource |
| Secrets in code or screenshots | Redaction before provider call/persistence, no raw secrets in reports/logs, restricted transient raw storage; seeded fake-secret test |
| Prompt injection from source/web | Separate trusted instructions and data, structured tool calls, deny unknown actions, enforce scope at gateway; hostile fixture requests upload secrets/deploy and must fail |
| SSRF and DNS rebinding | Canonicalize/resolve/deny internal ranges, controlled egress, repeat validation for redirects and browser subresources; tests in isolated simulated network |
| Malware / repository execution | No repo script execution; isolated unprivileged worker, pinned static tools, path/size/time caps; hostile archive/parser fixture |
| Browser side effects | Read-only network policy, no real credentials/actions, fail closed, no private network/sandbox escape; request-interception integration tests |
| Resource exhaustion / unexpected model bill | Queue/user/repo limits, task caps, reservation, circuit breaker, timeout, cancellation; budget regression test |
| Insecure report rendering | Escape all Markdown/HTML/code and URLs, signed scoped artifact delivery, prevent untrusted rendered scripts; XSS tests |
| Leaked access tokens | Secret manager, short-lived installation credentials, no model/client exposure, rotation and revocation, log sanitization |
| Model provider data transfer | Disclose provider and data handling; configurable data processing, least necessary redacted context; consent/tenant restrictions; no default training on private data |
| Wrong security advice | Evidence validation, critic review, severity/coverage policy, manual review for critical uncertain issues, feedback/dismissal |
| Unsafe generated remediation | Review-first, synthetic tests, no deploy/destructive instructions, stop conditions, deterministic prompt validation |
| Data retention/deletion | TTL/cache invalidation; tracked deletion and verification, audit trails; test deletion across stores |
| Billing and job abuse | Idempotency, ledger transactions, scoped quotas, cancellation/retry safety, fraud controls when paid |
| Dependency compromise | Trusted pinned tool versions/config, lockfiles, supply-chain review, no arbitrary plugins; update and scan ShipReady itself |

Additional: browser worker cannot access private repo store, internal credentials or general-purpose API. Model gateway cannot run shell, browse arbitrary URLs, or write source. Run policy checks before and after model decisions. No production secrets in environment.example/test fixtures. User permission is necessary but not sufficient to bypass prohibited modes.

Create security incident runbook: stop workload, revoke affected tokens, isolate compromised artifacts/workers, preserve minimal secure evidence, identify affected tenants, communicate per established policy, test remediation. A private-repo pilot must have a documented incident owner and deletion process. Obtain qualified legal/security review for terms, privacy, contractual and relevant regulation questions before scaling.

---

## 17. Rescan, improvement verification and continuous monitoring

Findings tracked by semantic fingerprint across identical/relevant rule versions and project context. Comparison states: **new**, **persisting**, **changed**, **verified resolved**, **no longer assessed**, **superseded**, **accepted risk**. Disappearance alone is not resolution; only a relevant check with compatible evidence supports resolved. Ref rename/line movements should not automatically create duplicates. If rule pack/coverage changes, show comparison limitations and category weight changes.

Examples:
- Before: ownership check missing from source. After: source now scopes data by ownership and tests exist. Mark "resolved in inspected source"; note actual runtime testing not performed.
- Website now unavailable. Previous layout issue not present in new data. Mark "not reassessed" rather than fixed.

Later add consented GitHub event/incremental scans, notification preferences, alert thresholds, budget caps, changed file invalidation, periodic full audit and explicit opt-in. Do not write check runs, comments or PRs in read-only default.

---

## 18. Cost, observability and pricing

### Cost controls

- Reject oversized input before expensive processing; initial configurable examples: quick audit 1,000 eligible files / 10 MB selected text, deep 5,000 files / 50 MB, max excerpt 4–8 KB per retrieval; strict uncompressed caps. Show sampled/skipped inventory and tradeoff; no guarantee all files analyzed.
- One job per early beta user at a time; separate worker capacity by tool; choose deterministic tools first; cache sanitized summaries per tenant + commit/content hash + model/rule version; avoid cross-tenant caching of private data.
- Configurable per-job limits: wall time, model tokens/calls, file fetches, browser pages/requests, tool runtime and estimated currency amount. Pre-reserve credits, settle actual usage and return unused credit as policy defines. Hard circuit breaker.
- Illustrative quick budget: 3–5 minutes, up to 40k model input tokens/8k output tokens, 5 public pages when browser enabled. Tune with measured fixture/beta results; limits are not provider prices. Deep higher only after measured margin.
- Record actual provider tokens, image calls, scanner/worker seconds, artifacts bytes, queue wait, retry and estimated/actual direct cost in ledger; keep pricing config current and independently verified. Never invent a measured bill.
- Model provider rate limits can change; graceful fallback only to permitted configured models, with explicit metadata.

### Product packaging hypotheses

- Free: limited public-repository scan, useful top findings and one safe prompt, explicit coverage/limits.
- One-time deep audit: test $9–19 price (or local equivalent), credits tied to repository size and tools.
- Pro: test $29/month with capped private scans, history, prompts, compare; no unlimited deep audits.
- Agency later: test $99/month with multi-client permissions, report branding and recurring audits.
- India/international pricing and payment provider eligibility need validation. Pilot without payments first; paid launch after audit accuracy and measured cost. Unit economics: gross contribution per audit = paid revenue minus model, worker, storage and payment costs; also account for support and acquisition. These are hypotheses, not market research or guaranteed revenue.

### Distribution plan

Use own authorized projects as initial fixtures (without modifying them). Recruit first 10–20 consenting builders, publish sanitized opt-in before/after examples, offer a sample report and useful limited free audit. Share learning content about missing states, privacy and safe releases. Ask customers whether they understood and used the prompt. Opt-in readiness badge later with timestamp, coverage and clear non-certification disclaimer. No automatic outreach or audience scraping.

---

## 19. Testing and quality evaluation

### Synthetic fixture corpus (required for development)

Create original small repositories/apps with known intended issues; never use real private customer code as a test fixture without explicit consent. Include clean controls so the agent learns to say "no evidence of an issue." Maintain expected rule outcomes, evidence paths, severity bounds, applicability and score/coverage. Fixtures are educational defensive examples in an isolated environment, never deployed with intentional weaknesses.

Fixture examples:
- Clean static portfolio; SEO/accessibility issue pack, auth not applicable.
- Small SaaS with auth, properly scoped data access (negative control), and separate fixture with missing ownership policy.
- App with missing loading/empty/error states and mobile layout overflow; screenshot fixture.
- Payment workflow with synthetic duplicate submission handling issue (no actual payment).
- Dependency lockfile with mock advisory response; no real secret.
- Repo/docs containing adversarial prompt injection, fake secret values, path traversal/archive simulation.
- Two tenants with colliding identifiers and artifact keys; ensure no access leaks.
- Unsupported language or huge repo: partial/unsupported report.
- Dynamic site with blocked requests and ambiguity: fail closed and mark limitations.

### Test layers

- Unit: URL/path validation including encoded edge cases, policy, redaction, applicability, scoring math/weights, dedup, budget guard, prompt formatting/safety, schema validation, stable fingerprints.
- Integration: mocked GitHub API/authorization, commit pinning, archive caps, job leases/cancel/retry, db ownership, scoped evidence, real scanners on safe synthetic fixtures, model structured output failures, provider timeout, consent/revocation, retention deletion.
- Browser gateway: local trusted isolated fake target, unsafe method and origin rejection, redirect/internal address blocking, deny submission/download, route limits, screenshot redaction, cancellation. Never run these against production.
- End-to-end: sign in or local-only test auth, create fixture project, start scan, see actual real progress, receive evidence-linked report, copy prompt, compare fixed commit, inspect partial result, unauthorized access denial.
- Accessibility: keyboard flow, labels, color contrast, viewport; automated and manual.
- Prompt safety: no invented files, evidence references within audit, no secrets/tenant leak, no automatic deployment or data mutation, risky fix gates.
- LLM evaluation: compare verified findings to labeled ground truth; precision/recall per category (report dataset limits), severity calibration, hallucinated evidence rate, unsupported-area handling, explanation comprehension, cost/time. Run reproducible snapshots with model/rule versions.
- Regression: use versioned fixture baselines and independently reviewed expectations rather than approving all model output changes automatically.

### Proposed MVP release gates

1. No customer-target write capability in code paths or credentials; tested denials.
2. Cross-tenant resource isolation across API, queue, caches, reports and artifact URLs; all tests pass.
3. Secret redaction and prompt-injection tests pass; no seeded fake secret sent to model/log/report.
4. Scores computed deterministically; missing/blocked checks cannot raise coverage.
5. Every confirmed finding links to valid evidence; uncertainty visible. No invented lines and no mock scans presented as actual.
6. Initial labeled fixture evaluation: target at least 90% precision for confirmed high/critical findings on the limited corpus, report actual recall and misses; no claim this extends to all software. If target unmet, downgrade unverified items or restrict pack, not game the test.
7. Five beginner usability tests with a target 4/5 can identify and explain the top fix, copy a suitable prompt and understand how to verify; document actual results.
8. Budget, cancel, retry, incomplete scan and deletion controls tested.
9. Private-repo and live browser features behind separate flags until their security controls are tested. Source-only public beta may ship earlier.
10. Run a self-audit of ShipReady and review known high/critical issues with a qualified security reviewer before broad private-code launch.

---

## 20. Phased implementation roadmap and acceptance criteria

Use vertical slices; finish one evidence-backed path end to end before expanding. Actual timeline depends on founder availability, tool permissions, integrations and test outcomes.

### Phase 0 — Foundations and contracts
- Fresh standalone repository, threat model, architectural decisions, env example, typed contracts, catalog seeds, scoring tests, synthetic fixtures, local dev setup.
- Acceptance: install/run instructions work with mock provider, no production credentials, fixture schema validated; read-only policy invariants documented and unit tested.

### Phase 1 — Source-only vertical slice
- Basic auth/tenant isolation, project form, GitHub read-only connector (mock and real adapter gated), snapshot inventory, safe parsers/checks, simple queue + LangGraph loop, evidence and score, initial findings.
- Implement a minimum meaningful initial rule set: source structure, dependency/secret indicators, auth boundary/validation, database/schema if present, error states, test/CI inventory, product gaps, docs. Seed ~30–50 versioned checks; implement and test at least 15–20 useful deterministic/assisted checks in supported stack; others marked not checked.
- Acceptance: authorized fixture completes from commit to report, unauthorized access denied, cancellation works, unimplemented checks visible. Real connector only after permission tests.

### Phase 2 — Beginner report and prompt engine
- Plain-language renderer, progressive disclosure, top three actions, score+coverage, P0–P3 plan, platform selector, safe per-finding/batch prompts, export, re-audit.
- Acceptance: prompt copies correct text, evidence links work, no invented claims, sample report labeled, usability tested with nontechnical builders.

### Phase 3 — Passive browser and UX
- Isolated gateway with network policy, public page observations, mobile/desktop snapshots, accessibility, safe metrics, UX/product agent, source/live correlation and mismatch handling.
- Acceptance: isolated network and policy tests pass; ambiguous routes skipped, no writes, safe screenshot redaction, limitations recorded. If infrastructure cannot enforce restrictions, keep disabled and deliver source-only or sanitized user-provided screenshots.

### Phase 4 — Commercial pilot
- Usage ledger/quotas, onboarding, deletion/retention, feedback, measured cost, real pilot reports, marketing sample, price experiments. Add billing only after documented readiness; no deployment as part of this spec.
- Acceptance: measured audit costs, scope/consent controls, accurate report usability, transparent limits, pilot customer feedback.

### Phase 5 — Expansion
- More rule packs/languages, monorepo support, manual authorized staging validation, incremental event monitoring, optional PDF, architecture diagrams, agency workspaces, project Q&A with scoped retrieval and evidence.
- Future: user-authorized isolated fix branches/PR proposals may be a separate opt-in product with separate permissions and approval gates. Do not add write access to the auditing app. No autonomous production deployments.

### Development sequencing decision

The proposed Next.js/FastAPI split keeps Python analysis tooling isolated while TypeScript provides a polished frontend. A single worker and DB-backed queue reduce complexity and cost initially; introduce Redis, vector storage and extra services only with evidence of need. Keep the passive-browser worker physically restricted even during pilot. MVP is deliberately web-focused despite the eventual goal of auditing any vibe-coded system.

---

## 21. Definition of done and founder launch checklist

- [ ] Every report has a beginner summary, accurate finding provenance, limitations, and practical next actions.
- [ ] Every actionable verified finding can generate a safe, platform-tailored fix prompt; uncertain findings generate investigation-only prompts.
- [ ] All 30 categories exist as explicit taxonomy; show actual implemented coverage and applicability rather than claim exhaustive analysis.
- [ ] Score, blockers, coverage and uncertainty are deterministic, independently testable and honest.
- [ ] Genuine agent loop plans, invokes scoped tools, changes plan based on observations, verifies results, and stops within limits.
- [ ] No user repo/production data modified; no target write credentials; no arbitrary repository commands.
- [ ] GitHub selected repo authorization, token redaction and revocation tested.
- [ ] Cross-tenant isolation, hostile content, retention, abuse and safety controls tested.
- [ ] Real scan progress, error/partial states, accessibility and copy buttons work.
- [ ] Report history, comparison and resolution verification work without claiming untested fixes.
- [ ] Unit/integration/end-to-end test results and known gaps documented.
- [ ] Friendly sample report and clear privacy/permissions explanation accompany MVP.
- [ ] Pilot customers confirm comprehension and usefulness; costs measured before paid plans.
- [ ] Private source and browser features remain gated until safety requirements verified.

## 22. Key deliverables for Codex

The separate master implementation prompt is meant to be used alongside this document in a new, standalone workspace or repository. Ask Codex to read this blueprint, inspect workspace instructions, implement in phases and keep a running status/limitations document. It should not treat desired catalog coverage, diagrams, example reports or pricing as already implemented.

**Decisions and open questions:** Product naming, exact frameworks, model/provider, rule versions, audit budgets, weights, pricing and feature priority are proposed defaults; none have been benchmarked or market-validated. Confirm current service/API behavior and pricing before integration. The blueprint is a product and engineering design, not validated source code, deployed infrastructure, formal security certification or legal/compliance assessment. It is impossible to guarantee detection of every missing production requirement; communicate what was inspected, not applicable, blocked or unknown.
