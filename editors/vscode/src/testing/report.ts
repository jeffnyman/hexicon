/**
 * What `hexicon test --report` writes, and what the Testing view makes of
 * it. Pure functions, tested with reports `hexicon test` wrote.
 */

export interface Place {
  file: string;
  line: number;
}

export interface Failure {
  step: number | null;
  scenario: string | null;
  stepInScenario: number | null;
  command: string;
  why: string;
  kind: string | null;
  description: string;
  place: Place | null;
  stepPlace: Place | null;
  gameSaid: string;
}

export interface Result {
  name: string;
  walkthrough: boolean;
  outcome: "passed" | "failed" | "not run";
  steps: number;
  after: string | null;
  place: Place | null;
  notes: string[];
  failure: Failure | null;
}

export interface Unplayed {
  moment: string;
  label: string | null;
  state: "never begun" | "listed" | "never listed";
  place: Place | null;
}

export interface Report {
  version: number;
  status: number;
  built: boolean;
  played: boolean;
  problem: string | null;
  buildMessages: {
    severity: string;
    file: string | null;
    line: number | null;
    message: string;
  }[];
  passed: number;
  failed: number;
  notRun: number;
  results: Result[];
  choices?: {
    count: number;
    unplayed: Unplayed[];
    problems: { message: string; place: Place | null }[];
  };
}

/** A report, read; or an error saying why it cannot be. */
export function readReport(text: string): Report {
  const report = JSON.parse(text) as Report;
  if (report.version !== 1) {
    throw new Error(
      `the report is of version ${report.version}, which this extension does not read: update it`,
    );
  }
  return report;
}

/**
 * The report with its files named under the game's folder as the editor
 * names it (`dir`), where hexicon named them under the folder resolved
 * (`resolved`): the same folder, reached through a link, as /var is
 * /private/var on a Mac. hexicon runs in the folder, which is always the
 * resolved one.
 */
export function underFolder<T>(report: T, dir: string, resolved: string): T {
  if (dir === resolved) {
    return report;
  }
  const rename = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map(rename);
    }
    if (value === null || typeof value !== "object") {
      return value;
    }
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [
        key,
        key === "file" && typeof inner === "string"
          ? renamed(inner, dir, resolved)
          : rename(inner),
      ]),
    );
  };
  return rename(report) as T;
}

function renamed(file: string, dir: string, resolved: string): string {
  for (const sep of ["/", "\\"]) {
    if (file.startsWith(resolved + sep)) {
      return dir + file.slice(resolved.length);
    }
  }
  return file;
}

/** A place in a file there is to open: not one of the files built into hexicon. */
export function openable(place: Place | null | undefined): Place | undefined {
  return place && !place.file.startsWith("<hexicon>") ? place : undefined;
}

/** What a failure says, for the Testing view. */
export function failureText(result: Result): string {
  const failure = result.failure;
  if (!failure) {
    return `${result.name} failed.`;
  }
  const lines = [failure.description];
  if (failure.step !== null) {
    const within =
      failure.scenario !== null
        ? `, step ${failure.stepInScenario ?? "?"} of "${failure.scenario}"`
        : "";
    lines.push(`at step ${failure.step}${within}: ${failure.command}`);
  }
  if (failure.why) {
    lines.push(`why: ${failure.why}`);
  }
  if (failure.gameSaid) {
    lines.push(`the game said: ${failure.gameSaid}`);
  }
  return lines.join("\n");
}

/** Where a failure is to be shown: the check, else its step, else the test. */
export function failurePlace(result: Result): Place | undefined {
  return (
    openable(result.failure?.place) ??
    openable(result.failure?.stepPlace) ??
    openable(result.place)
  );
}

/** What a choice not played is, said on its declaration. */
export function unplayedText(unplayed: Unplayed): string {
  const what =
    unplayed.label === null
      ? `the moment ${unplayed.moment}`
      : `the choice "${unplayed.label}" of ${unplayed.moment}`;
  const state =
    unplayed.state === "listed"
      ? "listed, but never chosen"
      : unplayed.state === "never listed"
        ? "never listed"
        : "never begun";
  return `No scenario plays ${what}: ${state}.`;
}
