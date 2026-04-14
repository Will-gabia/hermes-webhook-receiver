# Hermes Webhook Receiver Init

## TL;DR
> **Summary**: Build a greenfield Hono + TypeScript webhook receiver that accepts Hermes-originated HTTP events, normalizes them into a tolerant envelope, and emits structured JSON logs through an interface-backed stdout sink. Ship a separate Hermes plugin sample folder for manual registration, plus AGENTS.md, README, OpenAPI, tests, and Docker-host networking guidance.
> **Deliverables**:
> - Hono + TypeScript receiver with `POST /webhooks/hermes/events`
> - Tolerant normalization/envelope contract with raw payload retention
> - Logger sink interface + redacting stdout implementation
> - Sample Hermes plugin folder for manual registration
> - `README.md`, `AGENTS.md`, `openapi.yaml`, Docker artifacts, tests
> **Effort**: Medium
> **Parallel**: YES - 2 waves
> **Critical Path**: 1 → 3 → 4 → 5 → 6 → 9 → 10

## Context
### Original Request
Create a simple webhook receiver server for Hermes agent events. The server only needs to receive messages, structure them, and log them. Planned deployment is `hermes (docker container) -> webhook receiver (docker host)`. Also create a separate Hermes plugin hook folder that users can register manually. Include `AGENTS.md`, `README.md`, `openapi.yaml`, tests, use Hono + TypeScript, do not use a database, and design logging behind an interface so a database-backed sink can be added later.

### Interview Summary
- Workspace is empty; this is a pure greenfield initialization.
- Default logging sink is **JSON stdout**.
- Test strategy is **TDD**.
- Because Hermes docs do not define a single stable webhook payload schema for this use case, the receiver will accept a tolerant JSON-object payload and normalize best-effort fields while preserving the raw parsed payload in the internal envelope.
- Deployment target is local Docker-host delivery from Hermes container to host receiver; local-first guidance is required.

### Metis Review (gaps addressed)
- Fixed scope to a minimum viable architecture: one Hono service, one webhook endpoint, one normalization layer, one sink interface, one stdout sink, one sample Hermes plugin folder.
- Explicitly excluded database, dedupe, queueing, metrics, tracing, dashboards, and proactive Gateway user injection.
- Chosen defaults for unresolved items: no auth in v1, no persistence, no idempotency, `plugin.yaml`-based Hermes plugin sample targeting documented Hermes v0.8.0 behavior.
- Added guardrails for Docker host networking differences (`host.docker.internal` vs Linux `host-gateway`) and for Hermes hook signatures using `**kwargs`.

## Work Objectives
### Core Objective
Initialize a runnable Hono + TypeScript project that exposes a single Hermes webhook endpoint, normalizes inbound events into a documented envelope, and logs structured output via an interface-driven stdout sink, while separately packaging a sample Hermes plugin folder users can register manually.

### Deliverables
- Node 20 + npm based Hono + TypeScript project scaffold
- Webhook endpoint: `POST /webhooks/hermes/events`
- Normalized envelope type and transformer
- `EventSink` interface and `StdoutEventSink` implementation
- Structured logging redaction policy for common secret-like keys
- Error handling for malformed JSON, wrong content type, non-object JSON, oversize payloads, and sink failures
- Hermes plugin sample folder under `integrations/hermes-webhook-plugin/`
- `openapi.yaml` documenting the receiver contract and assumptions
- `README.md` with local run, tests, Docker, curl smoke test, and Hermes manual registration steps
- `AGENTS.md` with project conventions and execution guardrails
- Automated tests using Vitest and `app.request()`
- Dockerfile and `.dockerignore`

### Definition of Done (verifiable conditions with commands)
- `npm install` completes successfully.
- `npm run typecheck` exits with code 0.
- `npm test -- --run` exits with code 0.
- `npm run build` exits with code 0.
- `npx @apidevtools/swagger-cli validate openapi.yaml` exits with code 0.
- `docker build -t hermes-webhook-receiver .` exits with code 0.
- Running the built app and executing:
  `curl -i -X POST http://127.0.0.1:3000/webhooks/hermes/events -H 'Content-Type: application/json' --data '{"eventType":"post_tool_call","sessionId":"ses_123","toolName":"search","timestamp":"2026-04-14T12:00:00Z","payload":{"ok":true},"unknownField":"kept"}'`
  returns `202 Accepted` with JSON body `{"accepted":true,"eventType":"post_tool_call","correlationId":"ses_123"}`.

