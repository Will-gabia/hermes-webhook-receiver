import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { StdoutEventSink } from '../src/sinks/StdoutEventSink.js';
import { HermesEnvelope } from '../src/types/hermesEvent.js';

describe('StdoutEventSink', () => {
  let sink: StdoutEventSink;
  let stdoutWriteSpy: any;

  beforeEach(() => {
    sink = new StdoutEventSink();
    stdoutWriteSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const validEnvelope: HermesEnvelope = {
    receivedAt: '2026-04-14T12:00:00Z',
    source: 'hermes',
    eventType: 'post_tool_call',
    correlationId: 'ses_123',
    rawPayload: {
      eventType: 'post_tool_call',
      sessionId: 'ses_123'
    },
    normalized: {
      eventType: 'post_tool_call',
      sessionId: 'ses_123'
    }
  };

  it('serializes envelope to stdout as JSON', async () => {
    await sink.write(validEnvelope);

    expect(stdoutWriteSpy).toHaveBeenCalledTimes(1);
    const output = stdoutWriteSpy.mock.calls[0][0];
    const parsed = JSON.parse(output.trim());
    expect(parsed).toEqual(validEnvelope);
  });

  it('redacts sensitive keys recursively (case-insensitive)', async () => {
    const sensitiveEnvelope: HermesEnvelope = {
      ...validEnvelope,
      rawPayload: {
        ...validEnvelope.rawPayload,
        authorization: 'Bearer secret-token',
        APIKEY: 'some-key',
        nested: {
          password: 'my-password',
          safeField: 'safe'
        },
        tokens: ['token1', 'token2']
      }
    };

    await sink.write(sensitiveEnvelope);

    const output = stdoutWriteSpy.mock.calls[0][0];
    const parsed = JSON.parse(output.trim());

    expect(parsed.rawPayload.authorization).toBe('[REDACTED]');
    expect(parsed.rawPayload.APIKEY).toBe('[REDACTED]');
    expect(parsed.rawPayload.nested.password).toBe('[REDACTED]');
    expect(parsed.rawPayload.nested.safeField).toBe('safe');
    expect(parsed.rawPayload.tokens).toEqual(['token1', 'token2']);
  });

  it('throws sink_failure when writing fails', async () => {
    stdoutWriteSpy.mockImplementation(() => {
      throw new Error('OS error');
    });

    await expect(sink.write(validEnvelope)).rejects.toThrow('sink_failure');
  });

  it('handles arrays in payload correctly during redaction', async () => {
    const envelopeWithArray: HermesEnvelope = {
      ...validEnvelope,
      rawPayload: {
        ...validEnvelope.rawPayload,
        secrets: [
          { token: 't1' },
          { apiKey: 't2' }
        ]
      }
    };

    await sink.write(envelopeWithArray);

    const output = stdoutWriteSpy.mock.calls[0][0];
    const parsed = JSON.parse(output.trim());

    expect(parsed.rawPayload.secrets[0].token).toBe('[REDACTED]');
    expect(parsed.rawPayload.secrets[1].apiKey).toBe('[REDACTED]');
  });
});
