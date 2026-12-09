// Build the Hexicon Guide and the Hexicon Tutorial as a site of static
// pages, from their Markdown in docs/, into build/site, with Hexad's
// reference beside them, the guide's examples to play in the browser, and
// a search of the guide and the tutorial.
// The site needs no server of its own: put the folder anywhere that serves
// files.
//
// usage (from this folder, once `npm ci` has installed what it needs):
//   npm run build -- [--out <folder>] [--repo <url>] [--ref <branch or tag>]
//                    [--hexicon <program>] [--player <folder>]
//
//   --out      where to write the site (default: build/site, in the
//              repository)
//   --repo     the repository on GitHub, which the pages link to for the
//              examples' and the chapters' games (default: the address of
//              the repository's origin)
//   --ref      the branch or tag those links are to (default: main)
//   --hexicon  the hexicon program that writes Hexad's reference, in
//              reference/hexad (default: the repository's release build,
//              target/release/hexicon, if it has been built; without one,
//              the site has no reference, and no games)
//   --player   the browser's player, with its WebAssembly built into pkg
//              (default: web, in the repository, once tools/build-web.sh has
//              built it; without one, the site has no games to play)
//
// The code in the pages is highlighted as VS Code highlights it, by the
// extension's own grammars. Every link between the pages, and to a place
// on one, is checked: the build fails if one leads nowhere.

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import MarkdownIt from "markdown-it";
import { createHighlighter } from "shiki";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..");

// What the command line says.
const options = {
  out: path.join(root, "build", "site"),
  repo: null,
  ref: "main",
  hexicon: null,
  player: null,
};
{
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const name = args[i].replace(/^--/, "");
    if (!(name in options) || i + 1 >= args.length) {
      console.error(
        "usage: npm run build -- [--out <folder>] [--repo <url>] [--ref <branch or tag>] [--hexicon <program>] [--player <folder>]",
      );
      process.exit(2);
    }
    options[name] = args[++i];
  }
  options.out = path.resolve(options.out);
  options.repo ??= originAddress();
  options.repo = options.repo.replace(/\.git$/, "").replace(/\/$/, "");
  if (options.hexicon) {
    // A program asked for must be there.
    options.hexicon = path.resolve(options.hexicon);
    if (!fs.existsSync(options.hexicon)) {
      console.error(`There is no hexicon program at ${options.hexicon}.`);
      process.exit(2);
    }
  } else {
    const built = path.join(root, "target", "release", process.platform === "win32" ? "hexicon.exe" : "hexicon");
    options.hexicon = fs.existsSync(built) ? built : null;
  }
  // The player is ready to play once its WebAssembly is built.
  const ready = (folder) =>
    fs.existsSync(path.join(folder, "index.html")) &&
    fs.existsSync(path.join(folder, "pkg", "hexicon_wasm_bg.wasm"));
  if (options.player) {
    options.player = path.resolve(options.player);
    if (!ready(options.player)) {
      console.error(`There is no player, with its WebAssembly built, in ${options.player}.`);
      process.exit(2);
    }
  } else {
    const web = path.join(root, "web");
    options.player = ready(web) ? web : null;
  }
}

// Hexad's reference, as `hexicon doc --library hexad` writes it, where the
// site's pages link to it.
const reference = {
  folder: "reference/hexad",
  title: "Hexad’s Reference",
  short: "Reference",
  blurb:
    "Every class, object, action, and message in Hexad, the library every game is built on, and in its extensions, with a search.",
};

