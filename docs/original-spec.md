# SkillMesh — MVP product and technical specification
Version 0.1 · 22 December 2026 · Proposed design
Owner: Taurai Mutimutema · Open Agentic Web Challenge (solo)
Target submission: 10 January 2027; official deadline: 11 January 2027, 17:00 Europe/Warsaw.

## 1. Product and competitive thesis
SkillMesh is a task-first discovery and execution workbench for interoperable agent capabilities. A developer describes a job, finds a network, inspects its declarations and verification evidence, and runs an approved peer in their own browser. The registry is an accelerator, not a mandatory intermediary. A skill means a discoverable capability of a network, not an arbitrary executable plug-in.

Existing directories already solve parts of discovery. Differentiate by linking exact network URLs to reproducible conformance evidence, consent, and useful execution. The target user is an agent developer/integrator. Secondary users are network publishers.

Success criteria for MVP: a new judge can search, inspect, authorize and run a useful cross-origin task without setting up credentials; the official checker succeeds on the deployed primary site; the browser visibly runs the peer network with the caller's model router; all demo listings and verification claims are clearly labelled; a denied approval prevents the attempted outbound call.

## 2. Scope and priority
P0: catalog of three real demo networks across two independently served origins; keyword/tag search and capability detail; manifest/graph evidence; primary network plus declared remote peer invocation; browser execution trace; one grounded read action and one confirmation-gated state-changing action; bounded judge-accessible model route; public deployment, tests, official checker and documentation.
P1 if time allows: draft listing builder with validation, second external peer workflow, evidence export, sharing of workflow references, more catalog entries.
Out of scope: payments, skill tokenization, blockchain identity, arbitrary remote executable code, autonomous purchases, universal orchestration, credential vault, multi-tenant billing, reputation rankings. Do not promise that arbitrary external agents are safe.

## 3. Official profile and integration
Use sponsor repository, Worldwide Agentic Web MVP Profile 0.3 (README also discusses 0.2; confirm the hackathon profile and checker at implementation), and reference browser runtime. Pin an actual upstream commit after inspection. Follow documented artifact schemas rather than inventing a parallel standard.

- Sponsor repo: https://github.com/cognizant-ai-labs/agentic-web
- Spec: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md
- Checker: https://github.com/cognizant-ai-labs/agentic-web/tree/main/conformance
- Neuro SAN HOCON reference: https://github.com/cognizant-ai-lab/neuro-san/blob/main/docs/agent_hocon_reference.md
- NANDA discovery reference: https://nandaindex.org/
- Optional model routing: https://otari.ai/
- Competition: https://cognizant-agenticweb.devpost.com/

Required integration: publicly fetchable agent-manifest.json; exact network name and front_man, HOCON reference and applicable routing/peer policies; canonical HOCON and resolved JSON generated with sponsor tooling; browser-readable graph with tools, descriptions and schemas; links.json only where symbolic peer links need resolution. Follow the profile's HTTPS (production), CORS and URL conventions. Use the actual reference nsDeploy browser runtime instead of implementing a lookalike or calling a remote orchestrator. External networks contribute graph data, not executable scripts. Peer inference uses the caller's active model/router and never a peer's model credentials.

## 4. Architecture
Browser (Origin A):
  - TypeScript/Vite UI: catalog, network detail, evidence panel, run console and consent.
  - Reference JS runtime: primary front-man agent with local discovery and validation agents, plus exact declared external peer references.
  - Site-action adapter: deterministic catalog lookup, evidence view, draft workflow save (confirmation required).
  - Peer consent and policy UI: deny-by-default private context, destination-specific authorization, bounded execution.
  - Trace: events, destination, timestamps, decision and outcomes; redact secrets and sensitive payloads.
