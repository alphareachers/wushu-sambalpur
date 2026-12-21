import { spawnSync } from "node:child_process";

process.env.NODE_ENV = "test";
const result = spawnSync(process.execPath, ["--test", ...process.argv.slice(2)], {
  stdio: "inherit",
});
process.exit(result.status ?? 1);
