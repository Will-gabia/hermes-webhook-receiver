import { describe, it, expect, vi } from 'vitest';
import { app, createApp } from '../src/app';

describe('POST /webhooks/hermes/events - Webhook Contract', () => {
  const endpoint = '/webhooks/hermes/events';

  it('accepts valid object payload (202 Accepted) and writes to sink', async () => {
    const sink = {
      write: vi.fn().mockResolvedValue(undefined),
    };
    const testApp = createApp({ sink });

    const payload = {
      eventType: 'post_tool_call',
      sessionId: 'ses_123',
      taskId: 'task_456',
      toolName: 'search',
      timestamp: '2026-04-14T12:00:00Z',
      payload: { ok: true },
      unknownField: 'kept'
    };

    const res = await testApp.request(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    expect(res.status).toBe(202);
    const body = await res.json();
    expect(body).toEqual({
      accepted: true,
      eventType: 'post_tool_call',
      correlationId: 'ses_123',
    });

    expect(sink.write).toHaveBeenCalledTimes(1);
    const writtenEvent = sink.write.mock.calls[0][0];
    expect(writtenEvent).toMatchObject({
      eventType: 'post_tool_call',
      correlationId: 'ses_123',
      rawPayload: payload,
    });
  });

  it('rejects malformed JSON (400 Bad Request)', async () => {
    const res = await app.request(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: '{"invalid": json',
    });

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toEqual({ error: 'invalid_json' });
  });

  it('rejects wrong content type (415 Unsupported Media Type)', async () => {
    const res = await app.request(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
      },
      body: JSON.stringify({ eventType: 'test' }),
    });

    expect(res.status).toBe(415);
    const body = await res.json();
    expect(body).toEqual({ error: 'content_type_must_be_application_json' });
  });

  it('rejects application/jsonp (415 Unsupported Media Type)', async () => {
    const res = await app.request(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/jsonp',
      },
      body: JSON.stringify({ eventType: 'test' }),
    });

    expect(res.status).toBe(415);
    const body = await res.json();
    expect(body).toEqual({ error: 'content_type_must_be_application_json' });
  });

  it('accepts application/json with charset (202 Accepted)', async () => {
    const res = await app.request(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify({ eventType: 'test' }),
    });

    expect(res.status).toBe(202);
  });

  it('rejects non-object JSON (422 Unprocessable Entity)', async () => {
    const res = await app.request(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['not', 'an', 'object']),
    });

    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body).toEqual({ error: 'json_object_required' });
  });

  it('rejects oversize payload (413 Payload Too Large)', async () => {
    const largeString = 'a'.repeat(300 * 1024);
    const res = await app.request(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ large: largeString }),
    });

    expect(res.status).toBe(413);
    const body = await res.json();
    expect(body).toEqual({ error: 'payload_too_large' });
  });

  it('maps sink failure (500 Internal Server Error)', async () => {
    const failingApp = createApp({
      sink: {
        async write() {
          throw new Error('Simulated sink failure');
        },
      },
    });

    const res = await failingApp.request(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ eventType: 'test' }),
    });

    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body).toEqual({ error: 'sink_failure' });
  });
});
