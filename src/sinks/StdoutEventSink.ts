import { EventSink } from './EventSink.js';
import { HermesEnvelope } from '../types/hermesEvent.js';

export class StdoutEventSink implements EventSink {
  private readonly sensitiveKeys = [
    'authorization',
    'token',
    'apiKey',
    'password',
    'secret'
  ];

  async write(envelope: HermesEnvelope): Promise<void> {
    try {
      const redactedEnvelope = this.redactRecursive(envelope);
      const logLine = JSON.stringify(redactedEnvelope);
      process.stdout.write(`${logLine}\n`);
    } catch (error) {
      throw new Error('sink_failure');
    }
  }

  private redactRecursive(obj: any): any {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => this.redactRecursive(item));
    }

    const redactedObj: any = {};
    for (const key of Object.keys(obj)) {
      const isSensitive = this.sensitiveKeys.some(
        (sensitiveKey) => sensitiveKey.toLowerCase() === key.toLowerCase()
      );

      if (isSensitive) {
        redactedObj[key] = '[REDACTED]';
      } else {
        redactedObj[key] = this.redactRecursive(obj[key]);
      }
    }

    return redactedObj;
  }
}