### Must Have
- Route-first Hono structure with thin handlers and extracted services/modules
- Tolerant request parser that accepts JSON objects only
- Internal normalized envelope containing:
  - `receivedAt` (server timestamp)
  - `source` = `"hermes"`
  - `eventType` (best effort; default `"unknown"`)
  - `correlationId` (prefer `sessionId`, fallback `taskId`, else generated request id)
  - `rawPayload` (parsed JSON object preserved before sink redaction)
  - `normalized` object with extracted known fields
- Payload size limit of `262144` bytes (256 KiB), configurable via env and documented
- `EventSink` interface with exactly one concrete implementation in v1: stdout JSON sink
- Recursive redaction in sink output for keys matching `authorization`, `token`, `apiKey`, `password`, `secret`, case-insensitive
- Hermes sample plugin folder that is manually registerable and uses non-blocking HTTP POST behavior plus `**kwargs` in hook handlers
- Docs that clearly state `ctx.inject_message()` is not relied on for Gateway-mode production success

### Must NOT Have (guardrails, AI slop patterns, scope boundaries)
- No database, ORM, migration, cache, queue, dead-letter queue, or persistent event store
- No retries, dedupe/idempotency window, metrics, tracing, dashboards, admin UI, or auth in v1
- No promise of proactive message injection into Hermes Gateway sessions
- No over-layered architecture (no repository/factory hierarchy)
- No multiple webhook endpoint variants
- No fabricated Hermes schema certainty; assumptions must be explicit in code comments, README, and OpenAPI examples

## Verification Strategy
> ZERO HUMAN INTERVENTION - all verification is agent-executed.
- Test decision: **TDD** with **Vitest** using `app.request()` for HTTP-level verification
- QA policy: Every task includes executable happy-path and failure/edge-path scenarios
- Evidence: `.sisyphus/evidence/task-{N}-{slug}.{ext}`

## Execution Strategy
### Parallel Execution Waves
> Target: 5-8 tasks per wave. <3 per wave (except final) = under-splitting.
> Extract shared dependencies as Wave-1 tasks for max parallelism.

Wave 1: foundation + contract
- 1 Bootstrap project scaffold
- 2 Add runtime config and project guardrails
- 3 Define failing webhook contract tests
- 4 Implement normalization envelope layer
- 5 Implement sink abstraction and stdout sink

Wave 2: delivery + docs
- 6 Implement webhook route and HTTP error handling
- 7 Add server entrypoints and containerization
- 8 Add Hermes plugin sample folder
- 9 Author OpenAPI specification
- 10 Author README and AGENTS.md

### Dependency Matrix (full, all tasks)
- 1 blocks 2, 3, 4, 5, 6, 7, 9, 10
- 2 blocks 6, 7, 8, 10
- 3 blocks 4, 5, 6
- 4 blocks 5, 6, 9
- 5 blocks 6, 10
- 6 blocks 7, 9, 10
- 7 blocks final smoke verification inputs in 10
- 8 blocks plugin documentation details in 10
- 9 blocks final docs verification in 10
- 10 blocks final verification wave

### Agent Dispatch Summary (wave → task count → categories)
- Wave 1 → 5 tasks → quick / unspecified-low / writing
- Wave 2 → 5 tasks → quick / unspecified-low / writing
- Final Verification → 4 tasks → oracle / unspecified-high / deep

## Decision Log / Assumptions
- Runtime: **Node 20 LTS**, **npm** package manager
- Validation: use **Zod** at the boundary, but only to ensure request shape is a JSON object and normalize known fields without rejecting unknown keys
- Success code: **202 Accepted** for valid JSON objects, including objects missing expected Hermes fields
- Malformed JSON: **400 Bad Request** with body `{"error":"invalid_json"}`
- Wrong content type: **415 Unsupported Media Type** with body `{"error":"content_type_must_be_application_json"}`
- Oversize payload: **413 Payload Too Large** with body `{"error":"payload_too_large"}`
- Non-object JSON (array/string/number/null): **422 Unprocessable Entity** with body `{"error":"json_object_required"}`
- Sink failure: **500 Internal Server Error** with body `{"error":"sink_failure"}`
- Auth: explicitly **out of scope for v1**; README and OpenAPI must label the endpoint local-network/internal-use only
- Raw payload retention means internal envelope preserves the parsed object before sink redaction; stdout output may redact sensitive keys
- Hermes plugin sample uses `plugin.yaml` and `register(ctx)` based on Hermes docs current at planning time; README must include a compatibility note to verify packaging details if the local Hermes version differs

