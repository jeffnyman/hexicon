import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as vscode from "vscode";

/**
 * Where the hexicon program is. The extension does not ship it; it finds
 * it. In order:
 *
 *   1. the hexicon.path setting
 *   2. the build in a Hexicon repository the workspace is in
 *      (target/release), for those working on Hexicon itself
 *   3. the PATH, where the installers put it
 *   4. where the installers put it, if the PATH does not have it yet, and
 *      where cargo install puts it
 */
export interface Program {
  path: string;
  /** Where it was found, said for people. */
  origin: string;
}

export interface Candidate {
  file: string;
  origin: string;
}

const EXE = process.platform === "win32" ? ".exe" : "";

/** The first candidate that is there. */
export function firstThere(
  candidates: Candidate[],
  exists: (file: string) => boolean = fs.existsSync,
): Program | undefined {
  const found = candidates.find((candidate) => exists(candidate.file));
  return found && { path: found.file, origin: found.origin };
}

/**
 * The build of each Hexicon repository a folder is in: a folder above it
 * with crates/hexicon-cli and target/release/hexicon.
 */
export function repositoryBuilds(
  folders: string[],
  exists: (file: string) => boolean = fs.existsSync,
): Candidate[] {
  const found: Candidate[] = [];
  for (const folder of folders) {
    let dir = path.resolve(folder);
    for (;;) {
      if (exists(path.join(dir, "crates", "hexicon-cli"))) {
        const file = path.join(dir, "target", "release", "hexicon" + EXE);
        if (!found.some((candidate) => candidate.file === file)) {
          found.push({ file, origin: `the build in ${dir}` });
        }
        break;
      }
      const parent = path.dirname(dir);
      if (parent === dir) {
        break;
      }
      dir = parent;
    }
  }
  return found;
}

/** hexicon in each folder of a PATH. */
export function onPath(pathVariable: string | undefined): Candidate[] {
  return (pathVariable ?? "")
    .split(path.delimiter)
    .filter((dir) => dir.trim() !== "")
    .map((dir) => ({
      file: path.join(dir.replace(/^"(.*)"$/, "$1"), "hexicon" + EXE),
      origin: "the PATH",
    }));
}

/** Where the installers, and cargo install, put it. */
export function installed(
  env: NodeJS.ProcessEnv = process.env,
  home: string = os.homedir(),
  platform: NodeJS.Platform = process.platform,
): Candidate[] {
  const found: Candidate[] = [];
  if (platform === "win32") {
    if (env.LOCALAPPDATA) {
      found.push({
        file: path.join(
          env.LOCALAPPDATA,
          "Programs",
          "Hexicon",
          "bin",
          "hexicon.exe",
        ),
        origin: "the installer (for you alone)",
      });
    }
    if (env.ProgramFiles) {
      found.push({
        file: path.join(env.ProgramFiles, "Hexicon", "bin", "hexicon.exe"),
        origin: "the installer (for everyone)",
      });
    }
  } else {
    for (const dir of ["/usr/bin", "/usr/local/bin", "/opt/homebrew/bin"]) {
      found.push({ file: path.join(dir, "hexicon"), origin: dir });
    }
  }
  found.push({
    file: path.join(
      home,
      ".cargo",
      "bin",
      platform === "win32" ? "hexicon.exe" : "hexicon",
    ),
    origin: "cargo install",
  });
  return found;
}

/** The folders the workspace and the active editor are in. */
function workspaceFolders(): string[] {
  const folders = (vscode.workspace.workspaceFolders ?? []).map(
    (folder) => folder.uri.fsPath,
  );
  const active = vscode.window.activeTextEditor?.document.uri;
  if (active?.scheme === "file") {
    folders.unshift(path.dirname(active.fsPath));
  }
  return folders;
}

/** Every place the program is looked for, in order. */
export function candidates(): Candidate[] {
  const list: Candidate[] = [];
  const setting = vscode.workspace
    .getConfiguration("hexicon")
    .get<string>("path", "")
    .trim();
  if (setting) {
    list.push({ file: setting, origin: "the hexicon.path setting" });
  }
  list.push(...repositoryBuilds(workspaceFolders()));
  list.push(...onPath(process.env.PATH));
  list.push(...installed());
  return list;
}

/** The program, if it is anywhere it is looked for. */
export function findProgram(): Program | undefined {
  return firstThere(candidates());
}

/**
 * Where Hexicon's installers are: the page of its latest release.
 */
export const RELEASES = "https://github.com/jeffnyman/hexicon/releases/latest";

/**
 * The program, or undefined after telling the person it was not found,
 * with where to get it, and a way to say where it is.
 */
export async function requireProgram(): Promise<Program | undefined> {
  const program = findProgram();
  if (program) {
    return program;
  }
  const choice = await vscode.window.showErrorMessage(
    "The hexicon program was not found: not in the hexicon.path setting, " +
      "on the PATH, or where the installers put it. Hexicon's installers " +
      "are on its releases page.",
    "Get Hexicon",
    "Choose the Program...",
    "Open Settings",
  );
  if (choice === "Get Hexicon") {
    await vscode.env.openExternal(vscode.Uri.parse(RELEASES));
  } else if (choice === "Choose the Program...") {
    const picked = await vscode.window.showOpenDialog({
      canSelectMany: false,
      openLabel: "Use This Program",
      title: "Where is hexicon?",
    });
    if (picked?.[0]) {
      await vscode.workspace
        .getConfiguration("hexicon")
        .update("path", picked[0].fsPath, vscode.ConfigurationTarget.Global);
      return findProgram();
    }
  } else if (choice === "Open Settings") {
    await vscode.commands.executeCommand(
      "workbench.action.openSettings",
      "hexicon.path",
    );
  }
  return undefined;
}
