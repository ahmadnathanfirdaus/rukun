/** Runs the Rukun API and website together: `bun run dev` or `bun run preview`. */
const mode = process.argv[2] === "preview" ? "preview" : "dev";
const start = (cwd: string, command: string[]) => Bun.spawn(command, { cwd, stdio: ["inherit", "inherit", "inherit"] });

const api = start("api", ["bun", ...(mode === "dev" ? ["--watch"] : []), "src/main.ts"]);
const website = start("web", ["bun", "run", mode]);
const stop = () => {
  api.kill();
  website.kill();
};
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, stop);

// When either one stops, the other is of no use.
const code = await Promise.race([api.exited, website.exited]);
stop();
process.exit(code);
