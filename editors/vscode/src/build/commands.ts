import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";

import {
  candidates,
  findProgram,
  isOlder,
  oldestHexicon,
  Program,
  programVersion,
  RELEASES,
  requireProgram,
} from "../common/program";
import {
  addSource,
  findProject,
  imageOf,
  Project,
  readManifest,
  sourceName,
} from "../common/project";
import { outputChannel, runHexicon } from "../common/run";
import { builtImage, parseMessages, Problem } from "./messages";
import { showProblems } from "./problems";

/** What a build came to, for the commands that build first. */
export interface BuildResult {
  ok: boolean;
  /** The game it wrote. */
  image?: string;
  problems: Problem[];
}

/** The project a command is for, without asking. */
function projectOf(uri?: vscode.Uri): Project | undefined {
  const target = uri ?? vscode.window.activeTextEditor?.document.uri;
  return target?.scheme === "file" ? findProject(target.fsPath) : undefined;
}

/**
 * The project a command is for: the one a file it was given, or the
 * active editor's file, is in; or else the workspace's game, asking which
 * if it has several.
 */
export async function chooseProject(
  uri?: vscode.Uri,
): Promise<Project | undefined> {
  const known = projectOf(uri);
  if (known) {
    return known;
  }
  const found = await vscode.workspace.findFiles(
    "**/hexicon.toml",
    "**/{node_modules,target,.git}/**",
    200,
  );
  const games = found
    .map((uri) => findProject(uri.fsPath))
    .filter((project): project is Project => {
      if (!project) {
        return false;
      }
      const manifest = readManifest(fs.readFileSync(project.manifest, "utf8"));
      return manifest.section === "game";
    })
    .sort((a, b) => a.dir.localeCompare(b.dir));
  if (games.length === 0) {
    vscode.window.showErrorMessage(
      "There is no game here: no hexicon.toml with a [game] in the workspace. " +
        "Hexicon: New Game... starts one.",
    );
    return undefined;
  }
  if (games.length === 1) {
    return games[0];
  }
  const picked = await vscode.window.showQuickPick(
    games.map((project) => ({
      label: path.basename(project.dir),
      description: vscode.workspace.asRelativePath(project.dir),
      project,
    })),
    { placeHolder: "Which game?" },
  );
  return picked?.project;
}

/** A game's name: its manifest's, or its folder's. */
function gameName(project: Project): string {
  try {
    const manifest = readManifest(fs.readFileSync(project.manifest, "utf8"));
    return manifest.name ?? path.basename(project.dir);
  } catch {
    return path.basename(project.dir);
  }
}

/**
 * Build a game, as `hexicon build` in its folder does, after saving what
 * is unsaved; and show its problems in the Problems panel.
 */
export async function build(
  project: Project,
  program: Program,
  options: { debug?: boolean; quiet?: boolean } = {},
): Promise<BuildResult> {
  await vscode.workspace.saveAll(false);
  const args = ["build", ...(options.debug ? ["-d"] : [])];
  const result = await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Window,
      title: `Building ${gameName(project)}`,
    },
    () => runHexicon(program.path, args, project.dir),
  );
  const problems = parseMessages(result.stderr);
  showProblems(project, problems);
  const ok = result.code === 0;
  const built = ok ? builtImage(result.stdout) : undefined;
  const image = built && path.resolve(project.dir, built);

  // What a build came to is said without waiting for an answer, so that
  // what follows a build, such as playing, does not wait on it.
  if (!options.quiet) {
    const errors = problems.filter((p) => p.severity === "error").length;
    const warnings = problems.length - errors;
    if (ok && warnings === 0) {
      vscode.window.setStatusBarMessage(`$(check) Built ${built}`, 5000);
    } else if (ok) {
      void vscode.window
        .showWarningMessage(
          `Built ${built}, with ${plural(warnings, "warning")}.`,
          "Show Problems",
        )
        .then((choice) => {
          if (choice) {
            vscode.commands.executeCommand("workbench.actions.view.problems");
          }
        });
    } else {
      void reportFailure(errors);
    }
  }
  return { ok, image, problems };
}