// The games to play in the browser: the guide's examples, but for those
// written again in English, which play as their originals do; and the
// tutorial's finished game. Each is built by hexicon, and played by the
// browser's player, the page in web/.
const play = {
  folder: "play",
  title: "Play the Examples",
  short: "Play",
  blurb:
    "The guide’s examples and the tutorial’s finished game, to play here in the browser, with nothing to install.",
  games: [
    {
      folder: "docs/guide/examples/lighthouse",
      name: "lighthouse",
      title: "The Lighthouse",
      blurb: "A storm is coming, and the lighthouse has not been lit. The game the guide begins with.",
      page: "guide/getting-started.html",
    },
    {
      folder: "docs/guide/examples/attic",
      name: "attic",
      title: "The Attic",
      blurb: "A landing, a ladder, and the attic above it: rooms, and the things in them.",
      page: "guide/things-and-rooms.html",
    },
    {
      folder: "docs/guide/examples/study",
      name: "study",
      title: "The Study",
      blurb: "A desk, a glass cabinet, and a wardrobe: things that hold things, and doors.",
      page: "guide/containers-and-doors.html",
    },
    {
      folder: "docs/guide/examples/belfry",
      name: "belfry",
      title: "The Belfry",
      blurb: "A bell, a rope, and a rusty lever: actions of a game’s own.",
      page: "guide/actions.html",
    },
    {
      folder: "docs/guide/examples/ferry",
      name: "ferry",
      title: "The Ferry",
      blurb: "A ferryman waits by a wide river: a character to talk to.",
      page: "guide/characters.html",
    },
    {
      folder: "docs/guide/examples/telling",
      name: "telling",
      title: "The Sitting Room",
      blurb: "A low room with a fire in the grate: telling, and what the game tells you.",
      page: "guide/telling.html",
    },
    {
      folder: "docs/guide/examples/gallery",
      name: "gallery",
      title: "The Gallery",
      blurb: "A painting, a plaque, and a bell: a game with its own pictures, sounds, and look.",
      page: "guide/styling.html",
    },
    {
      folder: "docs/guide/examples/house",
      name: "house",
      title: "The Locked House",
      blurb: "A cold hall and a locked door: a parser game with moments of choosing.",
      page: "guide/choices.html",
    },
    {
      folder: "docs/guide/examples/house-only",
      name: "house-only",
      title: "The Locked House, by Choices Alone",
      blurb: "The same house, played only by choosing.",
      page: "guide/choices.html",
    },
    {
      folder: "docs/guide/examples/gorge",
      name: "gorge",
      title: "The Gorge",
      blurb: "A rope bridge over a river far below: a choice game with a world under it.",
      page: "guide/choices.html",
    },
    {
      folder: "docs/guide/examples/wellhouse",
      name: "wellhouse",
      title: "The Well House",
      blurb: "The well house is on fire, and only the cellar bell will bring the farmer back.",
      page: "guide/testing.html",
    },
    {
      folder: "docs/guide/examples/harbor",
      name: "harbor",
      title: "The Harbor",
      blurb: "The last ferry has gone: a game written in sentences of English.",
      page: "guide/english.html",
    },
    {
      folder: "docs/tutorial/steps/14",
      name: "calder-ridge",
      title: "Calder Ridge",
      blurb: "Your phone buzzes at ten past one, and it’s Sam. The tutorial’s game, finished.",
      page: "tutorial/index.html",
    },
  ],
};
const playing = Boolean(options.hexicon && options.player);

/** The address of the repository's origin on the web. */
function originAddress() {
  let address;
  try {
    address = execFileSync("git", ["remote", "get-url", "origin"], {
      cwd: root,
      encoding: "utf8",
    }).trim();
  } catch {
    console.error("There is no origin to link to: give the repository with --repo.");
    process.exit(2);
  }
  // git@github.com:owner/name.git is https://github.com/owner/name.
  const ssh = address.match(/^git@([^:]+):(.+)$/);
  return ssh ? `https://${ssh[1]}/${ssh[2]}` : address;
}

// The two parts of the site, each a folder of Markdown.
const sections = [
  {
    key: "guide",
    title: "The Hexicon Guide",
    short: "Guide",
    folder: path.join(root, "docs", "guide"),
    blurb:
      "Where to look things up: getting started, Hexad, the library every game is built on, the language, choices, testing a story, and writing in English.",
  },
  {
    key: "tutorial",
    title: "The Hexicon Tutorial",
    short: "Tutorial",
    folder: path.join(root, "docs", "tutorial"),
    blurb:
      "One game, Calder Ridge, written a chapter at a time, from an empty folder to a finished game.",
  },
  // For those trying Hexicon, and saying what they found: led to from the
  // home page's introduction, not the header or the cards.
  {
    key: "try",
    title: "Trying Hexicon",
    short: "Try",
    folder: path.join(root, "docs", "try"),
    listed: false,
    blurb: "What to try first, what to look out for, and how to say what you found.",
  },
];

