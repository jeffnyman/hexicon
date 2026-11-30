import * as assert from "assert";
import * as fs from "node:fs";
import * as path from "node:path";
import { describe, it } from "mocha";

import { filesUnder, repoDir } from "./paths";
import { scopesOf, tokenize, Tokenized } from "./tokenize";

const HEXICON = "source.hexicon";
const ENGLISH = "source.hexicon-english";

/** That a token has a scope ending as given (the language's suffix apart). */
function hasScope(tokenized: Tokenized, text: string, scope: string) {
  const scopes = scopesOf(tokenized, text);
  assert.ok(
    scopes.some((s) => s === scope || s.startsWith(`${scope}.`)),
    `"${text}" has ${scopes.join(", ")}, not ${scope}`,
  );
}

describe("The grammars, over the repository's sources", function () {
  // Hexad, the system library, the guide's examples, and the tutorial's
  // steps: every source must end with nothing left open, which is how a
  // string, comment, or block of Hexicon that never closes shows itself.
  this.timeout(120_000);

  const sources = [
    ...filesUnder("lib", (name) => /\.hx[nh]$/.test(name)),
    ...filesUnder("docs", (name) => /\.hx[nhe]$/.test(name)),
  ];

  it("finds them", () => {
    assert.ok(sources.length > 100, `only ${sources.length} sources`);
  });

  it("leaves nothing open at the end of any of them", async () => {
    const open: string[] = [];
    for (const file of sources) {
      const scope = file.endsWith(".hxe") ? ENGLISH : HEXICON;
      const tokenized = await tokenize(scope, fs.readFileSync(file, "utf8"));
      if (!tokenized.closed) {
        open.push(path.relative(repoDir, file));
      }
    }
    assert.deepStrictEqual(open, []);
  });
});

describe("The grammar of Hexicon", () => {
  it("reads objects, their classes, and where they are", async () => {
    const t = await tokenize(
      HEXICON,
      [
        "shore: Room 'Rocky Shore'",
        "    north = lighthouseDoor",
        ";",
        "+ tinBox: OpenableContainer, Fixture 'tin box'",
        ";",
        "++ HelloTopic",
        '    "Hello. "',
        ";",
      ].join("\n"),
    );
    hasScope(t, "shore", "entity.name.type.object");
    hasScope(t, "Room", "entity.other.inherited-class");
    hasScope(t, "north", "variable.other.property");
    hasScope(t, "+", "punctuation.definition.location");
    hasScope(t, "tinBox", "entity.name.type.object");
    hasScope(t, "Fixture", "entity.other.inherited-class");
    hasScope(t, "HelloTopic", "entity.other.inherited-class");
  });

  it("reads actions, verbs, and handlers", async () => {
    const t = await tokenize(
      HEXICON,
      [
        "action Toll(dobj): TAction;",
        "verb Peal for Toll 'peal' singleDobj:",
        ";",
        "modify Thing",
        "    dobj Ring as Toll",
        "    iobj PutIn",
        "    {",
        "        verify() { }",
        "    }",
        ";",
      ].join("\n"),
    );
    hasScope(t, "action", "storage.type.action");
    hasScope(t, "Toll", "entity.name.type.action");
    hasScope(t, "dobj", "variable.language.role");
    hasScope(t, "TAction", "entity.other.inherited-class");
    hasScope(t, "verb", "storage.type.verb");
    hasScope(t, "Peal", "entity.name.type.verb");
    hasScope(t, "for", "keyword.other.for");
    hasScope(t, "modify", "storage.modifier");
    hasScope(t, "Ring", "entity.name.type.action");
    hasScope(t, "as", "keyword.other.as");
    hasScope(t, "iobj", "storage.type.handler");
    hasScope(t, "verify", "entity.name.function.method");
  });

  it("reads what is in a string", async () => {
    const t = await tokenize(
      HEXICON,
      [
        "f()",
        "{",
        '    "<q><<cmd.dobj.name>></q> <<one of>>a<<or>>b<<cycling>>\\n";',
        '    "<<if x is in (1, 2)>>yes<<end>> <.reveal key>";',
        "    local m = '{The subj dobj} {is} here. ';",
        "    regexSearch(R'<digit>+', s);",
        "}",
      ].join("\n"),
    );
    hasScope(t, "q", "entity.name.tag");
    hasScope(t, "cmd", "meta.embedded.expression");
    hasScope(t, "one of", "keyword.control.string");
    hasScope(t, "cycling", "keyword.control.string");
    hasScope(t, "\\n", "constant.character.escape");
    hasScope(t, "if", "keyword.control.string");
    hasScope(t, "is in", "keyword.operator.word.membership");
    hasScope(t, ".reveal", "entity.name.tag");
    hasScope(t, "{The subj dobj}", "variable.parameter.message");
    hasScope(t, "regexSearch", "support.function.builtin");
    hasScope(t, "<digit>", "constant.other.character-class.regexp");
  });

  it("reads the preprocessor and import", async () => {
    const t = await tokenize(
      HEXICON,
      [
        "import hexad;",
        "#include <hexicon.hxh>",
        "#define singleDobj singleNoun->dobjMatch",
        "#ifdef __DEBUG",
        "#endif",
      ].join("\n"),
    );
    hasScope(t, "import", "keyword.control.import");
    hasScope(t, "hexad", "entity.name.namespace");
    hasScope(t, "<hexicon.hxh>", "string.quoted.other.include");
    hasScope(t, "singleDobj", "entity.name.function.preprocessor");
    hasScope(t, "ifdef", "keyword.control.directive");
  });

  it("reads expressions", async () => {
    const t = await tokenize(
      HEXICON,
      [
        "main(args)",
        "{",
        "    for (local i in 1..3)",
        "        new ObjectPreCondition(hammer, objHeld);",
        "    return x ?? 0x1F + 3.5 + &sound;",
        "}",
      ].join("\n"),
    );
    hasScope(t, "main", "entity.name.function");
    hasScope(t, "local", "storage.type.local");
    hasScope(t, "in", "keyword.control.in");
    hasScope(t, "..", "keyword.operator.range");
    hasScope(t, "ObjectPreCondition", "entity.name.type.class");
    hasScope(t, "??", "keyword.operator.nil-coalescing");
    hasScope(t, "0x1F", "constant.numeric.hex");
    hasScope(t, "3.5", "constant.numeric.decimal");
    hasScope(t, "&", "keyword.operator.property-pointer");
  });
});

