/**
 * A session played in the player, written as a scenario for `hexicon
 * test`: a step for each command, for the author to give what each must
 * show or make true. Pure functions.
 */

/**
 * The commands in a command script: an event script, as `hexicon run
 * --script` reads (`<eventscript>`, then `<line>north` for each line
 * typed, other events left out), or a command on each line.
 */
export function commandsOf(script: string): string[] {
  const lines = script.split(/\r?\n/);
  if (lines[0]?.trim().toLowerCase() === "<eventscript>") {
    return lines
      .map((line) => /^<line>(.*)$/i.exec(line)?.[1])
      .filter((line): line is string => line !== undefined);
  }
  return lines.map((line) => line.trim()).filter((line) => line !== "");
}

/** Text as a single-quoted Hexicon string. */
export function quoted(text: string): string {
  return `'${text.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
}

/**
 * An object's name for a scenario, from what it tests: its words, joined
 * as one name ("the whole game" is wholeGameScenario), unlike any name in
 * `taken`.
 */
export function scenarioName(
  about: string,
  taken: (name: string) => boolean,
): string {
  const words = about
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w !== "" && !["the", "a", "an"].includes(w));
  let stem = words
    .map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1)))
    .join("");
  if (stem === "" || /^[0-9]/.test(stem)) {
    stem = `played${stem}`;
  }
  let name = `${stem}Scenario`;
  for (let n = 2; taken(name); n++) {
    name = `${stem}Scenario${n}`;
  }
  return name;
}

/** The scenario's source: the object, and a step for each command. */
export function scenarioSource(
  name: string,
  about: string,
  commands: string[],
  when: Date = new Date(),
): string {
  const day = when.toISOString().slice(0, 10);
  const lines = [
    `// Played in VS Code, ${day}. Each step can say what it must show`,
    "// (mentions = '...') or make true (expect = (...)).",
    `${name}: Scenario ${quoted(about)}`,
    ";",
    ...commands.map((command) => `+ Step ${quoted(command)};`),
  ];
  return lines.join("\n") + "\n";
}
