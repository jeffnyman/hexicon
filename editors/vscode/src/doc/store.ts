import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";

import { Program } from "../common/program";
import { Project } from "../common/project";
import { outputChannel, runHexicon } from "../common/run";
import { kept, stale } from "./links";

/**
 * The references `hexicon doc` writes, kept in the extension's storage
 * rather than in the games' folders, where they would be committed and
 * synced with the game: a game's (some 45 MB, mostly its libraries'),
 * written again when it is out of date, the most recently used few kept;
 * and Hexad's, written once for each build of the program.
 */
const GAMES_KEPT = 5;

interface Stamp {
  /** The program that wrote it, and when the program was written. */
  program: string;
  /** When the newest of the game's files was written. */
  newest: number;
  /** When it was last opened. */
  used: number;
}

const STAMP = ".stamp.json";

function readStamp(dir: string): Stamp | undefined {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, STAMP), "utf8")) as Stamp;
  } catch {
    return undefined;
  }
}

function writeStamp(dir: string, stamp: Stamp): void {
  fs.writeFileSync(path.join(dir, STAMP), JSON.stringify(stamp));
}

/** The program, and when it was written: a build of it is a new program. */
function programKey(program: Program): string {
  let written = 0;
  try {
    written = fs.statSync(program.path).mtimeMs;
  } catch {
    // Not there to ask: its path alone.
  }
  return `${program.path}@${written}`;
}

/** When the newest of a game's sources and manifests was written. */
function newestIn(dir: string): number {
  let newest = 0;
  const walk = (folder: string, depth: number) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(folder, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(folder, entry.name);
      if (entry.isDirectory()) {
        if (
          depth < 6 &&
          !/^(\.|node_modules$|target$|reference$)/.test(entry.name)
        ) {
          walk(full, depth + 1);
        }
      } else if (/\.(hxn|hxh|hxe|toml)$/i.test(entry.name)) {
        newest = Math.max(newest, fs.statSync(full).mtimeMs);
      }
    }
  };
  walk(dir, 0);
  return newest;
}

/** Write a reference with `hexicon doc`, into a folder of its own, in place of the one there. */
async function write(
  program: Program,
  args: string[],
  cwd: string,
  dir: string,
  title: string,
): Promise<boolean> {
  const fresh = `${dir}.writing`;
  fs.rmSync(fresh, { recursive: true, force: true });
  const result = await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: `Writing the reference of ${title}`,
    },
    () => runHexicon(program.path, [...args, "-o", fresh], cwd),
  );
  if (result.code !== 0 || !fs.existsSync(path.join(fresh, "index.html"))) {
    fs.rmSync(fresh, { recursive: true, force: true });
    const choice = await vscode.window.showErrorMessage(
      `The reference of ${title} could not be written.`,
      "Show Output",
    );
    if (choice) {
      outputChannel().show(true);
    }
    return false;
  }
  fs.rmSync(dir, { recursive: true, force: true });
  fs.renameSync(fresh, dir);
  return true;
}

export class ReferenceStore {
  constructor(private readonly root: string) {}

  private gamesDir(): string {
    return path.join(this.root, "games");
  }

  /**
   * A game's reference, written first if there is none or it is out of
   * date; its folder, or undefined if it could not be written.
   */
  async game(
    program: Program,
    project: Project,
    title: string,
  ): Promise<string | undefined> {
    const dir = path.join(
      this.gamesDir(),
      crypto
        .createHash("sha1")
        .update(vscode.Uri.file(project.manifest).fsPath)
        .digest("hex")
        .slice(0, 12),
    );
    const key = programKey(program);
    const newest = newestIn(project.dir);
    const stamp = readStamp(dir);
    if (
      stale(stamp, key, newest) ||
      !fs.existsSync(path.join(dir, "index.html"))
    ) {
      fs.mkdirSync(this.gamesDir(), { recursive: true });
      if (
        !(await write(
          program,
          ["doc", "-f", project.manifest],
          project.dir,
          dir,
          title,
        ))
      ) {
        return undefined;
      }
    }
    writeStamp(dir, { program: key, newest, used: Date.now() });
    this.prune();
    return dir;
  }

  /** Hexad's reference, with its extensions and the system library's, written once for each build of the program. */
  async library(program: Program): Promise<string | undefined> {
    const key = programKey(program);
    const libraries = path.join(this.root, "library");
    const dir = path.join(
      libraries,
      `hexad-${crypto.createHash("sha1").update(key).digest("hex").slice(0, 12)}`,
    );
    if (!fs.existsSync(path.join(dir, "index.html"))) {
      fs.mkdirSync(libraries, { recursive: true });
      if (
        !(await write(
          program,
          ["doc", "--library", "hexad"],
          libraries,
          dir,
          "Hexad",
        ))
      ) {
        return undefined;
      }
      // An older build's is not wanted.
      for (const old of fs.readdirSync(libraries)) {
        if (path.join(libraries, old) !== dir) {
          fs.rmSync(path.join(libraries, old), {
            recursive: true,
            force: true,
          });
        }
      }
    }
    return dir;
  }

  /** Keep the games' references most recently used, and no more. */
  private prune(): void {
    let all: { dir: string; used: number }[];
    try {
      all = fs
        .readdirSync(this.gamesDir())
        .filter((name) => !name.endsWith(".writing"))
        .map((name) => {
          const dir = path.join(this.gamesDir(), name);
          return { dir, used: readStamp(dir)?.used ?? 0 };
        });
    } catch {
      return;
    }
    const keep = new Set(kept(all, GAMES_KEPT).map((r) => r.dir));
    for (const r of all) {
      if (!keep.has(r.dir)) {
        fs.rmSync(r.dir, { recursive: true, force: true });
      }
    }
  }
}
