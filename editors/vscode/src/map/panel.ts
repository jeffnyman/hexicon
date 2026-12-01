import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";

import { chooseProject } from "../build/commands";
import { Project, readManifest } from "../common/project";
import {
  onServerNotification,
  serverIsRunning,
  serverRequest,
} from "../server/client";
import { GameMap, layout, Layout, roomAt } from "./layout";

/**
 * A game's map, in a panel beside the source: its rooms and the ways
 * between them, from the language server (`hexicon/map`), laid out by the
 * compass (./layout) and drawn by webview/map.js. It is drawn again when
 * the server says the map has changed (`hexicon/mapChanged`), as the
 * game's sources are edited; the room whose source the cursor is in is
 * marked; and a click on a room, or a way, opens where it is written.
 */
export const MAP_VIEW = "hexicon.map";
const MAP_REQUEST = "hexicon/map";
const MAP_CHANGED = "hexicon/mapChanged";

export interface MapApi {
  /** Show a game's map: the game of the file given, or the one in hand. */
  show(uri?: vscode.Uri): Promise<boolean>;
  /** The map last drawn, and its layout, if the panel is open. */
  shown(): { map: GameMap; layout: Layout; current?: string } | undefined;
  /** Open where a room is written, as a click on it does. */
  openRoom(name: string): Promise<void>;
}

/** A URI as VS Code writes it, so that two written differently compare. */
function same(uri: string): string {
  return vscode.Uri.parse(uri).toString();
}

