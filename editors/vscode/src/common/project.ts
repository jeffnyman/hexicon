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

/** A list of names in a manifest, and where it is in the text. */
export interface NameList {
  /** The strings in it; a library given as a table is left out. */
  names: string[];
  /** Where the last item ends, or the list's [ if it has none. */
  afterLast: number;
  /** Whether it has items. */
  empty: boolean;
}

/** What a manifest's [game] or [library] says that the extension uses. */
export interface Manifest {
  section?: "game" | "library";
  name?: string;
  image?: string;
  sources?: NameList;
  tests?: NameList;
  modules?: NameList;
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
      const list: NameList = { names: [], afterLast: tok.end, empty: true };
      let depth = 0;
      let j = k;
      for (; j < toks.length; j++) {
        const t = toks[j];
        if (t.kind === "punct" && (t.value === "[" || t.value === "{")) {
          depth++;
        } else if (t.kind === "punct" && (t.value === "]" || t.value === "}")) {
          depth--;
          if (depth === 1 && isList) {
            list.afterLast = t.end;
            list.empty = false;
          }
          if (depth === 0) {
            return [j + 1, isList ? list : undefined];
          }
        } else if (depth === 1 && isList && t.kind !== "newline") {
          if (t.kind === "string") {
            list.names.push(t.value);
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
          (key === "sources" || key === "tests" || key === "modules") &&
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
