import * as assert from "assert";
import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import { describe, it } from "mocha";

import { extensionDir, repoDir } from "./paths";

describe("The extension", () => {
  it("knows Hexicon's languages", async () => {
    const languages = await vscode.languages.getLanguages();
    assert.ok(languages.includes("hexicon"));
    assert.ok(languages.includes("hexicon-english"));
  });

  it("gives each source its language", async () => {
    const examples = path.join(repoDir, "docs", "guide", "examples");
    const cases: [string, string][] = [
      [path.join(examples, "lighthouse", "start.hxn"), "hexicon"],
      [path.join(examples, "harbor", "start.hxe"), "hexicon-english"],
      [path.join(repoDir, "lib", "hexad", "hexad.hxh"), "hexicon"],
    ];
    for (const [file, language] of cases) {
      const document = await vscode.workspace.openTextDocument(file);
      assert.strictEqual(document.languageId, language, file);
    }
  });

  it("has snippets that each have a prefix, a body, and a description", () => {
    for (const file of ["hexicon.json", "hexicon-english.json"]) {
      const snippets = JSON.parse(
        fs.readFileSync(path.join(extensionDir, "snippets", file), "utf8"),
      );
      for (const [name, snippet] of Object.entries(snippets)) {
        const s = snippet as Record<string, unknown>;
        assert.ok(s.prefix && s.body && s.description, `${file}: ${name}`);
      }
    }
  });
});
