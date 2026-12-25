import { FILE_TYPES } from "./content/file-types.ts";
import { safeFileName } from "./file-names.ts";
import { isSameFile, matchesTag, parseRange } from "./ranges.ts";
import type { StoredFile } from "./storage.ts";

/** Applies when someone opens a file as a page of its own: it may show itself, but run nothing and load nothing. */
const CONTENT_SECURITY_POLICY =
  "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; sandbox";

/** Everything beyond plain ASCII is spelled out in the second form, which all current browsers prefer. */
const attachment = (name: string): string => {
  const ascii = name.replace(/[^\x20-\x7e]|["\\%]/g, "_");
  const encoded = encodeURIComponent(name).replace(/['()*!]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
};

/** Answers GET and HEAD for a stored file, whole or in part. */
export const serveFile = (request: Request, { path, type, size, modifiedAt }: StoredFile, originalName: string | null): Response => {
  const { kind, mimeType } = FILE_TYPES[type];
  const etag = `"${path.slice(path.lastIndexOf("/") + 1)}-${size}"`;
  const lastModified = modifiedAt.toUTCString();
  const headers: Record<string, string> = {
    "Content-Type": mimeType,
    // Only pictures, sound, and video are shown in the browser. Documents are always saved.
    "Content-Disposition": kind === "file" ? attachment(safeFileName(originalName, type)) : "inline",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": CONTENT_SECURITY_POLICY,
    // Names are random and files never change. "private" keeps shared proxies from storing them, since reading needs a session.
    "Cache-Control": "private, max-age=31536000, immutable",
    "Accept-Ranges": "bytes",
    "ETag": etag,
    "Last-Modified": lastModified,
  };
  const isHead = request.method === "HEAD";

  const known = request.headers.get("If-None-Match");
  if (matchesTag(known, etag) || (known === null && request.headers.get("If-Modified-Since") === lastModified)) {
    return new Response(null, { status: 304, headers });
  }
  const range = isHead || !isSameFile(request.headers.get("If-Range"), etag, lastModified) ? null : parseRange(request.headers.get("Range"), size);
  if (range === "outside") {
    return Response.json({ error: "range" }, { status: 416, headers: { "Content-Range": `bytes */${size}`, "X-Content-Type-Options": "nosniff" } });
  }
  if (isHead) return new Response(null, { headers: { ...headers, "Content-Length": String(size) } });
  if (!range) return new Response(Bun.file(path), { headers });
  return new Response(Bun.file(path).slice(range.start, range.end + 1), {
    status: 206, headers: { ...headers, "Content-Range": `bytes ${range.start}-${range.end}/${size}` },
  });
};
