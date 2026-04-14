# Hermes Webhook Receiver

A focused, minimal Hono + TypeScript webhook receiver for events originating from Hermes agents. It accepts incoming payloads, normalizes them into a best-effort envelope, and logs structured JSON to stdout through an interface-backed sink.

## Architecture Overview

- **Route-first Hono**: App structure favors Hono routes with thin handlers.
- **No Database**: This project uses no database. All events are logged to stdout as structured JSON.
- **Sink Abstraction**: All event output goes through the `EventSink` interface, allowing for future database-backed implementations.
- **Tolerant Normalization**: Accepts any valid JSON object and extracts known Hermes fields (`eventType`, `sessionId`, `taskId`, etc.) while preserving the raw payload.

## Getting Started

### Prerequisites

- Node.js 20 LTS or later
- npm

### Installation

```bash
npm install
```

### Local Development

Run the server in watch mode:

```bash
npm run dev
```

### Build and Run

```bash
npm run build
npm start
```

### Testing and Typechecking

```bash
# Run all tests with Vitest
npm test -- --run

# Run typecheck
npm run typecheck
```

## Configuration

Environment variables can be set before starting the server (see `.env.example`):

- `PORT`: Server port (default: `3000`)
- `MAX_PAYLOAD_BYTES`: Maximum allowed payload size in bytes (default: `262144` or 256 KiB)

Note: The current implementation requires environment variables to be set in the shell; it does not automatically load `.env` files.

## Endpoint Contract

### `POST /webhooks/hermes/events`

Accepts a JSON object payload from a Hermes hook.

- **Content-Type**: `application/json`
- **Success Response**: `202 Accepted`
- **Security**: v1 contains no authentication. Intended for local-network or internal-use only.

#### Response Codes

| Code | Error String | Description |
|------|--------------|-------------|
| 202 | N/A | Accepted and logged |
| 400 | `invalid_json` | Malformed JSON body |
| 413 | `payload_too_large` | Payload exceeds `MAX_PAYLOAD_BYTES` |
| 415 | `content_type_must_be_application_json` | Missing or incorrect Content-Type |
| 422 | `json_object_required` | Body is not a JSON object (e.g., array or null) |
| 500 | `sink_failure` | Internal error writing to the log sink |

#### Curl Smoke Test

```bash
curl -i -X POST http://127.0.0.1:3000/webhooks/hermes/events \
  -H 'Content-Type: application/json' \
  --data '{"eventType":"post_tool_call","sessionId":"ses_123","toolName":"search","timestamp":"2026-04-14T12:00:00Z","payload":{"ok":true},"unknownField":"kept"}'
```

## Docker

### Build and Run

```bash
# Build the image
docker build -t hermes-webhook-receiver .

# Run the container
docker run -p 3000:3000 hermes-webhook-receiver
```

### Networking Notes

When running Hermes in a container and the receiver on the host:

- **macOS / Windows (Docker Desktop)**: Use `http://host.docker.internal:3000/webhooks/hermes/events`
- **Linux**: Use `http://host.docker.internal:3000/webhooks/hermes/events` and run your Hermes container with `--add-host=host.docker.internal:host-gateway`.

## OpenAPI Specification

The full API contract is documented in [openapi.yaml](./openapi.yaml).

## Hermes Plugin Manual Registration

A sample Hermes plugin for forwarding events is located in `integrations/hermes-webhook-plugin/`.

1. Copy the plugin folder to your Hermes plugins directory.
2. Ensure the environment variables in the plugin's `.env.example` are configured for your environment.
3. Verify your Hermes version supports `plugin.yaml` and `register(ctx)` registration styles.
4. Restart Hermes or manually register the plugin as per your local Hermes documentation.

Note: This sample uses a non-blocking background thread for forwarding events to avoid slowing down the agent's hook execution. In Gateway-mode production, the receiver should be scaled horizontally; it does not rely on `ctx.inject_message()` for delivery success.
