import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";

import { gamesFolder } from "./folders";
import {
  decode,
  filePath,
  gameFolder,
  kindFilter,
  listing,
  nameFromFile,
  gameNames,
} from "./names";

/**
 * Plays a game (.hxg) in an editor tab, with Hexicon's own web page and
 * its WebAssembly build, as a browser and Hexicon's player do. The page is
 * web/'s, copied into the extension's player folder when it is built; the
 * extension is its host as the player is (see webview/host.js), keeping
 * the game's files where the player keeps them.
 */
export const PLAYER_VIEW = "hexicon.player";

/** Something that happened in a player: a command played, or the game waiting, with what it has shown since it last waited. */
export interface PlayerEvent {
  game: vscode.Uri;
  kind: "played" | "waiting";
  command?: string;
  text?: string;
}

const events = new vscode.EventEmitter<PlayerEvent>();
export const playerEvents = events.event;

/** A game being played in a tab. */
export class Session {
  /** The commands played since the game last started. */
  commands: string[] = [];
  /** When the game file last loaded was written, to reload only for a change. */
  loaded?: number;

  constructor(
    readonly game: vscode.Uri,
    readonly panel: vscode.WebviewPanel,
    readonly restart: () => Promise<void>,
  ) {}

  /** Enter commands, one after another, each when the game waits. */
  enter(lines: string[]): void {
    for (const line of lines) {
      void this.panel.webview.postMessage({ type: "enter", line });
    }
  }
}

/** The games being played, by their files, the one last active last. */
const sessions = new Map<string, Session>();

/** Make a game's session the one last active. */
function touch(session: Session): void {
  sessions.delete(session.game.fsPath);
  sessions.set(session.game.fsPath, session);
}

/**
 * The game being played in a tab, if there is one: the active one, or
 * else the one last active of those still open.
 */
export function activeSession(): Session | undefined {
  const open = [...sessions.values()];
  return open.find((session) => session.panel.active) ?? open.at(-1);
}

/** The game being played from a game file, if it is open. */
export function sessionOf(game: string): Session | undefined {
  return sessions.get(vscode.Uri.file(game).fsPath);
}

/** Files outside a game's folder that the player chose in a dialog, which a game may write. */
const chosen = new Set<string>();

class GameDocument implements vscode.CustomDocument {
  constructor(readonly uri: vscode.Uri) {}
  dispose() {}
}

