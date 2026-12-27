import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server";

const binaryCacheDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../node_modules/.cache/mongodb-binaries",
);

process.env.NODE_ENV = "test";
const mongod = await MongoMemoryServer.create({
  binary: { downloadDir: binaryCacheDir },
});
process.env.TEST_MONGO_URI = mongod.getUri();

try {
  const exitCode = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--test", ...process.argv.slice(2)], {
      stdio: "inherit",
      env: process.env,
    });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      resolve(code ?? (signal ? 1 : 0));
    });
  });
  process.exitCode = exitCode;
} finally {
  await mongod.stop();
}