## TODOs
> Implementation + Test = ONE task. Never separate.
> EVERY task MUST have: Agent Profile + Parallelization + QA Scenarios.

- [x] 1. Bootstrap Hono TypeScript project scaffold

  **What to do**: Initialize a greenfield Node 20 + npm project with Hono, TypeScript, Vitest, tsx, and build scripts. Create base directories `src/`, `src/routes/`, `src/services/`, `src/sinks/`, `src/types/`, `tests/`, `integrations/hermes-webhook-plugin/`, and docs root files placeholders. Add `package.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`, and minimal `src/app.ts` / `src/index.ts` bootstraps.
  **Must NOT do**: Do not add a database library, ORM, lint stack heavier than necessary, or multiple HTTP frameworks.

  **Recommended Agent Profile**:
  - Category: `quick` - Reason: straightforward scaffold work across a small number of files
  - Skills: `[]` - no extra skill required
  - Omitted: `["hono-pocketbase-boilerplate"]` - includes PocketBase/database concerns that are explicitly out of scope

  **Parallelization**: Can Parallel: NO | Wave 1 | Blocks: 2, 3, 4, 5, 6, 7, 9, 10 | Blocked By: none

  **References**:
  - External: `https://hono.dev/docs/` - route-first Hono app structure and Node runtime setup
  - External: `https://vitest.dev/guide/` - test runner configuration and execution
  - External: `https://www.typescriptlang.org/docs/` - TS project configuration
  - Note: Greenfield workspace confirmed; there are no existing project files or patterns to preserve

  **Acceptance Criteria** (agent-executable only):
  - [ ] `test -f package.json && test -f tsconfig.json && test -f vitest.config.ts && test -f src/app.ts && test -f src/index.ts`
  - [ ] `node -e "const p=require('./package.json'); if(!p.scripts.dev||!p.scripts.build||!p.scripts.test||!p.scripts.typecheck) process.exit(1)"`

  **QA Scenarios** (MANDATORY - task incomplete without these):
  ```
  Scenario: Scaffold files exist
    Tool: Bash
    Steps: Run `test -d src && test -d tests && test -d integrations/hermes-webhook-plugin && test -f package.json && test -f tsconfig.json`
    Expected: Exit code 0
    Evidence: .sisyphus/evidence/task-1-bootstrap.txt

  Scenario: Missing script fails validation
    Tool: Bash
    Steps: Run `node -e "const p=require('./package.json'); process.exit(p.scripts && p.scripts.start ? 1 : 0)"`
    Expected: Exit code 0 because `start` is intentionally omitted until server wiring is complete
    Evidence: .sisyphus/evidence/task-1-bootstrap-error.txt
  ```

  **Commit**: NO | Message: `N/A` | Files: `package.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`, `src/**`, `tests/.gitkeep`, `integrations/hermes-webhook-plugin/.gitkeep`

- [x] 2. Add runtime config and project guardrails

  **What to do**: Create a minimal config module for `PORT` and `MAX_PAYLOAD_BYTES` with defaults `3000` and `262144`. Add `.env.example`. Establish `AGENTS.md` expectations for no-database architecture, route-first Hono structure, testing commands, and plugin sample boundaries. Ensure config parsing is deterministic and covered by tests.
  **Must NOT do**: Do not introduce dotenv-heavy configuration abstraction layers, secrets managers, or auth configuration.

  **Recommended Agent Profile**:
  - Category: `quick` - Reason: limited file set with concrete defaults
  - Skills: `[]` - no extra skill required
  - Omitted: `["postgresql"]` - no database in scope

  **Parallelization**: Can Parallel: NO | Wave 1 | Blocks: 6, 7, 8, 10 | Blocked By: 1

  **References**:
  - External: `https://nodejs.org/en/learn/command-line/how-to-read-environment-variables-from-nodejs` - environment variable behavior
  - External: `https://hono.dev/docs/` - project layout conventions
  - Note: Use planning decisions from this file's Decision Log for defaults and guardrails

  **Acceptance Criteria** (agent-executable only):
  - [ ] `test -f .env.example && test -f AGENTS.md && npm test -- --run config`
  - [ ] `node -e "const fs=require('fs'); const s=fs.readFileSync('AGENTS.md','utf8'); if(!s.includes('no database')||!s.includes('POST /webhooks/hermes/events')) process.exit(1)"`

  **QA Scenarios**:
  ```
  Scenario: Default config values are applied
    Tool: Bash
    Steps: Run `npm test -- --run config`
    Expected: Tests confirm PORT=3000 and MAX_PAYLOAD_BYTES=262144 when env vars are absent
    Evidence: .sisyphus/evidence/task-2-config.txt

  Scenario: Invalid MAX_PAYLOAD_BYTES is rejected
    Tool: Bash
    Steps: Run `MAX_PAYLOAD_BYTES=abc npm test -- --run config`
    Expected: Tests confirm config parser throws/returns a deterministic invalid-config error
    Evidence: .sisyphus/evidence/task-2-config-error.txt
  ```

  **Commit**: NO | Message: `N/A` | Files: `src/config.ts`, `.env.example`, `AGENTS.md`, `tests/config.test.ts`