// What each kind of code block is called, and the grammar it is
// highlighted by, if any.
const blocks = {
  hexicon: { label: "Hexicon", lang: "hexicon" },
  english: { label: "English", lang: "hexicon-english" },
  toml: { label: "TOML", lang: "toml" },
  css: { label: "CSS", lang: "css" },
  transcript: { label: "Transcript" },
  document: { label: "Document" },
  report: { label: "Report" },
  walkthrough: { label: "Walkthrough" },
};

// The grammars: the extension's own, and those Shiki has.
const grammar = (name) =>
  JSON.parse(
    fs.readFileSync(path.join(root, "editors", "vscode", "syntaxes", name), "utf8"),
  );
const highlighter = await createHighlighter({
  themes: ["github-light", "github-dark"],
  langs: [
    { ...grammar("hexicon.tmLanguage.json"), name: "hexicon" },
    {
      ...grammar("hexicon-english.tmLanguage.json"),
      name: "hexicon-english",
      embeddedLangs: ["hexicon"],
    },
    "toml",
    "css",
  ],
});

const escape = (text) =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** A heading's id, as GitHub makes it, so that links written for GitHub
 * work here too. */
function slug(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
}

/** The text of an inline token, without its markup. */
function plain(token) {
  return (token.children ?? [])
    .filter((t) => t.type === "text" || t.type === "code_inline")
    .map((t) => t.content)
    .join("");
}

// Every page, found first so that each can list the others.
for (const section of sections) {
  const readme = fs.readFileSync(path.join(section.folder, "README.md"), "utf8");
  // In the order the README lists them, and any it doesn't after.
  const listed = [...readme.matchAll(/\]\(([\w-]+\.md)\)/g)].map((m) => m[1]);
  const all = fs
    .readdirSync(section.folder)
    .filter((name) => name.endsWith(".md") && name !== "README.md")
    .sort();
  const order = ["README.md", ...new Set([...listed.filter((n) => all.includes(n)), ...all])];
  section.pages = order.map((name) => {
    const source = path.join(section.folder, name);
    const markdown = fs.readFileSync(source, "utf8");
    const title = (markdown.match(/^#\s+(.+)$/m)?.[1] ?? name).replace(/[*_`]/g, "");
    return {
      section,
      name,
      source,
      markdown,
      title,
      file: name === "README.md" ? "index.html" : name.replace(/\.md$/, ".html"),
    };
  });
}
const pageOf = new Map(
  sections.flatMap((s) => s.pages.map((page) => [path.resolve(page.source), page])),
);

/** Where a page is written, relative to the site's folder. */
const sitePath = (page) => `${page.section.key}/${page.file}`;

/** A link from one page of the site to a file of it. */
function relative(fromPage, to) {
  const from = path.posix.dirname(sitePath(fromPage));
  return path.posix.relative(from, to) || path.posix.basename(to);
}

/** Where a link in a page's Markdown leads, on the site: a page of the
 * site, or the file or folder in the repository on GitHub. */
function linkTarget(page, href, links) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("//")) {
    return href;
  }
  if (href.startsWith("#")) {
    links.push({ page, to: sitePath(page), hash: href.slice(1), href });
    return href;
  }
  const [file, hash] = href.split("#");
  const target = path.resolve(path.dirname(page.source), decodeURIComponent(file));
  const other = pageOf.get(target);
  if (other) {
    links.push({ page, to: sitePath(other), hash, href });
    return relative(page, sitePath(other)) + (hash ? `#${hash}` : "");
  }
  const inRepo = path.relative(root, target);
  if (inRepo.startsWith("..") || path.isAbsolute(inRepo) || !fs.existsSync(target)) {
    throw new Error(`${path.relative(root, page.source)}: "${href}" leads nowhere`);
  }
  const kind = fs.statSync(target).isDirectory() ? "tree" : "blob";
  const repoPath = inRepo.split(path.sep).map(encodeURIComponent).join("/");
  return `${options.repo}/${kind}/${options.ref}/${repoPath}${hash ? `#${hash}` : ""}`;
}

