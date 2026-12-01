import * as assert from "assert";
import * as path from "node:path";
import { describe, it } from "mocha";

import {
  RELEASES,
  firstThere,
  installed,
  onPath,
  repositoryBuilds,
} from "../common/program";

const EXE = process.platform === "win32" ? ".exe" : "";

describe("Finding the hexicon program", () => {
  it("takes the first place it is", () => {
    const there = new Set(["/b/hexicon", "/c/hexicon"]);
    assert.deepStrictEqual(
      firstThere(
        [
          { file: "/a/hexicon", origin: "a" },
          { file: "/b/hexicon", origin: "b" },
          { file: "/c/hexicon", origin: "c" },
        ],
        (file) => there.has(file),
      ),
      { path: "/b/hexicon", origin: "b" },
    );
    assert.strictEqual(
      firstThere([], () => true),
      undefined,
    );
  });

  it("looks in the build of a Hexicon repository a folder is in", () => {
    const repo = path.resolve("/work/hexicon");
    const found = repositoryBuilds(
      [
        path.join(repo, "docs", "guide", "examples"),
        path.resolve("/elsewhere"),
      ],
      (file) => file === path.join(repo, "crates", "hexicon-cli"),
    );
    assert.deepStrictEqual(found, [
      {
        file: path.join(repo, "target", "release", "hexicon" + EXE),
        origin: `the build in ${repo}`,
      },
    ]);
  });

  it("looks in each folder of the PATH", () => {
    const dirs = [path.resolve("/one"), path.resolve("/two")];
    assert.deepStrictEqual(
      onPath(dirs.join(path.delimiter) + path.delimiter).map((c) => c.file),
      dirs.map((dir) => path.join(dir, "hexicon" + EXE)),
    );
    assert.deepStrictEqual(onPath(undefined), []);
  });

  it("looks where the installers put it", () => {
    const windows = installed(
      {
        LOCALAPPDATA: "C:\\Users\\me\\AppData\\Local",
        ProgramFiles: "C:\\Program Files",
      },
      "C:\\Users\\me",
      "win32",
    ).map((c) => c.file);
    assert.ok(
      windows.includes(
        path.join(
          "C:\\Users\\me\\AppData\\Local",
          "Programs",
          "Hexicon",
          "bin",
          "hexicon.exe",
        ),
      ),
    );
    const linux = installed({}, "/home/me", "linux").map((c) => c.file);
    assert.ok(linux.includes(path.join("/usr/bin", "hexicon")));
    assert.ok(
      linux.includes(path.join("/home/me", ".cargo", "bin", "hexicon")),
    );
  });
});

describe("Getting the hexicon program", () => {
  it("is from the releases of the repository the extension is from", () => {
    const manifest = require("../../package.json") as {
      repository: { url: string };
    };
    const repository = manifest.repository.url.replace(/\.git$/, "");
    assert.strictEqual(RELEASES, `${repository}/releases/latest`);
  });
});
