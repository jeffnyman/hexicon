import * as vscode from "vscode";

import { registerBuildCommands } from "./build/commands";
import { registerProblems } from "./build/problems";
import { registerPlayerCommands } from "./player/commands";
import { MapApi, registerMap } from "./map/panel";
import { PlayerProvider, playerEvents, sessionOf } from "./player/editor";
import { ReferenceApi, registerReference } from "./doc/viewer";
import { registerLanguageServer } from "./server/client";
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
  /** Settled once the language server has started, or not started. */
  serverReady: Promise<void>;
  /** The reference of a game, or of Hexad, in a panel. */
  reference: ReferenceApi;
  /** A game's map, in a panel. */
  map: MapApi;
}

/**
 * The Hexicon extension. Its languages, grammars, snippets, and the
 * manifest's schema are declared in package.json; here are building,
 * playing in a tab or a terminal, the games' tests in the Testing view,
 * the language server, the reference, the map, and the views of what the
 * hexicon program says of a game.
 */
export function activate(context: vscode.ExtensionContext): HexiconApi {
  registerProblems(context);
  registerBuildCommands(context);
  registerViews(context);
  registerPlayerCommands(context);
  context.subscriptions.push(PlayerProvider.register(context));
  const testing = registerTesting(context);
  const reference = registerReference(context);
  const map = registerMap(context);
  // The language server starts beside the rest, which does not wait for it.
  const serverReady = registerLanguageServer(context);
  return { playerEvents, sessionOf, testing, serverReady, reference, map };
}

export function deactivate(): void {}
