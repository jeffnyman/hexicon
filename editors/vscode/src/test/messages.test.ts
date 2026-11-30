import * as assert from "assert";
import { describe, it } from "mocha";

import { builtImage, parseMessages } from "../build/messages";
import { sameProblem } from "../build/problems";

// What hexicon build wrote, captured.
const WARNINGS_AND_AN_ERROR = `warning: "nowhereRoom" is not defined anywhere
  --> start.hxn:19
   |
19 |     north = nowhereRoom
   |
   = it is taken to be a property, which has no value until something gives it one; check how "nowhereRoom" is spelled

warning: "<.revael>" is not a tag: nothing defines it, so it is dropped from the text
  --> start.hxn:23
   |
23 |     "It says: <q>Welcome to <<story.name>>.</q> <.revael> "
   |
   = did you mean "<.reveal>"?

error: expected ';', but found "}"
  --> start.hxn:35
   |
35 | f() { local y; "<<y>>" }
   |

`;

const ENGLISH = `error: “thingy” is not a kind I know. The kinds are room, thing, container, surface, supporter, door, key, man, woman, person, fixture, decoration, and topic.
  --> C:/Users/someone/game/bad.hxe:1
  |
1 | The lamp is a thingy in the Hall.
  |
`;

const SEVERAL_LINES = `error: this object has no end
  --> rooms.hxn:8
   |
 8 | hall: Room 'Hall'
 9 |     "A hall. "
10 | cellar: Room 'Cellar'
   |
   = put a ; after the object above
`;

const MANIFESTS = `error: hexicon.toml: unknown key "imagee" in [game]
<hexicon>/hexad/hexicon.toml: library requires the macro "LANGUAGE" to be defined; use -D LANGUAGE=value to define it
<hexicon>/hexad/hexicon.toml: undefined name "LANGUAGE"
`;

describe("Reading the build's messages", () => {
  it("reads problems shown with their lines, and their notes", () => {
    const problems = parseMessages(WARNINGS_AND_AN_ERROR);
    assert.deepStrictEqual(problems, [
      {
        severity: "warning",
        message: '"nowhereRoom" is not defined anywhere',
        file: "start.hxn",
        line: 19,
        lastLine: 19,
        note: 'it is taken to be a property, which has no value until something gives it one; check how "nowhereRoom" is spelled',
      },
      {
        severity: "warning",
        message:
          '"<.revael>" is not a tag: nothing defines it, so it is dropped from the text',
        file: "start.hxn",
        line: 23,
        lastLine: 23,
        note: 'did you mean "<.reveal>"?',
      },
      {
        severity: "error",
        message: "expected ';', but found \"}\"",
        file: "start.hxn",
        line: 35,
        lastLine: 35,
      },
    ]);
  });

  it("reads a path with a drive's colon in it", () => {
    const [problem] = parseMessages(ENGLISH);
    assert.strictEqual(problem.file, "C:/Users/someone/game/bad.hxe");
    assert.strictEqual(problem.line, 1);
    assert.match(problem.message, /^“thingy” is not a kind I know\./);
  });

  it("reads the lines a problem shows as its range", () => {
    const [problem] = parseMessages(SEVERAL_LINES);
    assert.strictEqual(problem.line, 8);
    assert.strictEqual(problem.lastLine, 10);
    assert.strictEqual(problem.note, "put a ; after the object above");
  });

  it("reads problems in manifests, the game's and a library's", () => {
    assert.deepStrictEqual(
      parseMessages(MANIFESTS).map((p) => [p.severity, p.file, p.message]),
      [
        ["error", "hexicon.toml", 'unknown key "imagee" in [game]'],
        [
          "error",
          "<hexicon>/hexad/hexicon.toml",
          'library requires the macro "LANGUAGE" to be defined; use -D LANGUAGE=value to define it',
        ],
        ["error", "<hexicon>/hexad/hexicon.toml", 'undefined name "LANGUAGE"'],
      ],
    );
  });

  it("reads a problem in no file, and one said without its lines", () => {
    assert.deepStrictEqual(
      parseMessages(
        'error: unable to open source file "three.hxn"\n' +
          "old.hxn(12): warning: something old\n" +
          "fatal error: out of memory\n",
      ),
      [
        {
          severity: "error",
          message: 'unable to open source file "three.hxn"',
        },
        {
          severity: "warning",
          message: "something old",
          file: "old.hxn",
          line: 12,
        },
        { severity: "error", message: "out of memory" },
      ],
    );
  });

  it("passes over what is not a problem", () => {
    assert.deepStrictEqual(
      parseMessages(
        "(3 more problems in start.hxn follow from the string with no end, and are not shown)\n\n",
      ),
      [],
    );
  });

  it("reads the game a build wrote", () => {
    assert.strictEqual(builtImage("Built newgame.hxg.\n"), "newgame.hxg");
    assert.strictEqual(
      builtImage("Built games/my game.hxg.\r\n"),
      "games/my game.hxg",
    );
    assert.strictEqual(builtImage(""), undefined);
  });
});

describe("Telling a build's problem from the language server's", () => {
  it("knows the same problem, however each says where it is", () => {
    assert.ok(sameProblem("expected ';'", "expected ';'"));
    assert.ok(
      sameProblem(
        "hexad/extras.hxn, line 356: no such thing\nnote",
        "hexad/extras.hxn, line 356: no such thing\nnote",
      ),
    );
    assert.ok(
      sameProblem(
        '<hexicon>/hexad/hexicon.toml: library requires the macro "LANGUAGE"',
        'hexad/hexicon.toml: library requires the macro "LANGUAGE"',
      ),
    );
    assert.ok(
      sameProblem(
        'hexicon.toml: unknown key "imagee" in [game]',
        'unknown key "imagee" in [game]',
      ),
    );
    assert.ok(!sameProblem("expected ';'", "expected ')'"));
    assert.ok(!sameProblem("a note: one", "a note: two"));
  });
});
