import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MAX_LINES = 400;
const ALLOWED_EXTENSIONS = new Set([".js", ".mjs"]);

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(scriptDir, "..", "src");

function collectSourceFiles(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (ALLOWED_EXTENSIONS.has(path.extname(entry.name))) {
      files.push(fullPath);
    }
  }

  return files;
}

function countLines(filePath) {
  const content = readFileSync(filePath, "utf8");
  if (content.length === 0) return 0;
  return content.replace(/\r?\n$/, "").split(/\r?\n/).length;
}

const files = collectSourceFiles(srcDir);
const violations = [];
let maxFound = 0;

for (const filePath of files) {
  const lineCount = countLines(filePath);
  if (lineCount > maxFound) maxFound = lineCount;
  if (lineCount > MAX_LINES) {
    violations.push({
      file: path.relative(path.resolve(scriptDir, ".."), filePath),
      lineCount,
    });
  }
}

if (violations.length > 0) {
  console.error(`Server file size check failed (max ${MAX_LINES} lines):`);
  for (const item of violations) {
    console.error(`  ${item.file}: ${item.lineCount} lines`);
  }
  process.exit(1);
}

console.log(
  `Server file size check passed: ${files.length} files checked (max ${maxFound}/${MAX_LINES} lines).`,
);
