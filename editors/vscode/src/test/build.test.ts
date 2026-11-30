import * as assert from "assert";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as vscode from "vscode";
import { after, before, describe, it } from "mocha";

import { BuildResult } from "../build/commands";
import { repoDir } from "./paths";

/**
 * The commands, run in VS Code on copies of the guide's games, with the
 * hexicon this repository builds. Without that build, they are skipped.
 */
const EXE = process.platform === "win32" ? ".exe" : "";
const hexicon = path.join(repoDir, "target", "release", "hexicon" + EXE);
const examples = path.join(repoDir, "docs", "guide", "examples");

let work: string;

/** A copy of one of the guide's games, to change as a test likes. */
function copyOf(example: string): string {
  const dir = path.join(work, example);
  fs.cpSync(path.join(examples, example), dir, {
    recursive: true,
    filter: (src) => !/\.(hxg|out)$|GameInfo\.txt$/.test(src),
  });
  return dir;
}

/** A path as VS Code gives it back, with its drive in lower case. */
function asVsCode(file: string): string {
  return vscode.Uri.file(file).fsPath;
}

function problemsIn(file: string): vscode.Diagnostic[] {
  return vscode.languages.getDiagnostics(vscode.Uri.file(file));
}

describe("Building and running", function () {
  this.timeout(120_000);

  before(async function () {
    if (!fs.existsSync(hexicon)) {
      // On GitHub the program is built first, and these must run.
      if (process.env.HEXICON_REQUIRED) {
        throw new Error(`no hexicon at ${hexicon}`);
      }
      this.skip();
    }
    await vscode.extensions.getExtension("jeffnyman.hexicon")?.activate();
    await vscode.workspace
      .getConfiguration("hexicon")
      .update("path", hexicon, vscode.ConfigurationTarget.Global);
    work = fs.mkdtempSync(path.join(os.tmpdir(), "hexicon-build-"));
  });

  after(async () => {
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
    // VS Code may still hold a file there; what is left is in the
    // system's temporary folder, which is cleared in time.
    if (work) {
      try {
        fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 });
      } catch {
        // Left for the system.
      }
    }
  });

  it("builds a game, with no problems", async () => {
    const dir = copyOf("lighthouse");
    const result = await vscode.commands.executeCommand<BuildResult>(
      "hexicon.build",
      vscode.Uri.file(path.join(dir, "start.hxn")),
    );
    assert.ok(result?.ok, "the build failed");
    assert.strictEqual(
      result.image,
      asVsCode(path.join(dir, "lighthouse.hxg")),
    );
    assert.ok(fs.existsSync(result.image));
    assert.deepStrictEqual(problemsIn(path.join(dir, "start.hxn")), []);
  });

  it("shows a game's problems on their lines, and clears them when mended", async () => {
    // A warning, in a game that builds; then an error, in one that does
    // not. (A source the compiler cannot read to its end gives no
    // warnings of names, which are found after it is read.)
    const dir = copyOf("lighthouse");
    const start = path.join(dir, "start.hxn");
    const text = fs.readFileSync(start, "utf8");
    const misspelled = text.replace(
      "    north = lighthouseDoor",
      "    north = lighthouseDor",
    );
    fs.writeFileSync(start, misspelled);
    const warned = await vscode.commands.executeCommand<BuildResult>(
      "hexicon.build",
      vscode.Uri.file(start),
    );
    assert.ok(warned?.ok, "a warning does not stop the build");
    const [warning] = problemsIn(start);
    assert.ok(warning, "no warning");
    assert.strictEqual(warning.severity, vscode.DiagnosticSeverity.Warning);
    assert.match(warning.message, /lighthouseDor/);
    assert.match(warning.message, /did you mean "lighthouseDoor"/);
    const misspelledLine = misspelled
      .split("\n")
      .findIndex((l) => l.includes("lighthouseDor"));
    assert.strictEqual(warning.range.start.line, misspelledLine);
    assert.strictEqual(
      warning.range.start.character,
      4,
      "from the first character not a space",
    );

    fs.writeFileSync(start, text + '\nf() { local y; "<<y>>" }\n');
    const result = await vscode.commands.executeCommand<BuildResult>(
      "hexicon.build",
      vscode.Uri.file(start),
    );
    assert.ok(result && !result.ok, "the build should fail");
    const [error] = problemsIn(start);
    assert.strictEqual(error?.severity, vscode.DiagnosticSeverity.Error);
    assert.match(error.message, /expected ';'/);

    fs.writeFileSync(start, text);
    const mended = await vscode.commands.executeCommand<BuildResult>(
      "hexicon.build",
      vscode.Uri.file(start),
    );
    assert.ok(mended?.ok);
    assert.deepStrictEqual(problemsIn(start), []);
  });

  it("shows a problem in the manifest on the manifest", async () => {
    const dir = copyOf("lighthouse");
    const manifest = path.join(dir, "hexicon.toml");
    fs.appendFileSync(manifest, "\n[build]\ndebugg = true\n");
    const result = await vscode.commands.executeCommand<BuildResult>(
      "hexicon.build",
      vscode.Uri.file(manifest),
    );
    assert.ok(result && !result.ok);
    const [problem] = problemsIn(manifest);
    assert.match(problem.message, /unknown key "debugg"/);
  });

  it("shows a problem in a library built in on the game's manifest", async () => {
    const dir = copyOf("lighthouse");
    const manifest = path.join(dir, "hexicon.toml");
    const text = fs.readFileSync(manifest, "utf8");
    fs.writeFileSync(manifest, text.replace(/\[defines\][^[]*/, ""));
    const result = await vscode.commands.executeCommand<BuildResult>(
      "hexicon.build",
      vscode.Uri.file(manifest),
    );
    assert.ok(result && !result.ok);
    const [problem] = problemsIn(manifest);
    assert.match(problem.message, /LANGUAGE/);
    assert.match(problem.message, /\(<hexicon>\/hexad\/hexicon\.toml\)$/);
  });

  it("builds a game and plays it in a terminal", async () => {
    const dir = copyOf("lighthouse");
    await vscode.commands.executeCommand(
      "hexicon.playInTerminal",
      vscode.Uri.file(path.join(dir, "start.hxn")),
    );
    const terminal = vscode.window.terminals.find(
      (t) => t.name === "Hexicon: The Lighthouse",
    );
    assert.ok(terminal, "no terminal for the game");
    terminal.dispose();
  });

  it("starts a new game that builds", async () => {
    const folder = path.join(work, "new-game");
    const made = await vscode.commands.executeCommand<string>(
      "hexicon.newGame",
      folder,
      true,
    );
    assert.strictEqual(made, folder);
    assert.ok(fs.existsSync(path.join(folder, "start.hxn")));
    assert.match(
      fs.readFileSync(path.join(folder, "hexicon.toml"), "utf8"),
      /choices/,
    );
    const result = await vscode.commands.executeCommand<BuildResult>(
      "hexicon.build",
      vscode.Uri.file(path.join(folder, "start.hxn")),
    );
    assert.ok(result?.ok, "the new game did not build");
  });

  it("adds a source to a game, which still builds", async () => {
    const dir = copyOf("lighthouse");
    const manifest = path.join(dir, "hexicon.toml");
    const file = await vscode.commands.executeCommand<string>(
      "hexicon.addSource",
      "rooms",
      vscode.Uri.file(manifest),
    );
    assert.strictEqual(file, asVsCode(path.join(dir, "rooms.hxn")));
    assert.match(fs.readFileSync(file, "utf8"), /^import hexad;$/m);
    assert.match(
      fs.readFileSync(manifest, "utf8"),
      /sources = \["start", "rooms"\]/,
    );
    const result = await vscode.commands.executeCommand<BuildResult>(
      "hexicon.build",
      vscode.Uri.file(manifest),
    );
    assert.ok(result?.ok, "the game did not build with its new source");
  });

  it("shows the Hexicon a game's English becomes, all of it read together", async () => {
    const dir = copyOf("harbor");
    const doc = await vscode.commands.executeCommand<vscode.TextDocument>(
      "hexicon.showEnglish",
      vscode.Uri.file(path.join(dir, "start.hxe")),
    );
    assert.ok(doc);
    assert.strictEqual(doc.languageId, "hexicon");
    const text = doc.getText();
    assert.match(text, /^\/\/ start\.hxe$/m);
    assert.match(text, /^\/\/ tests\.hxe$/m);
    assert.match(text, /story: Story/);
  });

  it("says what in English could not be read", async () => {
    const dir = path.join(work, "bad-english");
    fs.mkdirSync(dir);
    const file = path.join(dir, "bad.hxe");
    fs.writeFileSync(file, "The lamp is a thingy in the Hall.\n");
    const doc = await vscode.commands.executeCommand<vscode.TextDocument>(
      "hexicon.showEnglish",
      vscode.Uri.file(file),
    );
    assert.match(
      doc?.getText() ?? "",
      /^\/\/ error: “thingy” is not a kind I know/m,
    );
  });

  it("describes and disassembles a game", async () => {
    const dir = copyOf("lighthouse");
    const result = await vscode.commands.executeCommand<BuildResult>(
      "hexicon.build",
      vscode.Uri.file(path.join(dir, "start.hxn")),
    );
    assert.ok(result?.image);
    const described = await vscode.commands.executeCommand<vscode.TextDocument>(
      "hexicon.describeGame",
      vscode.Uri.file(result.image),
    );
    assert.match(described?.getText() ?? "", /^format version/);
    const disassembled =
      await vscode.commands.executeCommand<vscode.TextDocument>(
        "hexicon.disassembleGame",
        vscode.Uri.file(result.image),
      );
    assert.match(disassembled?.getText() ?? "", /^function 0x/);
  });
});