/** A code block: highlighted, if its kind has a grammar, and labeled. */
function codeBlock(code, info) {
  const kind = info.trim().split(/\s+/)[0];
  const block = blocks[kind];
  const label = block?.label;
  const name = label ? `${label} code` : "Code";
  let pre;
  if (block?.lang) {
    pre = highlighter
      .codeToHtml(code.replace(/\n$/, ""), {
        lang: block.lang,
        themes: { light: "github-light", dark: "github-dark" },
        defaultColor: false,
      })
      // The page gives the colors of the block itself.
      .replace(/^<pre class="([^"]*)" style="[^"]*"/, `<pre class="$1" aria-label="${name}"`);
  } else {
    const lines = code.replace(/\n$/, "").split("\n");
    const body = lines
      .map((line) =>
        // In a transcript, what the player typed.
        kind === "transcript" && line.startsWith(">")
          ? `<span class="line command">${escape(line)}</span>`
          : `<span class="line">${escape(line)}</span>`,
      )
      .join("\n");
    pre = `<pre class="plain" tabindex="0" aria-label="${name}"><code>${body}</code></pre>`;
  }
  const head = label ? `<div class="code-head"><span class="code-label">${label}</span></div>` : "";
  return `<div class="code code-${kind || "plain"}">${head}${pre}</div>\n`;
}

/** A page's Markdown as HTML: its body, its headings for the contents,
 * and the links in it to check. */
function render(page, links) {
  const md = new MarkdownIt({ html: true, linkify: false, typographer: false });
  const headings = [];
  md.core.ruler.push("headings", (state) => {
    const used = new Map();
    const tokens = state.tokens;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].type !== "heading_open") {
        continue;
      }
      const text = plain(tokens[i + 1]);
      let id = slug(text);
      const seen = used.get(id) ?? 0;
      used.set(id, seen + 1);
      if (seen) {
        id = `${id}-${seen}`;
      }
      tokens[i].attrSet("id", id);
      const level = Number(tokens[i].tag.slice(1));
      if (level === 2 || level === 3) {
        headings.push({ level, id, text });
      }
    }
  });
  md.renderer.rules.fence = (tokens, i) => codeBlock(tokens[i].content, tokens[i].info);
  md.renderer.rules.code_block = (tokens, i) => codeBlock(tokens[i].content, "");
  const renderToken = md.renderer.renderToken.bind(md.renderer);
  md.renderer.rules.link_open = (tokens, i, opts) => {
    const href = tokens[i].attrGet("href");
    tokens[i].attrSet("href", linkTarget(page, href, links));
    return renderToken(tokens, i, opts);
  };
  // A heading has a link to itself, after it, which says what it is.
  md.renderer.rules.heading_open = (tokens, i, opts) => {
    const level = Number(tokens[i].tag.slice(1));
    return level === 1 ? renderToken(tokens, i, opts) : `<div class="heading">${renderToken(tokens, i, opts)}`;
  };
  md.renderer.rules.heading_close = (tokens, i, opts) => {
    const open = tokens[i - 2];
    const level = Number(open.tag.slice(1));
    if (level === 1) {
      return renderToken(tokens, i, opts);
    }
    const id = open.attrGet("id");
    const text = escape(plain(tokens[i - 1]));
    return (
      `${renderToken(tokens, i, opts)}<a class="anchor" href="#${id}">` +
      `<span class="visually-hidden">Link to the section “${text}”</span>` +
      `<span aria-hidden="true">#</span></a></div>\n`
    );
  };
  // A table that is wider than the page scrolls by itself.
  md.renderer.rules.table_open = () =>
    `<div class="table-wrap" tabindex="0" role="region" aria-label="Table"><table>\n`;
  md.renderer.rules.table_close = () => `</table></div>\n`;

  const html = md.render(page.markdown);
  page.ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  // What the page is about, for search engines and link previews: its
  // first paragraph, as text.
  const first = html.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? "";
  page.description = first.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 300);
  page.headings = headings;
  return html;
}

