import { HermesEnvelope } from '../types/hermesEvent.js';

export interface EventSink {
  write(envelope: HermesEnvelope): Promise<void>;
}
