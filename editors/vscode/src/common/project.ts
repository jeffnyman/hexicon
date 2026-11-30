import * as fs from "node:fs";
import * as path from "node:path";

/** A game's manifest, and the folder it is in, which a build runs in. */
export interface Project {
  manifest: string;
  dir: string;
}

function isFolder(file: string): boolean {
  try {
    return fs.statSync(file).isDirectory();
  } catch {
    return false;
  }
}

/**
 * The nearest hexicon.toml in a folder, or in a file's folder, or in a
 * folder above it.
 */
export function findProject(
  fileOrFolder: string,
  exists: (file: string) => boolean = fs.existsSync,
  folder: (file: string) => boolean = isFolder,
): Project | undefined {
  let dir = path.resolve(fileOrFolder);
  if (!folder(dir)) {
    dir = path.dirname(dir);
  }
  for (;;) {
    const manifest = path.join(dir, "hexicon.toml");
    if (exists(manifest)) {
      return { manifest, dir };
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      return undefined;
    }
    dir = parent;
  }
}

/** An item of a list, and where it is in the text. */
export interface Item {
  /** The string it is, or undefined for a table. */
  value?: string;
  start: number;
  end: number;
}

/** A list of names in a manifest, and where it is in the text. */
export interface NameList {
  /** The strings in it; a library given as a table is left out. */
  names: string[];
  /** Its items, strings and tables. */
  items: Item[];
  /** Where the last item ends, or the list's [ if it has none. */
  afterLast: number;
  /** Whether it has items. */
  empty: boolean;
  /** Where the line it ends on ends. */
  lineEnd: number;
}

/** What a manifest's [game] or [library] says that the extension uses. */
export interface Manifest {
  section?: "game" | "library";
  name?: string;
  image?: string;
  sources?: NameList;
  tests?: NameList;
  modules?: NameList;
  libraries?: NameList;
}

type Token =
  | { kind: "string"; value: string; start: number; end: number }
  | { kind: "punct"; value: string; start: number; end: number }
  | { kind: "word"; value: string; start: number; end: number }
  | { kind: "newline"; start: number; end: number };

/** The tokens of TOML text: enough of it for a manifest's keys. */
function tokens(text: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === "#") {
      while (i < text.length && text[i] !== "\n") {
        i++;
      }
    } else if (c === "\n") {
      out.push({ kind: "newline", start: i, end: i + 1 });
      i++;
    } else if (/\s/.test(c)) {
      i++;
    } else if (c === '"' || c === "'") {
      const triple = text.startsWith(c.repeat(3), i);
      const quote = triple ? c.repeat(3) : c;
      const start = i;
      i += quote.length;
      let value = "";
      while (i < text.length && !text.startsWith(quote, i)) {
        if (c === '"' && text[i] === "\\" && i + 1 < text.length) {
          const next = text[i + 1];
          value += { n: "\n", t: "\t", '"': '"', "\\": "\\" }[next] ?? next;
          i += 2;
        } else {
          value += text[i];
          i++;
        }
      }
      i += quote.length;
      out.push({ kind: "string", value, start, end: Math.min(i, text.length) });
    } else if ("[]{}=,".includes(c)) {
      out.push({ kind: "punct", value: c, start: i, end: i + 1 });
      i++;
    } else {
      const start = i;
      while (i < text.length && !/[\s#[\]{}=,"']/.test(text[i])) {
        i++;
      }
      out.push({ kind: "word", value: text.slice(start, i), start, end: i });
    }
  }
  return out;
}

/**
 * Read a manifest's [game] or [library]: its name, image, and lists of
 * sources, tests, and modules. Anything else is passed over; a manifest
 * the compiler would refuse is not judged here.
 */