// The hexagon of Hexicon's icon, drawn as the icon draws it.
function hexagon(radius) {
  return Array.from({ length: 6 }, (_, k) => {
    const angle = (Math.PI / 3) * k - Math.PI / 2;
    return `${(50 + radius * 50 * Math.cos(angle)).toFixed(2)},${(50 + radius * 50 * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
}
const logo =
  `<svg class="logo" viewBox="0 0 100 100" aria-hidden="true" focusable="false">` +
  `<polygon points="${hexagon(0.98)}" fill="#2f3e7a"/>` +
  `<polygon points="${hexagon(0.8)}" fill="#f2e6c9"/>` +
  `<polygon points="${hexagon(0.66)}" fill="#2f3e7a"/>` +
  `<polygon points="${hexagon(0.38)}" fill="#e09a3a"/></svg>`;

const icons = {
  contents:
    `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h10" ` +
    `fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  up:
    `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 19V5M5 12l7-7 7 7" ` +
    `fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  search:
    `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" ` +
    `fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5 20 20" fill="none" ` +
    `stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
};

// The search page, at the top of the site.
const search = { file: "search.html", title: "Search" };

/** The whole HTML document of a page of the site. */
function documentFor({ page, title, description, body, rel, current }) {
  const sectionLinks = sections
    .filter((s) => s.listed !== false)
    .map((s) => {
      const here = current === s ? ' aria-current="true"' : "";
      return `<a href="${rel}${s.key}/index.html"${here}>${s.short}</a>`;
    })
    .join("") +
    (playing
      ? `<a href="${rel}${play.folder}/index.html"${current === play ? ' aria-current="true"' : ""}>${play.short}</a>`
      : "") +
    (options.hexicon ? `<a href="${rel}${reference.folder}/index.html">${reference.short}</a>` : "");
  const toc = page ? contents(page) : "";
  const tocButton = page
    ? `<button class="toc-toggle" type="button" aria-expanded="false" aria-controls="toc">` +
      `${icons.contents}<span>Contents</span></button>`
    : "";
  const tab = page
    ? `<button class="toc-tab" type="button" aria-expanded="false" aria-controls="toc">` +
      `<span>Contents</span></button>`
    : "";
  const source = page
    ? ` · <a href="${options.repo}/blob/${options.ref}/${path.relative(root, page.source).split(path.sep).join("/")}">This page’s source</a>`
    : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f6f4ee" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#16161a" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${rel}icon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="${rel}icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${rel}apple-touch-icon.png">
<link rel="stylesheet" href="${rel}site.css">
<script>document.documentElement.classList.add("js");try{if(localStorage.getItem("hexicon-docs-contents")==="closed")document.documentElement.classList.add("toc-collapsed")}catch(e){}</script>
<script src="${rel}site.js" defer></script>
</head>
<body class="${page ? "has-toc" : "home"}">
<a class="skip" href="#content">Skip to the content</a>
<header class="site-header">
  ${tocButton}
  <a class="brand" href="${rel}index.html">${logo}<span>Hexicon</span></a>
  <nav class="sections" aria-label="Sections">${sectionLinks}</nav>
  <a class="search-link" href="${rel}${search.file}"${current === search ? ' aria-current="true"' : ""}>${icons.search}<span class="visually-hidden">Search</span></a>
</header>
<div class="layout">
${toc}${tab}
<div class="backdrop" hidden></div>
<main id="content" tabindex="-1">
${body}
</main>
</div>
<footer class="site-footer">
  <p><a href="${options.repo}">Hexicon on GitHub</a> · <a href="${options.repo}/issues/new/choose">Report a problem, or something confusing</a>${source}</p>
</footer>
<button class="to-top" type="button" data-shown="false">${icons.up}<span>Back to the top</span></button>
</body>
</html>
`;
}

/** The contents of a page's section: its pages, with this page's
 * headings under it. */
function contents(page) {
  const section = page.section;
  const items = section.pages
    .map((other) => {
      const href = relative(page, sitePath(other));
      const label = other.name === "README.md" ? "Introduction" : escape(other.title);
      if (other !== page) {
        return `<li><a href="${href}">${label}</a></li>`;
      }
      let sub = "";
      if (page.headings.length) {
        let list = "";
        let open = false;
        for (const h of page.headings) {
          const link = `<a href="#${h.id}">${escape(h.text)}</a>`;
          if (h.level === 3 && open) {
            list += `<li>${link}</li>`;
            continue;
          }
          if (open) {
            list += `</ol></li>`;
            open = false;
          }
          if (h.level === 2) {
            list += `<li>${link}<ol>`;
            open = true;
          } else {
            list += `<li>${link}</li>`;
          }
        }
        if (open) {
          list += `</ol></li>`;
        }
        // An <ol> left empty is dropped.
        list = list.replace(/<ol><\/ol>/g, "");
        sub = `<ol class="toc-headings" aria-label="On this page">${list}</ol>`;
      }
      return `<li class="current"><a href="${href}" aria-current="page">${label}</a>${sub}</li>`;
    })
    .join("\n");
  return `<nav id="toc" class="toc" aria-label="Contents">
<p class="toc-title"><a href="${relative(page, `${section.key}/index.html`)}">${escape(section.title)}</a></p>
<ol class="toc-pages">
${items}
</ol>
</nav>
`;
}

/** The links to the pages before and after one, in its section. */
function pager(page) {
  const pages = page.section.pages;
  const at = pages.indexOf(page);
  const link = (other, rel, word) =>
    other
      ? `<a class="pager-${rel}" href="${relative(page, sitePath(other))}" rel="${rel}">` +
        `<span class="pager-word">${word}</span>` +
        `<span class="pager-title">${escape(other.name === "README.md" ? page.section.title : other.title)}</span></a>`
      : "";
  const before = link(pages[at - 1], "prev", "Previous");
  const after = link(pages[at + 1], "next", "Next");
  return before || after
    ? `<nav class="pager" aria-label="Previous and next pages">${before}${after}</nav>`
    : "";
}

// Write the site.
fs.rmSync(options.out, { recursive: true, force: true });
fs.mkdirSync(options.out, { recursive: true });
const links = [];
const written = new Map();
for (const section of sections) {
  fs.mkdirSync(path.join(options.out, section.key), { recursive: true });
  for (const page of section.pages) {
    page.html = render(page, links);
  }
}
for (const section of sections) {
  for (const page of section.pages) {
    const title = page.name === "README.md" ? section.title : `${page.title} · ${section.title}`;
    const body = `<article class="prose">\n${page.html}</article>\n${pager(page)}`;
    const html = documentFor({
      page,
      title,
      description: page.description,
      body,
      rel: "../",
      current: section,
    });
    written.set(sitePath(page), page.ids);
    fs.writeFileSync(path.join(options.out, sitePath(page)), html);
  }
}

// Hexad's reference, written by hexicon itself.
if (options.hexicon) {
  execFileSync(
    options.hexicon,
    ["doc", "--library", "hexad", "-o", path.join(options.out, ...reference.folder.split("/"))],
    { cwd: root, stdio: ["ignore", "ignore", "inherit"] },
  );
}

// The games, built by hexicon, the player that plays them, and the page
// that lists them.
const problems = [];
if (playing) {
  const folder = path.join(options.out, play.folder);
  const games = path.join(folder, "games");
  fs.mkdirSync(games, { recursive: true });
  for (const game of play.games) {
    execFileSync(options.hexicon, ["build", "-o", path.join(games, `${game.name}.hxg`)], {
      cwd: path.join(root, ...game.folder.split("/")),
      stdio: ["ignore", "ignore", "inherit"],
    });
  }
  // What a build writes beside the game, for a game's page elsewhere.
  fs.rmSync(path.join(games, "GameInfo.txt"), { force: true });

  // The player: its page, and its WebAssembly, without the TypeScript.
  const player = path.join(folder, "player");
  fs.mkdirSync(path.join(player, "pkg"), { recursive: true });
  for (const file of ["main.js", "style.css"]) {
    fs.copyFileSync(path.join(options.player, file), path.join(player, file));
  }
  // On the site, the player's bar leads back: its name to the site's home
  // page, and a link beside it to the games. Only this copy has them; the
  // page in web/, which the app and the extension carry, is left as it is.
  const bar = "<h1>Hexicon</h1>";
  const page = fs.readFileSync(path.join(options.player, "index.html"), "utf8");
  if (!page.includes(bar)) {
    console.error(`The player's page has no ${bar} to lead back to the site from.`);
    process.exit(1);
  }
  fs.writeFileSync(
    path.join(player, "index.html"),
    page
      .replace(
        bar,
        `<h1><a class="site-home" href="../../index.html">Hexicon</a></h1>\n` +
          `      <a class="site-games" href="../index.html">← All the games</a>`,
      )
      .replace(
        "</head>",
        `  <style>
      .site-home { color: inherit; text-decoration: none; }
      .site-home:hover { text-decoration: underline; text-underline-offset: 0.2em; }
      .site-games { color: var(--accent); text-underline-offset: 0.2em; }
    </style>
  </head>`,
      ),
  );
  for (const file of fs.readdirSync(path.join(options.player, "pkg"))) {
    if (!file.endsWith(".d.ts") && !file.startsWith(".")) {
      fs.copyFileSync(path.join(options.player, "pkg", file), path.join(player, "pkg", file));
    }
  }

  const items = play.games
    .map((game) => {
      if (!written.has(game.page)) {
        problems.push(`the game ${game.name} is from "${game.page}", which is no page`);
      }
      const [key, file] = game.page.split("/");
      const from = sections.find((s) => s.key === key);
      const fromPage = from?.pages.find((p) => p.file === file);
      const fromTitle = file === "index.html" || !fromPage ? from?.title : fromPage.title;
      return `<li class="card game">
<h2><a href="player/index.html?game=../games/${game.name}.hxg">${escape(game.title)}</a></h2>
<p>${escape(game.blurb)}</p>
<p class="game-links"><a href="../${game.page}">${escape(fromTitle ?? "")}</a> · <a href="${options.repo}/tree/${options.ref}/${game.folder}">Its source</a></p>
</li>`;
    })
    .join("\n");
  const body = `<article class="prose">
<h1>${escape(play.title)}</h1>
<p class="lede">Each game in the guide, and the tutorial’s, played here in the browser by Hexicon’s own player, as it plays any game. Choose one to play it; a game you save is kept in this browser.</p>
</article>
<ul class="cards games">
${items}
</ul>`;
  fs.writeFileSync(
    path.join(folder, "index.html"),
    documentFor({
      page: null,
      title: `${play.title} · Hexicon`,
      description: play.blurb,
      body,
      rel: "../",
      current: play,
    }),
  );
}

// The home page: the parts, and what each is for.
{
  const parts = [
    ...sections
      .filter((s) => s.listed !== false)
      .map((s) => ({ href: `${s.key}/index.html`, title: s.title, blurb: s.blurb })),
    ...(playing ? [{ href: `${play.folder}/index.html`, title: play.title, blurb: play.blurb }] : []),
    ...(options.hexicon
      ? [{ href: `${reference.folder}/index.html`, title: reference.title, blurb: reference.blurb }]
      : []),
  ];
  const cards = parts
    .map(
      (p) => `<li class="card"><h2><a href="${p.href}">${escape(p.title)}</a></h2>
<p>${escape(p.blurb)}</p></li>`,
    )
    .join("\n");
  const body = `<div class="home-intro">
<h1>${logo}<span>Hexicon</span></h1>
<p class="lede">Hexicon is a system for writing interactive fiction: parser games, played by typing commands; choice games, played by choosing; and games that mix the two.</p>
<p class="trying"><strong>Trying Hexicon for the first time?</strong> <a href="try/index.html">Start here</a>: what to try first, what to look out for, and how to say what you found.</p>
</div>
<ul class="cards">
${cards}
</ul>`;
  fs.writeFileSync(
    path.join(options.out, "index.html"),
    documentFor({
      page: null,
      title: "Hexicon: the Guide and the Tutorial",
      description: "How to write interactive fiction with Hexicon: the Hexicon Guide and the Hexicon Tutorial.",
      body,
      rel: "",
      current: null,
    }),
  );
}

// Search: every page of the guide and the tutorial, cut at its headings,
// each part's words in an index the search page reads, as a script so
// that it is read from a folder on disk as well as from a server.
{
  /** HTML as the words it shows, its code's among them, but for the
   * label over each block of code. */
  const textOf = (html) =>
    html
      .replace(/<div class="code-head">[\s\S]*?<\/div>/g, " ")
      .replace(/<\/(p|li|h\d|pre|div|td|th|tr|dt|dd|blockquote)>|<br\s*\/?>/g, " ")
      .replace(/<[^>]+>/g, "")
      .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, name) =>
        name[0] === "#"
          ? String.fromCodePoint(name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1)))
          : ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " })[name.toLowerCase()] ?? whole,
      )
      .replace(/\s+/g, " ")
      .trim();
  const entries = [];
  for (const section of sections) {
    for (const page of section.pages) {
      const pageTitle = page.name === "README.md" ? section.title : page.title;
      page.html.split('<div class="heading">').forEach((part, k) => {
        let id = "";
        let heading = pageTitle;
        let rest = part;
        if (k === 0) {
          rest = part.replace(/<h1[^>]*>[\s\S]*?<\/h1>/, "");
        } else {
          id = part.match(/^<h\d id="([^"]+)"/)?.[1] ?? "";
          const close = part.search(/<\/h\d>/);
          heading = textOf(part.slice(0, close));
          rest = part.slice(close).replace(/<a class="anchor"[\s\S]*?<\/a>/, "");
        }
        const text = textOf(rest);
        if (text || k > 0) {
          entries.push({
            in: section.short,
            page: pageTitle,
            heading,
            url: sitePath(page) + (id ? `#${id}` : ""),
            text,
          });
        }
      });
    }
  }
  fs.writeFileSync(
    path.join(options.out, "search-index.js"),
    `// The guide's and the tutorial's words, written by tools/docs-site.\nwindow.hexiconSearch = ${JSON.stringify(entries)};\n`,
  );
  const elsewhere = options.hexicon
    ? ` Hexad’s classes, objects, and functions have a search of their own, in <a href="${reference.folder}/search.html">the reference</a>.`
    : "";
  const body = `<div class="search">
<h1>${search.title}</h1>
<p class="lede">The guide and the tutorial, every section of them.${elsewhere}</p>
<form class="search-form" role="search" action="${search.file}">
<label class="visually-hidden" for="q">Search the guide and the tutorial</label>
<input id="q" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="A door, a score, a choice…">
</form>
<noscript><p>Searching needs JavaScript, which is turned off. The <a href="guide/index.html">guide’s contents</a> and the <a href="tutorial/index.html">tutorial’s</a> list every page.</p></noscript>
<p id="search-status" class="search-status" role="status"></p>
<ol id="search-results" class="search-results"></ol>
</div>
<script src="search-index.js" defer></script>
<script src="search.js" defer></script>`;
  fs.writeFileSync(
    path.join(options.out, search.file),
    documentFor({
      page: null,
      title: `${search.title} · Hexicon`,
      description: "Search the Hexicon Guide and the Hexicon Tutorial.",
      body,
      rel: "",
      current: search,
    }),
  );
  search.count = entries.length;
}

