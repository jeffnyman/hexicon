# Hexicon for VS Code

_Support for writing [Hexicon](https://github.com/jeffnyman/hexicon) games in Visual Studio Code._

![Hexicon](icons/hexicon.png)

Hexicon is a system for writing interactive fiction, parser games and choice games both, in its own language or in sentences of English, on its library, Hexad. This extension knows both ways of writing a game:

| Language | File extensions | What you get |
|---|---|---|
| Hexicon | `.hxn`, `.hxh` | Highlighting, including actions, verbs, and handlers (`action Toll(dobj): TAction`, `verb Ring 'ring' singleDobj:`, `dobj Take { ... }`), what is in a string (`<<...>>`, `<<one of>>`, `<q>`, `<.reveal key>`, `{The subj dobj}`), patterns (`R'<digit>+'`), and the preprocessor; snippets for Hexad |
| Hexicon's English | `.hxe` | Highlighting of sentences (rules, talk, hints, choices, and tests), kinds of thing, quoted text, and `[comments]`; a block of Hexicon after `In Hexicon:` is highlighted as Hexicon; snippets for each kind of sentence |
| The manifest | `hexicon.toml` | Checked as you type: a key the compiler does not know, a library given wrongly, or a game on Hexad that does not say its `LANGUAGE` is marked, with what each key is for on hover |

The manifest is checked through the schema this extension gives to TOML extensions that read schemas, such as [Even Better TOML](https://marketplace.visualstudio.com/items?itemName=tamasfe.even-better-toml); install one to have it.

## Snippets

Type a prefix and accept the suggestion. In a Hexicon source: `story`, `room`, `thing`, `door`, `actor`, `topic`, `dobj`, `action`, `verb`, `moment`, `choice`, `achievement`, `goal`, `scenario`, `step`, `walkthrough`, `modify`, `import`, and `foreach`, `for`, and `if`. In an English source: `story`, `room`, `thing`, `door`, `character`, `rule`, `score`, `hint`, `moment`, `test`, `walkthrough`, and `hexicon`, for a block of Hexicon.

## What is coming

Building and playing from the editor, the compiler's messages in the Problems panel, a game played in a tab beside its source, its scenarios in the Testing view, and a language server in the `hexicon` program itself, for the outline, going to a definition, and hovering. The plan is in [docs/vscode-plan.md](../../docs/vscode-plan.md).

## Working on the extension

The extension is in `editors/vscode` of the Hexicon repository, with Node 22 or later:

```
npm install
npm test          # builds it, and runs its tests in a copy of VS Code
npm run package   # makes hexicon-<version>.vsix
```

`F5` in VS Code, with this folder open, starts a window with the extension, opened on the guide's examples.

The tests check the grammars over every source in the repository (Hexad, the system library, the guide's examples, and the tutorial's steps), that nothing is left open at the end of any, and the scopes of each form; the schema against every manifest in the repository, and against manifests it must refuse; and that VS Code gives each kind of source its language.