- [x] 3. Define failing webhook contract tests

  **What to do**: Write TDD-first tests for `POST /webhooks/hermes/events` covering valid object payload acceptance, malformed JSON, wrong content type, non-object JSON, oversize payload, and sink failure behavior. Capture stdout/stderr or sink invocations as executable assertions. Use realistic Hermes-like sample payloads plus unknown keys.
  **Must NOT do**: Do not implement route logic in this task; only create failing tests and fixtures.

  **Recommended Agent Profile**:
  - Category: `quick` - Reason: isolated test authoring with explicit behavior contract
  - Skills: `[]` - no extra skill required
  - Omitted: `["playwright"]` - browser automation is unnecessary for HTTP-only tests

  **Parallelization**: Can Parallel: NO | Wave 1 | Blocks: 4, 5, 6 | Blocked By: 1

  **References**:
  - External: `https://hono.dev/docs/helpers/testing` - Hono app testing patterns
  - External: `https://vitest.dev/guide/` - test authoring and assertions
  - External: `https://hermes-agent.nousresearch.com/docs/user-guide/features/hooks` - Hermes hook lifecycle names for realistic fixtures

  **Acceptance Criteria** (agent-executable only):
  - [ ] `npm test -- --run webhook-contract` exits non-zero before tasks 4-6 are complete and exits zero after they are complete
  - [ ] `test -f tests/webhook-contract.test.ts`

  **QA Scenarios**:
  ```
  Scenario: Contract tests exist and run
    Tool: Bash
    Steps: Run `test -f tests/webhook-contract.test.ts && npm test -- --run webhook-contract`
    Expected: File exists; suite initially fails until implementation tasks are completed
    Evidence: .sisyphus/evidence/task-3-contract.txt

  Scenario: Fixtures include unknown keys
    Tool: Bash
    Steps: Run `node -e "const fs=require('fs'); const s=fs.readFileSync('tests/webhook-contract.test.ts','utf8'); if(!s.includes('unknownField')||!s.includes('content_type_must_be_application_json')) process.exit(1)"`
    Expected: Exit code 0
    Evidence: .sisyphus/evidence/task-3-contract-error.txt
  ```

  **Commit**: NO | Message: `N/A` | Files: `tests/webhook-contract.test.ts`, `tests/fixtures/**`

- [x] 4. Implement normalization envelope layer

  **What to do**: Create the envelope types and normalization service. Extract known fields (`eventType`, `sessionId`, `taskId`, `toolName`, `timestamp`) on a best-effort basis, derive `correlationId`, preserve unknown fields in `rawPayload`, and default `eventType` to `unknown` when absent. Make normalization deterministic and unit-tested.
  **Must NOT do**: Do not reject unknown keys or attempt to infer undocumented Hermes semantics beyond explicit best-effort extraction.

  **Recommended Agent Profile**:
  - Category: `quick` - Reason: bounded service logic with deterministic tests
  - Skills: `[]` - no extra skill required
  - Omitted: `["superpowers:systematic-debugging"]` - not needed absent failing implementation bugs

  **Parallelization**: Can Parallel: NO | Wave 1 | Blocks: 5, 6, 9 | Blocked By: 1, 3

  **References**:
  - External: `https://hermes-agent.nousresearch.com/docs/user-guide/features/hooks` - lifecycle hook names and event context expectations
  - External: `https://zod.dev/` - boundary validation with passthrough-like behavior
  - Test: `tests/webhook-contract.test.ts` - source of truth for expected envelope behavior

  **Acceptance Criteria** (agent-executable only):
  - [ ] `npm test -- --run normalize` exits with code 0
  - [ ] `node -e "const fs=require('fs'); const s=fs.readFileSync('src/services/normalizeHermesEvent.ts','utf8'); if(!s.includes('receivedAt')||!s.includes('correlationId')||!s.includes('rawPayload')) process.exit(1)"`

  **QA Scenarios**:
  ```
  Scenario: Known fields are normalized
    Tool: Bash
    Steps: Run `npm test -- --run normalize`
    Expected: Tests assert eventType, correlationId, normalized.toolName, and receivedAt are present for a valid Hermes-like object
    Evidence: .sisyphus/evidence/task-4-normalize.txt

  Scenario: Missing known fields degrade gracefully
    Tool: Bash
    Steps: Run `npm test -- --run normalize-missing-fields`
    Expected: Tests assert eventType defaults to `unknown`, correlationId falls back to generated request id, and unknown keys remain in rawPayload
    Evidence: .sisyphus/evidence/task-4-normalize-error.txt
  ```

  **Commit**: NO | Message: `N/A` | Files: `src/types/hermesEvent.ts`, `src/services/normalizeHermesEvent.ts`, `tests/normalizeHermesEvent.test.ts`