fs.copyFileSync(path.join(here, "site.css"), path.join(options.out, "site.css"));
fs.copyFileSync(path.join(here, "site.js"), path.join(options.out, "site.js"));
fs.copyFileSync(path.join(here, "search.js"), path.join(options.out, "search.js"));
// The icon drawn as pictures, for the browsers and the phones that take no
// SVG: made once from crates/hexicon-app/icon/hexicon.svg.
for (const icon of ["icon-32.png", "apple-touch-icon.png"]) {
  fs.copyFileSync(path.join(here, icon), path.join(options.out, icon));
}
fs.writeFileSync(
  path.join(options.out, "icon.svg"),
  logo.replace('class="logo" ', 'xmlns="http://www.w3.org/2000/svg" ').replace(/ aria-hidden="true" focusable="false"/, ""),
);

// Every link between the pages, and to a place on one, leads somewhere.
for (const { page, to, hash, href } of links) {
  const ids = written.get(to);
  if (!ids) {
    problems.push(`${path.relative(root, page.source)}: "${href}" is to no page`);
  } else if (hash && !ids.has(hash)) {
    problems.push(`${path.relative(root, page.source)}: "${href}" is to no place on its page`);
  }
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
const count = sections.reduce((n, s) => n + s.pages.length, 0);
console.log(
  `Wrote ${count} pages, and the home page, to ${path.relative(process.cwd(), options.out) || "."}; ${links.length} links checked.`,
);
console.log(`Wrote the search, of ${search.count} sections.`);
console.log(
  options.hexicon
    ? `Wrote Hexad's reference, in ${reference.folder}, with ${path.relative(root, options.hexicon)}.`
    : "No hexicon program, so no reference: build it (cargo build --release), or give one with --hexicon.",
);
console.log(
  playing
    ? `Wrote ${play.games.length} games to play, in ${play.folder}, with the player in ${path.relative(root, options.player)}.`
    : "No games to play: that needs the hexicon program and the player, built by tools/build-web.sh (or --player).",
);
