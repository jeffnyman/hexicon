import * as assert from "assert";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as vscode from "vscode";
import { after, before, describe, it } from "mocha";

import type { HexiconApi } from "../extension";
import { kept, lineOf, linkFrom, sourceShown, stale } from "../doc/links";
import { repoDir } from "./paths";

describe("Following the reference's links", () => {
  const root = path.resolve("/ref");
  const shore = path.join(root, "objects", "shore.html");

  it("leads to its pages, with their places and queries", () => {
    assert.deepStrictEqual(
      linkFrom(root, shore, "../files/start.hxn.html#L23"),
      {
        kind: "page",
        page: {
          file: path.join(root, "files", "start.hxn.html"),
          query: "",
          fragment: "L23",
        },
      },
    );
    assert.deepStrictEqual(linkFrom(root, shore, "Door.html"), {
      kind: "page",
      page: {
        file: path.join(root, "objects", "Door.html"),
        query: "",
        fragment: "",
      },
    });
    assert.deepStrictEqual(linkFrom(root, shore, "#north"), {
      kind: "page",
      page: { file: shore, query: "", fragment: "north" },
    });
    assert.deepStrictEqual(
      linkFrom(root, shore, "../search.html?q=brass%20lamp"),
      {
        kind: "page",
        page: {
          file: path.join(root, "search.html"),
          query: "q=brass%20lamp",
          fragment: "",
        },
      },
    );
  });

  it("sends a link outside to the browser, and goes nowhere outside its folder", () => {
    assert.deepStrictEqual(linkFrom(root, shore, "https://example.com/x"), {
      kind: "external",
      url: "https://example.com/x",
    });
    assert.deepStrictEqual(linkFrom(root, shore, "../../elsewhere.html"), {
      kind: "none",
    });
    assert.deepStrictEqual(linkFrom(root, shore, "javascript:void(0)"), {
      kind: "none",
    });
  });

  it("knows a file's page's source, and a line's place", () => {
    assert.strictEqual(
      sourceShown('<h1><span class="file">hexad/thing.hxn</span></h1>'),
      "hexad/thing.hxn",
    );
    assert.strictEqual(sourceShown("<h1>Thing</h1>"), undefined);
    assert.strictEqual(lineOf("L23"), 23);
    assert.strictEqual(lineOf("north"), undefined);
  });

  it("writes a reference again only when it is out of date, and keeps the newest", () => {
    assert.ok(stale(undefined, "p", 1));
    assert.ok(!stale({ program: "p", newest: 5 }, "p", 5));
    assert.ok(
      stale({ program: "p", newest: 5 }, "p", 6),
      "a source written since",
    );
    assert.ok(stale({ program: "p", newest: 5 }, "q", 5), "another program");
    assert.deepStrictEqual(kept([{ used: 1 }, { used: 3 }, { used: 2 }], 2), [
      { used: 3 },
      { used: 2 },
    ]);
  });
});

/**
 * The reference in its panel, with the hexicon this repository builds, on
 * a copy of The Lighthouse. Without it, these are skipped.
 */
