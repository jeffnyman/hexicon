import * as assert from "assert";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as vscode from "vscode";
import { after, before, describe, it } from "mocha";

import type { BuildResult } from "../build/commands";
import type { HexiconApi } from "../extension";
import { repoDir } from "./paths";

/**
 * The language server, `hexicon lsp`, in VS Code: the hexicon this
 * repository builds, on copies of the guide's games. Without it, these
 * are skipped.
 */
const EXE = process.platform === "win32" ? ".exe" : "";
const hexicon = path.join(repoDir, "target", "release", "hexicon" + EXE);
const examples = path.join(repoDir, "docs", "guide", "examples");

let work: string;

function copyOf(example: string): string {
  const dir = path.join(work, example);
  fs.cpSync(path.join(examples, example), dir, {
    recursive: true,
    filter: (src) => !/\.(hxg|out)$|GameInfo\.txt$/.test(src),
  });
  return dir;
}

/** The problems a file has once the test passes, waiting for them to change. */
function problemsWhen(
  file: string,
  test: (problems: vscode.Diagnostic[]) => boolean,
  what: string,
  timeout = 60_000,
): Promise<vscode.Diagnostic[]> {
  const uri = vscode.Uri.file(file);
  const now = vscode.languages.getDiagnostics(uri);
  if (test(now)) {
    return Promise.resolve(now);
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      listening.dispose();
      reject(
        new Error(
          `${what}: not in ${timeout} ms; have ${JSON.stringify(vscode.languages.getDiagnostics(uri).map((d) => d.message))}`,
        ),
      );
    }, timeout);
    const listening = vscode.languages.onDidChangeDiagnostics((event) => {
      if (event.uris.some((u) => u.fsPath === uri.fsPath)) {
        const problems = vscode.languages.getDiagnostics(uri);
        if (test(problems)) {
          clearTimeout(timer);
          listening.dispose();
          resolve(problems);
        }
      }
    });
  });
}

