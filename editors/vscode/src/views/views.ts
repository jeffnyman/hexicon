import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";

import { builtGame } from "../build/commands";
import { findProgram, requireProgram } from "../common/program";
import { findProject, readManifest, sourceFile } from "../common/project";
import { runHexicon } from "../common/run";

/**
 * Read-only documents of what the hexicon program says of a game:
 *
 *   english   the Hexicon its English sources become (hexicon english)
 *   dump      what is in a game file (hexicon dump)
 *   disasm    the byte code of its functions (hexicon disasm)
 *
 * Each is a document of its own scheme, made again when what it shows
 * changes: an English view when an English source is saved, a game's
 * views when the game is written.
 */
export const SCHEME = "hexicon-view";

type Kind = "english" | "dump" | "disasm";

interface ViewQuery {
  kind: Kind;
  /** The folder the program runs in. */
  cwd: string;
  /** Its arguments after the command. */
  args: string[];
}

function viewUri(title: string, query: ViewQuery): vscode.Uri {
  return vscode.Uri.from({
    scheme: SCHEME,
    path: `/${title}`,
    query: JSON.stringify(query),
  });
}

function queryOf(uri: vscode.Uri): ViewQuery {
  return JSON.parse(uri.query) as ViewQuery;
}

/** Text as comments of the language a view is in. */
function commented(text: string, kind: Kind): string {
  const mark = kind === "english" ? "// " : "";
  return text
    .trimEnd()
    .split(/\r?\n/)
    .map((line) => mark + line)
    .join("\n");
}

class ViewProvider implements vscode.TextDocumentContentProvider {
  private readonly changed = new vscode.EventEmitter<vscode.Uri>();
  readonly onDidChange = this.changed.event;

  async provideTextDocumentContent(uri: vscode.Uri): Promise<string> {
    const query = queryOf(uri);
    const program = findProgram();
    if (!program) {
      return "The hexicon program was not found.";
    }
    const result = await runHexicon(
      program.path,
      [query.kind, ...query.args],
      query.cwd,
      { quiet: true },
    );
    if (result.code === 0) {
      return result.stdout;
    }
    const heading =
      query.kind === "english"
        ? "What could not be read:"
        : `hexicon ${query.kind} could not read the game:`;
    return `${commented(heading, query.kind)}\n${commented("", query.kind)}\n${commented(result.stderr, query.kind)}\n${result.stdout}`;
  }

  /** Make again every open view that passes the test. */
  refresh(which: (query: ViewQuery) => boolean): void {
    for (const doc of vscode.workspace.textDocuments) {
      if (doc.uri.scheme === SCHEME && which(queryOf(doc.uri))) {
        this.changed.fire(doc.uri);
      }
    }
  }
}

const provider = new ViewProvider();

async function open(
  uri: vscode.Uri,
  language: string,
): Promise<vscode.TextDocument> {
  let doc = await vscode.workspace.openTextDocument(uri);
  doc = await vscode.languages.setTextDocumentLanguage(doc, language);
  await vscode.window.showTextDocument(doc, {
    viewColumn: vscode.ViewColumn.Beside,
    preview: false,
  });
  return doc;
}

/**
 * The English sources an English source is read with: all those its game
 * names, as a build reads them, if it is one of them; else itself alone.
 */
export function englishSources(file: string): { cwd: string; files: string[] } {
  const project = findProject(file);
  if (project) {
    try {
      const manifest = readManifest(fs.readFileSync(project.manifest, "utf8"));
      const names = [
        ...(manifest.sources?.names ?? manifest.modules?.names ?? []),
        ...(manifest.tests?.names ?? []),
      ];
      const files = names
        .map(sourceFile)
        .filter((name) => name.toLowerCase().endsWith(".hxe"));
      const own = path.relative(project.dir, file).split(path.sep).join("/");
      if (files.includes(own)) {
        return { cwd: project.dir, files };
      }
    } catch {
      // A manifest that cannot be read: the source alone.
    }
  }
  return { cwd: path.dirname(file), files: [path.basename(file)] };
}

