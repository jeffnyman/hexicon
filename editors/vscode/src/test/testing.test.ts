import * as assert from "assert";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as vscode from "vscode";
import { after, before, describe, it } from "mocha";

import type { HexiconApi } from "../extension";
import { declaredTests } from "../testing/discover";
import {
  failurePlace,
  failureText,
  readReport,
  Result,
  underFolder,
  unplayedText,
} from "../testing/report";
import { repoDir } from "./paths";

const examples = path.join(repoDir, "docs", "guide", "examples");

describe("Finding a game's tests in its sources", () => {
  it("finds scenarios and walkthroughs in Hexicon", () => {
    const text = fs.readFileSync(
      path.join(examples, "gorge", "tests.hxn"),
      "utf8",
    );
    const found = declaredTests(text, false);
    assert.deepStrictEqual(found[0], {
      kind: "scenario",
      name: "keeping the satchel",
      line: 6,
    });
    assert.deepStrictEqual(
      declaredTests(
        "class MyScenario: Scenario 'no';\nlater: Scenario 'it\\'s later'\n;\nWalkthrough 'the whole game' [later];\n",
        false,
      ),
      [
        { kind: "scenario", name: "it's later", line: 1 },
        { kind: "walkthrough", name: "the whole game", line: 3 },
      ],
    );
  });

  it("finds tests and walkthroughs in English", () => {
    const text = fs.readFileSync(
      path.join(examples, "harbor", "tests.hxe"),
      "utf8",
    );
    const found = declaredTests(text, true);
    assert.ok(
      found.some((t) => t.kind === "scenario" && t.name === "the oars"),
    );
    assert.ok(found.some((t) => t.kind === "walkthrough"));
  });
});

// A report hexicon test wrote, of a scenario that failed, and one not run
// because of it.
const REPORT = `{
  "version": 1, "status": 1, "built": true, "played": true, "problem": null,
  "buildMessages": [], "passed": 0, "failed": 1, "notRun": 1,
  "results": [
    { "name": "keeping the satchel", "walkthrough": false, "outcome": "failed",
      "steps": 2, "after": null, "place": { "file": "/g/tests.hxn", "line": 7 },
      "notes": [],
      "failure": { "step": 2, "scenario": null, "stepInScenario": null,
        "command": "look", "why": "Nothing but a choice is taken, then.",
        "kind": "mentions", "description": "it does not mention \\"a moment of cheese\\"",
        "place": null, "stepPlace": { "file": "/g/tests.hxn", "line": 13 },
        "gameSaid": "This is a moment for choosing." } },
    { "name": "after the satchel", "walkthrough": false, "outcome": "not run",
      "steps": 0, "after": "keeping the satchel",
      "place": { "file": "/g/tests.hxn", "line": 26 }, "notes": [], "failure": null }
  ],
  "choices": { "count": 6, "problems": [], "unplayed": [
    { "moment": "swaying", "label": null, "state": "never begun", "place": { "file": "/g/start.hxn", "line": 60 } },
    { "moment": "plankSnaps", "label": "Shout for help", "state": "listed", "place": null }
  ] }
}`;

describe("Reading hexicon test's report", () => {
  it("says what failed, where, and what the game said", () => {
    const report = readReport(REPORT);
    const failed = report.results[0] as Result;
    assert.strictEqual(
      failureText(failed),
      [
        'it does not mention "a moment of cheese"',
        "at step 2: look",
        "why: Nothing but a choice is taken, then.",
        "the game said: This is a moment for choosing.",
      ].join("\n"),
    );
    // A value that failed has no place of its own: its step's is shown.
    assert.deepStrictEqual(failurePlace(failed), {
      file: "/g/tests.hxn",
      line: 13,
    });
  });

  it("says what of the choices no scenario played", () => {
    const [moment, choice] = readReport(REPORT).choices!.unplayed;
    assert.strictEqual(
      unplayedText(moment),
      "No scenario plays the moment swaying: never begun.",
    );
    assert.strictEqual(
      unplayedText(choice),
      'No scenario plays the choice "Shout for help" of plankSnaps: listed, but never chosen.',
    );
  });

  it("opens nothing built into hexicon, and reads only its own version", () => {
    const report = JSON.parse(REPORT);
    report.results[0].failure.stepPlace = {
      file: "<hexicon>/hexad/x.hxn",
      line: 3,
    };
    report.results[0].place = { file: "<hexicon>/hexad/x.hxn", line: 1 };
    assert.strictEqual(
      failurePlace(readReport(JSON.stringify(report)).results[0]),
      undefined,
    );
    assert.throws(() => readReport('{"version": 2}'), /version 2/);
  });

  it("names files under the game's folder as the editor does, reached through a link", () => {
    const report = {
      results: [
        {
          place: { file: "/private/var/T/gorge/tests.hxn", line: 4 },
          failure: {
            place: { file: "/private/var/T/gorge/start.hxn", line: 9 },
          },
        },
      ],
      choices: {
        unplayed: [
          { place: { file: "/private/var/T/gorge/start.hxn", line: 48 } },
        ],
      },
      buildMessages: [{ file: "<hexicon>/hexad/thing.hxn", line: null }],
    };
    const named = underFolder(report, "/var/T/gorge", "/private/var/T/gorge");
    assert.strictEqual(named.results[0].place.file, "/var/T/gorge/tests.hxn");
    assert.strictEqual(
      named.results[0].failure.place.file,
      "/var/T/gorge/start.hxn",
    );
    assert.strictEqual(
      named.choices.unplayed[0].place.file,
      "/var/T/gorge/start.hxn",
    );
    assert.strictEqual(
      named.buildMessages[0].file,
      "<hexicon>/hexad/thing.hxn",
    );
    assert.strictEqual(named.results[0].place.line, 4);
    // Not a folder of the same beginning.
    assert.strictEqual(
      underFolder(
        { file: "/private/var/T/gorge2/x.hxn" },
        "/var/T/gorge",
        "/private/var/T/gorge",
      ).file,
      "/private/var/T/gorge2/x.hxn",
    );
  });
});

