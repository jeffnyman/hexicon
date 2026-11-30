import * as assert from "assert";
import * as fs from "node:fs";
import * as path from "node:path";
import { before, describe, it } from "mocha";
import Ajv from "ajv";

import { extensionDir, filesUnder, repoDir } from "./paths";

const schema = JSON.parse(
  fs.readFileSync(
    path.join(extensionDir, "schemas", "hexicon-toml.schema.json"),
    "utf8",
  ),
);
const validate = new Ajv({ allErrors: true, strict: false }).compile(schema);

// The TOML parser is an ECMAScript module, which the tests, as CommonJS,
// load with import().
let parse: (toml: string) => unknown;

function valid(toml: string): boolean {
  return validate(parse(toml)) as boolean;
}

describe("The schema of hexicon.toml", () => {
  before(async () => {
    ({ parse } = await import("smol-toml"));
  });

  it("takes every manifest in the repository", () => {
    const manifests = [
      ...filesUnder("lib", (name) => name === "hexicon.toml"),
      ...filesUnder("docs", (name) => name === "hexicon.toml"),
    ];
    assert.ok(manifests.length > 10, `only ${manifests.length} manifests`);
    const refused = manifests.filter(
      (file) => !valid(fs.readFileSync(file, "utf8")),
    );
    assert.deepStrictEqual(
      refused.map((file) => path.relative(repoDir, file)),
      [],
    );
  });

  it("takes a game with its libraries as tables, and its build", () => {
    assert.ok(
      valid(`
[game]
name = "The Gorge"
libraries = ["system", { name = "hexad", include = ["extensions/choices"] }]
sources = ["start"]
tests = ["tests"]
image = "gorge.hxg"
stylesheets = ["gorge.css"]

[defines]
LANGUAGE = "english"
VERSION = 2
TRACE = false

[build]
debug = true
library-paths = ["../libs"]
`),
    );
  });

  it("refuses a key the compiler does not know", () => {
    assert.ok(!valid(`[game]\nsources = ["start"]\nimagee = "x.hxg"\n`));
    assert.ok(
      !valid(`[game]\nsources = ["start"]\n\n[build]\ndebugg = true\n`),
    );
    assert.ok(!valid(`[game]\nsources = ["start"]\n\n[options]\n`));
  });

  it("refuses a game on Hexad that does not say its LANGUAGE", () => {
    assert.ok(
      !valid(`[game]\nlibraries = ["system", "hexad"]\nsources = ["start"]\n`),
    );
    assert.ok(
      !valid(
        `[game]\nlibraries = ["system", { name = "hexad" }]\nsources = ["start"]\n`,
      ),
    );
    assert.ok(
      valid(`[game]\nlibraries = ["system"]\nsources = ["start"]\n`),
      "a program on the system library alone needs none",
    );
  });

  it("refuses modules beside sources or libraries", () => {
    assert.ok(
      !valid(
        `[game]\nsources = ["start"]\nmodules = [{ library = "system" }, "start"]\n`,
      ),
    );
    assert.ok(valid(`[game]\nmodules = [{ library = "system" }, "start"]\n`));
  });

  it("refuses a manifest that is a game's and a library's", () => {
    assert.ok(
      !valid(`[game]\nsources = ["a"]\n\n[library]\nsources = ["b"]\n`),
    );
  });
});
