# Hermes webhook plugin sample

This folder is a **manual-registration sample** for forwarding Hermes hook events to the local receiver at `POST /webhooks/hermes/events`. It is intentionally separate from the receiver runtime and should be treated as a starting point, not a guaranteed production integration for every Hermes version.

## What this sample does

- uses `plugin.yaml` plus `register(ctx)` as the current planning assumption
- accepts hook arguments with `**kwargs` so the handlers stay future-proof across Hermes changes
- sends webhook payloads on a background thread so hook handling does not block on network I/O
- defaults to `http://host.docker.internal:3000/webhooks/hermes/events`

## Files

- `plugin.yaml` - sample plugin metadata
- `__init__.py` - sample hook registration and webhook forwarding logic
- `.env.example` - plugin-local environment variables

## Configuration

Copy the environment values into however your Hermes installation loads plugin configuration:

```env
HERMES_WEBHOOK_URL=http://host.docker.internal:3000/webhooks/hermes/events
HERMES_WEBHOOK_TIMEOUT_SECONDS=2.0
```

## Manual registration notes

Hermes plugin packaging and registration details are not perfectly stable across versions. This sample follows the current project assumption of `plugin.yaml` plus a Python `register(ctx)` entrypoint, but you should verify the exact registration steps against your local Hermes documentation before relying on it.

The sample is intentionally one-way only:

- it forwards hook events out to the receiver
- it does **not** use `ctx.inject_message()`
- it does **not** implement bidirectional messaging or gateway-session injection

## Docker host networking

The default webhook URL targets a receiver running on the Docker host:

- macOS / Windows Docker Desktop: `host.docker.internal` usually works as-is
- Linux engines often need an explicit host-gateway mapping, for example:

```bash
docker run --add-host=host.docker.internal:host-gateway ...
```

If your environment uses a different host alias or bridge address, set `HERMES_WEBHOOK_URL` accordingly.

## Payload shape

The receiver accepts tolerant JSON objects and preserves the raw payload internally. This sample sends a best-effort object with these top-level fields when available:

- `eventType`
- `timestamp`
- `sessionId`
- `taskId`
- `toolName`
- `payload` (serialized `**kwargs`)

## Example positioning

Use this sample when you want a simple local/internal bridge from Hermes hook callbacks to the webhook receiver. If your Hermes version expects different metadata keys or registration helpers, adapt `plugin.yaml` and `register(ctx)` to match that runtime rather than changing the receiver.