describe("The grammar of Hexicon's English", () => {
  it("reads sentences, their kinds, and quoted text", async () => {
    const t = await tokenize(
      ENGLISH,
      [
        "[A comment, [with another in it].]",
        'The Office is a room north of the Quay. "A cramped office."',
        "The rowing boat is an enterable fixture on the Quay.",
        'Instead of taking the bollard when the player is here: "No."',
        'It scores a point: "crossing". The story ends in victory.',
      ].join("\n"),
    );
    hasScope(t, "[", "comment.block");
    hasScope(t, "with another in it", "comment.block");
    hasScope(t, "room", "support.type.kind");
    hasScope(t, "north", "keyword.other.direction");
    hasScope(t, "A cramped office.", "string.quoted.double");
    hasScope(t, "enterable", "support.constant.property");
    hasScope(t, "fixture", "support.type.kind");
    hasScope(t, "Instead of", "keyword.control.rule");
    hasScope(t, "when", "keyword.control.condition");
    hasScope(t, "the player", "variable.language");
    hasScope(t, "It scores a point", "keyword.other.score");
    hasScope(t, "The story ends in victory", "keyword.other.ending");
  });

  it("reads talk, choices, and tests", async () => {
    const t = await tokenize(
      ENGLISH,
      [
        'Asked about the lamp, the keeper says: "At the top."',
        'The choice "Grab it" leads to "swaying": "You lunge."',
        'Type "take oars" to have them: it says "Taken".',
      ].join("\n"),
    );
    hasScope(t, "Asked about", "keyword.control.talk");
    hasScope(t, "The choice", "keyword.other.choice");
    hasScope(t, "leads to", "keyword.other.choice");
    hasScope(t, "Type", "keyword.other.test");
    hasScope(t, "it says", "keyword.other.test");
  });

  it("reads a block of Hexicon as Hexicon, to the next sentence", async () => {
    const t = await tokenize(
      ENGLISH,
      [
        "In Hexicon, for the clock:",
        "    notImportantMsg = 'Too high. '",
        "",
        "    + HelloTopic",
        "The clock is a decoration.",
      ].join("\n"),
    );
    hasScope(t, "In Hexicon", "keyword.control.block");
    hasScope(t, "the clock", "entity.name.type.object");
    hasScope(t, "notImportantMsg", "variable.other.property");
    assert.ok(
      scopesOf(t, "notImportantMsg").includes("meta.embedded.block.hexicon"),
    );
    hasScope(t, "HelloTopic", "entity.other.inherited-class");
    hasScope(t, "decoration", "support.type.kind");
    assert.ok(
      !scopesOf(t, "decoration").includes("meta.embedded.block.hexicon"),
    );
  });
});
