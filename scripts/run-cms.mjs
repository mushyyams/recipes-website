import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { syncCmsDrafts } from "./sync-cms-drafts.mjs";

const root = dirname(fileURLToPath(import.meta.url));

syncCmsDrafts();

const child = spawn("npx", ["decap-server"], {
  cwd: join(root, ".."),
  env: { ...process.env, MODE: "git" },
  stdio: "inherit",
  shell: true,
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