Origin A hosted services:
  - Static app, catalog JSON, compliant network artifacts.
  - Thin bounded inference proxy (provider key held server-side, caller's selected router), no server orchestration; optional BYOK only if documented and safe.
Origin B:
  - Independently served HTTPS origin publishing at least one real peer network and graph data with suitable CORS.
  - Peer instructions/tools data loaded locally by the caller, not a remote code execution API.
Optional: start with browser localStorage for workflow drafts and catalog JSON. No database or login needed to demonstrate P0. Keep draft persistence separate from inference and conformance.

Recommended technology: TypeScript + Vite + lightweight React UI; native JSON Schema validation where compatible; official sponsor runtime and build scripts; Node 22+ for checker; Vitest and Playwright for regression scenarios; static HTTPS hosting plus minimal proxy. Use actual sponsor examples to decide exact filenames, packaging and adapters. A frontend framework is a choice, not a protocol prerequisite.

### Proposed repository layout
```
skillmesh/
  apps/web/                 # browser UI and integration
  apps/model-proxy/         # bounded model inference only
  networks/skillmesh/       # canonical HOCON, generated deployment artifacts
  networks/peer-demo/       # second-origin network(s)
  packages/catalog/         # catalog metadata and deterministic search
  packages/evidence/        # verification and normalization
  tests/                    # unit, browser, protocol integration
  docs/                     # architecture, deployment, conformance, demo
```
The publish directories are generated to match the reference repository's exact layout. Do not treat this conceptual tree as the protocol schema.

## 5. Data and API contracts
SkillListing (application-level, not a profile manifest): id, displayName, summary, tags, publisherLabel, exactNetworkUrl, exampleInputs, source, lastCheckedAt. Store one listing per capability/network pairing as needed.
EvidenceRecord: networkUrl, observedAt, checkerVersion, manifestReachable, exactNameMatch, graphParseStatus, schemaStatus, CORSStatus, declaredTools, issues. Each field has pass/fail/not-tested. An evidence record is not an identity guarantee.
WorkflowDraft: id, goal, selectedNetworkUrls, input, createdAt. No credentials. Persist locally only with confirmation. Never automatically publish.
RunEvent: runId, eventType, timestamp, networkUrl, consentDecision, status, redactedSummary.
Catalog search: deterministic matching over name, description and tags; display exact endpoint, publisher provenance and evidence timestamp. Do not infer identity from display name.
Network resolution: derive site base from exact network URL, obtain its manifest, match exact name, resolve graph and symbolic links as applicable, validate declarations and schema, invoke via caller runtime. Consent must precede external contact when required; redirect to a new origin triggers a fresh decision where required. No arbitrary ingestion of executable code.

## 6. Functional requirements and acceptance
FR1 Discovery (P0): search and filter the curated catalog. Acceptance: known task returns relevant seeded networks; zero matches has a clear empty state; detail links identify exact URL.
FR2 Inspect (P0): show description, publisher label, capability schema, origin, observed protocol evidence. Acceptance: malformed/unreachable fixtures are visibly flagged, not represented as trusted, and not executed.
FR3 Execute (P0): run primary network through actual browser runtime and active router. Acceptance: trace shows model inference and a deterministic grounded local catalog action; not a hardcoded chat response.
FR4 Peer (P0): choose and invoke a declared remote peer by exact network URL. Acceptance: on approval the browser fetches permitted graph data from a second origin, invokes under the caller runtime/router and returns useful output. Denial prevents external execution; test origin consent and redirect handling.
FR5 Consent (P0): confirm first-contact peer access as required, also confirm any state change or irreversible action. Acceptance: denied draft save leaves state unchanged; confirmed save stores only intended draft; no credentials shared across destinations.
FR6 Evidence (P0): emit dated, scoped check results. Acceptance: insufficient evidence shown as not tested; distinguish local checks and official checker outcomes; do not describe successful conformance as verified identity or safety.
FR7 Resilience (P0): validate tool args; bound invocations, external calls, recursion/depth, time and concurrency. Acceptance: cycle, invalid arguments, exhausted limits, failed requests, and offline state stop cleanly with understandable messages. Suggested starting budgets (tune to runtime): depth 4, 12 tool calls, 3 remote calls, 60s timeout, 2 concurrent executions.
FR8 Publish (P1): build draft catalog listing, validate exact URL and schema, export metadata for publisher. Acceptance: draft is not represented as live until explicit publication in a later feature.

## 7. Security and nonfunctional
No peer scripts, secrets in client bundles, or server fetch of arbitrary URLs. Enforce approved HTTPS destinations outside loopback dev; follow reference consent/redirect policy. Restrict disclosure of private context by destination; treat remote instructions/tool outputs as untrusted. Validate tool schemas and render data safely. Prevent model-generated URLs from bypassing allowlists or approvals. Restrict proxy model options, token budget, rate limits and public spend; only the configured inference router gets credentials. Log minimal redacted metadata. Make controls keyboard accessible and trace/error text legible. Test with Chromium and fresh visitor session; aim for fast static catalog and bounded model runs, rather than promising unsupported latency.

## 8. Demo scenario
Task: prepare an integration checklist for an API described in a sample input. SkillMesh uses grounded catalog lookup to suggest an API-documentation specialist. Judge inspects its manifest evidence and tool schema. Judge approves contact with Origin B. The local browser loads the peer network, executes via caller router and presents a useful checklist with an execution trace. Judge requests saving a workflow draft; explicit confirmation is presented and the draft is saved locally. Separate rejection test demonstrates denial; pre-recorded fallback video is supplementary, not a substitute for live execution.
All sample publishers/listings are owned by the project and clearly identified as demos. Make the execution actually model driven and grounded rather than scripted outputs.

## 9. Testing and release evidence
Unit: catalog search, exact URL/name, JSON evidence, consent policy, safe draft behavior.
Integration: manifest/graph/links fetch with actual origins/CORS; positive peer path, malformed graph, schema mismatch, origin denied, redirect denied, cycle and limits.
Browser: clean session, approved run, denied run, confirmation save/no save, accessible errors, no credential leakage. Inspect actual network traffic for the second origin and inference routing.
Conformance: build/check networks with sponsor scripts; run partner checker if applicable; run official checker on deployed site (README command: node conformance/check_site.mjs https://YOUR-SITE/). Record exact upstream commit, date, URL, command, report, known warnings; never claim passing until observed. Judge flow must work without requiring their personal API key.
Deployment: two HTTPS origins with suitable CORS, reproducible deployment docs and proxy limits. Keep live demo accessible through judging as required.

## 10. Schedule (Warsaw dates)
22–24 Dec: pin reference commit, clone, run sample/checker, validate deployment artifact format; initial UI and network.
25–28 Dec: catalog/manifest detail, grounded actions, primary browser runtime, model route.
29 Dec–2 Jan: independent origin, peer integration, consent/policy, evidence and trace.
3–6 Jan: integration hardening, tests, deployed official checker; refine demo.
7–9 Jan: README, video, accessible public deployment, fresh-browser rehearsal, Devpost draft.
10 Jan: submission target; buffer before 11 Jan 17:00 deadline.
Critical path: reference runtime + actual cross-origin peer + judge-accessible inference + conformance. If schedule slips, cut publishing enhancements and visual extras, not protocol integration.

## 11. Risks and decisions
- Draft spec and reference repo may evolve: pin and document actual version; confirm rule applicability at implementation.
- A static directory is insufficient differentiation: live evidence and execution are MVP core.
- Unfunded or exhausted inference breaks demo: small explicit model budget, rate limit, monitor; funding/hosting choice still open.
- Remote content/consent risks: curated demo origins, scoped data, explicit approval, deny default and bounded runtime.
- Verification cannot prove identity or behavioral safety: report exactly what was tested.
- Solo delivery risk: prioritize only one polished peer flow and automated regressions.
- Brand name SkillMesh is provisional pending name/domain check; no claim of availability.
- This is a proposed design, not implementation or a passed conformance report. Actual sponsor runtime integration, source compatibility, deployment and budgets remain to be tested.
