/**
 * Reading what `hexicon build` says of a game's problems. Pure functions,
 * so they can be tested with captured output and no VS Code.
 *
 * The build says a problem in one of these ways:
 *
 *     error: expected ';', but found "}"
 *       --> start.hxn:35
 *        |
 *     35 | f() { local y; "<<y>>" }
 *        |
 *        = a note, when there is one
 *
 * for a problem in a source, shown with its lines;
 *
 *     start.hxn(12): error: ...
 *
 * for one said without its lines;
 *
 *     error: hexicon.toml: unknown key "imagee" in [game]
 *     <hexicon>/hexad/hexicon.toml: library requires the macro ...
 *
 * for one in a manifest; and
 *
 *     error: unable to open source file "three.hxn"
 *
 * for one in no file. The kinds are error, fatal error, internal error,
 * and warning.
 */

export type Severity = "error" | "warning";

export interface Problem {
  severity: Severity;
  message: string;
  /** What to look at, said below the problem. */
  note?: string;
  /** The file, as the build names it. */
  file?: string;
  /** Its line, counting from 1, and the last of the lines it shows. */
  line?: number;
  lastLine?: number;
}

const KIND = "(error|fatal error|internal error|warning)";

function severityOf(kind: string): Severity {
  return kind === "warning" ? "warning" : "error";
}

/** A manifest named at the start of a message: "hexicon.toml: ...". */
function inManifest(problem: Problem): Problem {
  const named = /^(\S.*?\.toml): (.*)$/.exec(problem.message);
  return named && !problem.file
    ? { ...problem, file: named[1], message: named[2] }
    : problem;
}

/** The problems in what the build wrote to its error output. */
export function parseMessages(output: string): Problem[] {
  const problems: Problem[] = [];
  const lines = output.split(/\r?\n/);
  let current: Problem | undefined;

  const finish = () => {
    if (current) {
      problems.push(inManifest(current));
      current = undefined;
    }
  };

  for (const line of lines) {
    let m: RegExpExecArray | null;
    if ((m = new RegExp(`^${KIND}: (.*)$`).exec(line))) {
      finish();
      current = { severity: severityOf(m[1]), message: m[2] };
    } else if (
      (m = new RegExp(`^(.+)\\((\\d+)\\): ${KIND}: (.*)$`).exec(line))
    ) {
      finish();
      problems.push({
        severity: severityOf(m[3]),
        message: m[4],
        file: m[1],
        line: Number(m[2]),
      });
    } else if (current && (m = /^\s*--> (.+):(\d+)\s*$/.exec(line))) {
      current.file = m[1];
      current.line = Number(m[2]);
    } else if (current && (m = /^\s*(\d+) \|/.exec(line))) {
      current.lastLine = Math.max(current.lastLine ?? 0, Number(m[1]));
    } else if (current && (m = /^\s*= (.*)$/.exec(line))) {
      current.note = current.note ? `${current.note}\n${m[1]}` : m[1];
    } else if (current && /^\s*\|\s*$/.test(line)) {
      // The rule above and below the lines shown.
    } else if (line.trim() === "") {
      finish();
    } else if ((m = /^(\S.*?\.toml): (.*)$/.exec(line))) {
      finish();
      problems.push({ severity: "error", message: m[2], file: m[1] });
    } else if ((m = /^hexicon: (.*)$/.exec(line))) {
      finish();
      problems.push({ severity: "error", message: m[1] });
    } else {
      // Anything else, such as how many more problems follow from a
      // string with no end, is not a problem of its own.
      finish();
    }
  }
  finish();
  return problems.map((problem) =>
    problem.lastLine !== undefined &&
    problem.line !== undefined &&
    problem.lastLine < problem.line
      ? { ...problem, lastLine: undefined }
      : problem,
  );
}

/** The game a build wrote, from what it said: "Built name.hxg." */
export function builtImage(stdout: string): string | undefined {
  return /^Built (.+)\.\s*$/m.exec(stdout)?.[1];
}
