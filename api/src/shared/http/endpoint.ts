import type { BunRequest, Server } from "bun";
import { clientKey } from "./client-key.ts";
import { Conflict, Forbidden, NotFound, StorageFull, TooManyRequests, Unauthorized, ValidationFailed } from "./errors.ts";

export interface Call {
  request: BunRequest<any>;
  params: Record<string, string>;
  query: URLSearchParams;
  /** The signed-in user. Endpoints wrapped in `open()` get 0 when nobody is signed in. */
  viewerId: number;
  /** Tells visitors apart for limits, see `clientKey`. */
  clientKey: string;
  /** Parsed JSON object, or a 422 when the body is something else. */
  json: () => Promise<Record<string, unknown>>;
}
export type Endpoint = (call: Call) => unknown;
type Method = "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE";
/** Routes of one context: "GET /api/posts/:id" mapped to its endpoint. Sign-in is required by default. */
export type Routes = Partial<Record<`${Method} /${string}`, Endpoint>>;

/** Marks an endpoint that also works without signing in. */
export const open = (endpoint: Endpoint): Endpoint => Object.assign((call: Call) => endpoint(call), { isOpen: true });

/** Longest silence on a connection that Bun allows is 255 seconds. */
const PATIENT_SECONDS = 240;
/**
 * Marks an endpoint that sends or receives files. A player stops reading for as long as it has enough, and a phone may
 * lose its signal for a while; with the usual limit, both would be cut off halfway.
 */
export const patient = (endpoint: Endpoint): Endpoint => Object.assign((call: Call) => endpoint(call), { isPatient: true });

/** Lets an endpoint pick a status code and headers. A `Response` can be returned directly as well. */
export class Reply {
  constructor(readonly status: number, readonly body: unknown, readonly headers: Record<string, string> = {}) {}
}

/** Numeric id from the path; anything else is simply not found. */
export const idParam = (params: Record<string, string>, name = "id"): number => {
  const id = Number(params[name]);
  if (!Number.isSafeInteger(id) || id <= 0) throw new NotFound();
  return id;
};

/** Answers depend on who asks, so neither a proxy nor a shared computer may keep them. */
export const answerJson = (body: unknown, init: { status?: number; headers?: Record<string, string> } = {}): Response =>
  Response.json(body, { ...init, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...init.headers } });

const toResponse = (error: unknown): Response => {
  if (error instanceof NotFound) return answerJson({ error: "not_found" }, { status: 404 });
  if (error instanceof Unauthorized) return answerJson({ error: "unauthorized" }, { status: 401 });
  if (error instanceof Forbidden) return answerJson({ error: "forbidden" }, { status: 403 });
  if (error instanceof ValidationFailed) return answerJson({ error: "invalid", fields: error.fields }, { status: 422 });
  if (error instanceof Conflict) return answerJson(error.body, { status: 409 });
  if (error instanceof StorageFull) return answerJson({ error: "storage_full" }, { status: 413 });
  if (error instanceof TooManyRequests) {
    return answerJson({ error: "too_many_requests" }, { status: 429, headers: { "Retry-After": String(error.retryAfterSeconds) } });
  }
  console.error(error);
  return answerJson({ error: "internal" }, { status: 500 });
};

const readJson = async (request: Request): Promise<Record<string, unknown>> => {
  const body = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new ValidationFailed({ body: "invalid" });
  return body as Record<string, unknown>;
};

/** Browsers always send Origin on cross-site writes and for sockets, so a mismatch means another site is calling. */
export const isForeign = (request: Request): boolean => {
  const origin = request.headers.get("Origin");
  if (!origin) return false;
  const host = request.headers.get("X-Forwarded-Host") ?? request.headers.get("Host");
  return !URL.canParse(origin) || new URL(origin).host !== host;
};

/** The nearest proxy appends the address it saw, so only the last entry can be trusted. */
const forwardedIp = (request: Request): string | undefined =>
  request.headers.get("X-Forwarded-For")?.split(",").at(-1)?.trim() || undefined;

/** Turns context routes into the route table of Bun.serve, with sign-in and error handling applied once. */
export const toBunRoutes = (contexts: Routes[], viewerOf: (request: Request) => number | null, trustProxy = false) => {
  type Handler = (request: BunRequest<any>, server: Server<any>) => Promise<Response>;
  const table: Record<string, Partial<Record<string, Handler>>> = {};

  for (const [name, endpoint] of contexts.flatMap((routes) => Object.entries(routes)) as [string, Endpoint][]) {
    const [method, path] = name.split(" ");
    table[path] ??= {};
    if (table[path][method]) throw new Error(`Duplicate route: ${name}`);
    table[path][method] = async (request, server) => {
      try {
        if (request.method !== "GET" && request.method !== "HEAD" && isForeign(request)) throw new Forbidden();
        const viewerId = viewerOf(request) ?? 0;
        if (!viewerId && !("isOpen" in endpoint)) throw new Unauthorized();
        // Only for people who are signed in: held connections cost memory.
        if ("isPatient" in endpoint) server.timeout(request, PATIENT_SECONDS);
        const result = await endpoint({
          request, viewerId,
          params: request.params ?? {},
          query: new URL(request.url).searchParams,
          clientKey: clientKey((trustProxy && forwardedIp(request)) || server.requestIP(request)?.address || "unknown"),
          json: () => readJson(request),
        });
        if (result instanceof Response) return result;
        if (result instanceof Reply) return answerJson(result.body ?? null, { status: result.status, headers: result.headers });
        return answerJson(result ?? null);
      } catch (error) {
        return toResponse(error);
      }
    };
  }
  return table;
};
