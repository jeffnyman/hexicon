import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as vscode from "vscode";

import { showProblems } from "../build/problems";
import { requireProgram } from "../common/program";
import {
  findProject,
  Project,
  readManifest,
  sourceFile,
} from "../common/project";
import { runHexicon } from "../common/run";
import { declaredTests } from "./discover";
import {
  failurePlace,
  failureText,
  openable,
  Place,
  readReport,
  underFolder,
  Report,
  unplayedText,
} from "./report";

/**
 * A game's scenarios and walkthroughs in VS Code's Testing view, played by
 * `hexicon test`, which reports how each went (--report).
 *
 * Each game in the workspace with any is an item, and each of its
 * scenarios and walkthroughs an item in it, found where its sources
 * declare them. Running a game plays them all, walkthroughs too; running
 * some plays those, by name. A failure is shown on the check that failed,
 * or on its step, with what the game said; a game that does not build
 * shows its problems in the Problems panel. Running a whole game also
 * marks, on their declarations, the choices no scenario played.
 */
export const CONTROLLER_ID = "hexicon.tests";

/** How each test went in the last run, by its item's id. */
export type Outcomes = Map<string, "passed" | "failed" | "skipped" | "errored">;

/** The tests of the extension, for its own tests. */
export interface Testing {
  controller: vscode.TestController;
  /** Find the games' tests again: in the workspace, or in the folders given. */
  refresh(folders?: string[]): Promise<void>;
  /** Run tests, as the Testing view does, and say how each went. */
  run(include?: vscode.TestItem[]): Promise<Outcomes>;
}

/** The game an item is, or is in. */
interface ItemData {
  project: Project;
  kind: "game" | "scenario" | "walkthrough";
  name: string;
}

const data = new WeakMap<vscode.TestItem, ItemData>();

function toRange(line: number): vscode.Range {
  return new vscode.Range(line, 0, line, 0);
}

function location(place: Place | undefined): vscode.Location | undefined {
  return place
    ? new vscode.Location(vscode.Uri.file(place.file), toRange(place.line - 1))
    : undefined;
}

function testId(project: Project, kind: string, name: string): string {
  return `${project.manifest}#${kind}:${name}`;
}

