# SkillMesh
Don't reinvent intelligence. Evolve it.

Working local prototype for the Open Agentic Web Challenge. SkillMesh is an evolutionary
registry of versioned executable capabilities. Discover an existing DNS skill, trace
ancestry, merge compatible versions, verify inherited tests and run synthetic records.
The official browser runtime exposes those same operations as agent tools.

## Start the two local origins (Node 22+)
No npm dependencies are required. In separate terminals:

```sh
npm start
npm run peer
```

Open http://127.0.0.1:8080/ in a real browser. The independent DNS Policy Demo is
http://localhost:8081/. Use the exact host names to avoid sharing loopback cookies.
Manual discovery/evolution works without a model key. In Agent assistant > AI model
settings, choose your provider (Otari is configured as a default) and enter a
low-budget test key there, not in chat. The reference runtime sends the key directly
to the configured provider; never put a key into any public file. Loopback cookies
are a known upstream development limitation; clear the setup and close the tab after testing.

## Demo steps
1. Search for Cloudflare or DNSSEC.
2. Select Multi-provider DNS, inspect its lineage and run inherited tests (6 fixtures).
3. Evolve a skill named DNS Compliance, select Multi-provider DNS and DNSSEC Policy as parents.
4. Save the local version, run inherited tests (8 fixtures) and execute sample DNS records.
5. The valid sample passes all four capabilities; the other records expose failures.
6. In the runtime assistant ask for external policy requirements. Approve or decline the
   DNS Policy Demo connection. This real-model/consent path needs a real browser and BYOK.
7. Ask the assistant to create a local evolution; the runtime must confirm the irreversible
   action before writing the browser-local version.

The test fixtures are synthetic and the DNSSEC capability inspects a declared status,
not real cryptographic DNSSEC validation. No real DNS changes occur. Version snapshots
are browser-local; this milestone has no shared publisher account or global database.
The keyword matcher is deterministic lexical matching, not an embedding similarity service.
The model assistant can interpret a task and call catalog tools; model behaviour has not yet been tested.

## Validation
```sh
npm test
npm run build
npm run peer:build
npm run check
```

With both servers running:
```sh
node vendor/agentic-web/scripts/check_partner.mjs http://localhost:8081/dns_policy --origin http://127.0.0.1:8080
node vendor/agentic-web/scripts/check_partner.mjs http://127.0.0.1:8080/skillmesh --origin http://localhost:8081
```

The two local partner checks passed and the sponsor's network builder passed for both
networks. Unit tests cover lineage, graph cycles, version merging, inherited tests,
execution, local persistence and tool registration. Full live browser and real model
validation are outstanding: the sandbox's Chromium executable is unavailable, and
the official conformance check stops before checking the site with a networkInterfaces
system error. Do not claim Stage 1 compliance.

## Deployment checklist
Publish `public/` and `peer/` separately on HTTPS origins with CORS on public files.
Replace all localhost/127.0.0.1 references in manifests, HOCON and bridge callerOrigins
with the actual authorized HTTPS origins (including peer tool and label), then rebuild.
Check that main site public manifest is served on exact submission base URL. Use no
production secrets in source or browser static assets. Run the official checker from an
upstream checkout with working Chrome, including the real-model check where possible.
No external NANDA records queried or Otari account registration performed yet; the
reference runtime contains the Otari routing implementation.

## Architecture and license
- public/lineage.js: standalone evolution SDK (cycle detection, executable capability composition, tests)
- public/state.js: local registry
- public/app.js and index.html: product UI
- public/site-actions.js: local operations exposed to reference runtime; mutation confirmation
- peer/: separate sample DNS policy publisher
- vendor/agentic-web/: sponsor reference tooling, fetched via GitHub connector, Apache-2.0
- vendor/conformance/: intended official checker snapshot; see upstream repo for exact release
- tests/: native Node test suite
- docs/: design notes

Reference source: https://github.com/cognizant-ai-labs/agentic-web
Runtime files sourced from skills/agentify-website/runtime/ and kept unmodified.
The source snapshot was fetched from the default branch on 22 Dec 2026; a single upstream
commit was not pinned, so confirm and pin before a production submission.
Third-party license included. Proposed project license: Apache-2.0.
