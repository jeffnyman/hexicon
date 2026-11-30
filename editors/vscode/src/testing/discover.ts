/**
 * The scenarios and walkthroughs written in a game's sources, so that the
 * Testing view can list them before they are played. `hexicon test`'s
 * report says where each one it played is; until a game is played, this
 * finds them by their declarations. Pure functions.
 */

export interface Declared {
  kind: "scenario" | "walkthrough";
  /** Its name, as `hexicon test` names it. */
  name: string;
  /** Its line, counting from 0. */
  line: number;
}

/** A single-quoted Hexicon string's text, its escapes undone. */
function unquoted(text: string): string {
  return text.replace(/\\(.)/g, "$1");
}

/**
 * In Hexicon: `name: Scenario 'what it tests'`, or a scenario or a
 * walkthrough with no name of its own (`Walkthrough 'the whole game'`).
 */
const HEXICON =
  /^\s*(?:[A-Za-z_][A-Za-z0-9_]*\s*:\s*)?(Scenario|Walkthrough)\s+'((?:[^'\\]|\\.)*)'/;

/** In English: `The test "..." is ...`, and `The walkthrough "..." plays ...`. */
const ENGLISH =
  /^\s*The\s+(test|walkthrough)\s+["“]([^"”]+)["”]\s+(?:is|plays)\b/;

/** The scenarios and walkthroughs a source declares, in order. */
export function declaredTests(text: string, english: boolean): Declared[] {
  const found: Declared[] = [];
  text.split(/\r?\n/).forEach((line, index) => {
    if (english) {
      const m = ENGLISH.exec(line);
      if (m) {
        found.push({
          kind: m[1] === "test" ? "scenario" : "walkthrough",
          name: m[2],
          line: index,
        });
      }
      return;
    }
    if (/^\s*(class|modify|replace)\b/.test(line)) {
      return;
    }
    const m = HEXICON.exec(line);
    if (m) {
      found.push({
        kind: m[1] === "Scenario" ? "scenario" : "walkthrough",
        name: unquoted(m[2]),
        line: index,
      });
    }
  });
  return found;
}