function config() {
  return vscode.workspace.getConfiguration("hexicon");
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export class PlayerProvider
  implements vscode.CustomReadonlyEditorProvider<GameDocument>
{
  static register(context: vscode.ExtensionContext): vscode.Disposable {
    return vscode.window.registerCustomEditorProvider(
      PLAYER_VIEW,
      new PlayerProvider(context),
      {
        webviewOptions: { retainContextWhenHidden: true },
        supportsMultipleEditorsPerDocument: false,
      },
    );
  }

  constructor(private readonly context: vscode.ExtensionContext) {}

  openCustomDocument(uri: vscode.Uri): GameDocument {
    return new GameDocument(uri);
  }

  async resolveCustomEditor(
    document: GameDocument,
    panel: vscode.WebviewPanel,
  ): Promise<void> {
    const game = document.uri.fsPath;
    const playerDir = vscode.Uri.joinPath(this.context.extensionUri, "player");
    const webviewDir = vscode.Uri.joinPath(
      this.context.extensionUri,
      "webview",
    );
    // The game, and its files' listing, where the page can load them.
    const stage = vscode.Uri.joinPath(
      this.context.globalStorageUri,
      "players",
      crypto.createHash("sha1").update(game).digest("hex").slice(0, 12),
    );
    panel.webview.options = {
      enableScripts: true,
      localResourceRoots: [playerDir, webviewDir, stage],
    };

    const disposables: vscode.Disposable[] = [];
    const load = async () => {
      try {
        session.commands = [];
        session.loaded = fs.statSync(game).mtimeMs;
        panel.webview.html = await this.html(panel.webview, game, stage);
      } catch (error) {
        panel.webview.html = `<!doctype html><html><body style="font-family: sans-serif; padding: 1em"><p>${escapeHtml(
          `${path.basename(game)} could not be played: ${error instanceof Error ? error.message : String(error)}`,
        )}</p></body></html>`;
      }
    };
    const session = new Session(document.uri, panel, load);
    touch(session);

    // Play the game again from its start when it is built again.
    const watcher = vscode.workspace.createFileSystemWatcher(
      new vscode.RelativePattern(
        vscode.Uri.file(path.dirname(game)),
        path.basename(game),
      ),
    );
    let timer: ReturnType<typeof setTimeout> | undefined;
    const changed = () => {
      if (!config().get<boolean>("player.reloadOnChange", true)) {
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          if (fs.statSync(game).mtimeMs !== session.loaded) {
            void load();
          }
        } catch {
          // Gone, or being written: the next change reloads it.
        }
      }, 300);
    };
    watcher.onDidChange(changed, null, disposables);
    watcher.onDidCreate(changed, null, disposables);
    disposables.push(watcher);

    panel.onDidChangeViewState(
      () => {
        if (panel.active) {
          touch(session);
        }
      },
      null,
      disposables,
    );

    panel.webview.onDidReceiveMessage(
      async (message: {
        type?: string;
        text?: string;
        value?: string;
        command?: string;
        message?: string;
      }) => {
        switch (message?.type) {
          case "ipc":
            await this.ipc(panel.webview, String(message.text ?? ""));
            break;
          case "settings":
            await this.context.globalState.update(
              "playerSettings",
              message.value,
            );
            break;
          case "played":
            session.commands.push(String(message.command ?? ""));
            events.fire({
              game: document.uri,
              kind: "played",
              command: message.command,
            });
            break;
          case "waiting":
            events.fire({
              game: document.uri,
              kind: "waiting",
              text: message.text,
            });
            break;
          case "failed":
            vscode.window.showErrorMessage(String(message.message));
            break;
        }
      },
      null,
      disposables,
    );

    panel.onDidDispose(() => {
      clearTimeout(timer);
      sessions.delete(document.uri.fsPath);
      disposables.forEach((d) => d.dispose());
    });

    // Only now, with the listener in place, so the page's first messages
    // are heard.
    await load();
  }

  /** The page, made from web/'s, to play a game. */
  private async html(
    webview: vscode.Webview,
    game: string,
    stage: vscode.Uri,
  ): Promise<string> {
    const names = gameNames(gamesFolder(), game);
    const stageDir = stage.fsPath;
    const files = path.join(stageDir, "files");
    fs.mkdirSync(files, { recursive: true });

    // The game, copied, so that a build writing it while it loads is no
    // matter; and its files, as the player lists them, where the page asks
    // for them: files/ and the page's name for the game.
    fs.copyFileSync(game, path.join(stageDir, path.basename(game)));
    const kept: [string, Uint8Array][] = [];
    if (fs.existsSync(names.folder)) {
      for (const entry of fs.readdirSync(names.folder, {
        withFileTypes: true,
      })) {
        if (entry.isFile() && !entry.name.startsWith(".")) {
          kept.push([
            entry.name,
            fs.readFileSync(path.join(names.folder, entry.name)),
          ]);
        }
      }
    }
    fs.writeFileSync(path.join(files, names.page), listing(kept));

    const playerDir = vscode.Uri.joinPath(this.context.extensionUri, "player");
    const at = (dir: vscode.Uri, file: string) =>
      webview.asWebviewUri(vscode.Uri.joinPath(dir, file)).toString();
    const base = `${webview.asWebviewUri(stage).toString()}/`;
    const gameUrl = `${base}${names.address}`;
    const nonce = crypto.randomBytes(16).toString("hex");
    const csp = [
      "default-src 'none'",
      `img-src ${webview.cspSource} data: blob:`,
      `media-src ${webview.cspSource} data: blob:`,
      `font-src ${webview.cspSource} data: blob:`,
      `style-src ${webview.cspSource} 'unsafe-inline'`,
      `script-src 'nonce-${nonce}' ${webview.cspSource} 'wasm-unsafe-eval'`,
      `connect-src ${webview.cspSource} data: blob:`,
    ].join("; ");
    const settings = this.context.globalState.get<string>("playerSettings");

    const template = fs.readFileSync(
      path.join(playerDir.fsPath, "index.html"),
      "utf8",
    );
    return pageFrom(template, {
      head: `<meta http-equiv="Content-Security-Policy" content="${csp}" />\n    <base href="${escapeHtml(base)}" />`,
      style: at(playerDir, "style.css"),
      scripts:
        `<script nonce="${nonce}" src="${at(vscode.Uri.joinPath(this.context.extensionUri, "webview"), "host.js")}"` +
        ` data-game="${escapeHtml(gameUrl)}"` +
        (settings ? ` data-settings="${escapeHtml(settings)}"` : "") +
        `></script>\n    <script nonce="${nonce}" type="module" src="${at(playerDir, "main.js")}"></script>`,
    });
  }

  /** Do what the page asks of a game's files, as Hexicon's player does. */
  private async ipc(webview: vscode.Webview, text: string): Promise<void> {
    const words = text.split(" ");
    const verb = words[0];
    const games = gamesFolder();
    if (verb === "dialog") {
      await this.dialog(webview, {
        save: words[1] === "save",
        folder: gameFolder(games, decode(words[2] ?? "")),
        prompt: decode(words[3] ?? ""),
        kind: words[4] ?? "file",
      });
      return;
    }
    const folder = gameFolder(games, decode(words[1] ?? ""));
    const name = words[2] === undefined ? undefined : decode(words[2]);
    try {
      if (verb === "write" && name !== undefined) {
        const file = filePath(folder, name, chosen);
        if (!file) {
          throw new Error(
            "it is outside the game's folder, and was not chosen there",
          );
        }
        writeFile(file, Buffer.from(words[3] ?? "", "base64"));
      } else if (verb === "delete" && name !== undefined) {
        const file = filePath(folder, name, chosen);
        if (!file) {
          throw new Error(
            "it is outside the game's folder, and was not chosen there",
          );
        }
        fs.rmSync(file, { force: true });
      } else if (verb === "show") {
        fs.mkdirSync(folder, { recursive: true });
        await vscode.env.openExternal(vscode.Uri.file(folder));
      }
    } catch (error) {
      void webview.postMessage({
        type: "failed",
        name: name ?? "",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /** The dialog for a file the game asks for, starting in its folder. */
  private async dialog(
    webview: vscode.Webview,
    asked: { save: boolean; folder: string; prompt: string; kind: string },
  ): Promise<void> {
    fs.mkdirSync(asked.folder, { recursive: true });
    const filter = kindFilter(asked.kind);
    const title =
      asked.prompt
        .trim()
        .replace(/[>:]+$/, "")
        .trim() || undefined;
    const filters: Record<string, string[]> = {};
    if (filter) {
      filters[filter.description] = [filter.extension];
      if (!asked.save) {
        filters["All files"] = ["*"];
      }
    }
    let picked: string | undefined;
    if (asked.save) {
      const suggested = path.join(
        asked.folder,
        filter ? `save.${filter.extension}` : "file",
      );
      picked = (
        await vscode.window.showSaveDialog({
          defaultUri: vscode.Uri.file(suggested),
          filters: filter ? filters : undefined,
          title,
        })
      )?.fsPath;
    } else {
      picked = (
        await vscode.window.showOpenDialog({
          defaultUri: vscode.Uri.file(asked.folder),
          canSelectMany: false,
          filters: filter ? filters : undefined,
          title,
        })
      )?.[0]?.fsPath;
    }
    if (!picked) {
      void webview.postMessage({ type: "fileChosen", name: null });
      return;
    }
    if (filter && asked.save && path.extname(picked) === "") {
      picked += `.${filter.extension}`;
    }
    const inFolder =
      path.resolve(path.dirname(picked)).toLowerCase() ===
      path.resolve(asked.folder).toLowerCase();
    const name = inFolder ? nameFromFile(path.basename(picked)) : picked;
    if (!inFolder) {
      chosen.add(picked);
    }
    if (asked.save) {
      void webview.postMessage({ type: "fileChosen", name });
      return;
    }
    try {
      const contents = fs.readFileSync(picked).toString("base64");
      void webview.postMessage({ type: "fileChosen", name, contents });
    } catch (error) {
      void webview.postMessage({
        type: "failed",
        name,
        message: error instanceof Error ? error.message : String(error),
      });
      void webview.postMessage({ type: "fileChosen", name: null });
    }
  }
}

/** Write a file beside it first, then in its place, so it is never left half written. */
function writeFile(file: string, contents: Uint8Array): void {
  const folder = path.dirname(file);
  fs.mkdirSync(folder, { recursive: true });
  const part = path.join(folder, `.${path.basename(file)}.part`);
  fs.writeFileSync(part, contents);
  fs.renameSync(part, file);
}

/**
 * The page from web/index.html, for a webview: its head given what is
 * asked (the security policy and the base for the game's files), its
 * style sheet and script where the webview can load them, and the host's
 * script before the page's.
 */
export function pageFrom(
  template: string,
  parts: { head: string; style: string; scripts: string },
): string {
  const replace = (text: string, old: string | RegExp, by: string) => {
    const done = text.replace(old, () => by);
    if (done === text) {
      throw new Error(`the player's page has changed: no ${String(old)} in it`);
    }
    return done;
  };
  let page = replace(template, /<head>/, `<head>\n    ${parts.head}`);
  page = replace(
    page,
    /<link rel="stylesheet" href="style\.css"\s*\/?>/,
    `<link rel="stylesheet" href="${parts.style}" />`,
  );
  page = replace(
    page,
    /<script type="module" src="main\.js"><\/script>/,
    parts.scripts,
  );
  return page;
}
