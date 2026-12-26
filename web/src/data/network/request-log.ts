import type { Interceptor } from "compose-typescript/network";
import { Log } from "compose-typescript/log";

/** Slower than this is worth a line, because somebody was waiting. */
const SLOW_MS = 3000;

/** One line for every request that failed or took long. The address goes without its query, which can hold what people search for. */
export const logRequests: Interceptor = async (request, next) => {
  const started = performance.now();
  const name = `${request.method} ${new URL(request.url, location.origin).pathname}`;
  try {
    const answer = await next(request);
    const millis = Math.round(performance.now() - started);
    if (answer.status >= 500) Log.e("Api", name, answer.status);
    else if (millis > SLOW_MS) Log.w("Api", `slow: ${name}`, millis);
    else Log.d("Api", name, answer.status, millis);
    return answer;
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "AbortError")) Log.w("Api", `no answer: ${name}`, error);
    throw error;
  }
};
