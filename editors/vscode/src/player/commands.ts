import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";

import { gameToPlay } from "../build/commands";
import {
  addToList,
  findProject,
  readManifest,
  sourceFile,
  withScenarios,
} from "../common/project";
import {
  activeSession,
  PLAYER_VIEW,
  playerEvents,
  Session,
  sessionOf,
} from "./editor";
import { commandsOf, scenarioName, scenarioSource } from "./scenario";

/**
 * Open a game in the player, beside the editor; if it is open already,
 * show it and play it again from its start.
 */
export async function openInPlayer(game: string): Promise<void> {
  const open = sessionOf(game);
  if (open) {
    open.panel.reveal(undefined, true);
    await open.restart();
    return;
  }
  await vscode.commands.executeCommand(
    "vscode.openWith",
    vscode.Uri.file(game),
    PLAYER_VIEW,
    { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
  );
}

/** Build a game and play it in the player; or, given a game file, play that. */
async function play(uri?: vscode.Uri): Promise<void> {
  const game = await gameToPlay(uri);
  if (game) {
    await openInPlayer(game.image);
  }
}

/** The game being played, or undefined after saying there is none. */
function playing(): Session | undefined {
  const session = activeSession();
  if (!session) {
    vscode.window.showErrorMessage(
      "No game is being played: Hexicon: Play opens one.",
    );
  }
  return session;
}

/**
 * Enter commands in a game once it has started again: the page that
 * plays it is made anew, so they wait until it waits for the first.
 */
function enterOnceStarted(session: Session, commands: string[]): void {
  const listening = playerEvents((event) => {
    if (
      event.kind === "waiting" &&
      event.game.fsPath === session.game.fsPath
    ) {
      listening.dispose();
      session.enter(commands);
    }
  });
}

/**
 * Play a game again from its start and enter a script's commands: an
 * event script, as `hexicon run --script` reads, or a command a line.
 */
async function replayCommands(script?: string | vscode.Uri): Promise<void> {
  const session = playing();
  if (!session) {
    return;
  }
  let file = script instanceof vscode.Uri ? script.fsPath : script;
  if (!file) {
    const picked = await vscode.window.showOpenDialog({
      canSelectMany: false,
      defaultUri: vscode.Uri.file(path.dirname(session.game.fsPath)),
      filters: { "Command scripts": ["txt", "cmd"], "All files": ["*"] },
      title: "Commands to play",
    });
    file = picked?.[0]?.fsPath;
  }
  if (!file) {
    return;
  }
  const commands = commandsOf(fs.readFileSync(file, "utf8"));
  if (commands.length === 0) {
    vscode.window.showErrorMessage(`${path.basename(file)} has no commands.`);
    return;
  }
  enterOnceStarted(session, commands);
  await session.restart();
}

/**
 * Write the commands played since the game last started as a scenario,
 * in the game's tests: in its first test source in Hexicon, or in a new
 * one, which the manifest then names among its tests, with Hexad's
 * scenarios extension.
 */
async function makeScenario(about?: string): Promise<string | undefined> {
  const session = playing();
  if (!session) {
    return undefined;
  }
  const commands = session.commands.filter((c) => c.trim() !== "");
  if (commands.length === 0) {
    vscode.window.showErrorMessage(
      "Nothing has been played since the game started: play some commands, then make the scenario.",
    );
    return undefined;
  }
  const project = findProject(session.game.fsPath);
  if (!project) {
    vscode.window.showErrorMessage(
      `${path.basename(session.game.fsPath)} is in no game's folder: there is no hexicon.toml to name its tests.`,
    );
    return undefined;
  }
  about ??= await vscode.window.showInputBox({
    title: "Make a Scenario",
    prompt: `What do these ${commands.length} commands test?`,
    value: "the way through",
  });
  if (!about?.trim()) {
    return undefined;
  }

  const manifestText = fs.readFileSync(project.manifest, "utf8");
  const manifest = readManifest(manifestText);
  const existing = manifest.tests?.names
    .map(sourceFile)
    .find((file) => file.toLowerCase().endsWith(".hxn"));
  let target: string;
  let newManifest = manifestText;
  if (existing) {
    target = path.join(project.dir, existing);
  } else {
    let stem = "tests";
    for (let n = 2; fs.existsSync(path.join(project.dir, `${stem}.hxn`)); n++) {
      stem = `tests${n}`;
    }
    target = path.join(project.dir, `${stem}.hxn`);
    const added = addToList(manifestText, "tests", stem);
    if (!added) {
      vscode.window.showErrorMessage(
        "The manifest is not a game's, so it cannot name the scenario's source among its tests.",
      );
      return undefined;
    }
    newManifest = withScenarios(added);
  }

  const before = fs.existsSync(target)
    ? fs.readFileSync(target, "utf8")
    : "// The game's scenarios, which hexicon test plays.\n\nimport hexad;\n";
  const name = scenarioName(about, (n) =>
    new RegExp(`^${n}\\s*:`, "m").test(before),
  );
  const text =
    before.replace(/\s*$/, "\n\n") +
    scenarioSource(name, about.trim(), commands);
  fs.writeFileSync(target, text, "utf8");

  if (newManifest !== manifestText) {
    // Through its document, so that an editor showing it shows the
    // change, and it can be undone.
    const doc = await vscode.workspace.openTextDocument(project.manifest);
    const edit = new vscode.WorkspaceEdit();
    edit.replace(
      doc.uri,
      new vscode.Range(
        doc.positionAt(0),
        doc.positionAt(doc.getText().length),
      ),
      newManifest,
    );
    await vscode.workspace.applyEdit(edit);
    await doc.save();
  }

  const editor = await vscode.window.showTextDocument(vscode.Uri.file(target), {
    viewColumn: vscode.ViewColumn.One,
  });
  const line = text.split("\n").findIndex((l) => l.startsWith(`${name}:`));
  const at = new vscode.Position(Math.max(line, 0), 0);
  editor.selection = new vscode.Selection(at, at);
  editor.revealRange(new vscode.Range(at, at), vscode.TextEditorRevealType.InCenter);
  return target;
}

export function registerPlayerCommands(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand("hexicon.play", play),
    vscode.commands.registerCommand("hexicon.playAgain", async () => {
      await playing()?.restart();
    }),
    vscode.commands.registerCommand("hexicon.replayCommands", replayCommands),
    vscode.commands.registerCommand("hexicon.makeScenario", makeScenario),
  );
}