export function registerMap(context: vscode.ExtensionContext): MapApi {
  const webviewDir = vscode.Uri.joinPath(context.extensionUri, "webview");
  let panel: vscode.WebviewPanel | undefined;
  let project: Project | undefined;
  let shown: { map: GameMap; layout: Layout; current?: string } | undefined;
  let ready: Promise<void> = Promise.resolve();
  let drawn: (() => void) | undefined;

  function html(webview: vscode.Webview): string {
    const nonce = crypto.randomBytes(16).toString("hex");
    const script = webview.asWebviewUri(
      vscode.Uri.joinPath(webviewDir, "map.js"),
    );
    const csp = [
      "default-src 'none'",
      `style-src 'nonce-${nonce}'`,
      `script-src 'nonce-${nonce}' ${webview.cspSource}`,
    ].join("; ");
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<style nonce="${nonce}">
  html, body { margin: 0; padding: 0; height: 100%; overflow: hidden; }
  body { background: var(--vscode-editor-background); color: var(--vscode-foreground); font-family: var(--vscode-font-family); font-size: 13px; }
  #map { width: 100%; height: 100%; display: block; cursor: grab; }
  #map:active { cursor: grabbing; }
  #fit { position: absolute; top: 8px; right: 8px; color: var(--vscode-button-secondaryForeground); background: var(--vscode-button-secondaryBackground); border: none; padding: 4px 10px; cursor: pointer; }
  #fit:hover { background: var(--vscode-button-secondaryHoverBackground); }
  #empty { position: absolute; top: 40%; width: 100%; text-align: center; color: var(--vscode-descriptionForeground); }
  .room rect { fill: var(--vscode-editorWidget-background, var(--vscode-editor-background)); stroke: var(--vscode-editorWidget-border, var(--vscode-foreground)); stroke-width: 1.5; }
  .room text { fill: var(--vscode-foreground); font-size: 13px; pointer-events: none; }
  .room { cursor: pointer; }
  .room:hover rect { stroke: var(--vscode-focusBorder); }
  .room.start rect { stroke-width: 3; }
  .room.library rect { stroke-dasharray: 4 3; }
  .room.current rect { stroke: var(--vscode-focusBorder); stroke-width: 3; fill: var(--vscode-editor-selectionBackground, var(--vscode-editor-background)); }
  .way { stroke: var(--vscode-descriptionForeground, var(--vscode-foreground)); stroke-width: 2; }
  .door .way { stroke: var(--vscode-textLink-foreground, var(--vscode-foreground)); }
  .door-mark { stroke: var(--vscode-textLink-foreground, var(--vscode-foreground)); stroke-width: 3; }
  .hit { stroke: transparent; stroke-width: 12; cursor: pointer; }
  .line:hover .way, .stub:hover .way { stroke: var(--vscode-focusBorder); }
  .dir { fill: var(--vscode-descriptionForeground); font-size: 11px; }
  .stub .way { stroke-dasharray: 4 3; }
  .stub-mark { font-size: 14px; font-weight: bold; fill: var(--vscode-descriptionForeground); }
  .stub.refused .stub-mark { fill: var(--vscode-errorForeground, var(--vscode-foreground)); }
  #arrow path { fill: var(--vscode-descriptionForeground, var(--vscode-foreground)); }
  .way { fill: none; }
  .floor { fill: var(--vscode-editorWidget-background, transparent); fill-opacity: 0.35; stroke: var(--vscode-editorWidget-border, transparent); stroke-opacity: 0.6; stroke-dasharray: 2 4; }
  .portal { cursor: pointer; }
  .portal .way { stroke-dasharray: 2 3; }
  .portal-label { fill: var(--vscode-textLink-foreground, var(--vscode-foreground)); font-size: 11px; }
  .portal:hover .portal-label { text-decoration: underline; }
  .room.flash rect { stroke: var(--vscode-focusBorder); stroke-width: 4; }
</style>
</head>
<body>
<svg id="map" xmlns="http://www.w3.org/2000/svg">
  <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker></defs>
  <g id="view"></g>
</svg>
<button id="fit" type="button" title="Show the whole map">Fit</button>
<p id="empty" hidden>This game has no rooms.</p>
<script nonce="${nonce}" src="${script.toString()}"></script>
</body>
</html>`;
  }

  /** The room the cursor is in, in the active editor, if it is one of the map's. */
  function currentRoom(map: GameMap): string | undefined {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      return undefined;
    }
    return roomAt(
      { ...map, rooms: map.rooms.map((r) => ({ ...r, uri: same(r.uri) })) },
      editor.document.uri.toString(),
      editor.selection.active.line,
    );
  }

  /** Ask for the game's map, and draw it. */
  async function refresh(): Promise<void> {
    if (!panel || !project) {
      return;
    }
    if (!serverIsRunning()) {
      panel.title = "Map";
      vscode.window
        .showErrorMessage(
          "The map comes from the language server, which is not running.",
          "Restart Language Server",
        )
        .then((choice) => {
          if (choice) {
            vscode.commands.executeCommand("hexicon.restartLanguageServer");
          }
        });
      return;
    }
    let map: GameMap | undefined;
    try {
      map = await serverRequest<GameMap>(MAP_REQUEST, {
        uri: vscode.Uri.file(project.manifest).toString(),
      });
    } catch (error) {
      vscode.window.showErrorMessage(
        `The map could not be made: ${error instanceof Error ? error.message : String(error)}`,
      );
      return;
    }
    if (!map || !panel) {
      return;
    }
    const current = currentRoom(map);
    shown = { map, layout: layout(map), current };
    const finished = new Promise<void>((resolve) => {
      drawn = resolve;
    });
    await ready;
    void panel.webview.postMessage({
      type: "map",
      layout: shown.layout,
      current,
    });
    await finished;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  function later(): void {
    clearTimeout(timer);
    timer = setTimeout(() => void refresh(), 150);
  }

  async function open(place: {
    uri: string;
    line: number;
    character: number;
  }): Promise<void> {
    const doc = await vscode.workspace.openTextDocument(
      vscode.Uri.parse(place.uri),
    );
    const at = new vscode.Position(place.line, place.character);
    await vscode.window.showTextDocument(doc, {
      viewColumn: vscode.ViewColumn.One,
      selection: new vscode.Range(at, at),
    });
  }

  async function show(uri?: vscode.Uri): Promise<boolean> {
    const game = await chooseProject(uri);
    if (!game) {
      return false;
    }
    project = game;
    if (!panel) {
      panel = vscode.window.createWebviewPanel(
        MAP_VIEW,
        "Map",
        { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
        {
          enableScripts: true,
          retainContextWhenHidden: true,
          localResourceRoots: [webviewDir],
        },
      );
      panel.iconPath = vscode.Uri.joinPath(
        context.extensionUri,
        "icons",
        "hexicon.png",
      );
      let pageReady: () => void = () => undefined;
      ready = new Promise((resolve) => {
        pageReady = resolve;
      });
      panel.webview.onDidReceiveMessage(
        async (message: {
          type?: string;
          uri?: string;
          line?: number;
          character?: number;
        }) => {
          if (message.type === "ready") {
            pageReady();
          } else if (message.type === "drawn") {
            drawn?.();
          } else if (message.type === "open" && message.uri !== undefined) {
            await open({
              uri: message.uri,
              line: message.line ?? 0,
              character: message.character ?? 0,
            });
          }
        },
        null,
        context.subscriptions,
      );
      panel.onDidDispose(
        () => {
          panel = undefined;
          shown = undefined;
        },
        null,
        context.subscriptions,
      );
      panel.webview.html = html(panel.webview);
    } else {
      panel.reveal(undefined, true);
    }
    let name = path.basename(project.dir);
    try {
      name =
        readManifest(fs.readFileSync(project.manifest, "utf8")).name ?? name;
    } catch {
      // Its folder's name, then.
    }
    panel.title = `Map: ${name}`;
    await refresh();
    return true;
  }

  context.subscriptions.push(
    vscode.commands.registerCommand("hexicon.showMap", show),
    onServerNotification(MAP_CHANGED, (params) => {
      const uri = (params as { uri?: string })?.uri;
      if (
        panel &&
        project &&
        uri &&
        same(uri) === vscode.Uri.file(project.manifest).toString()
      ) {
        later();
      }
    }),
    vscode.window.onDidChangeTextEditorSelection((event) => {
      if (!panel || !shown) {
        return;
      }
      const room = currentRoom(shown.map);
      if (
        room !== shown.current &&
        event.textEditor === vscode.window.activeTextEditor
      ) {
        shown.current = room;
        void panel.webview.postMessage({ type: "current", room });
      }
    }),
    { dispose: () => clearTimeout(timer) },
  );

  return {
    show,
    shown: () => shown,
    openRoom: async (name) => {
      const room = shown?.map.rooms.find((r) => r.name === name);
      if (room) {
        await open(room);
      }
    },
  };
}
