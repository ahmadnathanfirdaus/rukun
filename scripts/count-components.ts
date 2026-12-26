/**
 * Counts which components of Compose UI and which public names of the framework Rukun uses.
 *
 *   bun scripts/count-components.ts          a summary, and what is missing
 *   bun scripts/count-components.ts --json   for other scripts
 *   bun scripts/count-components.ts --check  fails when a missing component has no reason in docs/components.md
 *
 * Reads what the package exports, and what the files in web/src import from it and really use.
 */
import { Glob } from "bun";

const ROOT = `${import.meta.dir}/..`;
const PACKAGE = "compose-typescript";
const REASONS = `${ROOT}/docs/components.md`;

/** Compose UI. `./ui/video` and `./ui/audio` share a few names, which count once. */
const UI_ENTRIES = ["ui", "ui/date", "ui/video", "ui/audio", "ui/files", "ui/image", "ui/qr"];
/** What apps are made with. Left out: `runtime`, `hot`, `vite`, `eslint`, and `testing` are for tools, `building-blocks` for design systems. */
const FRAMEWORK_ENTRIES = ["", "network", "log", "files", "image", "video", "audio", "permissions", "device", "date", "qr", "pwa"];

const entryName = (entry: string) => (entry ? `${PACKAGE}/${entry}` : PACKAGE);

// The router reads the base address of the site from Vite, which is not running here.
process.env.BASE_URL ??= "/";
const exportsOf = async (entry: string): Promise<Record<string, unknown>> => import(Bun.resolveSync(entryName(entry), `${ROOT}/web`));

const isClass = (value: unknown) => typeof value === "function" && /^class\b/.test(Function.prototype.toString.call(value));
const isComposable = (name: string, value: unknown) => /^[A-Z]/.test(name) && typeof value === "function" && !isClass(value);

/** Names a file imports as values, and where it reads them from. Types do not count: they draw nothing. */
const importsIn = (source: string): Array<{ name: string; from: string }> => {
  const found: Array<{ name: string; from: string }> = [];
  for (const [, names, from] of source.matchAll(/import\s*\{([^}]*)\}\s*from\s*"(compose-typescript[^"]*)"/g)) {
    for (const part of names!.split(",").map((text) => text.trim()).filter((text) => text && !text.startsWith("type "))) {
      const [name, local = name] = part.split(/\s+as\s+/) as [string, string?];
      const uses = source.match(new RegExp(`(?<![\\w$."])${local}\\b`, "g"))?.length ?? 0;
      // Once in the import itself. An import that nothing uses is not a use.
      if (uses > 1) found.push({ name: name!, from: from! });
    }
  }
  return found;
};

const used = new Map<string, Set<string>>();
for await (const file of new Glob("web/src/**/*.ts").scan(ROOT)) {
  const source = await Bun.file(`${ROOT}/${file}`).text();
  for (const { name } of importsIn(source)) used.set(name, (used.get(name) ?? new Set()).add(file));
}

const components = new Set<string>();
const uiValues = new Set<string>();
for (const entry of UI_ENTRIES) {
  for (const [name, value] of Object.entries(await exportsOf(entry))) (isComposable(name, value) ? components : uiValues).add(name);
}
const framework = new Set<string>();
for (const entry of FRAMEWORK_ENTRIES) {
  // The old entries still forward names that moved to Compose UI.
  for (const name of Object.keys(await exportsOf(entry))) if (!components.has(name) && !uiValues.has(name)) framework.add(name);
}

const split = (names: Set<string>) => {
  const all = [...names].sort((a, b) => a.localeCompare(b));
  return { all, used: all.filter((name) => used.has(name)), missing: all.filter((name) => !used.has(name)) };
};
const result = { components: split(components), framework: split(framework) };

/** Rows of the table "Not used" in docs/components.md: | `Name`, `Name` | reason | */
const reasons = new Map<string, string>();
const document = (await Bun.file(REASONS).exists()) ? await Bun.file(REASONS).text() : "";
for (const [, names, reason] of document.matchAll(/^\|\s*(`[^|]+`)\s*\|\s*([^|]+?)\s*\|/gm)) {
  for (const [, name] of names!.matchAll(/`([^`]+)`/g)) reasons.set(name!, reason!);
}
const unexplained = result.components.missing.filter((name) => !reasons.has(name));
const outdated = [...reasons.keys()].filter((name) => components.has(name) && used.has(name));

const percent = (part: { all: string[]; used: string[] }) => `${part.used.length} of ${part.all.length} (${Math.round((part.used.length / part.all.length) * 100)}%)`;

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ ...result, unexplained, places: Object.fromEntries([...used].map(([name, files]) => [name, [...files].sort()])) }, null, 2));
} else {
  console.log(`Components of Compose UI: ${percent(result.components)}`);
  console.log(`Public names of the framework: ${percent(result.framework)}\n`);
  console.log("Components that are not used:");
  for (const name of result.components.missing) console.log(`  ${name}: ${reasons.get(name) ?? "NO REASON in docs/components.md"}`);
  if (outdated.length) console.log(`\nUsed by now, so take them out of docs/components.md: ${outdated.join(", ")}`);
  if (process.argv.includes("--all")) console.log(`\nNames of the framework that are not used:\n  ${result.framework.missing.join(", ")}`);
}
if (process.argv.includes("--check") && (unexplained.length || outdated.length)) process.exit(1);
