import * as assert from "assert";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as vscode from "vscode";
import { after, before, describe, it } from "mocha";

import type { HexiconApi } from "../extension";
import type { PlayerEvent } from "../player/editor";
import { repoDir } from "./paths";

/**
 * The player, in VS Code, playing copies of the guide's games with the
 * page and the WebAssembly build the extension carries, and the hexicon
 * this repository builds. Its games' files go to a folder of the tests'
 * own. Without the build, these are skipped.
 */
const EXE = process.platform === "win32" ? ".exe" : "";
const hexicon = path.join(repoDir, "target", "release", "hexicon" + EXE);
const examples = path.join(repoDir, "docs", "guide", "examples");

let work: string;
let api: HexiconApi;

function copyOf(example: string): string {
  const dir = path.join(work, example);
  fs.cpSync(path.join(examples, example), dir, {
    recursive: true,
    filter: (src) => !/\.(hxg|out)$|GameInfo\.txt$/.test(src),
  });
  return dir;
}

/** The next event from a game's player that passes the test. */
function next(
  game: string,
  test: (event: PlayerEvent) => boolean,
  what: string,
  timeout = 30_000,
): Promise<PlayerEvent> {
  const file = vscode.Uri.file(game).fsPath;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      listening.dispose();
      reject(new Error(`no ${what} in ${timeout} ms`));
    }, timeout);
    const listening = api.playerEvents((event) => {
      if (event.game.fsPath === file && test(event)) {
        clearTimeout(timer);
        listening.dispose();
        resolve(event);
      }
    });
  });
}

/** The text the game shows before it next waits. */
const waitingFor = (game: string, text: RegExp, what: string) =>
  next(game, (e) => e.kind === "waiting" && text.test(e.text ?? ""), what);

/**
 * Play commands in a game's tab, and give what the game showed after the
 * last of them, once it waits again.
 */
function playCommands(game: string, commands: string[]): Promise<string> {
  const file = vscode.Uri.file(game).fsPath;
  const session = api.sessionOf(game);
  assert.ok(session, "no session for the game");
  return new Promise((resolve, reject) => {
    let played = 0;
    const timer = setTimeout(() => {
      listening.dispose();
      reject(new Error(`only ${played} of ${commands.length} commands played`));
    }, 30_000);
    const listening = api.playerEvents((event) => {
      if (event.game.fsPath !== file) {
        return;
      }
      if (event.kind === "played") {
        played++;
      } else if (played >= commands.length) {
        clearTimeout(timer);
        listening.dispose();
        resolve(event.text ?? "");
      }
    });
    session.enter(commands);
  });
}

