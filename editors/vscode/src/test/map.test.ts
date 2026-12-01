import * as assert from "assert";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as vscode from "vscode";
import { after, before, describe, it } from "mocha";

import type { HexiconApi } from "../extension";
import { repoDir } from "./paths";

/**
 * The map, in its panel, from the language server: the hexicon this
 * repository builds, on copies of the guide's games. Without it, these
 * are skipped.
 */
const EXE = process.platform === "win32" ? ".exe" : "";
const hexicon = path.join(repoDir, "target", "release", "hexicon" + EXE);
const examples = path.join(repoDir, "docs", "guide", "examples");

/** Wait until a test passes, or say what was waited for. */
async function until(
  test: () => boolean,
  what: string,
  timeout = 60_000,
): Promise<void> {
  const end = Date.now() + timeout;
  while (!test()) {
    if (Date.now() > end) {
      throw new Error(`not in ${timeout} ms: ${what}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

describe("The map", function () {
  this.timeout(180_000);
  let work: string;
  let api: HexiconApi;
  let lighthouse: string;
  let start: string;

  const copyOf = (example: string) => {
    const dir = path.join(work, example);
    fs.cpSync(path.join(examples, example), dir, {
      recursive: true,
      filter: (src) => !/\.(hxg|out)$|GameInfo\.txt$/.test(src),
    });
    return dir;
  };
  const rooms = () =>
    api.map
      .shown()
      ?.map.rooms.map((r) => r.name)
      .sort() ?? [];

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
    await vscode.commands.executeCommand("hexicon.restartLanguageServer");
    work = fs.mkdtempSync(path.join(os.tmpdir(), "hexicon-map-"));
    lighthouse = copyOf("lighthouse");
    start = path.join(lighthouse, "start.hxn");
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

  it("draws a game's rooms and the ways between them", async () => {
    assert.ok(await api.map.show(vscode.Uri.file(start)));
    const shown = api.map.shown();
    assert.ok(shown, "no map shown");
    assert.deepStrictEqual(rooms(), ["lampRoom", "lighthouseBase", "shore"]);
    assert.strictEqual(shown.map.start, "shore");
    assert.strictEqual(shown.layout.lines.length, 2);
    assert.ok(
      shown.layout.lines.some((l) => l.door),
      "the lighthouse's door",
    );
  });

  it("is drawn again as the game's source is edited, unsaved", async () => {
    const doc = await vscode.workspace.openTextDocument(start);
    await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
    const edit = new vscode.WorkspaceEdit();
    edit.insert(
      doc.uri,
      new vscode.Position(doc.lineCount, 0),
      "\ncellar: Room 'Cellar'\n    up = lighthouseBase\n;\n",
    );
    await vscode.workspace.applyEdit(edit);
    await until(() => rooms().includes("cellar"), "the cellar on the map");
    const cellar = api.map
      .shown()!
      .layout.lines.find((l) => l.from.room === "cellar");
    assert.ok(cellar, "no way from the cellar");
    assert.strictEqual(cellar.back, null, "a way up, with none back down");
    await vscode.commands.executeCommand("workbench.action.files.revert");
    await until(() => !rooms().includes("cellar"), "the cellar gone again");
  });

  it("marks the room whose source the cursor is in", async () => {
    const editor = await vscode.window.showTextDocument(
      await vscode.workspace.openTextDocument(start),
      vscode.ViewColumn.One,
    );
    const lamp = api.map.shown()!.map.rooms.find((r) => r.name === "lampRoom")!;
    const at = new vscode.Position(lamp.line + 2, 0);
    editor.selection = new vscode.Selection(at, at);
    await until(
      () => api.map.shown()?.current === "lampRoom",
      "the lamp room marked",
    );
  });

  it("opens a room's source where it is written", async () => {
    await api.map.openRoom("lighthouseBase");
    const editor = vscode.window.activeTextEditor;
    const base = api.map
      .shown()!
      .map.rooms.find((r) => r.name === "lighthouseBase")!;
    assert.strictEqual(
      editor?.document.uri.fsPath,
      vscode.Uri.file(start).fsPath,
    );
    assert.strictEqual(editor?.selection.active.line, base.line);
    assert.match(
      editor!.document.lineAt(base.line).text,
      /^lighthouseBase: Room/,
    );
  });

  it("draws a game written in English", async () => {
    const harbor = copyOf("harbor");
    assert.ok(
      await api.map.show(vscode.Uri.file(path.join(harbor, "start.hxe"))),
    );
    assert.deepStrictEqual(rooms(), ["office", "quay"]);
    assert.strictEqual(api.map.shown()?.map.start, "quay");
    const [line] = api.map.shown()!.layout.lines;
    assert.deepStrictEqual(
      [line.from.direction, line.back?.direction],
      ["north", "south"],
    );
  });
});