async function reportFailure(errors: number): Promise<void> {
  const choice = await vscode.window.showErrorMessage(
    errors > 0
      ? `The build failed, with ${plural(errors, "error")}.`
      : "The build failed.",
    ...(errors > 0 ? ["Show Problems"] : []),
    "Show Output",
  );
  if (choice === "Show Problems") {
    vscode.commands.executeCommand("workbench.actions.view.problems");
  } else if (choice === "Show Output") {
    outputChannel().show(true);
  }
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** The terminals games are played in, by game. */
const terminals = new Map<string, vscode.Terminal>();

/** Play a game in a terminal, with `hexicon run`, ending its last run. */
function playInTerminal(program: Program, image: string, name: string) {
  terminals.get(image)?.dispose();
  const terminal = vscode.window.createTerminal({
    name: `Hexicon: ${name}`,
    cwd: path.dirname(image),
    shellPath: program.path,
    shellArgs: ["run", image],
    iconPath: new vscode.ThemeIcon("play"),
  });
  terminals.set(image, terminal);
  terminal.show();
}

/** A game to play: its file, its name, and the program. */
export interface GameToPlay {
  program: Program;
  image: string;
  name: string;
}

/**
 * The game a command is to play: the game file (.hxg) it was given, or
 * the game of the project in hand, built first; or undefined if there is
 * none, or it did not build.
 */
export async function gameToPlay(
  uri?: vscode.Uri,
): Promise<GameToPlay | undefined> {
  if (uri?.fsPath.toLowerCase().endsWith(".hxg")) {
    const program = await requireProgram();
    return (
      program && {
        program,
        image: uri.fsPath,
        name: path.basename(uri.fsPath),
      }
    );
  }
  const project = await chooseProject(uri);
  const program = project && (await requireProgram());
  if (!project || !program) {
    return undefined;
  }
  const result = await build(project, program);
  return result.ok && result.image
    ? { program, image: result.image, name: gameName(project) }
    : undefined;
}

/** Build a game and play it in a terminal; or, given a game file, play that. */
async function playInATerminal(uri?: vscode.Uri): Promise<void> {
  const game = await gameToPlay(uri);
  if (game) {
    playInTerminal(game.program, game.image, game.name);
  }
}

/**
 * Start a game in a new folder, with `hexicon new`, and open its first
 * source. Given a folder, it asks nothing; otherwise it asks where, what
 * the game is called, and how it is played.
 */
async function newGame(
  folder?: string,
  choices?: boolean,
): Promise<string | undefined> {
  const program = await requireProgram();
  if (!program) {
    return undefined;
  }
  if (!folder) {
    const parent = await vscode.window.showOpenDialog({
      canSelectFiles: false,
      canSelectFolders: true,
      canSelectMany: false,
      openLabel: "Start the Game Here",
      title: "The folder to put the new game's folder in",
      defaultUri: vscode.workspace.workspaceFolders?.[0]?.uri,
    });
    if (!parent?.[0]) {
      return undefined;
    }
    const name = await vscode.window.showInputBox({
      title: "New Game",
      prompt: "The game's folder, which also names the game",
      placeHolder: "my-game",
      validateInput: (value) => {
        if (!value.trim()) {
          return "A game needs a name.";
        }
        if (/[\\/:*?"<>|]/.test(value)) {
          return "A folder's name cannot have \\ / : * ? \" < > or |.";
        }
        const full = path.join(parent[0].fsPath, value.trim());
        if (fs.existsSync(full) && fs.readdirSync(full).length > 0) {
          return "That folder is there already, and has files in it.";
        }
        return undefined;
      },
    });
    if (!name) {
      return undefined;
    }
    const how = await vscode.window.showQuickPick(
      [
        {
          label: "Played by typing commands",
          description: "a parser game, on Hexad",
          choices: false,
        },
        {
          label: "Played by choosing",
          description: "a choice game, on Hexad's choices extension",
          choices: true,
        },
      ],
      { title: "New Game", placeHolder: "How is the game played?" },
    );
    if (!how) {
      return undefined;
    }
    folder = path.join(parent[0].fsPath, name.trim());
    choices = how.choices;
  }

  const args = ["new", ...(choices ? ["--choices"] : []), folder];
  const result = await runHexicon(program.path, args, path.dirname(folder));
  if (result.code !== 0) {
    vscode.window.showErrorMessage(
      result.stderr.trim().replace(/^hexicon: /, "") ||
        "The game could not be started.",
    );
    return undefined;
  }
  const start = path.join(folder, "start.hxn");
  await vscode.window.showTextDocument(vscode.Uri.file(start));
  const inWorkspace = vscode.workspace.getWorkspaceFolder(
    vscode.Uri.file(folder),
  );
  if (!inWorkspace) {
    void vscode.window
      .showInformationMessage(
        `Started ${path.basename(folder)}.`,
        "Open Its Folder",
      )
      .then((choice) => {
        if (choice) {
          vscode.commands.executeCommand(
            "vscode.openFolder",
            vscode.Uri.file(folder),
          );
        }
      });
  }
  return folder;
}

/**
 * Add a source to a game: make the file, beside the manifest, and add it
 * to the manifest's sources. A name ending .hxe makes an English source;
 * any other, a .hxn.
 */
async function addSourceToGame(
  nameOrUri?: string | vscode.Uri,
  uri?: vscode.Uri,
): Promise<string | undefined> {
  // From a menu, the file clicked comes first; from the tests, a name.
  let name = typeof nameOrUri === "string" ? nameOrUri : undefined;
  uri ??= nameOrUri instanceof vscode.Uri ? nameOrUri : undefined;
  const project = await chooseProject(uri);
  if (!project) {
    return undefined;
  }
  const text = fs.readFileSync(project.manifest, "utf8");
  const manifest = readManifest(text);
  name ??= await vscode.window.showInputBox({
    title: "Add Source to Game",
    prompt: "The source's name: a .hxn file, unless it ends .hxe for English",
    placeHolder: "rooms",
    validateInput: (value) => {
      const file = fileFor(value.trim());
      if (!value.trim()) {
        return "A source needs a name.";
      }
      if (/[\\:*?"<>|]/.test(value)) {
        return "A file's name cannot have \\ : * ? \" < > or |.";
      }
      if (fs.existsSync(path.join(project.dir, file))) {
        return `${file} is there already.`;
      }
      return undefined;
    },
  });
  if (!name) {
    return undefined;
  }
  name = name.trim();
  const file = path.join(project.dir, fileFor(name));
  const source = sourceName(fileFor(name));
  if (!addSource(text, source)) {
    vscode.window.showErrorMessage(
      "The manifest has no sources to add to: it is not a game's, or it lists its modules some other way.",
    );
    return undefined;
  }
  if (manifest.sources?.names.includes(source)) {
    vscode.window.showErrorMessage(`The game has ${name} already.`);
    return undefined;
  }

  const english = file.toLowerCase().endsWith(".hxe");
  const onHexad = /\bhexad\b/.test(text);
  const first = english
    ? `[${path.basename(file, ".hxe")}.]\n\n`
    : `// ${path.basename(file, ".hxn")}.\n\n${onHexad ? "import hexad;\n\n" : ""}`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, first, "utf8");

  // The manifest is changed through its document, so that an editor
  // showing it shows the change, and it can be undone.
  const doc = await vscode.workspace.openTextDocument(project.manifest);
  const current = doc.getText();
  const edit = new vscode.WorkspaceEdit();
  edit.replace(
    doc.uri,
    new vscode.Range(doc.positionAt(0), doc.positionAt(current.length)),
    addSource(current, source) ?? current,
  );
  await vscode.workspace.applyEdit(edit);
  await doc.save();

  const opened = await vscode.window.showTextDocument(vscode.Uri.file(file));
  const end = opened.document.lineAt(opened.document.lineCount - 1).range.end;
  opened.selection = new vscode.Selection(end, end);
  return file;
}

/** A source's file, from what was typed: .hxn unless it says otherwise. */
function fileFor(name: string): string {
  return path.extname(name) === "" ? `${name}.hxn` : name;
}

/** Say where the program is, and where else it was looked for. */
async function showProgram(): Promise<void> {
  const program = findProgram();
  const out = outputChannel();
  out.appendLine("Where the hexicon program is looked for, in order:");
  for (const candidate of candidates()) {
    const there = fs.existsSync(candidate.file) ? "found" : "not there";
    out.appendLine(`  ${candidate.file}  (${candidate.origin}: ${there})`);
  }
  out.appendLine("");
  if (!program) {
    await requireProgram();
    return;
  }
  const version = await programVersion(program);
  const which = version
    ? `hexicon ${version}`
    : "hexicon, of a version from before 0.1.0 (it does not say which),";
  out.appendLine(`${which} is ${program.path}, from ${program.origin}.`);
  const oldest = oldestHexicon();
  const old = !version || isOlder(version, oldest);
  if (old) {
    out.appendLine(
      `This extension works with hexicon ${oldest} or later: ${RELEASES}`,
    );
  }
  const choice = await vscode.window.showInformationMessage(
    `${which} is ${program.path}, from ${program.origin}.` +
      (old ? ` This extension works with hexicon ${oldest} or later.` : ""),
    ...(old ? ["Get Hexicon"] : []),
    "Show Where It Looked",
  );
  if (choice === "Get Hexicon") {
    await vscode.env.openExternal(vscode.Uri.parse(RELEASES));
    return;
  }
  if (choice) {
    out.show(true);
  }
}

export function registerBuildCommands(context: vscode.ExtensionContext): void {
  const withProject =
    (debug: boolean) =>
    async (uri?: vscode.Uri): Promise<BuildResult | undefined> => {
      const project = await chooseProject(uri);
      const program = project && (await requireProgram());
      return project && program
        ? build(project, program, { debug })
        : undefined;
    };
  context.subscriptions.push(
    vscode.commands.registerCommand("hexicon.build", withProject(false)),
    vscode.commands.registerCommand("hexicon.buildDebug", withProject(true)),
    vscode.commands.registerCommand("hexicon.playInTerminal", playInATerminal),
    vscode.commands.registerCommand("hexicon.newGame", newGame),
    vscode.commands.registerCommand("hexicon.addSource", addSourceToGame),
    vscode.commands.registerCommand("hexicon.showProgram", showProgram),
    vscode.window.onDidCloseTerminal((closed) => {
      for (const [image, terminal] of terminals) {
        if (terminal === closed) {
          terminals.delete(image);
        }
      }
    }),
  );
}

/** The game a project builds, if it has been built. */
export function builtGame(project: Project): string | undefined {
  try {
    const image = imageOf(
      readManifest(fs.readFileSync(project.manifest, "utf8")),
    );
    const file = image && path.resolve(project.dir, image);
    return file && fs.existsSync(file) ? file : undefined;
  } catch {
    return undefined;
  }
}