describe("Playing in a tab", function () {
  this.timeout(120_000);

  before(async function () {
    if (
      !fs.existsSync(hexicon) ||
      !fs.existsSync(path.join(__dirname, "..", "..", "player", "main.js"))
    ) {
      if (process.env.HEXICON_REQUIRED) {
        throw new Error("no hexicon, or no player page: build them first");
      }
      this.skip();
    }
    api = (await vscode.extensions
      .getExtension("jeffnyman.hexicon")
      ?.activate()) as HexiconApi;
    await vscode.workspace
      .getConfiguration("hexicon")
      .update("path", hexicon, vscode.ConfigurationTarget.Global);
    work = fs.mkdtempSync(path.join(os.tmpdir(), "hexicon-play-"));
    process.env.HEXICON_GAMES_FOLDER = path.join(work, "games");
  });

  after(async () => {
    delete process.env.HEXICON_GAMES_FOLDER;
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
  let game: string;

  it("builds a game and plays it in a tab", async () => {
    lighthouse = copyOf("lighthouse");
    game = path.join(lighthouse, "lighthouse.hxg");
    const started = waitingFor(game, /The storm has been building/, "opening");
    await vscode.commands.executeCommand(
      "hexicon.play",
      vscode.Uri.file(path.join(lighthouse, "start.hxn")),
    );
    const opening = await started;
    assert.match(opening.text ?? "", /Rocky Shore/);
    assert.ok(api.sessionOf(game), "no session for the game");
  });

  it("plays the commands it is given, and knows them", async () => {
    const shown = await playCommands(game, ["x box", "open box"]);
    assert.match(shown, /brass key/i);
    assert.deepStrictEqual(api.sessionOf(game)?.commands, [
      "x box",
      "open box",
    ]);
  });

  it("saves a game, where Hexicon's player keeps it, and restores it", async () => {
    const saved = path.join(work, "games", "lighthouse", "first.hxs");
    const window = vscode.window as unknown as Record<string, unknown>;
    const showSaveDialog = window.showSaveDialog;
    const showOpenDialog = window.showOpenDialog;
    try {
      window.showSaveDialog = async () => vscode.Uri.file(saved);
      await playCommands(game, ["take key", "save"]);
      assert.ok(fs.existsSync(saved), `nothing saved at ${saved}`);

      // From the start again, where the key is in the box; then restored,
      // with the key held.
      const opening = waitingFor(
        game,
        /The storm has been building/,
        "opening again",
      );
      await vscode.commands.executeCommand("hexicon.playAgain");
      await opening;
      assert.doesNotMatch(
        await playCommands(game, ["inventory"]),
        /brass key/i,
      );
      window.showOpenDialog = async () => [vscode.Uri.file(saved)];
      await playCommands(game, ["restore"]);
      assert.match(await playCommands(game, ["inventory"]), /brass key/i);
    } finally {
      window.showSaveDialog = showSaveDialog;
      window.showOpenDialog = showOpenDialog;
    }
  });

  it("keeps a game's files in a folder of its own name, spaces and all", async () => {
    const spaced = path.join(work, "spaced", "The Lighthouse.hxg");
    fs.mkdirSync(path.dirname(spaced), { recursive: true });
    fs.copyFileSync(game, spaced);
    const opening = waitingFor(
      spaced,
      /The storm has been building/,
      "opening",
    );
    await vscode.commands.executeCommand(
      "hexicon.play",
      vscode.Uri.file(spaced),
    );
    await opening;

    const folder = path.join(work, "games", "The Lighthouse");
    const window = vscode.window as unknown as Record<string, unknown>;
    const showSaveDialog = window.showSaveDialog;
    let offered: string | undefined;
    try {
      window.showSaveDialog = async (options: vscode.SaveDialogOptions) => {
        offered = options.defaultUri?.fsPath;
        return vscode.Uri.file(path.join(folder, "spaced.hxs"));
      };
      await playCommands(spaced, ["save"]);
    } finally {
      window.showSaveDialog = showSaveDialog;
    }
    assert.strictEqual(
      path.dirname(offered ?? ""),
      vscode.Uri.file(folder).fsPath,
    );
    assert.ok(fs.existsSync(path.join(folder, "spaced.hxs")));
    api.sessionOf(spaced)?.panel.dispose();
  });

  it("makes a scenario of the session, which hexicon test plays", async () => {
    const opening = waitingFor(game, /The storm has been building/, "opening");
    await vscode.commands.executeCommand("hexicon.playAgain");
    await opening;
    await playCommands(game, ["open box", "take key"]);

    // The scenario is written in a source made for it, which the
    // manifest then names among its tests, with the scenarios extension.
    const file = await vscode.commands.executeCommand<string>(
      "hexicon.makeScenario",
      "getting the key",
    );
    assert.strictEqual(path.basename(file ?? ""), "tests.hxn");
    const source = fs.readFileSync(file!, "utf8");
    assert.match(source, /^gettingKeyScenario: Scenario 'getting the key'$/m);
    assert.match(source, /^\+ Step 'open box';$/m);
    assert.match(source, /^\+ Step 'take key';$/m);
    const manifest = fs.readFileSync(
      path.join(lighthouse, "hexicon.toml"),
      "utf8",
    );
    assert.match(manifest, /^tests = \["tests"\]$/m);
    assert.match(manifest, /"extensions\/scenarios"/);

    const tested = spawnSync(hexicon, ["test"], {
      cwd: lighthouse,
      encoding: "utf8",
    });
    assert.strictEqual(tested.status, 0, tested.stdout + tested.stderr);
    assert.match(tested.stdout, /passed\s+getting the key \(2 steps\)/);
  });

  it("replays a script of commands, from the start", async () => {
    const script = path.join(lighthouse, "walk.txt");
    const commands = fs
      .readFileSync(script, "utf8")
      .split(/\r?\n/)
      .filter((l) => l.startsWith("<line>"));
    const file = vscode.Uri.file(game).fsPath;
    const all = new Promise<void>((resolve, reject) => {
      let played = 0;
      const timer = setTimeout(() => {
        listening.dispose();
        reject(
          new Error(`only ${played} of ${commands.length} commands played`),
        );
      }, 60_000);
      const listening = api.playerEvents((event) => {
        if (
          event.game.fsPath === file &&
          event.kind === "played" &&
          ++played === commands.length
        ) {
          clearTimeout(timer);
          listening.dispose();
          resolve();
        }
      });
    });
    await vscode.commands.executeCommand(
      "hexicon.replayCommands",
      vscode.Uri.file(script),
    );
    await all;
    assert.strictEqual(api.sessionOf(game)?.commands.length, commands.length);
  });

  it("plays a game of choices alone, choosing by number", async () => {
    // It is built from The Locked House's sources, beside it.
    copyOf("house");
    const house = copyOf("house-only");
    const houseGame = path.join(house, "house-only.hxg");
    const opened = next(
      houseGame,
      (e) => e.kind === "waiting",
      "the first choices",
    );
    await vscode.commands.executeCommand(
      "hexicon.play",
      vscode.Uri.file(path.join(house, "only.hxn")),
    );
    await opened;
    await playCommands(houseGame, ["1"]);
    const commands = api.sessionOf(houseGame)?.commands ?? [];
    assert.strictEqual(commands.length, 1, "the choice was not played");
    assert.notStrictEqual(
      commands[0],
      "1",
      "a choice is played as its command",
    );
  });

  it("plays the game again from its start when it is built again", async () => {
    const opening = waitingFor(
      game,
      /The storm has been building/,
      "opening after the build",
    );
    await vscode.commands.executeCommand(
      "hexicon.build",
      vscode.Uri.file(path.join(lighthouse, "start.hxn")),
    );
    await opening;
    assert.deepStrictEqual(api.sessionOf(game)?.commands, []);
  });
});
