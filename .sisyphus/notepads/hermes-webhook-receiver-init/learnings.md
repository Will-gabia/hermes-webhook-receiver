## 2026-04-14T01:32:27Z Task: initialization
- Empty greenfield workspace.
- Plan requires Hono + TypeScript, TDD, JSON stdout sink, no database.
- Hermes payload contract should be tolerant; preserve raw payload internally.
## Bootstrap (Task 1)
- Scaffolding a Hono TypeScript project on Node 20 with ESM.
- Using '@hono/node-server' for Node runtime.
- Separated 'src/app.ts' (logic) from 'src/index.ts' (entrypoint) for better testability.
## Task 2: Config and Guardrails
- Implemented deterministic config parsing for PORT and MAX_PAYLOAD_BYTES.
- Established project guardrails in AGENTS.md.
- Config parser uses -1 as a deterministic error indicator for invalid env values.
## Task 2 (Acceptance Fix)
- Corrected literal strings in AGENTS.md for compliance with verification contract.
- Strings 'no database' and 'POST /webhooks/hermes/events' must be exactly preserved for automated audit checks.
## Task 3: Webhook Contract Tests
- Defined TDD-first contract tests for 'POST /webhooks/hermes/events'.
- Tests cover: valid acceptance (202), malformed JSON (400), wrong content type (415), non-object JSON (422), oversize payload (413), and sink failure (500).
- Verified tests fail with 404 as the endpoint is not yet implemented.
- Included 'unknownField' in valid payload test to ensure tolerance.
## Task 3: Webhook Contract Tests (Corrected)
- Removed the synthetic 'X-Trigger-Sink-Failure' header from the sink failure test.
- Implemented a test seam using Vitest mocking ('vi.mock') of the future 'StdoutEventSink' dependency to simulate failure.
- This approach preserves the planned API contract without introducing undocumented request headers.
- Verified that all contract tests currently fail with 404, confirming they are ready for the route implementation phase.
- **TS ESM Imports**: Due to `NodeNext` module resolution, relative imports must include the `.js` extension even in TypeScript files. This is a requirement for pure ESM compatibility.

## 2026-04-14T10:55:00Z Task 5: Sink Abstraction and Stdout Sink
- Implemented EventSink interface and StdoutEventSink.
- StdoutEventSink serializes HermesEnvelope to JSON and writes to process.stdout.
- Recursive redaction implemented for: authorization, token, apiKey, password, secret (case-insensitive).
- Sink failure throws a deterministic 'sink_failure' error.
- Verified with unit tests covering success, redaction, and failure paths.
## 2026-04-14T10:58:00Z Task 6: Webhook Route and HTTP Error Handling
- Added a dedicated `src/routes/hermesWebhook.ts` module so `src/app.ts` stays route-first and thin.
- The route enforces `Content-Type: application/json`, checks payload size with `getConfig().MAX_PAYLOAD_BYTES`, distinguishes malformed JSON from valid non-object JSON, normalizes via `normalizeHermesEvent`, and maps sink write failures to `500 {"error":"sink_failure"}`.
- Exporting `createApp()` from `src/app.ts` provides a clean test seam for injected sink stubs without changing the public webhook contract.
## Task 7: Entrypoints and Containerization
- Finalized `src/index.ts` to use `getConfig()` and fail deterministically on invalid environment variables.
- Added a multi-stage `Dockerfile` targeting `node:20-slim` for a minimal production image.
- Separated build artifacts via `.dockerignore` to keep image size small and exclude sensitive or unnecessary files like `.sisyphus` or `tests`.
- Verified that `dist/index.js` correctly exits with code 1 when `PORT` or `MAX_PAYLOAD_BYTES` are non-numeric.
## 2026-04-14T11:20:00Z Task 8: Hermes Plugin Sample
- Added `integrations/hermes-webhook-plugin/` as a standalone manual-registration sample rather than coupling plugin behavior into the receiver runtime.
- The sample uses `register(ctx)` and hook handlers with `**kwargs`, then forwards best-effort JSON payloads on daemon threads so hook execution does not wait on the webhook POST.
- Default plugin target is `http://host.docker.internal:3000/webhooks/hermes/events`, with a plugin-local `.env.example` for URL and timeout overrides.
- Verified the task-8 file checks, required Python snippet, no-`inject_message` rule, and Python compilation all pass.
## 2026-04-14T11:28:00Z Task 8 Cleanup: Python Artifacts
- Removed generated Python bytecode from `integrations/hermes-webhook-plugin/` and deleted the empty `__pycache__/` directory so the manual sample folder stays source-only.
- Added a plugin-local `.gitignore` that ignores `__pycache__/` and `*.pyc` without widening scope to unrelated project areas.
43: ## Task 9: OpenAPI Specification
44: - Authored OpenAPI 3.1.0 spec for `POST /webhooks/hermes/events`.
45: - Request schema uses `additionalProperties: true` to remain honest about Hermes payload uncertainty.
46: - Included exact response bodies for all documented error codes (400, 413, 415, 422, 500).
47: - Documented local-network/internal-use warning for the unauthenticated v1 endpoint.
48: ## Task 10: README and AGENTS.md
49: - Authored final README.md with project purpose, architecture, and exact setup/run commands.
50: - Included Docker-host networking guidance (host.docker.internal) for cross-platform container communication.
51: - Updated AGENTS.md to enforce project guardrails: no-db rule, TDD expectation, and EventSink interface discipline.
52: - Ensured documentation parity across README, AGENTS.md, and openapi.yaml.
## Bug Fix: Strict JSON Content-Type

- Fixed a bug where  was accepted and returned 202 instead of 415.
- Modified  in  to use exact matching for  or prefix matching for  parameters.
- Added regression tests in  for  (rejected) and  (accepted).

## Bug Fix: Strict JSON Content-Type

- Fixed a bug where `application/jsonp` was accepted and returned 202 instead of 415.
- Modified `isJsonContentType` in `src/routes/hermesWebhook.ts` to use exact matching for `application/json` or prefix matching for `application/json;` parameters.
- Added regression tests in `tests/webhook-contract.test.ts` for `application/jsonp` (rejected) and `application/json; charset=utf-8` (accepted).
