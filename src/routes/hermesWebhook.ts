import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { getConfig, type Config } from '../config.js';
import { StdoutEventSink } from '../sinks/StdoutEventSink.js';
import type { EventSink } from '../sinks/EventSink.js';
import { normalizeHermesEvent } from '../services/normalizeHermesEvent.js';
import type { HermesEvent } from '../types/hermesEvent.js';

interface HermesWebhookRouteOptions {
  sink?: EventSink;
  config?: Config;
}

const jsonHeaders = {
  'Content-Type': 'application/json',
};

function isJsonContentType(contentType: string | undefined): boolean {
  if (!contentType) return false;
  const lower = contentType.toLowerCase();
  return lower === 'application/json' || lower.startsWith('application/json;');
}

const hermesEventSchema = z.record(z.string(), z.unknown());

function isJsonObject(value: unknown): value is HermesEvent {
  const result = hermesEventSchema.safeParse(value);
  return result.success && value !== null && !Array.isArray(value);
}

export function createHermesWebhookRoute(options: HermesWebhookRouteOptions = {}): Hono {
  const route = new Hono();
  const sink = options.sink ?? new StdoutEventSink();
  const config = options.config ?? getConfig();

  route.post('/webhooks/hermes/events', async (c) => {
    const contentType = c.req.header('content-type');
    if (!isJsonContentType(contentType)) {
      return c.json({ error: 'content_type_must_be_application_json' }, 415, jsonHeaders);
    }

    const rawBody = await c.req.text();
    const bodySize = Buffer.byteLength(rawBody, 'utf8');
    if (bodySize > config.MAX_PAYLOAD_BYTES) {
      return c.json({ error: 'payload_too_large' }, 413, jsonHeaders);
    }

    let parsedBody: unknown;
    try {
      parsedBody = rawBody.length === 0 ? JSON.parse(rawBody) : JSON.parse(rawBody);
    } catch {
      return c.json({ error: 'invalid_json' }, 400, jsonHeaders);
    }

    if (!isJsonObject(parsedBody)) {
      return c.json({ error: 'json_object_required' }, 422, jsonHeaders);
    }

    const requestId = c.req.header('x-request-id') ?? randomUUID();
    const envelope = normalizeHermesEvent(parsedBody, requestId);

    try {
      await sink.write(envelope);
    } catch {
      return c.json({ error: 'sink_failure' }, 500, jsonHeaders);
    }

    return c.json(
      {
        accepted: true,
        eventType: envelope.eventType,
        correlationId: envelope.correlationId,
      },
      202,
      jsonHeaders,
    );
  });

  route.onError((error, c) => {
    if (error instanceof HTTPException) {
      return error.getResponse();
    }

    return c.json({ error: 'sink_failure' }, 500, jsonHeaders);
  });

  return route;
}

export type { HermesWebhookRouteOptions };