/**
 * The Testing view, on copies of the guide's games, with the hexicon this
 * repository builds. Without it, these are skipped.
 */
describe("The Testing view", function () {
  this.timeout(180_000);
  const EXE = process.platform === "win32" ? ".exe" : "";
  const hexicon = path.join(repoDir, "target", "release", "hexicon" + EXE);
  let work: string;
  let api: HexiconApi;

  const copyOf = (example: string) => {
    const dir = path.join(work, example);
    fs.cpSync(path.join(examples, example), dir, {
      recursive: true,
      filter: (src) => !/\.(hxg|out)$|GameInfo\.txt$/.test(src),
    });
    return dir;
  };

  /** A manifest's path as VS Code gives it back, with its drive in lower case. */
  const manifestOf = (dir: string) =>
    vscode.Uri.file(path.join(dir, "hexicon.toml")).fsPath;
  const gameOf = (dir: string) =>
    api.testing.controller.items.get(manifestOf(dir));

  before(async function () {
    if (!fs.existsSync(hexicon)) {
      if (process.env.HEXICON_REQUIRED) {
        throw new Error(`no hexicon at ${hexicon}`);
      }
      this.skip();
    }
    api = (await vscode.extensions
      .getExtension("jeffnyman.hexicon")
      ?.activate()) as HexiconApi;
    await vscode.workspace
      .getConfiguration("hexicon")
      .update("path", hexicon, vscode.ConfigurationTarget.Global);
    work = fs.mkdtempSync(path.join(os.tmpdir(), "hexicon-testing-"));
  });

  after(() => {
    if (work) {
      try {
        fs.rmSync(work, { recursive: true, force: true, maxRetries: 5 });
      } catch {
        // Left for the system.
      }
    }
  });

  let gorge: string;
  let harbor: string;

  it("lists each game's tests where its sources declare them", async () => {
    gorge = copyOf("gorge");
    harbor = copyOf("harbor");
    copyOf("lighthouse"); // a game with no tests, which is not listed
    await api.testing.refresh([work]);

    const game = gameOf(gorge);
    assert.ok(game, "no item for The Gorge");
    assert.strictEqual(game.label, "The Gorge");
    const satchel = game.children.get(
      `${manifestOf(gorge)}#scenario:keeping the satchel`,
    );
    assert.ok(satchel, "no item for its scenario");
    assert.strictEqual(satchel.range?.start.line, 6);
    assert.ok(gameOf(harbor), "no item for The Harbor, in English");
    assert.strictEqual(gameOf(path.join(work, "lighthouse")), undefined);
  });

  it("plays a whole game's tests, walkthroughs too", async () => {
    const game = gameOf(harbor)!;
    const outcomes = await api.testing.run([game]);
    const walkthroughs = [...game.children]
      .map(([, item]) => item)
      .filter((item) => item.description === "walkthrough");
    assert.ok(walkthroughs.length > 0, "The Harbor has a walkthrough");
    for (const [, item] of game.children) {
      assert.strictEqual(outcomes.get(item.id), "passed", item.label);
    }
  });

  it("shows a failure, and skips what follows from it", async () => {
    const tests = path.join(gorge, "tests.hxn");
    const text = fs.readFileSync(tests, "utf8");
    fs.writeFileSync(
      tests,
      text.replace(
        "mentions = 'moment for choosing'",
        "mentions = 'a moment of cheese'",
      ) +
        "\nlaterScenario: Scenario 'after the satchel'\n    after = keepSatchel\n;\n+ Step 'look';\n",
    );
    await api.testing.refresh([work]);
    const game = gameOf(gorge)!;
    const outcomes = await api.testing.run([game]);
    const id = (name: string) => `${manifestOf(gorge)}#scenario:${name}`;
    assert.strictEqual(outcomes.get(id("keeping the satchel")), "failed");
    assert.strictEqual(outcomes.get(id("after the satchel")), "skipped");

    // The choices no scenario played, on their declarations.
    const start = vscode.Uri.file(path.join(gorge, "start.hxn"));
    const marks = vscode.languages
      .getDiagnostics(start)
      .filter((d) => d.source === "hexicon test");
    assert.ok(
      marks.some((d) => /No scenario plays/.test(d.message)),
      "no choice marked as unplayed",
    );
    fs.writeFileSync(tests, text);
  });

  it("plays one test alone", async () => {
    await api.testing.refresh([work]);
    const game = gameOf(gorge)!;
    const satchel = game.children.get(
      `${manifestOf(gorge)}#scenario:keeping the satchel`,
    )!;
    const outcomes = await api.testing.run([satchel]);
    assert.deepStrictEqual([...outcomes], [[satchel.id, "passed"]]);
  });

  it("says a game that does not build, in the Problems panel too", async () => {
    const tests = path.join(gorge, "tests.hxn");
    fs.appendFileSync(tests, "\nbroken() { local x = ; }\n");
    const game = gameOf(gorge)!;
    const outcomes = await api.testing.run([game]);
    for (const [, item] of game.children) {
      assert.strictEqual(outcomes.get(item.id), "errored", item.label);
    }
    const problems = vscode.languages.getDiagnostics(vscode.Uri.file(tests));
    assert.ok(problems.some((p) => /expected an operand/.test(p.message)));
  });
});