/** Show the Hexicon an English source becomes, read with its game's. */
async function showEnglish(
  uri?: vscode.Uri,
): Promise<vscode.TextDocument | undefined> {
  const target = uri ?? vscode.window.activeTextEditor?.document.uri;
  if (
    !target ||
    target.scheme !== "file" ||
    !target.fsPath.toLowerCase().endsWith(".hxe")
  ) {
    vscode.window.showErrorMessage(
      "Open an English source (.hxe) to see the Hexicon it becomes.",
    );
    return undefined;
  }
  if (!(await requireProgram())) {
    return undefined;
  }
  await vscode.workspace.saveAll(false);
  const { cwd, files } = englishSources(target.fsPath);
  const title =
    files.length > 1
      ? `${path.basename(cwd)} English as Hexicon`
      : `${path.basename(target.fsPath)} as Hexicon`;
  return open(viewUri(title, { kind: "english", cwd, args: files }), "hexicon");
}

/**
 * Show what hexicon dump or disasm says of a game: the one given, or the
 * game of the project in hand, or one picked from the workspace.
 */
async function showGame(kind: "dump" | "disasm", uri?: vscode.Uri) {
  let game = uri?.fsPath.toLowerCase().endsWith(".hxg")
    ? uri.fsPath
    : undefined;
  if (!game) {
    const project = findProject(
      (uri ?? vscode.window.activeTextEditor?.document.uri)?.fsPath ?? "",
    );
    game = project && builtGame(project);
  }
  if (!game) {
    const found = await vscode.workspace.findFiles(
      "**/*.hxg",
      "**/node_modules/**",
      200,
    );
    if (found.length === 0) {
      vscode.window.showErrorMessage(
        "There is no game file (.hxg) here: build a game first.",
      );
      return undefined;
    }
    const picked = await vscode.window.showQuickPick(
      found.map((file) => ({
        label: path.basename(file.fsPath),
        description: vscode.workspace.asRelativePath(path.dirname(file.fsPath)),
        file,
      })),
      { placeHolder: "Which game file?" },
    );
    game = picked?.file.fsPath;
  }
  if (!game || !(await requireProgram())) {
    return undefined;
  }
  const title = `${path.basename(game)} (${kind === "dump" ? "described" : "disassembled"})`;
  return open(
    viewUri(title, { kind, cwd: path.dirname(game), args: [game] }),
    "plaintext",
  );
}

export function registerViews(context: vscode.ExtensionContext): void {
  const games = vscode.workspace.createFileSystemWatcher("**/*.hxg");
  const gameChanged = (uri: vscode.Uri) =>
    provider.refresh(
      (query) => query.kind !== "english" && query.args[0] === uri.fsPath,
    );
  context.subscriptions.push(
    vscode.workspace.registerTextDocumentContentProvider(SCHEME, provider),
    vscode.commands.registerCommand("hexicon.showEnglish", showEnglish),
    vscode.commands.registerCommand(
      "hexicon.describeGame",
      (uri?: vscode.Uri) => showGame("dump", uri),
    ),
    vscode.commands.registerCommand(
      "hexicon.disassembleGame",
      (uri?: vscode.Uri) => showGame("disasm", uri),
    ),
    vscode.workspace.onDidSaveTextDocument((doc) => {
      if (
        doc.languageId === "hexicon-english" ||
        doc.languageId === "hexicon"
      ) {
        const dir =
          findProject(doc.uri.fsPath)?.dir ?? path.dirname(doc.uri.fsPath);
        provider.refresh(
          (query) => query.kind === "english" && query.cwd === dir,
        );
      }
    }),
    games,
    games.onDidChange(gameChanged),
    games.onDidCreate(gameChanged),
  );
}
