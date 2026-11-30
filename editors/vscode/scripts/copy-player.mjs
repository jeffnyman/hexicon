// Copy Hexicon's web page, and its WebAssembly build, into the extension's
// player folder, which the player tab loads. The page is web/'s, as a
// browser and Hexicon's player show it; the build is what
// tools/build-web.sh writes into web/pkg, which has to be run first.

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(here, "..", "..", "..", "web");
const player = path.resolve(here, "..", "player");

const files = [
  "index.html",
  "main.js",
  "style.css",
  "pkg/hexicon_wasm.js",
  "pkg/hexicon_wasm_bg.wasm",
];

const missing = files.filter((file) => !fs.existsSync(path.join(web, file)));
if (missing.length > 0) {
  console.error(
    `The player's page is not built: ${missing.map((f) => `web/${f}`).join(", ")} ` +
      "missing. Build it with tools/build-web.sh (or build-web.ps1) first.",
  );
  process.exit(1);
}

fs.rmSync(player, { recursive: true, force: true });
for (const file of files) {
  const to = path.join(player, file);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(web, file), to);
}
console.log(`Copied the player's page from ${web}.`);
