# Project Guardrails & Conventions

## Architecture
- **No Database**: This project uses no database. All events are logged to stdout as structured JSON lines.
- **Route-first Hono**: App structure favors Hono routes with thin handlers.
- **Sink Abstraction**: All event output must go through the `EventSink` interface. The primary implementation is `StdoutEventSink`.
- **TDD Expectation**: All implementation work should be driven by tests using Vitest and `app.request()` for integration testing.

## Endpoint Contract
- **Method**: `POST`
- **Path**: `POST /webhooks/hermes/events`
- **Content-Type**: `application/json`
- **Payload**: Tolerant JSON object (raw payload preserved in internal envelope).
- **Responses**: Returns `202 Accepted` for valid JSON objects. Other responses include `400` (invalid JSON), `413` (too large), `415` (wrong content type), `422` (not an object), and `500` (sink failure).

## Conventions
- **ESM**: Use ECMAScript Modules throughout (`type: module`).
- **Node 20**: Target Node 20 LTS runtime.
- **Config**: Use `src/config.ts` for all environment-based configuration. Port and payload limit should be configurable.
- **Normalization**: Inbound Hermes events are normalized via `src/services/normalizeHermesEvent.ts` to extract best-effort fields while keeping original data.
- **Documentation Parity**: Keep `README.md`, `openapi.yaml`, and sample plugin documentation in sync with current implementation behavior.
