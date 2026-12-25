/** Builders for the few SVG elements the drawings use. Numbers are rounded to keep files small. */
const r = (value: number): number => (Math.abs(value) >= 100 ? Math.round(value) : Math.round(value * 10) / 10);
const attrs = (extra: string): string => (extra ? ` ${extra}` : "");

export const rect = (x: number, y: number, w: number, h: number, fill: string, radius = 0, extra = ""): string =>
  `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}"${radius ? ` rx="${r(radius)}"` : ""} fill="${fill}"${attrs(extra)}/>`;
export const circle = (x: number, y: number, radius: number, fill: string, extra = ""): string =>
  `<circle cx="${r(x)}" cy="${r(y)}" r="${r(radius)}" fill="${fill}"${attrs(extra)}/>`;
export const ellipse = (x: number, y: number, rx: number, ry: number, fill: string, extra = ""): string =>
  `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(rx)}" ry="${r(ry)}" fill="${fill}"${attrs(extra)}/>`;
export const path = (d: string, fill: string, extra = ""): string => `<path d="${d}" fill="${fill}"${attrs(extra)}/>`;
export const stroke = (d: string, color: string, width: number, extra = ""): string =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${r(width)}"${attrs(extra)}/>`;
export const polygon = (points: readonly (readonly [number, number])[], fill: string, extra = ""): string =>
  path(`M${points.map(([x, y]) => `${r(x)} ${r(y)}`).join("L")}Z`, fill, extra);

export const at = (x: number, y: number, content: string, scale = 1, rotate = 0): string =>
  `<g transform="translate(${r(x)} ${r(y)})${rotate ? ` rotate(${r(rotate)})` : ""}${scale === 1 ? "" : ` scale(${Math.round(scale * 1000) / 1000})`}">${content}</g>`;
export const mirrored = (x: number, y: number, content: string, scale = 1): string =>
  `<g transform="translate(${r(x)} ${r(y)}) scale(${Math.round(-scale * 1000) / 1000} ${Math.round(scale * 1000) / 1000})">${content}</g>`;
export const faded = (opacity: number, content: string): string => `<g opacity="${opacity}">${content}</g>`;
export const repeat = (count: number, draw: (i: number) => string): string => Array.from({ length: count }, (_, i) => draw(i)).join("");

/** Top to bottom gradient, referenced as url(#id). */
export const vertical = (id: string, colors: readonly string[]): string => gradient(id, colors, 'x2="0" y2="1"');
export const diagonal = (id: string, colors: readonly string[]): string => gradient(id, colors, 'x2="1" y2="1"');
const gradient = (id: string, colors: readonly string[], direction: string): string =>
  `<linearGradient id="${id}" ${direction}>${colors.map((c, i) => `<stop offset="${r(i / (colors.length - 1))}" stop-color="${c}"/>`).join("")}</linearGradient>`;
/** Soft light: solid in the middle, transparent at the edge. */
export const glow = (id: string, color: string, opacity = 0.8): string =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
export const clipped = (id: string, shape: string, content: string): string =>
  `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${content}</g>`;
/** Repeating tile, referenced as url(#id). */
export const tile = (id: string, w: number, h: number, content: string, transform = ""): string =>
  `<pattern id="${id}" width="${r(w)}" height="${r(h)}" patternUnits="userSpaceOnUse"${transform ? ` patternTransform="${transform}"` : ""}>${content}</pattern>`;

/** Smooth curve through points, without the leading move. */
export const curveThrough = (points: readonly (readonly [number, number])[]): string => {
  let d = "";
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    d += `C${r(p1[0] + (p2[0] - p0[0]) / 6)} ${r(p1[1] + (p2[1] - p0[1]) / 6)} ${r(p2[0] - (p3[0] - p1[0]) / 6)} ${r(p2[1] - (p3[1] - p1[1]) / 6)} ${r(p2[0])} ${r(p2[1])}`;
  }
  return d;
};

const channels = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Blends two #rrggbb colors; 0 gives the first, 1 the second. */
export const mix = (a: string, b: string, amount: number): string => {
  const [from, to] = [channels(a), channels(b)];
  return `#${from.map((v, i) => Math.round(v + (to[i] - v) * amount).toString(16).padStart(2, "0")).join("")}`;
};
export const lighter = (color: string, amount = 0.25): string => mix(color, "#ffffff", amount);
export const darker = (color: string, amount = 0.25): string => mix(color, "#1d1a2e", amount);

/** Marks a drawing that may appear many times in one picture; `svg` then stores it once. */
export const part = (content: string): string => `\u0001${content}\u0002`;
const sharePartsOnce = (body: string): string => {
  const marked = /\u0001([^\u0001\u0002]*)\u0002/g;
  const counts = new Map<string, number>();
  for (const [, content] of body.matchAll(marked)) counts.set(content, (counts.get(content) ?? 0) + 1);
  const ids = new Map([...counts].filter(([content, count]) => count > 1 && content.length > 60).map(([content], i) => [content, `p${i}`]));
  return (ids.size ? `<defs>${[...ids].map(([content, id]) => `<g id="${id}">${content}</g>`).join("")}</defs>` : "")
    + body.replace(marked, (_, content) => (ids.has(content) ? `<use href="#${ids.get(content)}"/>` : content));
};
/** Shapes drawn several times, such as leaves, are stored once and referenced. */
const shareShapes = (body: string): string => {
  const shape = /<path d="([^"]{40,})"/g;
  const counts = new Map<string, number>();
  for (const [, d] of body.matchAll(shape)) counts.set(d, (counts.get(d) ?? 0) + 1);
  const shared = [...counts].filter(([, count]) => count > 1).map(([d]) => d);
  if (!shared.length) return body;
  const ids = new Map(shared.map((d, i) => [d, `s${i}`]));
  return `<defs>${shared.map((d) => `<path id="${ids.get(d)}" d="${d}"/>`).join("")}</defs>${body.replace(shape, (whole, d) => (ids.has(d) ? `<use href="#${ids.get(d)}"` : whole))}`;
};
export const svg = (w: number, h: number, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" stroke-linecap="round" stroke-linejoin="round">${shareShapes(sharePartsOnce(body))}</svg>`;
