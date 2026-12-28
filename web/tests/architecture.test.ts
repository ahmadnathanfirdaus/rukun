import { describe, expect, it } from "vitest";

const sources = import.meta.glob("../src/**/*.ts", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const strings = import.meta.glob("../src/resources/**/values*/strings.json", { import: "default", eager: true }) as Record<string, Record<string, string>>;

/** Folder of src/ that each import points to; packages keep their own name. */
const importsOf = (file: string): string[] =>
  [...sources[file].matchAll(/^(?:import|export) [^;]*?from "([^"]+)"/gm)].map(([, target]) =>
    target.startsWith(".") ? new URL(target, `file:///${file.replace("../", "")}`).pathname.split("/")[2] : target);
const violations = (layer: string, allowed: string[]) =>
  Object.keys(sources).filter((f) => f.startsWith(`../src/${layer}/`))
    .flatMap((f) => importsOf(f).filter((t) => !allowed.includes(t)).map((t) => `${f} -> ${t}`));

describe("layers", () => {
  it("domain only knows itself and the types of the contract", () => {
    expect(violations("domain", ["domain", "rukun-contract"])).toEqual([]);
  });
  it("data only knows the domain, the contract, and the network and file clients", () => {
    expect(violations("data", ["data", "domain", "rukun-contract", "compose-typescript/network", "compose-typescript/files", "compose-typescript/log", "compose-typescript/passkeys", "compose-typescript/storage"])).toEqual([]);
  });
  it("presentation never touches data or raw HTTP", () => {
    expect(violations("presentation", ["presentation", "domain", "resources", "di", "compose-typescript", "compose-typescript/ui", "rukun-contract",
      ...["audio", "date", "device", "files", "image", "permissions", "pwa", "qr", "video", "ui/audio", "ui/date", "ui/files", "ui/image", "ui/qr", "ui/video"].map((part) => `compose-typescript/${part}`)])).toEqual([]);
  });
});

describe("strings.json", () => {
  const features = Object.keys(strings).filter((f) => f.includes("/values/"));
  it.each(features)("%s has the same keys and placeholders in Indonesian", (file) => {
    const [en, id] = [strings[file], strings[file.replace("/values/", "/values-id/")]];
    const placeholders = (s: string) => (s.match(/%(\d+\$)?[sd]/g) ?? []).sort();
    expect(Object.keys(id)).toEqual(Object.keys(en));
    for (const k of Object.keys(en)) expect([k, placeholders(id[k])]).toEqual([k, placeholders(en[k])]);
  });
});
