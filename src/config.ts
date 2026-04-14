export interface Config {
  PORT: number;
  MAX_PAYLOAD_BYTES: number;
}

const DEFAULT_PORT = 3000;
const DEFAULT_MAX_PAYLOAD_BYTES = 262144;

export function getConfig(): Config {
  const rawPort = process.env.PORT;
  const rawMaxPayload = process.env.MAX_PAYLOAD_BYTES;

  let port = DEFAULT_PORT;
  if (rawPort !== undefined) {
    const parsed = parseInt(rawPort, 10);
    port = (isNaN(parsed) || parsed <= 0) ? -1 : parsed;
  }

  let maxPayload = DEFAULT_MAX_PAYLOAD_BYTES;
  if (rawMaxPayload !== undefined) {
    const parsed = parseInt(rawMaxPayload, 10);
    maxPayload = (isNaN(parsed) || parsed <= 0) ? -1 : parsed;
  }

  return {
    PORT: port,
    MAX_PAYLOAD_BYTES: maxPayload,
  };
}

export const config = getConfig();
