import * as fs from "node:fs";
import * as path from "node:path";
import * as oniguruma from "vscode-oniguruma";
import * as textmate from "vscode-textmate";

import { extensionDir } from "./paths";

/** The extension's grammars, by scope name. */
const grammarFiles: Record<string, string> = {
  "source.hexicon": "syntaxes/hexicon.tmLanguage.json",
  "source.hexicon-english": "syntaxes/hexicon-english.tmLanguage.json",
};

export interface Token {
  text: string;
  scopes: string[];
}

export interface Tokenized {
  /** Each line's tokens. */
  lines: Token[][];
  /** Nothing is left open at the end: no string, comment, or block. */
  closed: boolean;
}

let registry: Promise<textmate.Registry> | undefined;

function loadRegistry(): Promise<textmate.Registry> {
  registry ??= (async () => {
    const wasm = fs.readFileSync(
      path.join(path.dirname(require.resolve("vscode-oniguruma")), "onig.wasm"),
    );
    await oniguruma.loadWASM(wasm.buffer as ArrayBuffer);
    return new textmate.Registry({
      onigLib: Promise.resolve({
        createOnigScanner: (sources) => new oniguruma.OnigScanner(sources),
        createOnigString: (text) => new oniguruma.OnigString(text),
      }),
      loadGrammar: async (scopeName) => {
        const file = grammarFiles[scopeName];
        if (!file) {
          return null;
        }
        const full = path.join(extensionDir, file);
        return textmate.parseRawGrammar(fs.readFileSync(full, "utf8"), full);
      },
    });
  })();
  return registry;
}

/** The tokens of a text, as the grammar of a scope reads them. */
export async function tokenize(
  scopeName: string,
  text: string,
): Promise<Tokenized> {
  const grammar = await (await loadRegistry()).loadGrammar(scopeName);
  if (!grammar) {
    throw new Error(`no grammar for ${scopeName}`);
  }
  let stack = textmate.INITIAL;
  const lines: Token[][] = [];
  for (const line of text.split(/\r?\n/)) {
    const result = grammar.tokenizeLine(line, stack);
    lines.push(
      result.tokens.map((token) => ({
        text: line.slice(token.startIndex, token.endIndex),
        scopes: token.scopes,
      })),
    );
    stack = result.ruleStack;
  }
  return { lines, closed: stack === textmate.INITIAL || stack.depth === 1 };
}

/** The scopes of the first token of a text that is exactly this. */
export function scopesOf(tokenized: Tokenized, text: string): string[] {
  for (const line of tokenized.lines) {
    for (const token of line) {
      if (token.text === text) {
        return token.scopes;
      }
    }
  }
  throw new Error(`no token "${text}"`);
}
