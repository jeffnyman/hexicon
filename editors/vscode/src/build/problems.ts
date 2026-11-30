import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";

import { findProject, Project } from "../common/project";
import { serverRunning } from "../server/client";
import { Problem } from "./messages";

let collection: vscode.DiagnosticCollection | undefined;

/** The Problems panel's entries for Hexicon. */
export function diagnostics(): vscode.DiagnosticCollection {
  collection ??= vscode.languages.createDiagnosticCollection("hexicon");
  return collection;
}

/** The files each project's last build gave problems in. */
const shown = new Map<string, vscode.Uri[]>();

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
 * The files whose problems the language server shows, while it runs: the
 * game's sources the editor has open, and, if it has any open, the
 * game's manifest. A build shows the rest, so each problem is shown once.
 */
function shownByServer(project: Project): (file: string) => boolean {
  if (!serverRunning()) {
    return () => false;
  }
  const same = (a: string, b: string) =>
    vscode.Uri.file(a).fsPath === vscode.Uri.file(b).fsPath;
  const open = vscode.workspace.textDocuments
    .filter(
      (doc) =>
        doc.uri.scheme === "file" &&
        (doc.languageId === "hexicon" || doc.languageId === "hexicon-english"),
    )
    .map((doc) => doc.uri.fsPath)
    .filter((file) => {
      const own = findProject(file);
      return own !== undefined && same(own.manifest, project.manifest);
    });
  return (file) =>
    open.some((o) => same(o, file)) ||
    (open.length > 0 && same(file, project.manifest));
}

/**
 * Show a build's problems in the Problems panel, in place of those its
 * last build showed. A problem in a file of a library built into the
 * program, or in no file, is shown on the manifest, saying where it is.
 * While the language server runs, those it shows are left to it.
 */
export function showProblems(project: Project, problems: Problem[]): void {
  const leftToServer = shownByServer(project);
  const byFile = new Map<string, vscode.Diagnostic[]>();
  for (const problem of problems) {
    let file = problem.file
      ? path.resolve(project.dir, problem.file)
      : project.manifest;
    let first = (problem.line ?? 1) - 1;
    let last = (problem.lastLine ?? problem.line ?? 1) - 1;
    let message = problem.message;
    const builtIn = problem.file?.startsWith("<hexicon>");
    if (builtIn || !fs.existsSync(file)) {
      if (problem.file) {
        message += problem.line
          ? ` (${problem.file}, line ${problem.line})`
          : ` (${problem.file})`;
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
    diagnostic.source = "hexicon";
    if (leftToServer(file)) {
      continue;
    }
    const list = byFile.get(file) ?? [];
    list.push(diagnostic);
    byFile.set(file, list);
  }

  const all = diagnostics();
  for (const uri of shown.get(project.dir) ?? []) {
    all.delete(uri);
  }
  const uris: vscode.Uri[] = [];
  for (const [file, list] of byFile) {
    const uri = vscode.Uri.file(file);
    all.set(uri, list);
    uris.push(uri);
  }
  shown.set(project.dir, uris);
}
