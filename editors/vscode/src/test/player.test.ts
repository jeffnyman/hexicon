import * as assert from "assert";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, it } from "mocha";

import { pageFrom } from "../player/editor";
import { gamesFolder, xdgDocuments } from "../player/folders";
import {
  decode,
  encode,
  fileNameFor,
  filePath,
  gameFolder,
  listing,
  nameFromFile,
  gameNames,
} from "../player/names";
import {
  commandsOf,
  quoted,
  scenarioName,
  scenarioSource,
} from "../player/scenario";
import { repoDir } from "./paths";

describe("The names of a game's files, as Hexicon's player has them", () => {
  it("keeps a name a folder can have", () => {
    assert.strictEqual(fileNameFor("my save"), "my save");
    assert.strictEqual(fileNameFor("start.sav"), "start.sav");
    assert.strictEqual(fileNameFor("café"), "café");
  });

  it("escapes what a folder cannot have, and undoes it", () => {
    for (const [name, file] of [
      ["a/b", "a%2Fb"],
      ["..", "%2E%2E"],
      [".hidden", "%2Ehidden"],
      ["end.", "end%2E"],
      ["end ", "end%20"],
      ["con", "%63on"],
      ["COM1.txt", "%43OM1.txt"],
      ["what?", "what%3F"],
      ["100%", "100%25"],
      ["", "%00"],
    ]) {
      assert.strictEqual(fileNameFor(name), file, name);
      assert.strictEqual(nameFromFile(file), name, file);
    }
  });

  it("puts a name in an address as the player does", () => {
    assert.strictEqual(encode("The Lighthouse.hxg"), "The%20Lighthouse.hxg");
    assert.strictEqual(encode("café~"), "caf%C3%A9~");
    assert.strictEqual(decode("caf%C3%A9%20%zz"), "café %zz");
  });

  it("names a game as the page does: escaped in its address only", () => {
    const games = path.resolve("/games");
    // The page takes the game's name from its address with the escapes
    // undone, and asks for its files, and sends their names, by that.
    assert.deepStrictEqual(gameNames(games, "/built/The Lighthouse.hxg"), {
      address: "The%20Lighthouse.hxg",
      page: "The Lighthouse.hxg",
      folder: path.join(games, "The Lighthouse"),
    });
    assert.strictEqual(
      gameNames(games, "/built/100%.hxg").folder,
      path.join(games, "100%25"),
    );
  });

  it("has a folder for each game, and keeps its files in it", () => {
    const games = path.resolve("/games");
    const skull = gameFolder(games, "skull.hxg");
    assert.strictEqual(skull, path.join(games, "skull"));
    const chosen = new Set<string>();
    assert.strictEqual(
      filePath(skull, "first save", chosen),
      path.join(skull, "first save"),
    );
    // A name with a slash in it is a name, not a way out.
    assert.strictEqual(
      filePath(skull, "../escape", chosen),
      path.join(skull, "%2E.%2Fescape"),
    );
    const outside = path.join(os.tmpdir(), "elsewhere.sav");
    assert.strictEqual(filePath(skull, outside, chosen), undefined);
    chosen.add(outside);
    assert.strictEqual(filePath(skull, outside, chosen), outside);
  });

  it("lists a game's files for the page", () => {
    assert.strictEqual(
      listing([
        ["first save", new Uint8Array([1, 2, 3])],
        ["%2Ehidden", new Uint8Array([])],
      ]),
      "first%20save AQID\n.hidden \n",
    );
  });
});

describe("Where the games' files are", () => {
  it("is where HEXICON_GAMES_FOLDER says, or in the documents", () => {
    assert.strictEqual(
      gamesFolder({ HEXICON_GAMES_FOLDER: "/elsewhere" }, () => "/docs"),
      "/elsewhere",
    );
    assert.strictEqual(
      gamesFolder({}, () => path.resolve("/docs")),
      path.join(path.resolve("/docs"), "Hexicon"),
    );
  });

  it("reads the documents folder from the XDG user folders", () => {
    const config = fs.mkdtempSync(path.join(os.tmpdir(), "hexicon-xdg-"));
    try {
      const home = path.resolve("/home/me");
      fs.writeFileSync(
        path.join(config, "user-dirs.dirs"),
        'XDG_DESKTOP_DIR="$HOME/Desktop"\nXDG_DOCUMENTS_DIR="$HOME/Papers"\n',
      );
      assert.strictEqual(xdgDocuments(home, config), `${home}/Papers`);
      fs.writeFileSync(
        path.join(config, "user-dirs.dirs"),
        'XDG_DOCUMENTS_DIR="$HOME/"\n',
      );
      assert.strictEqual(
        xdgDocuments(home, config),
        undefined,
        "the home folder is no documents folder",
      );
      assert.strictEqual(
        xdgDocuments(home, path.join(config, "none")),
        undefined,
      );
    } finally {
      fs.rmSync(config, { recursive: true, force: true });
    }
  });
});

describe("Making a scenario from a session", () => {
  it("reads the commands of a script", () => {
    assert.deepStrictEqual(
      commandsOf("<eventscript>\n<line>look\n<key>x\n<line>north\n"),
      ["look", "north"],
    );
    assert.deepStrictEqual(commandsOf("look\n\n  north  \n"), [
      "look",
      "north",
    ]);
  });

  it("names it from what it tests, unlike any other", () => {
    const taken = new Set(["wayThroughScenario"]);
    assert.strictEqual(
      scenarioName("the way through", (n) => taken.has(n)),
      "wayThroughScenario2",
    );
    assert.strictEqual(
      scenarioName("Getting the lamp!", () => false),
      "gettingLampScenario",
    );
    assert.strictEqual(
      scenarioName("2 doors", () => false),
      "played2DoorsScenario",
    );
  });

  it("writes a step for each command", () => {
    assert.strictEqual(quoted("it's a \\ test"), "'it\\'s a \\\\ test'");
    assert.strictEqual(
      scenarioSource(
        "lampScenario",
        "getting the lamp",
        ["north", "take lamp"],
        new Date("2026-11-30T12:00:00Z"),
      ),
      [
        "// Played in VS Code, 2026-11-30. Each step can say what it must show",
        "// (mentions = '...') or make true (expect = (...)).",
        "lampScenario: Scenario 'getting the lamp'",
        ";",
        "+ Step 'north';",
        "+ Step 'take lamp';",
        "",
      ].join("\n"),
    );
  });
});

describe("The player's page", () => {
  it("is made from web/'s page, which still has what it is made with", () => {
    const template = fs.readFileSync(
      path.join(repoDir, "web", "index.html"),
      "utf8",
    );
    const page = pageFrom(template, {
      head: '<base href="x/" />',
      style: "STYLE",
      scripts: '<script src="HOST"></script>',
    });
    assert.match(page, /<head>\s*<base href="x\/" \/>/);
    assert.match(page, /<link rel="stylesheet" href="STYLE" \/>/);
    assert.match(page, /<script src="HOST"><\/script>/);
    assert.doesNotMatch(page, /src="main\.js"/);
  });
});
