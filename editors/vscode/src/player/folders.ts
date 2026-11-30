import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

/**
 * The folder Hexicon's player keeps games' files in, one folder for each
 * game: HEXICON_GAMES_FOLDER if it is set, else Hexicon in the person's
 * documents (or their home, if they have no documents folder), as the
 * player finds it, so that VS Code and the player share saved games.
 */
export function gamesFolder(
  env: NodeJS.ProcessEnv = process.env,
  documents: () => string | undefined = documentsFolder,
): string {
  if (env.HEXICON_GAMES_FOLDER) {
    return env.HEXICON_GAMES_FOLDER;
  }
  return path.join(documents() ?? os.homedir(), "Hexicon");
}

let documents: string | undefined | null = null;

/** The person's documents folder, as the system says where it is. */
export function documentsFolder(): string | undefined {
  if (documents === null) {
    documents = findDocuments();
  }
  return documents;
}

function findDocuments(): string | undefined {
  if (process.platform === "win32") {
    return windowsDocuments() ?? path.join(os.homedir(), "Documents");
  }
  if (process.platform === "darwin") {
    return path.join(os.homedir(), "Documents");
  }
  return xdgDocuments(
    os.homedir(),
    process.env.XDG_CONFIG_HOME ?? path.join(os.homedir(), ".config"),
  );
}

/**
 * Windows's documents folder, which can be moved (to OneDrive, say):
 * where the shell's folders say it is, with the variables in it expanded.
 */
function windowsDocuments(): string | undefined {
  try {
    const out = execFileSync(
      "reg",
      [
        "query",
        "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders",
        "/v",
        "Personal",
      ],
      { encoding: "utf8", windowsHide: true },
    );
    const found = /Personal\s+REG_(?:EXPAND_)?SZ\s+(.+)/.exec(out)?.[1]?.trim();
    return found?.replace(
      /%([^%]+)%/g,
      (whole, name: string) => process.env[name] ?? whole,
    );
  } catch {
    return undefined;
  }
}

/**
 * On Linux and the like, XDG_DOCUMENTS_DIR from the user's folders file,
 * or none, as the player has it; it then uses the home folder.
 */
export function xdgDocuments(
  home: string,
  configHome: string,
): string | undefined {
  try {
    const text = fs.readFileSync(
      path.join(configHome, "user-dirs.dirs"),
      "utf8",
    );
    const value = /^\s*XDG_DOCUMENTS_DIR\s*=\s*"(.*)"\s*$/m.exec(text)?.[1];
    if (!value) {
      return undefined;
    }
    const expanded = value.replace(/^\$HOME/, home);
    // A documents folder that is the home folder is no documents folder.
    return path.isAbsolute(expanded) &&
      path.resolve(expanded) !== path.resolve(home)
      ? expanded
      : undefined;
  } catch {
    return undefined;
  }
}