- [x] 5. Implement sink abstraction and stdout sink

  **What to do**: Define `EventSink` interface with a single `write(envelope)` contract. Implement `StdoutEventSink` that serializes a structured log line to stdout as JSON, redacts common secret-like keys recursively, and throws a deterministic error when writing fails so the route can return `sink_failure`. Add unit tests for success and redaction behavior.
  **Must NOT do**: Do not add file sinks, database sinks, log rotation, or retry behavior.

  **Recommended Agent Profile**:
  - Category: `quick` - Reason: focused interface + unit-tested implementation
  - Skills: `[]` - no extra skill required
  - Omitted: `["postgresql"]` - future persistence is only an interface seam, not current implementation

  **Parallelization**: Can Parallel: NO | Wave 1 | Blocks: 6, 10 | Blocked By: 1, 3, 4

  **References**:
  - Test: `tests/webhook-contract.test.ts` - sink failure contract and stdout expectations
  - External: `https://nodejs.org/api/console.html` - stdout behavior in Node
  - Decision Log: redaction keys and sink failure response contract from this plan

  **Acceptance Criteria** (agent-executable only):
  - [ ] `npm test -- --run sink` exits with code 0
  - [ ] `node -e "const fs=require('fs'); const s=fs.readFileSync('src/sinks/StdoutEventSink.ts','utf8'); if(!s.match(/authorization|token|apiKey|password|secret/i)) process.exit(1)"`

  **QA Scenarios**:
  ```
  Scenario: Structured stdout sink logs redacted JSON
    Tool: Bash
    Steps: Run `npm test -- --run sink`
    Expected: Tests assert log output is valid JSON, includes envelope metadata, and redacts secret-like keys
    Evidence: .sisyphus/evidence/task-5-sink.txt

  Scenario: Sink write failure surfaces deterministically
    Tool: Bash
    Steps: Run `npm test -- --run sink-failure`
    Expected: Tests assert a thrown sink error maps to the route-level `sink_failure` response contract
    Evidence: .sisyphus/evidence/task-5-sink-error.txt
  ```

  **Commit**: NO | Message: `N/A` | Files: `src/sinks/EventSink.ts`, `src/sinks/StdoutEventSink.ts`, `tests/StdoutEventSink.test.ts`