export function readManifest(text: string): Manifest {
  const toks = tokens(text);
  const manifest: Manifest = {};
  let section: string | undefined;
  let i = 0;
  const atLineStart = (k: number) => k === 0 || toks[k - 1].kind === "newline";

  // A value, from toks[i]: returns the index after it, and the list it is,
  // if it is one.
  const value = (k: number): [number, NameList | undefined] => {
    const tok = toks[k];
    if (!tok) {
      return [k, undefined];
    }
    if (tok.kind === "punct" && (tok.value === "[" || tok.value === "{")) {
      const isList = tok.value === "[";
      const list: NameList = {
        names: [],
        items: [],
        afterLast: tok.end,
        empty: true,
        lineEnd: text.length,
      };
      let depth = 0;
      let tableStart = 0;
      let j = k;
      const ended = (end: number) => {
        const newline = text.indexOf("\n", end);
        list.lineEnd = newline === -1 ? text.length : newline;
      };
      for (; j < toks.length; j++) {
        const t = toks[j];
        if (t.kind === "punct" && (t.value === "[" || t.value === "{")) {
          depth++;
          if (depth === 2 && isList) {
            tableStart = t.start;
          }
        } else if (t.kind === "punct" && (t.value === "]" || t.value === "}")) {
          depth--;
          if (depth === 1 && isList) {
            list.afterLast = t.end;
            list.empty = false;
            list.items.push({ start: tableStart, end: t.end });
          }
          if (depth === 0) {
            ended(t.end);
            return [j + 1, isList ? list : undefined];
          }
        } else if (depth === 1 && isList && t.kind !== "newline") {
          if (t.kind === "string") {
            list.names.push(t.value);
            list.items.push({ value: t.value, start: t.start, end: t.end });
          }
          if (!(t.kind === "punct" && t.value === ",")) {
            list.afterLast = t.end;
            list.empty = false;
          }
        }
      }
      return [j, isList ? list : undefined];
    }
    return [k + 1, undefined];
  };

  while (i < toks.length) {
    const tok = toks[i];
    if (tok.kind === "newline") {
      i++;
      continue;
    }
    // [section]
    if (atLineStart(i) && tok.kind === "punct" && tok.value === "[") {
      const name = toks[i + 1];
      section = name?.kind === "word" ? name.value : undefined;
      while (i < toks.length && toks[i].kind !== "newline") {
        i++;
      }
      continue;
    }
    // key = value
    const eq = toks[i + 1];
    if (
      (tok.kind === "word" || tok.kind === "string") &&
      eq?.kind === "punct" &&
      eq.value === "="
    ) {
      const key = tok.value;
      const [next, list] = value(i + 2);
      const val = toks[i + 2];
      if (section === "game" || section === "library") {
        manifest.section = section;
        if (key === "name" && val?.kind === "string") {
          manifest.name = val.value;
        } else if (key === "image" && val?.kind === "string") {
          manifest.image = val.value;
        } else if (
          (key === "sources" ||
            key === "tests" ||
            key === "modules" ||
            key === "libraries") &&
          list
        ) {
          manifest[key] = list;
        }
      }
      i = next;
      continue;
    }
    i++;
  }
  return manifest;
}

/** A source as a manifest names it: a .hxn without its extension. */
export function sourceName(file: string): string {
  return file.replace(/\.hxn$/i, "");
}

/** A source's file, from the name a manifest gives it. */
export function sourceFile(name: string): string {
  return path.extname(name) === "" ? `${name}.hxn` : name;
}

/** The game a build writes: the manifest's image, or the first source's. */
export function imageOf(manifest: Manifest): string | undefined {
  if (manifest.image) {
    return manifest.image;
  }
  const first = (manifest.sources ?? manifest.modules)?.names[0];
  return first && `${first.replace(/\.[^./\\]*$/, "")}.hxg`;
}

/**
 * The manifest's text with a source added to its [game]'s sources (or its
 * modules), or undefined if it has neither list.
 */
export function addSource(text: string, name: string): string | undefined {
  const manifest = readManifest(text);
  const list = manifest.sources ?? manifest.modules;
  if (manifest.section !== "game" || !list) {
    return undefined;
  }
  const item = JSON.stringify(name);
  const insert = list.empty ? item : `, ${item}`;
  return text.slice(0, list.afterLast) + insert + text.slice(list.afterLast);
}

/**
 * The manifest's text with a name added to a list of its [game] (its
 * sources, say, or its tests), the list made after the sources if the
 * game has none; or undefined if it is not a game's.
 */
export function addToList(
  text: string,
  key: "sources" | "tests",
  name: string,
): string | undefined {
  const manifest = readManifest(text);
  if (manifest.section !== "game") {
    return undefined;
  }
  const item = JSON.stringify(name);
  const list = manifest[key];
  if (list) {
    const insert = list.empty ? item : `, ${item}`;
    return text.slice(0, list.afterLast) + insert + text.slice(list.afterLast);
  }
  const after = manifest.sources ?? manifest.modules;
  if (!after) {
    return undefined;
  }
  return (
    text.slice(0, after.lineEnd) +
    `\n${key} = [${item}]` +
    text.slice(after.lineEnd)
  );
}

/**
 * The manifest's text with Hexad's scenarios extension included, which a
 * game's tests need, if it is not already; or the text as it is if the
 * game is not on Hexad, or has it.
 */
export function withScenarios(text: string): string {
  const EXTENSION = "extensions/scenarios";
  const libraries = readManifest(text).libraries;
  if (!libraries || text.includes(`"${EXTENSION}"`)) {
    return text;
  }
  for (const item of libraries.items) {
    if (item.value === "hexad") {
      return (
        text.slice(0, item.start) +
        `{ name = "hexad", include = ["${EXTENSION}"] }` +
        text.slice(item.end)
      );
    }
    if (item.value !== undefined) {
      continue;
    }
    const table = text.slice(item.start, item.end);
    if (!/\bname\s*=\s*["']hexad["']/.test(table)) {
      continue;
    }
    const include = /\binclude\s*=\s*\[/.exec(table);
    let changed: string;
    if (include) {
      // Into its list of includes, at its end.
      const close = table.indexOf("]", include.index);
      const inside = table.slice(include.index + include[0].length, close);
      changed =
        table.slice(0, close).replace(/\s*$/, "") +
        (inside.trim() === "" ? "" : ", ") +
        `"${EXTENSION}"` +
        table.slice(close);
    } else {
      changed = table.replace(/\s*\}$/, `, include = ["${EXTENSION}"] }`);
    }
    return text.slice(0, item.start) + changed + text.slice(item.end);
  }
  return text;
}
