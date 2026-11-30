import * as assert from "assert";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, it } from "mocha";

import {
  addSource,
  addToList,
  withScenarios,
  findProject,
  imageOf,
  readManifest,
  sourceFile,
  sourceName,
} from "../common/project";

const GORGE = `[game]
name = "The Gorge"
libraries = ["system", { name = "hexad", include = ["extensions/choices", "extensions/scenarios"] }]
sources = ["start"]
tests = ["tests"]
image = "gorge.hxg"

[defines]
LANGUAGE = "english"
`;

describe("Reading a manifest", () => {
  it("reads a game's name, image, sources, and tests", () => {
    const manifest = readManifest(GORGE);
    assert.strictEqual(manifest.section, "game");
    assert.strictEqual(manifest.name, "The Gorge");
    assert.strictEqual(manifest.image, "gorge.hxg");
    assert.deepStrictEqual(manifest.sources?.names, ["start"]);
    assert.deepStrictEqual(manifest.tests?.names, ["tests"]);
  });

  it("reads lists over several lines, with comments, and modules", () => {
    const manifest = readManifest(`# A game.
[game]
sources = [
    "start",      # where it begins
    'rooms.hxe',
]
modules = [{ library = "system" }, "main"]
`);
    assert.deepStrictEqual(manifest.sources?.names, ["start", "rooms.hxe"]);
    assert.deepStrictEqual(manifest.modules?.names, ["main"]);
  });

  it("reads a library's manifest as a library's", () => {
    assert.strictEqual(
      readManifest(`[library]\nname = "Hexad"\nsources = ["a"]\n`).section,
      "library",
    );
  });

  it("says what game a build writes", () => {
    assert.strictEqual(imageOf(readManifest(GORGE)), "gorge.hxg");
    assert.strictEqual(
      imageOf(readManifest(`[game]\nsources = ["start.hxe"]\n`)),
      "start.hxg",
    );
  });

  it("names sources as a manifest does", () => {
    assert.strictEqual(sourceName("rooms.hxn"), "rooms");
    assert.strictEqual(sourceName("rooms.hxe"), "rooms.hxe");
    assert.strictEqual(sourceFile("rooms"), "rooms.hxn");
    assert.strictEqual(sourceFile("rooms.hxe"), "rooms.hxe");
  });
});

describe("Adding a source to a manifest", () => {
  it("adds it after the last source, leaving the rest as it is", () => {
    assert.strictEqual(
      addSource(GORGE, "rooms"),
      GORGE.replace('sources = ["start"]', 'sources = ["start", "rooms"]'),
    );
  });

  it("adds it to a list over several lines, before its comments", () => {
    const text = `[game]\nsources = [\n    "start",  # first\n    "end"   # last\n]\n`;
    assert.strictEqual(
      addSource(text, "middle.hxe"),
      `[game]\nsources = [\n    "start",  # first\n    "end", "middle.hxe"   # last\n]\n`,
    );
  });

  it("adds it to an empty list", () => {
    assert.strictEqual(
      addSource(`[game]\nsources = []\n`, "start"),
      `[game]\nsources = ["start"]\n`,
    );
  });

  it("adds it to a list of modules, after a library given as a table", () => {
    assert.strictEqual(
      addSource(`[game]\nmodules = ["main", { library = "system" }]\n`, "more"),
      `[game]\nmodules = ["main", { library = "system" }, "more"]\n`,
    );
  });

  it("adds nothing to a library's manifest", () => {
    assert.strictEqual(
      addSource(`[library]\nsources = ["a"]\n`, "b"),
      undefined,
    );
  });
});

describe("Finding a game's manifest", () => {
  it("finds the nearest one above a file or a folder", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "hexicon-project-"));
    try {
      const game = path.join(root, "my.game");
      fs.mkdirSync(path.join(game, "rooms"), { recursive: true });
      fs.writeFileSync(path.join(game, "hexicon.toml"), GORGE);
      fs.writeFileSync(path.join(game, "rooms", "hall.hxn"), "");

      const fromFile = findProject(path.join(game, "rooms", "hall.hxn"));
      assert.strictEqual(fromFile?.dir, game);
      assert.strictEqual(fromFile?.manifest, path.join(game, "hexicon.toml"));
      assert.strictEqual(findProject(game)?.dir, game, "a folder with a dot");
      assert.strictEqual(findProject(path.join(game, "rooms"))?.dir, game);
      assert.strictEqual(findProject(root), undefined);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("Naming a game's tests in its manifest", () => {
  it("adds to its tests, or makes the list after its sources", () => {
    assert.strictEqual(
      addToList(GORGE, "tests", "more"),
      GORGE.replace('tests = ["tests"]', 'tests = ["tests", "more"]'),
    );
    const noTests = `[game]\nname = "X"\nsources = [\n  "start",\n]\nimage = "x.hxg"\n`;
    assert.strictEqual(
      addToList(noTests, "tests", "tests"),
      `[game]\nname = "X"\nsources = [\n  "start",\n]\ntests = ["tests"]\nimage = "x.hxg"\n`,
    );
    assert.strictEqual(
      addToList(`[library]\nsources = ["a"]\n`, "tests", "t"),
      undefined,
    );
  });

  it("includes Hexad's scenarios extension, however Hexad is named", () => {
    const named = `[game]\nlibraries = ["system", "hexad"]\nsources = ["start"]\n`;
    assert.strictEqual(
      withScenarios(named),
      `[game]\nlibraries = ["system", { name = "hexad", include = ["extensions/scenarios"] }]\nsources = ["start"]\n`,
    );
    const table = `[game]\nlibraries = ["system", { name = "hexad" }]\n`;
    assert.strictEqual(
      withScenarios(table),
      `[game]\nlibraries = ["system", { name = "hexad", include = ["extensions/scenarios"] }]\n`,
    );
    const including = `[game]\nlibraries = ["system", { name = "hexad", include = ["extensions/choices"] }]\n`;
    assert.strictEqual(
      withScenarios(including),
      `[game]\nlibraries = ["system", { name = "hexad", include = ["extensions/choices", "extensions/scenarios"] }]\n`,
    );
    assert.strictEqual(withScenarios(GORGE), GORGE, "it has it already");
    const system = `[game]\nlibraries = ["system"]\n`;
    assert.strictEqual(withScenarios(system), system, "not on Hexad");
  });
});