- [x] 6. Implement webhook route and HTTP error handling

  **What to do**: Wire `POST /webhooks/hermes/events` in Hono. Enforce `Content-Type: application/json`, reject payloads exceeding `MAX_PAYLOAD_BYTES`, parse JSON, require a JSON object, normalize the payload, send it to the sink, and return the exact response codes/bodies defined in the Decision Log. Add integration tests that use `app.request()` and injected sink stubs.
  **Must NOT do**: Do not create additional routes, auth middleware, or framework-wide abstractions unrelated to this endpoint.

  **Recommended Agent Profile**:
  - Category: `unspecified-low` - Reason: small but multi-concern endpoint wiring and HTTP contract enforcement
  - Skills: `[]` - no extra skill required
  - Omitted: `["playwright"]` - no browser path exists

  **Parallelization**: Can Parallel: NO | Wave 2 | Blocks: 7, 9, 10 | Blocked By: 1, 2, 3, 4, 5

  **References**:
  - Pattern: `src/services/normalizeHermesEvent.ts` - use normalization service rather than route-local parsing logic
  - Pattern: `src/sinks/EventSink.ts` and `src/sinks/StdoutEventSink.ts` - sink interface boundary
  - Test: `tests/webhook-contract.test.ts` - exact HTTP behavior contract
  - External: `https://hono.dev/docs/api/request` - request parsing behavior in Hono

  **Acceptance Criteria** (agent-executable only):
  - [ ] `npm test -- --run webhook-contract` exits with code 0
  - [ ] `node -e "const fs=require('fs'); const s=fs.readFileSync('src/routes/hermesWebhook.ts','utf8'); if(!s.includes('/webhooks/hermes/events')||!s.includes('payload_too_large')) process.exit(1)"`

  **QA Scenarios**:
  ```
  Scenario: Valid Hermes-like object is accepted
    Tool: Bash
    Steps: Run `npm test -- --run webhook-contract --testNamePattern='accepts valid object payload'`
    Expected: Test asserts 202 status and body `{"accepted":true,"eventType":"post_tool_call","correlationId":"ses_123"}`
    Evidence: .sisyphus/evidence/task-6-route.txt

  Scenario: Malformed and invalid requests are rejected correctly
    Tool: Bash
    Steps: Run `npm test -- --run webhook-contract --testNamePattern='rejects malformed|rejects wrong content type|rejects non-object|rejects oversize|maps sink failure'`
    Expected: Tests assert status/body pairs 400/invalid_json, 415/content_type_must_be_application_json, 422/json_object_required, 413/payload_too_large, 500/sink_failure
    Evidence: .sisyphus/evidence/task-6-route-error.txt
  ```

  **Commit**: NO | Message: `N/A` | Files: `src/routes/hermesWebhook.ts`, `src/app.ts`, `tests/webhook-contract.test.ts`

- [x] 7. Add server entrypoints and containerization

  **What to do**: Finalize `src/index.ts` to start the Hono server on configured `PORT`. Add `Dockerfile` and `.dockerignore` for a minimal Node 20 production image. Ensure the containerized app exposes port 3000 and supports local smoke testing from the host. Keep runtime dependencies minimal.
  **Must NOT do**: Do not add docker-compose, Kubernetes manifests, reverse proxy configs, or multi-stage complexity beyond what is needed for a small production image.

  **Recommended Agent Profile**:
  - Category: `quick` - Reason: bounded entrypoint and Docker packaging work
  - Skills: `[]` - no extra skill required
  - Omitted: `["domain-dns-ops"]` - no DNS or external routing work is in scope

  **Parallelization**: Can Parallel: NO | Wave 2 | Blocks: 10 | Blocked By: 1, 2, 6

  **References**:
  - Pattern: `src/app.ts` - exported app instance for tests vs runtime startup separation
  - External: `https://nodejs.org/en/docs` - Node runtime container expectations
  - External: `https://docs.docker.com/engine/reference/builder/` - Dockerfile syntax

  **Acceptance Criteria** (agent-executable only):
  - [ ] `test -f Dockerfile && test -f .dockerignore && npm run build`
  - [ ] `docker build -t hermes-webhook-receiver .`

  **QA Scenarios**:
  ```
  Scenario: Application builds and container image builds
    Tool: Bash
    Steps: Run `npm run build && docker build -t hermes-webhook-receiver .`
    Expected: Both commands exit with code 0
    Evidence: .sisyphus/evidence/task-7-container.txt

  Scenario: Runtime boot fails on invalid config
    Tool: Bash
    Steps: Run `MAX_PAYLOAD_BYTES=abc npm run build && MAX_PAYLOAD_BYTES=abc node dist/index.js`
    Expected: Process exits non-zero with deterministic invalid-config error
    Evidence: .sisyphus/evidence/task-7-container-error.txt
  ```

  **Commit**: NO | Message: `N/A` | Files: `src/index.ts`, `Dockerfile`, `.dockerignore`

