import * as vscode from "vscode";

import { registerBuildCommands } from "./build/commands";
import { registerPlayerCommands } from "./player/commands";
import { PlayerProvider, playerEvents, sessionOf } from "./player/editor";
import { registerTesting, Testing } from "./testing/controller";
import { registerViews } from "./views/views";

/** What the extension offers other code, such as its own tests. */
export interface HexiconApi {
  /** Each command played, and each time a game waits, in a player tab. */
  playerEvents: typeof playerEvents;
  /** The game being played from a game file, if it is open. */
  sessionOf: typeof sessionOf;
  /** The games' tests, in the Testing view. */
  testing: Testing;
}

/**
 * The Hexicon extension. Its languages, grammars, snippets, and the
 * manifest's schema are declared in package.json; here are building,
 * playing in a tab or a terminal, the games' tests in the Testing view,
 * and the views of what the hexicon program says of a game.
 */
export function activate(context: vscode.ExtensionContext): HexiconApi {
  registerBuildCommands(context);
  registerViews(context);
  registerPlayerCommands(context);
  context.subscriptions.push(PlayerProvider.register(context));
  const testing = registerTesting(context);
  return { playerEvents, sessionOf, testing };
}

export function deactivate(): void {}
