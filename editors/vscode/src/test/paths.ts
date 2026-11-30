import * as fs from "node:fs";
import * as path from "node:path";

/** The extension's folder: the tests run from out/test. */
export const extensionDir = path.resolve(__dirname, "..", "..");

/** The Hexicon repository the extension is in. */
export const repoDir = path.resolve(extensionDir, "..", "..");

/** Every file under a folder of the repository whose name passes the test. */
export function filesUnder(
  folder: string,
  wanted: (name: string) => boolean,
): string[] {
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (wanted(entry.name)) {
        found.push(full);
      }
    }
  };
  walk(path.join(repoDir, folder));
  return found.sort();
}