- [x] 8. Add Hermes plugin sample folder

  **What to do**: Create `integrations/hermes-webhook-plugin/` containing `plugin.yaml`, `__init__.py`, `.env.example`, and a plugin-local `README.md`. The sample must register hook handlers via `register(ctx)`, accept `**kwargs`, and asynchronously POST event payloads to the receiver URL (`http://host.docker.internal:3000/webhooks/hermes/events` by default). Include Linux note to use host-gateway mapping. Keep it as a manual-registration sample, not a guaranteed production integration mechanism.
  **Must NOT do**: Do not rely on `ctx.inject_message()`, do not implement bidirectional messaging, and do not make plugin registration a completion-time requirement.

  **Recommended Agent Profile**:
  - Category: `unspecified-low` - Reason: mixed docs/sample-code deliverable with external contract constraints
  - Skills: `[]` - no extra skill required
  - Omitted: `["gabia-hiworks-auth-automator"]` - unrelated integration domain

  **Parallelization**: Can Parallel: YES | Wave 2 | Blocks: 10 | Blocked By: 2

  **References**:
  - External: `https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins` - plugin packaging and registration
  - External: `https://hermes-agent.nousresearch.com/docs/user-guide/features/hooks` - hook names and non-blocking guidance
  - External: `https://hermes-agent.nousresearch.com/docs/guides/build-a-hermes-plugin/` - sample plugin layout
  - Decision Log: use `plugin.yaml` with compatibility caveat for Hermes version differences

  **Acceptance Criteria** (agent-executable only):
  - [ ] `test -f integrations/hermes-webhook-plugin/plugin.yaml && test -f integrations/hermes-webhook-plugin/__init__.py && test -f integrations/hermes-webhook-plugin/README.md && test -f integrations/hermes-webhook-plugin/.env.example`
  - [ ] `python3 - <<'PY'
from pathlib import Path
p = Path('integrations/hermes-webhook-plugin/__init__.py').read_text()
assert 'register(ctx)' in p
assert '**kwargs' in p
assert 'host.docker.internal:3000/webhooks/hermes/events' in p
PY`

  **QA Scenarios**:
  ```
  Scenario: Plugin sample folder has required files and registration signature
    Tool: Bash
    Steps: Run the file existence check and Python snippet from Acceptance Criteria
    Expected: Exit code 0
    Evidence: .sisyphus/evidence/task-8-plugin.txt

  Scenario: Plugin sample does not depend on inject_message
    Tool: Bash
    Steps: Run `node -e "const fs=require('fs'); const s=fs.readFileSync('integrations/hermes-webhook-plugin/__init__.py','utf8'); if(s.includes('inject_message')) process.exit(1)"`
    Expected: Exit code 0
    Evidence: .sisyphus/evidence/task-8-plugin-error.txt
  ```

  **Commit**: NO | Message: `N/A` | Files: `integrations/hermes-webhook-plugin/**`

- [x] 9. Author OpenAPI specification

  **What to do**: Create `openapi.yaml` for `POST /webhooks/hermes/events` with explicit examples, tolerant schema notes, error responses, and a local-network/internal-use warning. Represent the request body as a JSON object with `additionalProperties: true`, while documenting known extracted fields as examples rather than strict requirements. Include exact success and failure response schemas.
  **Must NOT do**: Do not claim a fully stable Hermes event schema or introduce code generation workflows.

  **Recommended Agent Profile**:
  - Category: `writing` - Reason: documentation/spec authoring with precise contract language
  - Skills: `[]` - no extra skill required
  - Omitted: `["skill-creator"]` - no skill authoring involved

  **Parallelization**: Can Parallel: YES | Wave 2 | Blocks: 10 | Blocked By: 1, 4, 6

  **References**:
  - Pattern: `tests/webhook-contract.test.ts` - exact endpoint behavior must match tests
  - Pattern: `src/services/normalizeHermesEvent.ts` - known extracted fields for examples
  - External: `https://spec.openapis.org/oas/latest.html` - OpenAPI syntax
  - External: `https://hermes-agent.nousresearch.com/docs/user-guide/features/hooks` - example hook names for request examples

  **Acceptance Criteria** (agent-executable only):
  - [ ] `test -f openapi.yaml && npx @apidevtools/swagger-cli validate openapi.yaml`
  - [ ] `node -e "const fs=require('fs'); const s=fs.readFileSync('openapi.yaml','utf8'); if(!s.includes('/webhooks/hermes/events')||!s.includes('additionalProperties: true')||!s.includes('invalid_json')) process.exit(1)"`

  **QA Scenarios**:
  ```
  Scenario: OpenAPI validates successfully
    Tool: Bash
    Steps: Run `npx @apidevtools/swagger-cli validate openapi.yaml`
    Expected: Exit code 0
    Evidence: .sisyphus/evidence/task-9-openapi.txt

  Scenario: OpenAPI documents tolerance and exact errors
    Tool: Bash
    Steps: Run `node -e "const fs=require('fs'); const s=fs.readFileSync('openapi.yaml','utf8'); if(!s.includes('content_type_must_be_application_json')||!s.includes('payload_too_large')||!s.includes('json_object_required')) process.exit(1)"`
    Expected: Exit code 0
    Evidence: .sisyphus/evidence/task-9-openapi-error.txt
  ```

  **Commit**: NO | Message: `N/A` | Files: `openapi.yaml`

