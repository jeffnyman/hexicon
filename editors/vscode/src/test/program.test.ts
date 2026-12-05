import * as assert from "assert";
import * as fs from "node:fs";
import * as path from "node:path";
import { describe, it } from "mocha";

import {
  RELEASES,
  firstThere,
  installed,
  isOlder,
  oldestHexicon,
  onPath,
  parseVersion,
  programVersion,
  repositoryBuilds,
} from "../common/program";
import { repoDir } from "./paths";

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
    assert.ok(!linux.some((file) => file.includes("Hexicon.app")));
    const mac = installed({}, "/Users/me", "darwin").map((c) => c.file);
    assert.ok(
      mac.includes(
        path.join(
          "/Applications",
          "Hexicon.app",
          "Contents",
          "MacOS",
          "hexicon",
        ),
      ),
    );
    assert.ok(
      mac.includes(
        path.join(
          "/Users/me",
          "Applications",
          "Hexicon.app",
          "Contents",
          "MacOS",
          "hexicon",
        ),
      ),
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

describe("The hexicon program's version", () => {
  it("is read from what hexicon --version writes", () => {
    assert.strictEqual(parseVersion("hexicon 0.1.0\n"), "0.1.0");
    assert.strictEqual(parseVersion("hexicon 0.2.0-rc1\n"), "0.2.0-rc1");
    assert.strictEqual(parseVersion("unknown option --version\n"), undefined);
    assert.strictEqual(parseVersion(""), undefined);
  });

  it("is older by its numbers, a version before a release counting as it", () => {
    assert.ok(isOlder("0.0.9", "0.1.0"));
    assert.ok(isOlder("0.1.0", "0.1.1"));
    assert.ok(isOlder("0.9.0", "0.10.0"));
    assert.ok(!isOlder("0.1.0", "0.1.0"));
    assert.ok(!isOlder("0.2.0", "0.1.9"));
    assert.ok(!isOlder("1.0.0", "0.9.9"));
    assert.ok(!isOlder("0.1.0-test2", "0.1.0"));
  });

  it("must be the extension's own, at least", () => {
    const manifest = require("../../package.json") as { version: string };
    assert.strictEqual(oldestHexicon(), manifest.version);
  });

  it("is asked of the program, which says the extension's", async function () {
    const file = path.join(repoDir, "target", "release", "hexicon" + EXE);
    if (!fs.existsSync(file)) {
      this.skip();
    }
    const version = await programVersion({ path: file, origin: "the build" });
    assert.ok(version, "hexicon --version said no version");
    assert.ok(
      !isOlder(version, oldestHexicon()),
      `hexicon ${version} is older`,
    );
  });
});
