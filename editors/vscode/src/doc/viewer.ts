import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";

import { chooseProject } from "../build/commands";
import { requireProgram } from "../common/program";
import { readManifest } from "../common/project";
import { BUILT_IN_SCHEME } from "../server/client";
import { lineOf, linkFrom, PageAddress, sourceShown } from "./links";
import { ReferenceStore } from "./store";

/**
 * The reference of a game, or of Hexad, in a panel beside the source, as
 * the Inform extension shows Inform's documentation: one page at a time,
 * from the folder `hexicon doc` wrote, with Back and Forward. A link to a
 * line of a source opens the source there, in the editor: the game's own,
 * or one built into hexicon, which the language server opens.
 */
export const REFERENCE_VIEW = "hexicon.reference";

/** A page shown, and the reference it is in. */
interface Shown {
  /** The reference's folder. */
  root: string;
  /** The game's folder, for a game's reference: where its sources are. */
  game?: string;
  page: PageAddress;
}

export interface ReferenceApi {
  /** Open a game's reference, at its first page. */
  openGame(uri?: vscode.Uri): Promise<boolean>;
  /** Open Hexad's reference. */
  openLibrary(): Promise<boolean>;
  /** The page shown, if the panel is open. */
  page(): PageAddress | undefined;
  /** Follow a link on the page shown, as a click does. */
  follow(href: string): Promise<void>;
  back(): Promise<void>;
  forward(): Promise<void>;
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function registerReference(
  context: vscode.ExtensionContext,
): ReferenceApi {
  const store = new ReferenceStore(
    path.join(context.globalStorageUri.fsPath, "reference"),
  );
  const webviewDir = vscode.Uri.joinPath(context.extensionUri, "webview");
  let panel: vscode.WebviewPanel | undefined;
  const history: Shown[] = [];
  let at = -1;

  const setContext = () => {
    void vscode.commands.executeCommand(
      "setContext",
      "hexicon.referenceCanGoBack",
      at > 0,
    );
    void vscode.commands.executeCommand(
      "setContext",
      "hexicon.referenceCanGoForward",
      at < history.length - 1,
    );
  };

  function ensurePanel(): vscode.WebviewPanel {
    if (panel) {
      return panel;
    }
    panel = vscode.window.createWebviewPanel(
      REFERENCE_VIEW,
      "Hexicon Reference",
      { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
      {
        enableScripts: true,
        enableFindWidget: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          webviewDir,
          vscode.Uri.file(
            path.join(context.globalStorageUri.fsPath, "reference"),
          ),
        ],
      },
    );
    panel.iconPath = vscode.Uri.joinPath(
      context.extensionUri,
      "icons",
      "hexicon.png",
    );
    panel.webview.onDidReceiveMessage(
      async (message: { type?: string; href?: string }) => {
        if (message.type === "link" && message.href !== undefined) {
          await follow(message.href);
        } else if (message.type === "back") {
          await back();
        } else if (message.type === "forward") {
          await forward();
        }
      },
      null,
      context.subscriptions,
    );
    panel.onDidDispose(
      () => {
        panel = undefined;
        history.length = 0;
        at = -1;
        setContext();
      },
      null,
      context.subscriptions,
    );
    return panel;
  }

  /** Show a page in the panel. */
  function render(shown: Shown): void {
    const view = ensurePanel();
    const webview = view.webview;
    let page: string;
    try {
      page = fs.readFileSync(shown.page.file, "utf8");
    } catch {
      webview.html = `<!doctype html><html><body><p>${escapeHtml(
        `${shown.page.file} is not in the reference.`,
      )}</p></body></html>`;
      return;
    }
    const base = `${webview.asWebviewUri(vscode.Uri.file(path.dirname(shown.page.file))).toString()}/`;
    const csp = [
      "default-src 'none'",
      `img-src ${webview.cspSource} data:`,
      `style-src ${webview.cspSource} 'unsafe-inline'`,
      `font-src ${webview.cspSource}`,
      `script-src ${webview.cspSource}`,
    ].join("; ");
    const script = webview
      .asWebviewUri(vscode.Uri.joinPath(webviewDir, "reference.js"))
      .toString();
    const head =
      `<meta http-equiv="Content-Security-Policy" content="${csp}">` +
      `<base href="${escapeHtml(base)}">` +
      `<style>.reference-target { outline: 2px solid var(--vscode-focusBorder, #4a90d9); }</style>` +
      `<script src="${escapeHtml(script)}" data-query="${escapeHtml(shown.page.query)}" data-fragment="${escapeHtml(shown.page.fragment)}"></script>`;
    webview.html = page.replace(/<head>/i, () => `<head>${head}`);
    view.title =
      /<title>([^<]*)<\/title>/i.exec(page)?.[1] ?? "Hexicon Reference";
    view.reveal(undefined, true);
  }

  function go(shown: Shown): void {
    history.splice(at + 1);
    history.push(shown);
    at = history.length - 1;
    render(shown);
    setContext();
  }

  /** Open a source at a line, from a link to a line of its page. */
  async function openSource(
    shown: Shown,
    page: PageAddress,
    line: number,
  ): Promise<boolean> {
    let text: string;
    try {
      text = fs.readFileSync(page.file, "utf8");
    } catch {
      return false;
    }
    const name = sourceShown(text);
    if (!name) {
      return false;
    }
    const own = shown.game ? path.resolve(shown.game, name) : undefined;
    const uri =
      own && fs.existsSync(own)
        ? vscode.Uri.file(own)
        : vscode.Uri.from({ scheme: BUILT_IN_SCHEME, path: `/${name}` });
    try {
      const doc = await vscode.workspace.openTextDocument(uri);
      const position = new vscode.Position(Math.max(line - 1, 0), 0);
      await vscode.window.showTextDocument(doc, {
        viewColumn: vscode.ViewColumn.One,
        selection: new vscode.Range(position, position),
      });
      return true;
    } catch {
      // Not openable (a built-in file without the language server):
      // the page shows it instead.
      return false;
    }
  }

  async function follow(href: string): Promise<void> {
    const shown = history[at];
    if (!shown) {
      return;
    }
    const link = linkFrom(shown.root, shown.page.file, href);
    if (link.kind === "external") {
      await vscode.env.openExternal(vscode.Uri.parse(link.url));
      return;
    }
    if (link.kind === "none") {
      return;
    }
    const line = lineOf(link.page.fragment);
    const filePage =
      path.basename(path.dirname(link.page.file)) === "files" &&
      path.dirname(path.dirname(link.page.file)) === shown.root;
    if (
      line !== undefined &&
      filePage &&
      (await openSource(shown, link.page, line))
    ) {
      return;
    }
    go({ root: shown.root, game: shown.game, page: link.page });
  }

  async function back(): Promise<void> {
    if (at > 0) {
      at--;
      render(history[at]);
      setContext();
    }
  }

  async function forward(): Promise<void> {
    if (at < history.length - 1) {
      at++;
      render(history[at]);
      setContext();
    }
  }

  async function openGame(uri?: vscode.Uri): Promise<boolean> {
    const project = await chooseProject(uri);
    const program = project && (await requireProgram());
    if (!project || !program) {
      return false;
    }
    let title = path.basename(project.dir);
    try {
      title =
        readManifest(fs.readFileSync(project.manifest, "utf8")).name ?? title;
    } catch {
      // Its folder's name, then.
    }
    const root = await store.game(program, project, title);
    if (!root) {
      return false;
    }
    go({
      root,
      game: project.dir,
      page: { file: path.join(root, "index.html"), query: "", fragment: "" },
    });
    return true;
  }

  async function openLibrary(): Promise<boolean> {
    const program = await requireProgram();
    const root = program && (await store.library(program));
    if (!root) {
      return false;
    }
    go({
      root,
      page: { file: path.join(root, "index.html"), query: "", fragment: "" },
    });
    return true;
  }

  context.subscriptions.push(
    vscode.commands.registerCommand("hexicon.openReference", openGame),
    vscode.commands.registerCommand(
      "hexicon.openLibraryReference",
      openLibrary,
    ),
    vscode.commands.registerCommand("hexicon.referenceBack", back),
    vscode.commands.registerCommand("hexicon.referenceForward", forward),
  );
  setContext();

  return {
    openGame,
    openLibrary,
    page: () => (panel ? history[at]?.page : undefined),
    follow,
    back,
    forward,
  };
}
