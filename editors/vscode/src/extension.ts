import * as vscode from "vscode";

import { registerBuildCommands } from "./build/commands";
import { registerViews } from "./views/views";

/**
 * The Hexicon extension. Its languages, grammars, snippets, and the
 * manifest's schema are declared in package.json; here are building,
 * playing, and the views of what the hexicon program says of a game.
 */
export function activate(context: vscode.ExtensionContext): void {
  registerBuildCommands(context);
  registerViews(context);
}

export function deactivate(): void {}
