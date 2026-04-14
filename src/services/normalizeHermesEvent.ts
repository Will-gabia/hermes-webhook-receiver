import { HermesEnvelope, HermesEvent } from '../types/hermesEvent.js';

export function normalizeHermesEvent(
  payload: HermesEvent,
  requestId: string
): HermesEnvelope {
  const receivedAt = new Date().toISOString();
  
  const eventType = (typeof payload.eventType === 'string' && payload.eventType) 
    || 'unknown';
    
  const normalized = {
    eventType,
    sessionId: typeof payload.sessionId === 'string' ? payload.sessionId : undefined,
    taskId: typeof payload.taskId === 'string' ? payload.taskId : undefined,
    toolName: typeof payload.toolName === 'string' ? payload.toolName : undefined,
    timestamp: typeof payload.timestamp === 'string' ? payload.timestamp : undefined,
  };

  const correlationId = normalized.sessionId || normalized.taskId || requestId;

  return {
    receivedAt,
    source: 'hermes',
    eventType,
    correlationId,
    rawPayload: payload,
    normalized,
  };
}
