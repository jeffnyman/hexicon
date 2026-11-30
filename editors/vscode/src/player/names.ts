import * as path from "node:path";

/**
 * The names of a game's files, as Hexicon's player names them, so that a
 * game saved in VS Code is in the same folder, under the same name, as
 * one saved in the player, and each can restore the other's. Pure
 * functions, as the player's are.
 */

/** A name as it goes in an address: what is not a letter, a digit, or -._~ is escaped, a byte at a time. */
export function encode(name: string): string {
  let out = "";
  for (const byte of Buffer.from(name, "utf8")) {
    const c = String.fromCharCode(byte);
    out += /[A-Za-z0-9\-._~]/.test(c)
      ? c
      : `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
  }
  return out;
}

/** A name from an address, its escapes undone. */
export function decode(name: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < name.length; ) {
    if (name[i] === "%" && i + 2 < name.length) {
      const byte = parseInt(name.slice(i + 1, i + 3), 16);
      if (/^[0-9A-Fa-f]{2}$/.test(name.slice(i + 1, i + 3))) {
        bytes.push(byte);
        i += 3;
        continue;
      }
    }
    bytes.push(...Buffer.from(name[i], "utf8"));
    i++;
  }
  return Buffer.from(bytes).toString("utf8");
}

const KEPT = ["CON", "PRN", "AUX", "NUL"];

/**
 * A name as a file in a game's folder can have it: what a folder cannot
 * have, on any system, escaped as in an address.
 */
export function fileNameFor(name: string): string {
  const chars = [...name];
  const stem = (name.split(".")[0] ?? "").toUpperCase();
  const kept =
    KEPT.includes(stem) ||
    (stem.length === 4 &&
      (stem.startsWith("COM") || stem.startsWith("LPT")) &&
      /[0-9]/.test(stem[3]));
  let out = "";
  chars.forEach((c, index) => {
    const last = index + 1 === chars.length;
    const escape =
      /[\u0000-\u001f\u007f-\u009f]/.test(c) ||
      '<>:"/\\|?*%'.includes(c) ||
      (last && (c === "." || c === " ")) ||
      (index === 0 && (kept || c === "."));
    out += escape
      ? [...Buffer.from(c, "utf8")]
          .map((b) => `%${b.toString(16).toUpperCase().padStart(2, "0")}`)
          .join("")
      : c;
  });
  return out === "" ? "%00" : out;
}

/** The name a game knows a file by, from the file's own name. */
export function nameFromFile(file: string): string {
  return file === "%00" ? "" : decode(file);
}

/** The folder for one game's files: named after the game, without .hxg. */
export function gameFolder(games: string, game: string): string {
  const name = game.endsWith(".hxg")
    ? game.slice(0, -4)
    : game.endsWith(".HXG")
      ? game.slice(0, -4)
      : game;
  return path.join(games, fileNameFor(name));
}

/**
 * Where one of a game's files is: in its folder, or, for a whole path,
 * where the player chose it to be in a dialog; or undefined for a whole
 * path the player did not choose.
 */
export function filePath(
  game: string,
  name: string,
  chosen: Set<string>,
): string | undefined {
  if (!path.isAbsolute(name)) {
    return path.join(game, fileNameFor(name));
  }
  return chosen.has(name) ? name : undefined;
}

/** A game's files, for the page: a line for each, its name as it goes in an address and its contents in base64. */
export function listing(files: [string, Uint8Array][]): string {
  return files
    .map(
      ([file, contents]) =>
        `${encode(nameFromFile(file))} ${Buffer.from(contents).toString("base64")}\n`,
    )
    .join("");
}

/** The filter of a dialog for a kind of file the game asks for. */
export function kindFilter(
  kind: string,
): { description: string; extension: string } | undefined {
  switch (kind) {
    case "game":
      return { description: "Saved games", extension: "hxs" };
    case "text":
      return { description: "Text files", extension: "txt" };
    default:
      return undefined;
  }
}

/**
 * How a game is named, given to the page by its address. The page takes
 * the game's name from the address's last part, its escapes undone, and
 * names it so in its messages and when it asks for its files.
 */
export interface GameNames {
  /** The game's file, as the last part of its address: escaped. */
  address: string;
  /** The name the page knows the game by: the file's own. */
  page: string;
  /** The folder its files are kept in. */
  folder: string;
}

export function gameNames(games: string, gameFile: string): GameNames {
  const page = path.basename(gameFile);
  return { address: encode(page), page, folder: gameFolder(games, page) };
}
