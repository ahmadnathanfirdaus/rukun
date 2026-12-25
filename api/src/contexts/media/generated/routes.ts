import { open, type Routes } from "../../../shared/http/endpoint.ts";
import { NotFound } from "../../../shared/http/errors.ts";
import { drawPicture, isPictureKind } from "./pictures.ts";

/** At most nine digits, without leading zeros, so every picture has exactly one address. */
const FILE = /^(0|[1-9]\d{0,8})\.svg$/;

/** Pictures drawn from a seed instead of stored files: /media/generated/{kind}/{seed}.svg */
export const generatedMediaRoutes: Routes = {
  "GET /media/generated/:kind/:file": open(({ params }) => {
    const seed = FILE.exec(params.file)?.[1];
    if (!seed || !isPictureKind(params.kind)) throw new NotFound();
    return new Response(drawPicture(params.kind, Number(seed)), {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        // The drawings need nothing from outside, also when opened on their own.
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      },
    });
  }),
};
