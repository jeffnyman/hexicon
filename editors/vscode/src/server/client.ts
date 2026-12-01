import * as path from "node:path";
import * as vscode from "vscode";
import {
  LanguageClient,
  LanguageClientOptions,
  ServerOptions,
} from "vscode-languageclient/node";

import { checkProgramVersion, findProgram } from "../common/program";

/**
 * The language server, `hexicon lsp`, in the hexicon program: problems as
 * the build gives them, with the editor's unsaved text, and the outline of
 * each source. The client sends it the Hexicon and English sources the
 * editor has open, and tells it when a manifest changes; and it opens the
 * files built into hexicon, which it names `hexicon:/hexad/thing.hxn`,
 * with the server's `hexicon/source`.
 */
export const BUILT_IN_SCHEME = "hexicon";
const SOURCE_REQUEST = "hexicon/source";

let client: LanguageClient | undefined;

/** Those who hear a notification of the server's, by its method: heard by each server started. */
const listeners: { method: string; handler: (params: unknown) => void }[] = [];

/** Whether the server is running, to be asked. */
export function serverIsRunning(): boolean {
  return client?.isRunning() ?? false;
}

/** Ask the server something; undefined if it is not running. */
export async function serverRequest<T>(
  method: string,
  params: unknown,
): Promise<T | undefined> {
  if (!client?.isRunning()) {
    return undefined;
  }
  return client.sendRequest<T>(method, params);
}

/** Hear a notification of the server's, from this server and any started later. */
export function onServerNotification(
  method: string,
  handler: (params: unknown) => void,
): vscode.Disposable {
  const listener = { method, handler };
  listeners.push(listener);
  const now = client?.isRunning()
    ? client.onNotification(method, handler)
    : undefined;
  return {
    dispose: () => {
      listeners.splice(listeners.indexOf(listener), 1);
      now?.dispose();
    },
  };
}

function config() {
  return vscode.workspace.getConfiguration("hexicon");
}

/** Start the server, unless the settings say not to or there is no program. */
async function start(): Promise<void> {
  if (!config().get<boolean>("languageServer.enabled", true)) {
    return;
  }
  const program = findProgram();
  if (!program) {
    // Building says so, and how to say where it is; starting quietly
    // without it keeps the languages working.
    return;
  }
  // Started all the same: an older one may still do much of what is asked.
  void checkProgramVersion(program);
  // Standard input and output, with no transport named: naming it makes
  // the client add --stdio to the arguments, which hexicon lsp does not
  // take.
  const serverOptions: ServerOptions = {
    command: program.path,
    args: ["lsp"],
    options: { cwd: path.dirname(program.path) },
  };
  const clientOptions: LanguageClientOptions = {
    documentSelector: [
      { scheme: "file", language: "hexicon" },
      { scheme: "file", language: "hexicon-english" },
      { scheme: BUILT_IN_SCHEME, language: "hexicon" },
    ],
    synchronize: {
      fileEvents: vscode.workspace.createFileSystemWatcher("**/hexicon.toml"),
    },
    outputChannelName: "Hexicon Language Server",
  };
  client = new LanguageClient(
    "hexicon",
    "Hexicon Language Server",
    serverOptions,
    clientOptions,
  );
  await client.start();
  for (const { method, handler } of listeners) {
    client.onNotification(method, handler);
  }
}

async function stop(): Promise<void> {
  const running = client;
  client = undefined;
  if (running) {
    await running.stop().catch(() => undefined);
    await running.dispose().catch(() => undefined);
  }
}

/** The text of a file built into hexicon, from the server. */
class BuiltInFiles implements vscode.TextDocumentContentProvider {
  async provideTextDocumentContent(uri: vscode.Uri): Promise<string> {
    if (!client?.isRunning()) {
      return `// ${uri.toString()} is built into hexicon, and the language server, which opens it, is not running.`;
    }
    const answer = await client.sendRequest<{ text: string }>(SOURCE_REQUEST, {
      uri: uri.toString(),
    });
    return answer.text;
  }
}

export async function registerLanguageServer(
  context: vscode.ExtensionContext,
): Promise<void> {
  // Restarts take turns: one asked for while another runs waits for it,
  // so a server is never stopped while it is still starting.
  let turn: Promise<void> = Promise.resolve();
  const restart = (): Promise<void> => {
    turn = turn
      .catch(() => undefined)
      .then(async () => {
        await stop();
        await start();
      });
    return turn;
  };
  context.subscriptions.push(
    vscode.workspace.registerTextDocumentContentProvider(
      BUILT_IN_SCHEME,
      new BuiltInFiles(),
    ),
    vscode.commands.registerCommand("hexicon.restartLanguageServer", restart),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (
        event.affectsConfiguration("hexicon.path") ||
        event.affectsConfiguration("hexicon.languageServer.enabled")
      ) {
        void restart();
      }
    }),
    { dispose: () => void stop() },
  );
  try {
    turn = start();
    await turn;
  } catch (error) {
    vscode.window.showWarningMessage(
      `The Hexicon language server did not start: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
