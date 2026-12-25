export interface PushRequest {
  endpoint: string;
  headers: Record<string, string>;
  body: Buffer;
}
/** Hands one encrypted message to a push service and returns its status. Tests replace it, so nothing leaves the machine. */
export type PushTransport = (request: PushRequest) => Promise<number>;

const TIMEOUT_MS = 10_000;

export const sendToPushService: PushTransport = async ({ endpoint, headers, body }) => {
  const response = await fetch(endpoint, {
    method: "POST", headers, body: new Uint8Array(body),
    // An allowed host must not be able to send the server somewhere else.
    redirect: "manual",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  await response.body?.cancel();
  return response.status;
};
