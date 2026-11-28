import fs from "node:fs";
import path from "node:path";

const DIST_DIR = path.resolve("web", "dist");
const MAX_BYTES = 25 * 1024 * 1024; // 25 MiB Cloudflare Pages limit

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

if (!fs.existsSync(DIST_DIR)) {
  console.error(`Missing build directory: ${DIST_DIR}`);
  process.exit(1);
}

const files = walk(DIST_DIR);
let failed = false;
for (const file of files) {
  const size = fs.statSync(file).size;
  const rel = path.relative(DIST_DIR, file);
  if (size > MAX_BYTES) {
    console.error(`FAIL: ${rel} is ${size} bytes (> 25 MiB limit)`);
    failed = true;
  }
}

console.log(`Checked ${files.length} static assets in web/dist; max limit 25 MiB.`);
if (failed) process.exit(1);
