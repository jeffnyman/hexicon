import * as path from "node:path";

/**
 * Where a link in the reference leads, worked out from the page it is on.
 * Pure functions, tested without VS Code.
 */

/** A page of the reference, with what follows it in its address. */
export interface PageAddress {
  /** The page's file. */
  file: string;
  /** Its query, without the ?, such as the search's `q=words`. */
  query: string;
  /** Its fragment, without the #, such as a line's `L23` or a member's name. */
  fragment: string;
}

export type Link =
  | { kind: "page"; page: PageAddress }
  | { kind: "external"; url: string }
  | { kind: "none" };

/**
 * Where a link leads, from the page it is on: another page of the
 * reference (or a place on the same one), a page outside it to show in a
 * browser, or nowhere the reference can show (outside its folder).
 */
export function linkFrom(root: string, current: string, href: string): Link {
  if (/^(https?|mailto):/i.test(href)) {
    return { kind: "external", url: href };
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) {
    return { kind: "none" };
  }
  const hash = href.indexOf("#");
  const fragment = hash >= 0 ? href.slice(hash + 1) : "";
  const beforeHash = hash >= 0 ? href.slice(0, hash) : href;
  const mark = beforeHash.indexOf("?");
  const query = mark >= 0 ? beforeHash.slice(mark + 1) : "";
  const target = mark >= 0 ? beforeHash.slice(0, mark) : beforeHash;
  const file =
    target === ""
      ? current
      : path.resolve(path.dirname(current), decodeURIComponent(target));
  const inside = path.relative(root, file);
  if (inside.startsWith("..") || path.isAbsolute(inside)) {
    return { kind: "none" };
  }
  return {
    kind: "page",
    page: { file, query, fragment: decodeURIComponent(fragment) },
  };
}

/** The source a file's page shows, as the build names it: from its heading. */
export function sourceShown(page: string): string | undefined {
  const named = /<h1><span class="file">([^<]+)<\/span><\/h1>/.exec(page)?.[1];
  return named
    ?.replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/** The line a place on a file's page is (`L23`), counting from 1. */
export function lineOf(fragment: string): number | undefined {
  const m = /^L(\d+)$/.exec(fragment);
  return m ? Number(m[1]) : undefined;
}

/**
 * Whether a reference written at `stamp` is out of date: the program has
 * changed, or a file of the game was written since.
 */
export function stale(
  stamp: { program: string; newest: number } | undefined,
  program: string,
  newest: number,
): boolean {
  return !stamp || stamp.program !== program || newest > stamp.newest;
}

/** Of references used at these times, those to keep, the newest first. */
export function kept<T extends { used: number }>(all: T[], most: number): T[] {
  return [...all].sort((a, b) => b.used - a.used).slice(0, most);
}
