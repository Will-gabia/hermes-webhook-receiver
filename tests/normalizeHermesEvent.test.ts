import { describe, it, expect } from 'vitest';
import { normalizeHermesEvent } from '../src/services/normalizeHermesEvent';
import { HermesEvent } from '../src/types/hermesEvent';

describe('normalizeHermesEvent', () => {
  const requestId = 'req_999';

  it('normalizes a full Hermes event correctly', () => {
    const payload: HermesEvent = {
      eventType: 'post_tool_call',
      sessionId: 'ses_123',
      taskId: 'task_456',
      toolName: 'search',
      timestamp: '2026-04-14T12:00:00Z',
      payload: { ok: true },
      unknownField: 'kept'
    };

    const result = normalizeHermesEvent(payload, requestId);

    expect(result.source).toBe('hermes');
    expect(result.eventType).toBe('post_tool_call');
    expect(result.correlationId).toBe('ses_123'); 
    expect(result.receivedAt).toBeDefined();
    expect(new Date(result.receivedAt).getTime()).not.toBeNaN();
    expect(result.rawPayload).toEqual(payload);
    expect(result.normalized).toEqual({
      eventType: 'post_tool_call',
      sessionId: 'ses_123',
      taskId: 'task_456',
      toolName: 'search',
      timestamp: '2026-04-14T12:00:00Z'
    });
  });

  it('defaults eventType to unknown', () => {
    const payload: HermesEvent = {
      sessionId: 'ses_123'
    };
    const result = normalizeHermesEvent(payload, requestId);
    expect(result.eventType).toBe('unknown');
    expect(result.normalized.eventType).toBe('unknown');
  });

  it('falls back correlationId to taskId if sessionId is missing', () => {
    const payload: HermesEvent = {
      taskId: 'task_456'
    };
    const result = normalizeHermesEvent(payload, requestId);
    expect(result.correlationId).toBe('task_456');
  });

  it('falls back correlationId to requestId if session and task IDs are missing', () => {
    const payload: HermesEvent = {};
    const result = normalizeHermesEvent(payload, requestId);
    expect(result.correlationId).toBe(requestId);
  });

  it('preserves unknown fields in rawPayload but not in normalized', () => {
    const payload: HermesEvent = {
      eventType: 'test',
      secret_key: 'confidential',
      nested: { data: 1 }
    };
    const result = normalizeHermesEvent(payload, requestId);
    expect(result.rawPayload).toEqual(payload);
    expect(result.normalized).not.toHaveProperty('secret_key');
    expect(result.normalized).not.toHaveProperty('nested');
  });

  it('handles non-string known fields by ignoring them in normalized', () => {
    const payload: any = {
      eventType: 123,
      sessionId: { id: 'ses' },
      taskId: null
    };
    const result = normalizeHermesEvent(payload, requestId);
    expect(result.eventType).toBe('unknown');
    expect(result.normalized.sessionId).toBeUndefined();
    expect(result.normalized.taskId).toBeUndefined();
    expect(result.correlationId).toBe(requestId);
  });
});