describe("The reference", function () {
  this.timeout(240_000);
  const EXE = process.platform === "win32" ? ".exe" : "";
  const hexicon = path.join(repoDir, "target", "release", "hexicon" + EXE);
  let work: string;
  let api: HexiconApi;
  let lighthouse: string;

  const page = () => api.reference.page();
  const pageName = () => path.basename(page()?.file ?? "");

  before(async function () {
    if (!fs.existsSync(hexicon)) {
      if (process.env.HEXICON_REQUIRED) {
        throw new Error(`no hexicon at ${hexicon}`);
      }
      this.skip();
    }
    api = (await vscode.extensions
      .getExtension("jeffnyman.hexicon")
      ?.activate()) as HexiconApi;
    await vscode.workspace
      .getConfiguration("hexicon")
      .update("path", hexicon, vscode.ConfigurationTarget.Global);
    await api.serverReady;
    work = fs.mkdtempSync(path.join(os.tmpdir(), "hexicon-reference-"));
    lighthouse = path.join(work, "lighthouse");
    fs.cpSync(
      path.join(repoDir, "docs", "guide", "examples", "lighthouse"),
      lighthouse,
      {
        recursive: true,
        filter: (src) => !/\.(hxg|out)$|GameInfo\.txt$/.test(src),
      },
    );
  });

  after(async () => {
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
    if (work) {
      try {
        fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 });
      } catch {
        // Left for the system.
      }
    }
  });

  it("writes a game's reference, outside its folder, and opens it", async () => {
    assert.ok(
      await api.reference.openGame(
        vscode.Uri.file(path.join(lighthouse, "start.hxn")),
      ),
    );
    assert.strictEqual(pageName(), "index.html");
    assert.ok(fs.existsSync(page()!.file));
    assert.ok(
      !fs.existsSync(path.join(lighthouse, "reference")),
      "nothing written in the game",
    );
  });

  it("follows its links, and goes back and forward", async () => {
    await api.reference.follow("objects/shore.html");
    assert.strictEqual(pageName(), "shore.html");
    await api.reference.follow("../search.html?q=lamp");
    assert.strictEqual(pageName(), "search.html");
    assert.strictEqual(page()?.query, "q=lamp");
    await api.reference.back();
    assert.strictEqual(pageName(), "shore.html");
    await api.reference.back();
    assert.strictEqual(pageName(), "index.html");
    await api.reference.forward();
    assert.strictEqual(pageName(), "shore.html");
  });

  it("opens the game's source at a line it links to", async () => {
    await api.reference.follow("../files/start.hxn.html#L23");
    const editor = vscode.window.activeTextEditor;
    assert.strictEqual(
      editor?.document.uri.fsPath,
      vscode.Uri.file(path.join(lighthouse, "start.hxn")).fsPath,
    );
    assert.strictEqual(editor?.selection.active.line, 22);
    assert.strictEqual(pageName(), "shore.html", "the page stays where it was");
  });

  it("opens a source of Hexad's, built into hexicon, at a line it links to", async () => {
    await api.reference.follow("Thing.html");
    const text = fs.readFileSync(page()!.file, "utf8");
    const href = /href="(\.\.\/files\/hexad-thing\.hxn\.html#L\d+)"/.exec(
      text,
    )?.[1];
    assert.ok(href, "no link to a line of thing.hxn");
    await api.reference.follow(href);
    const editor = vscode.window.activeTextEditor;
    assert.strictEqual(
      editor?.document.uri.toString(),
      "hexicon:/hexad/thing.hxn",
    );
    assert.strictEqual(
      editor?.selection.active.line,
      Number(href.split("#L")[1]) - 1,
    );
  });

  it("is written again only when the game has changed", async () => {
    const start = path.join(lighthouse, "start.hxn");
    await api.reference.openGame(vscode.Uri.file(start));
    const index = page()!.file;
    const before = fs.statSync(index).mtimeMs;
    await api.reference.openGame(vscode.Uri.file(start));
    assert.strictEqual(
      fs.statSync(index).mtimeMs,
      before,
      "written again with nothing changed",
    );

    fs.appendFileSync(start, "\n// Changed.\n");
    const later = new Date(Date.now() + 2000);
    fs.utimesSync(start, later, later);
    await api.reference.openGame(vscode.Uri.file(start));
    assert.notStrictEqual(
      fs.statSync(index).mtimeMs,
      before,
      "not written again for a change",
    );
  });

  it("opens Hexad's reference, written once", async () => {
    assert.ok(await api.reference.openLibrary());
    assert.strictEqual(pageName(), "index.html");
    const written = fs.statSync(page()!.file).mtimeMs;
    assert.match(fs.readFileSync(page()!.file, "utf8"), /Hexad/);
    assert.ok(await api.reference.openLibrary());
    assert.strictEqual(fs.statSync(page()!.file).mtimeMs, written);
  });
});
