export interface HermesEvent {
  eventType?: string;
  sessionId?: string;
  taskId?: string;
  toolName?: string;
  timestamp?: string;
  [key: string]: any;
}

export interface HermesNormalizationResult {
  eventType: string;
  sessionId?: string;
  taskId?: string;
  toolName?: string;
  timestamp?: string;
}

export interface HermesEnvelope {
  receivedAt: string;
  source: 'hermes';
  eventType: string;
  correlationId: string;
  rawPayload: HermesEvent;
  normalized: HermesNormalizationResult;
}
