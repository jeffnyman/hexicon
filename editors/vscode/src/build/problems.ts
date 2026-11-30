import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";

import { Project } from "../common/project";
import { Problem } from "./messages";

/**
 * A build's problems in the Problems panel.
 *
 * The language server shows a game's problems too, for every file of a
 * game it has compiled: a game one of whose sources the editor has open.
 * A build also shows what only a build does (preinitialization, the
 * resources, writing the game), and the problems of a game the server
 * has not compiled. So a build keeps its problems, and shows each one the
 * server is not showing: not one with the same message on the same line
 * of the same file. Whenever the server's problems change, that is
 * worked out again, so each problem is shown once, whichever comes first.
 */
const SOURCE = "hexicon build";

let collection: vscode.DiagnosticCollection | undefined;

/** The Problems panel's entries for a build. */
export function diagnostics(): vscode.DiagnosticCollection {
  collection ??= vscode.languages.createDiagnosticCollection("hexicon-build");
  return collection;
}

/** Each project's last build's problems, by file, whether shown or not. */
const built = new Map<string, Map<string, vscode.Diagnostic[]>>();

/** What is shown of them, by file, as it was last set. */
const current = new Map<string, vscode.Diagnostic[]>();

/** A file's lines, from the editor if it is open there, else from disk. */
function linesOf(file: string): string[] | undefined {
  const open = vscode.workspace.textDocuments.find(
    (doc) => doc.uri.scheme === "file" && doc.uri.fsPath === file,
  );
  if (open) {
    return open.getText().split(/\r?\n/);
  }
  try {
    return fs.readFileSync(file, "utf8").split(/\r?\n/);
  } catch {
    return undefined;
  }
}

/**
 * The range a problem marks: its lines, from the first character that is
 * not a space to the end of the last, since the build gives no column.
 */
function rangeOf(file: string, first: number, last: number): vscode.Range {
  const lines = linesOf(file);
  const text = (n: number) => lines?.[n] ?? "";
  const start = Math.max(0, text(first).search(/\S/));
  return new vscode.Range(first, start, last, Math.max(text(last).length, 1));
}

/**
 * A problem's message without where it is, when it starts by saying so:
 * `hexad/extras.hxn, line 356: ...`, `<hexicon>/hexad/hexicon.toml: ...`,
 * or `hexicon.toml: ...`.
 */
function withoutPlace(message: string): string {
  return message.replace(
    /^(?:<hexicon>\/)?[^\s:]+\.(?:hx[nhe]|toml)(?:, line \d+)?: /,
    "",
  );
}

/**
 * Whether a message the server shows is one a build shows: the same, once
 * where each is said to be is left out, as each can say it differently.
 */
export function sameProblem(server: string, build: string): boolean {
  return withoutPlace(server) === withoutPlace(build);
}

/** Whether the server shows a problem the same as this one. */
function serverShows(uri: vscode.Uri, problem: vscode.Diagnostic): boolean {
  return vscode.languages
    .getDiagnostics(uri)
    .some(
      (shown) =>
        shown.source === "hexicon" &&
        shown.range.start.line === problem.range.start.line &&
        sameProblem(shown.message, problem.message),
    );
}

/** Show what of a file's problems from a build the server does not. */
function show(file: string): void {
  const uri = vscode.Uri.file(file);
  let all: vscode.Diagnostic[] = [];
  for (const files of built.values()) {
    all = all.concat(files.get(file) ?? []);
  }
  const unshown = all.filter((problem) => !serverShows(uri, problem));
  const now = current.get(file) ?? [];
  // Unchanged, it is left alone: setting it would say the problems
  // changed, and so show them again, without end.
  if (now.length === unshown.length && now.every((d, i) => d === unshown[i])) {
    return;
  }
  current.set(file, unshown);
  if (unshown.length === 0) {
    diagnostics().delete(uri);
  } else {
    diagnostics().set(uri, unshown);
  }
}

/**
 * Show a build's problems in the Problems panel, in place of those its
 * last build showed. A problem in a file of a library built into the
 * program, or in no file, or in a file that is not there, is shown on
 * the manifest, saying where it is, as the language server says it.
 */
export function showProblems(project: Project, problems: Problem[]): void {
  const byFile = new Map<string, vscode.Diagnostic[]>();
  for (const problem of problems) {
    let file = problem.file
      ? path.resolve(project.dir, problem.file)
      : project.manifest;
    let first = (problem.line ?? 1) - 1;
    let last = (problem.lastLine ?? problem.line ?? 1) - 1;
    let message = problem.message;
    if (problem.file?.startsWith("<hexicon>") || !fs.existsSync(file)) {
      if (problem.file) {
        const where = problem.file
          .replace(/\\/g, "/")
          .replace(/^<hexicon>\//, "");
        message = problem.line
          ? `${where}, line ${problem.line}: ${message}`
          : `${where}: ${message}`;
      }
      file = project.manifest;
      first = last = 0;
    }
    const diagnostic = new vscode.Diagnostic(
      rangeOf(file, first, last),
      problem.note ? `${message}\n${problem.note}` : message,
      problem.severity === "warning"
        ? vscode.DiagnosticSeverity.Warning
        : vscode.DiagnosticSeverity.Error,
    );
    diagnostic.source = SOURCE;
    const key = vscode.Uri.file(file).fsPath;
    byFile.set(key, [...(byFile.get(key) ?? []), diagnostic]);
  }

  const before = [...(built.get(project.dir)?.keys() ?? [])];
  built.set(project.dir, byFile);
  for (const file of new Set([...before, ...byFile.keys()])) {
    show(file);
  }
}

/** Show a build's problems again as the server's change. */
export function registerProblems(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    diagnostics(),
    vscode.languages.onDidChangeDiagnostics((event) => {
      for (const uri of event.uris) {
        const file = uri.fsPath;
        if ([...built.values()].some((files) => files.has(file))) {
          show(file);
        }
      }
    }),
  );
}