export function registerTesting(context: vscode.ExtensionContext): Testing {
  const controller = vscode.tests.createTestController(
    CONTROLLER_ID,
    "Hexicon",
  );
  const choices =
    vscode.languages.createDiagnosticCollection("hexicon-choices");
  /** The files each game's choices were last marked in. */
  const marked = new Map<string, vscode.Uri[]>();
  context.subscriptions.push(controller, choices);

  /** A game's item, with an item for each test its sources declare. */
  function gameItem(project: Project): vscode.TestItem | undefined {
    let manifestText: string;
    try {
      manifestText = fs.readFileSync(project.manifest, "utf8");
    } catch {
      return undefined;
    }
    const manifest = readManifest(manifestText);
    if (manifest.section !== "game") {
      return undefined;
    }
    const names = [
      ...(manifest.sources?.names ?? manifest.modules?.names ?? []),
      ...(manifest.tests?.names ?? []),
    ];
    const game = controller.createTestItem(
      project.manifest,
      manifest.name ?? path.basename(project.dir),
      vscode.Uri.file(project.manifest),
    );
    data.set(game, { project, kind: "game", name: game.label });
    for (const name of names) {
      const file = path.resolve(project.dir, sourceFile(name));
      let text: string;
      try {
        text = fs.readFileSync(file, "utf8");
      } catch {
        continue;
      }
      for (const found of declaredTests(
        text,
        file.toLowerCase().endsWith(".hxe"),
      )) {
        const item = controller.createTestItem(
          testId(project, found.kind, found.name),
          found.name,
          vscode.Uri.file(file),
        );
        item.range = toRange(found.line);
        if (found.kind === "walkthrough") {
          item.description = "walkthrough";
        }
        data.set(item, { project, kind: found.kind, name: found.name });
        game.children.add(item);
      }
    }
    return game.children.size > 0 || manifest.tests ? game : undefined;
  }

  async function refresh(folders?: string[]): Promise<void> {
    const manifests = folders
      ? folders.flatMap(manifestsIn).map((file) => vscode.Uri.file(file))
      : await vscode.workspace.findFiles(
          "**/hexicon.toml",
          "**/{node_modules,target,.git}/**",
          500,
        );
    const games: vscode.TestItem[] = [];
    for (const uri of manifests) {
      const project = findProject(uri.fsPath);
      const item = project && gameItem(project);
      if (item) {
        games.push(item);
      }
    }
    games.sort((a, b) => (a.label < b.label ? -1 : 1));
    controller.items.replace(games);
  }

  controller.refreshHandler = () => refresh();

  /** Show the choices no scenario played, on their declarations. */
  function markChoices(project: Project, report: Report): void {
    for (const uri of marked.get(project.dir) ?? []) {
      choices.delete(uri);
    }
    const byFile = new Map<string, vscode.Diagnostic[]>();
    const add = (
      place: Place | undefined,
      text: string,
      severity: vscode.DiagnosticSeverity,
    ) => {
      const at = place ?? { file: project.manifest, line: 1 };
      const diagnostic = new vscode.Diagnostic(
        toRange(at.line - 1),
        text,
        severity,
      );
      diagnostic.source = "hexicon test";
      byFile.set(at.file, [...(byFile.get(at.file) ?? []), diagnostic]);
    };
    for (const unplayed of report.choices?.unplayed ?? []) {
      add(
        openable(unplayed.place),
        unplayedText(unplayed),
        vscode.DiagnosticSeverity.Information,
      );
    }
    for (const problem of report.choices?.problems ?? []) {
      add(
        openable(problem.place),
        problem.message,
        vscode.DiagnosticSeverity.Warning,
      );
    }
    const uris: vscode.Uri[] = [];
    for (const [file, list] of byFile) {
      const uri = vscode.Uri.file(file);
      choices.set(uri, list);
      uris.push(uri);
    }
    marked.set(project.dir, uris);
  }

  /** Play some of a game's tests, or all, and say how each went. */
  async function runGame(
    run: vscode.TestRun,
    game: vscode.TestItem,
    tests: vscode.TestItem[] | "all",
    outcomes: Outcomes,
    token: vscode.CancellationToken,
  ): Promise<void> {
    const project = data.get(game)!.project;
    const leaves = tests === "all" ? [...collect(game.children)] : tests;
    leaves.forEach((item) => run.started(item));
    const program = await requireProgram();
    const fail = (message: string, at?: vscode.Location) => {
      for (const item of leaves) {
        const testMessage = new vscode.TestMessage(message);
        testMessage.location = at;
        run.errored(item, testMessage);
        outcomes.set(item.id, "errored");
      }
    };
    if (!program) {
      fail("The hexicon program was not found.");
      return;
    }

    await vscode.workspace.saveAll(false);
    const reportFile = path.join(
      fs.mkdtempSync(path.join(os.tmpdir(), "hexicon-test-")),
      "report.json",
    );
    const args = ["test", "--report", reportFile];
    if (tests === "all") {
      args.push("--walkthroughs");
    } else {
      args.push(...tests.map((item) => data.get(item)!.name));
    }
    const result = await runHexicon(program.path, args, project.dir, {
      quiet: true,
      token,
    });
    run.appendOutput(
      `$ hexicon ${args.join(" ")}\r\n${(result.stdout + result.stderr).replace(/\r?\n/g, "\r\n")}\r\n`,
    );

    let report: Report;
    try {
      report = underFolder(
        readReport(fs.readFileSync(reportFile, "utf8")),
        project.dir,
        fs.realpathSync(project.dir),
      );
    } catch (error) {
      fail(
        token.isCancellationRequested
          ? "Stopped."
          : `hexicon test wrote no report: ${error instanceof Error ? error.message : String(error)}\n${result.stderr}`,
      );
      return;
    } finally {
      fs.rmSync(path.dirname(reportFile), { recursive: true, force: true });
    }

    if (!report.built) {
      showProblems(
        project,
        report.buildMessages.map((m) => ({
          severity: m.severity === "warning" ? "warning" : "error",
          message: m.message,
          file: m.file ?? undefined,
          line: m.line ?? undefined,
        })),
      );
      const first = report.buildMessages.find((m) => m.severity !== "warning");
      fail(
        `The game could not be built${first ? `: ${first.message}` : "."} The Problems panel has the rest.`,
        location(
          first?.file
            ? openable({ file: first.file, line: first.line ?? 1 })
            : undefined,
        ),
      );
      return;
    }
    if (!report.played) {
      fail(report.problem ?? "The game did not play its scenarios.");
      return;
    }

    const reported = new Set<string>();
    for (const r of report.results) {
      const kind = r.walkthrough ? "walkthrough" : "scenario";
      const id = testId(project, kind, r.name);
      let item = game.children.get(id);
      if (!item) {
        // One the sources' declarations did not show: a test all the same.
        const place = openable(r.place);
        item = controller.createTestItem(
          id,
          r.name,
          place
            ? vscode.Uri.file(place.file)
            : vscode.Uri.file(project.manifest),
        );
        if (place) {
          item.range = toRange(place.line - 1);
        }
        data.set(item, { project, kind, name: r.name });
        game.children.add(item);
        run.started(item);
      }
      reported.add(id);
      if (r.outcome === "passed") {
        run.passed(item);
        outcomes.set(id, "passed");
      } else if (r.outcome === "failed") {
        const message = new vscode.TestMessage(failureText(r));
        message.location = location(failurePlace(r));
        run.failed(item, message);
        outcomes.set(id, "failed");
      } else {
        run.skipped(item);
        outcomes.set(id, "skipped");
      }
    }
    for (const item of leaves) {
      if (!reported.has(item.id)) {
        run.skipped(item);
        outcomes.set(item.id, "skipped");
      }
    }
    if (tests === "all") {
      markChoices(project, report);
    }
  }

  async function runHandler(
    request: vscode.TestRunRequest,
    token: vscode.CancellationToken,
  ): Promise<Outcomes> {
    const outcomes: Outcomes = new Map();
    const run = controller.createTestRun(request);
    const excluded = new Set((request.exclude ?? []).map((item) => item.id));
    // What to run, by game: all of a game's tests, or some.
    const byGame = new Map<vscode.TestItem, vscode.TestItem[] | "all">();
    const include = request.include ?? [...collect(controller.items, false)];
    for (const item of include) {
      if (excluded.has(item.id)) {
        continue;
      }
      if (data.get(item)?.kind === "game") {
        const some = [...collect(item.children)].filter(
          (t) => !excluded.has(t.id),
        );
        byGame.set(item, some.length === item.children.size ? "all" : some);
      } else if (item.parent) {
        const sofar = byGame.get(item.parent);
        if (sofar !== "all") {
          byGame.set(item.parent, [...(sofar ?? []), item]);
        }
      }
    }
    try {
      for (const [game, tests] of byGame) {
        if (token.isCancellationRequested) {
          break;
        }
        await runGame(run, game, tests, outcomes, token);
      }
    } finally {
      run.end();
    }
    return outcomes;
  }

  controller.createRunProfile(
    "Run",
    vscode.TestRunProfileKind.Run,
    async (request, token) => {
      await runHandler(request, token);
    },
    true,
  );

  // Find them again as sources and manifests change.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(() => void refresh(), 500);
  };
  const watcher = vscode.workspace.createFileSystemWatcher(
    "**/{hexicon.toml,*.hxn,*.hxe}",
  );
  watcher.onDidChange(later);
  watcher.onDidCreate(later);
  watcher.onDidDelete(later);
  context.subscriptions.push(watcher, { dispose: () => clearTimeout(timer) });
  void refresh();

  return {
    controller,
    refresh,
    run: (include) =>
      runHandler(
        new vscode.TestRunRequest(include),
        new vscode.CancellationTokenSource().token,
      ),
  };
}

/** The manifests in a folder and the folders in it. */
function manifestsIn(folder: string): string[] {
  const found: string[] = [];
  const walk = (dir: string) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!["node_modules", "target", ".git"].includes(entry.name)) {
          walk(path.join(dir, entry.name));
        }
      } else if (entry.name === "hexicon.toml") {
        found.push(path.join(dir, entry.name));
      }
    }
  };
  walk(folder);
  return found;
}

/** The items in a collection, and, if `deep`, the items in each of them. */
function* collect(
  items: vscode.TestItemCollection,
  deep = true,
): Generator<vscode.TestItem> {
  for (const [, item] of items) {
    yield item;
    if (deep) {
      yield* collect(item.children);
    }
  }
}
