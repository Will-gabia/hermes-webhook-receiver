import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getConfig } from '../src/config.js';

describe('Config', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('uses default values when environment variables are missing', () => {
    delete process.env.PORT;
    delete process.env.MAX_PAYLOAD_BYTES;
    
    const config = getConfig();
    expect(config.PORT).toBe(3000);
    expect(config.MAX_PAYLOAD_BYTES).toBe(262144);
  });

  it('respects environment variables for PORT and MAX_PAYLOAD_BYTES', () => {
    process.env.PORT = '4000';
    process.env.MAX_PAYLOAD_BYTES = '500000';
    
    const config = getConfig();
    expect(config.PORT).toBe(4000);
    expect(config.MAX_PAYLOAD_BYTES).toBe(500000);
  });

  it('returns -1 for invalid PORT', () => {
    process.env.PORT = 'abc';
    const config = getConfig();
    expect(config.PORT).toBe(-1);
  });

  it('returns -1 for non-positive PORT', () => {
    process.env.PORT = '0';
    const config = getConfig();
    expect(config.PORT).toBe(-1);
  });

  it('returns -1 for invalid MAX_PAYLOAD_BYTES', () => {
    process.env.MAX_PAYLOAD_BYTES = 'abc';
    const config = getConfig();
    expect(config.MAX_PAYLOAD_BYTES).toBe(-1);
  });

  it('returns -1 for non-positive MAX_PAYLOAD_BYTES', () => {
    process.env.MAX_PAYLOAD_BYTES = '-100';
    const config = getConfig();
    expect(config.MAX_PAYLOAD_BYTES).toBe(-1);
  });
});