- [x] 10. Author README and AGENTS.md

  **What to do**: Finalize `README.md` and update/complete `AGENTS.md`. README must include project purpose, architecture overview, exact npm commands, test/build/typecheck commands, local run, curl smoke test, Docker build/run example, Docker-host networking notes for macOS/Windows/Linux, response code table, OpenAPI location, and Hermes plugin manual registration steps. AGENTS.md must state project layout, no-db rule, endpoint contract, TDD expectation, sink abstraction rule, and documentation parity rule.
  **Must NOT do**: Do not bury critical constraints in prose; use explicit sections and command blocks.

  **Recommended Agent Profile**:
  - Category: `writing` - Reason: documentation-heavy task with concrete required coverage
  - Skills: `[]` - no extra skill required
  - Omitted: `["find-skills"]` - no skill discovery needed

  **Parallelization**: Can Parallel: NO | Wave 2 | Blocks: F1-F4 | Blocked By: 1, 2, 5, 6, 7, 8, 9

  **References**:
  - Pattern: `openapi.yaml` - README endpoint contract and error table must match spec
  - Pattern: `integrations/hermes-webhook-plugin/README.md` - plugin registration details must be consistent
  - External: `https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins` - manual plugin registration guidance
  - Decision Log: no auth, no DB, tolerant schema, Docker-host assumptions

  **Acceptance Criteria** (agent-executable only):
  - [ ] `test -f README.md && test -f AGENTS.md`
  - [ ] `node -e "const fs=require('fs'); const s=fs.readFileSync('README.md','utf8'); for (const x of ['npm install','npm run build','npm test -- --run','docker build -t hermes-webhook-receiver .','curl -i -X POST http://127.0.0.1:3000/webhooks/hermes/events','host.docker.internal','openapi.yaml']) if(!s.includes(x)) process.exit(1)"`

  **QA Scenarios**:
  ```
  Scenario: README includes all executable commands and networking notes
    Tool: Bash
    Steps: Run the README content assertion from Acceptance Criteria
    Expected: Exit code 0
    Evidence: .sisyphus/evidence/task-10-readme.txt

  Scenario: AGENTS.md enforces project guardrails
    Tool: Bash
    Steps: Run `node -e "const fs=require('fs'); const s=fs.readFileSync('AGENTS.md','utf8'); for (const x of ['no database','TDD','EventSink','/webhooks/hermes/events']) if(!s.includes(x)) process.exit(1)"`
    Expected: Exit code 0
    Evidence: .sisyphus/evidence/task-10-readme-error.txt
  ```

  **Commit**: NO | Message: `N/A` | Files: `README.md`, `AGENTS.md`

## Final Verification Wave (MANDATORY — after ALL implementation tasks)
> 4 review agents run in PARALLEL. ALL must APPROVE. Present consolidated results to user and get explicit "okay" before completing.
> **Do NOT auto-proceed after verification. Wait for user's explicit approval before marking work complete.**
> **Never mark F1-F4 as checked before getting user's okay.** Rejection or user feedback -> fix -> re-run -> present again -> wait for okay.
- [x] F1. Plan Compliance Audit — oracle
- [x] F2. Code Quality Review — unspecified-high
- [x] F3. Real Manual QA — unspecified-high (+ playwright if UI)
- [x] F4. Scope Fidelity Check — deep

## Commit Strategy
- Because the current workspace is not a git repository, executor should first decide whether to run `git init`; this is optional and not required for functional completion.
- If git is initialized, use these atomic commits in order:
  1. `chore(init): bootstrap hono typescript webhook receiver scaffold`
  2. `test(contract): define hermes webhook receiver behavior`
  3. `feat(receiver): normalize hermes events and log via stdout sink`
  4. `feat(integration): add hermes plugin sample and container packaging`
  5. `docs(project): add openapi readme and agents guidance`

## Success Criteria
- A fresh clone/install can run the receiver locally with npm and in Docker without any database dependency.
- Posting a valid JSON object to `POST /webhooks/hermes/events` returns `202 Accepted` and emits structured redacted JSON through the stdout sink.
- Unknown payload keys do not crash processing and remain available in the internal raw envelope.
- Malformed JSON, wrong content type, non-object JSON, oversize payloads, and sink failures each return the exact documented error response.
- The Hermes plugin sample folder is present, self-documented, manually registerable, and explicitly avoids `ctx.inject_message()` dependence.
- `README.md`, `AGENTS.md`, and `openapi.yaml` are consistent with implementation and executable verification commands.