describe("The language server", function () {
  this.timeout(180_000);

  before(async function () {
    if (!fs.existsSync(hexicon)) {
      if (process.env.HEXICON_REQUIRED) {
        throw new Error(`no hexicon at ${hexicon}`);
      }
      this.skip();
    }
    const api = (await vscode.extensions
      .getExtension("jeffnyman.hexicon")
      ?.activate()) as HexiconApi;
    await api.serverReady;
    await vscode.workspace
      .getConfiguration("hexicon")
      .update("path", hexicon, vscode.ConfigurationTarget.Global);
    await vscode.commands.executeCommand("hexicon.restartLanguageServer");
    work = fs.mkdtempSync(path.join(os.tmpdir(), "hexicon-server-"));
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

  let lighthouse: string;
  let start: string;

  it("shows an open source's problems, and clears them when it is mended and saved", async () => {
    lighthouse = copyOf("lighthouse");
    start = path.join(lighthouse, "start.hxn");
    const text = fs.readFileSync(start, "utf8");
    fs.writeFileSync(
      start,
      text.replace("    north = lighthouseDoor", "    north = lighthouseDor"),
    );

    const doc = await vscode.workspace.openTextDocument(start);
    await vscode.window.showTextDocument(doc);
    const [problem] = await problemsWhen(
      start,
      (p) => p.some((d) => /lighthouseDor/.test(d.message)),
      "the misspelling's warning",
    );
    assert.strictEqual(problem.source, "hexicon");
    assert.strictEqual(problem.severity, vscode.DiagnosticSeverity.Warning);
    assert.strictEqual(
      doc.lineAt(problem.range.start.line).text.trim(),
      "north = lighthouseDor",
    );
    // The server says where on the line it is: the name misspelled.
    assert.strictEqual(doc.getText(problem.range), "lighthouseDor");

    const edit = new vscode.WorkspaceEdit();
    const line = problem.range.start.line;
    edit.replace(doc.uri, doc.lineAt(line).range, "    north = lighthouseDoor");
    await vscode.workspace.applyEdit(edit);
    await doc.save();
    await problemsWhen(start, (p) => p.length === 0, "no problems once mended");
  });

  it("outlines a source: its objects, nested as they are placed, and their members", async () => {
    const symbols = await vscode.commands.executeCommand<
      vscode.DocumentSymbol[]
    >("vscode.executeDocumentSymbolProvider", vscode.Uri.file(start));
    assert.ok(symbols && symbols.length > 0, "no outline");
    const shore = symbols.find((s) => s.name === "shore");
    assert.ok(shore, `no shore in ${symbols.map((s) => s.name).join(", ")}`);
    assert.strictEqual(shore.kind, vscode.SymbolKind.Object);
    const inShore = shore.children.map((c) => c.name);
    assert.ok(
      inShore.includes("lighthouseDoor"),
      `in the shore: ${inShore.join(", ")}`,
    );
    assert.ok(inShore.includes("north"), `in the shore: ${inShore.join(", ")}`);
  });

  it("opens a file built into hexicon, as Hexicon", async () => {
    const doc = await vscode.workspace.openTextDocument(
      vscode.Uri.parse("hexicon:/hexad/thing.hxn"),
    );
    assert.strictEqual(doc.languageId, "hexicon");
    assert.match(doc.getText(), /^class Thing:/m);
  });

  it("shows the problems of the game's sources that are not open, once", async () => {
    // A game with a second source, which the editor never opens, with a
    // misspelling; made whole before the server first sees it, since the
    // tests' folder is outside the workspace, whose manifests are watched.
    const game = path.join(work, "two-sources");
    fs.cpSync(lighthouse, game, { recursive: true });
    const rooms = path.join(game, "rooms.hxn");
    fs.writeFileSync(
      rooms,
      "import hexad;\n\ncellar: Room 'Cellar'\n    up = lighthouseBas\n;\n",
    );
    const manifest = path.join(game, "hexicon.toml");
    fs.writeFileSync(
      manifest,
      fs
        .readFileSync(manifest, "utf8")
        .replace('sources = ["start"]', 'sources = ["start", "rooms"]'),
    );
    const misspelled = (p: vscode.Diagnostic[]) =>
      p.filter((d) => /lighthouseBas\b/.test(d.message));

    const gameStart = path.join(game, "start.hxn");
    await vscode.window.showTextDocument(
      await vscode.workspace.openTextDocument(gameStart),
    );
    const fromServer = await problemsWhen(
      rooms,
      (p) => misspelled(p).length > 0,
      "the unopened source's warning",
    );
    assert.strictEqual(misspelled(fromServer)[0].source, "hexicon");

    // A build finds it too, and leaves it to the server.
    const result = await vscode.commands.executeCommand<BuildResult>(
      "hexicon.build",
      vscode.Uri.file(gameStart),
    );
    assert.ok(result?.ok);
    await new Promise((resolve) => setTimeout(resolve, 500));
    assert.strictEqual(
      misspelled(vscode.languages.getDiagnostics(vscode.Uri.file(rooms)))
        .length,
      1,
      "shown twice",
    );
  });

  it("shows each problem once, when a build shows it too", async () => {
    const text = fs.readFileSync(start, "utf8");
    const doc = await vscode.workspace.openTextDocument(start);
    const edit = new vscode.WorkspaceEdit();
    const at = text
      .split(/\r?\n/)
      .findIndex((l) => l === "    north = lighthouseDoor");
    edit.replace(doc.uri, doc.lineAt(at).range, "    north = lighthouseDor");
    await vscode.workspace.applyEdit(edit);

    // Building saves it, so the server compiles it as well.
    const result = await vscode.commands.executeCommand<BuildResult>(
      "hexicon.build",
      vscode.Uri.file(start),
    );
    assert.ok(result?.ok);
    const problems = await problemsWhen(
      start,
      (p) => p.some((d) => /lighthouseDor/.test(d.message)),
      "the misspelling's warning",
    );
    await new Promise((resolve) => setTimeout(resolve, 500));
    const shown = vscode.languages
      .getDiagnostics(vscode.Uri.file(start))
      .filter((d) => /lighthouseDor/.test(d.message));
    assert.strictEqual(shown.length, 1, "shown twice");
    assert.strictEqual(shown[0].source, "hexicon", "the server's");
    void problems;
  });
});
