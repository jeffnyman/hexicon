//! The server, spoken to as an editor would, over the guide's examples.
//! Nothing is written: unsaved text is the editor's, sent to the server.

use std::path::PathBuf;
use std::time::Duration;

use lsp_server::{Connection, Message, Notification, Request, RequestId, Response};
use serde_json::{Value, json};

use crate::uri::uri_of;

/// How long to wait for what a compile says.
const PATIENCE: Duration = Duration::from_secs(120);

/// A file of the repository.
fn repo(path: &str) -> String {
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..");
    let root = std::fs::canonicalize(root).expect("the repository");
    let mut text = root.join(path).to_string_lossy().into_owned();
    // Windows' canonical paths start `\\?\`, which no editor writes.
    if let Some(rest) = text.strip_prefix(r"\\?\") {
        text = rest.to_owned();
    }
    text
}

/// An editor, with the server it started.
struct Editor {
    connection: Connection,
    server: Option<std::thread::JoinHandle<Result<(), String>>>,
    next: i32,
}

impl Editor {
    fn start() -> Editor {
        let (client, server) = Connection::memory();
        let thread = std::thread::spawn(move || {
            crate::serve(&server, hexicon_compiler::ProjectPaths::default())
        });
        let mut editor = Editor {
            connection: client,
            server: Some(thread),
            next: 0,
        };
        let result = editor.ask("initialize", json!({ "capabilities": {} }));
        assert_eq!(result["capabilities"]["positionEncoding"], "utf-16");
        assert_eq!(result["serverInfo"]["name"], "hexicon");
        editor.tell("initialized", json!({}));
        editor
    }

    fn tell(&self, method: &str, params: Value) {
        let notification = Notification::new(method.to_owned(), params);
        self.connection.sender.send(notification.into()).unwrap();
    }

    fn send(&mut self, method: &str, params: Value) -> RequestId {
        self.next += 1;
        let id = RequestId::from(self.next);
        let request = Request::new(id.clone(), method.to_owned(), params);
        self.connection.sender.send(request.into()).unwrap();
        id
    }

    /// Ask, and wait for the answer, passing by what else the server
    /// says meanwhile.
    fn ask(&mut self, method: &str, params: Value) -> Value {
        self.answer(method, params)
            .expect("an answer, not an error")
    }

    fn answer(&mut self, method: &str, params: Value) -> Result<Value, String> {
        let id = self.send(method, params);
        loop {
            match self.next_message() {
                Message::Response(Response {
                    id: answered,
                    response_result,
                }) if answered == id => {
                    return response_result.map_err(|e| e.message);
                }
                _ => {}
            }
        }
    }

    fn next_message(&self) -> Message {
        self.connection
            .receiver
            .recv_timeout(PATIENCE)
            .expect("the server to say something")
    }

    /// The problems next published for a file.
    fn problems_of(&self, path: &str) -> Vec<Value> {
        let uri = uri_of(path);
        loop {
            if let Message::Notification(n) = self.next_message()
                && n.method == "textDocument/publishDiagnostics"
                && n.params["uri"] == uri.as_str()
            {
                return n.params["diagnostics"]
                    .as_array()
                    .cloned()
                    .unwrap_or_default();
            }
        }
    }

    fn open(&self, path: &str, text: &str) {
        let language = if path.ends_with(".hxe") {
            "hexicon-english"
        } else {
            "hexicon"
        };
        self.tell(
            "textDocument/didOpen",
            json!({ "textDocument": {
                "uri": uri_of(path), "languageId": language, "version": 1, "text": text,
            }}),
        );
    }

    fn change(&self, path: &str, version: i32, text: &str) {
        self.tell(
            "textDocument/didChange",
            json!({
                "textDocument": { "uri": uri_of(path), "version": version },
                "contentChanges": [{ "text": text }],
            }),
        );
    }

    fn save(&self, path: &str) {
        self.tell(
            "textDocument/didSave",
            json!({ "textDocument": { "uri": uri_of(path) } }),
        );
    }

    fn outline(&mut self, path: &str) -> Vec<Value> {
        let result = self.ask(
            "textDocument/documentSymbol",
            json!({ "textDocument": { "uri": uri_of(path) } }),
        );
        result.as_array().cloned().unwrap_or_default()
    }
}

impl Drop for Editor {
    fn drop(&mut self) {
        let _ = self.answer("shutdown", Value::Null);
        self.tell("exit", Value::Null);
        if let Some(server) = self.server.take() {
            let result = server.join().expect("the server not to panic");
            if !std::thread::panicking() {
                result.expect("the server to stop cleanly");
            }
        }
    }
}

/// The outline's names, nested, with each one's line (from 1) and
/// detail: `belfry 66 Room`, `  me 71 Player`.
fn outline_names(symbols: &[Value]) -> Vec<String> {
    fn add(symbols: &[Value], depth: usize, out: &mut Vec<String>) {
        for s in symbols {
            let line = s["selectionRange"]["start"]["line"].as_u64().unwrap() + 1;
            let detail = s["detail"]
                .as_str()
                .map(|d| format!(" {d}"))
                .unwrap_or_default();
            let name = s["name"].as_str().unwrap();
            out.push(format!("{}{name} {line}{detail}", "  ".repeat(depth)));
            if let Some(children) = s["children"].as_array() {
                add(children, depth + 1, out);
            }
        }
    }
    let mut out = Vec::new();
    add(symbols, 0, &mut out);
    out
}

#[test]
fn unsaved_text_is_compiled_and_its_problems_shown_until_mended() {
    let editor = Editor::start();
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    let saved = std::fs::read_to_string(&start).unwrap();
    // The garden's definition is left without its end.
    let broken = saved.replacen("    north = wellDoor\n;\n", "    north = wellDoor\n\n", 1);
    assert_ne!(broken, saved);
    editor.open(&start, &broken);
    let problems = editor.problems_of(&start);
    let error = problems
        .iter()
        .find(|p| p["severity"] == 1)
        .unwrap_or_else(|| panic!("an error in {problems:#?}"));
    assert!(
        error["message"].as_str().unwrap().contains("';'"),
        "{error}"
    );
    assert_eq!(error["source"], "hexicon");
    // Its range starts where its line's text does.
    let line = error["range"]["start"]["line"].as_u64().unwrap() as usize;
    let text = broken.lines().nth(line).unwrap();
    let column = error["range"]["start"]["character"].as_u64().unwrap() as usize;
    assert_eq!(column, text.len() - text.trim_start().len());

    // Mended, and saved, it has none.
    editor.change(&start, 2, &saved);
    editor.save(&start);
    assert_eq!(editor.problems_of(&start), Vec::<Value>::new());
}

#[test]
fn problems_come_as_the_text_is_typed_unsaved() {
    let editor = Editor::start();
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    let saved = std::fs::read_to_string(&start).unwrap();
    editor.open(&start, &saved);
    assert_eq!(editor.problems_of(&start), Vec::<Value>::new());
    // Typed, not saved: a name the game does not have.
    let typed = saved.replacen("keyList = [ironKey]", "keyList = [ironKye]", 1);
    editor.change(&start, 2, &typed);
    let problems = editor.problems_of(&start);
    assert!(
        problems
            .iter()
            .any(|p| p["message"].as_str().unwrap().contains("ironKye")),
        "{problems:#?}"
    );
    // Marked where the name is written.
    let problem = problems
        .iter()
        .find(|p| p["message"].as_str().unwrap().contains("ironKye"))
        .unwrap();
    assert_eq!(marked(&typed, problem), "ironKye", "{problem:#}");
    // Mended, not saved: gone.
    editor.change(&start, 3, &saved);
    assert_eq!(editor.problems_of(&start), Vec::<Value>::new());
}

/// The text a problem's range marks.
fn marked(text: &str, problem: &Value) -> String {
    let range = &problem["range"];
    let line = range["start"]["line"].as_u64().unwrap();
    assert_eq!(range["end"]["line"].as_u64().unwrap(), line, "{problem:#}");
    let units: Vec<u16> = text
        .lines()
        .nth(line as usize)
        .unwrap()
        .encode_utf16()
        .collect();
    let from = range["start"]["character"].as_u64().unwrap() as usize;
    let to = range["end"]["character"].as_u64().unwrap() as usize;
    String::from_utf16_lossy(&units[from..to])
}

#[test]
fn a_problem_at_a_token_marks_the_token() {
    let editor = Editor::start();
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    let saved = std::fs::read_to_string(&start).unwrap();
    // A value with an operator and nothing after it, in the lamp.
    let typed = saved.replacen(
        "    isLightable = true\n",
        "    isLightable = true && ;\n",
        1,
    );
    editor.open(&start, &typed);
    let problems = editor.problems_of(&start);
    let error = problems
        .iter()
        .find(|p| p["severity"] == 1)
        .unwrap_or_else(|| panic!("an error in {problems:#?}"));
    assert_eq!(marked(&typed, error), ";", "{error:#}");
}

#[test]
fn a_problem_of_the_manifest_is_shown_on_it() {
    let editor = Editor::start();
    let manifest = repo("docs/guide/examples/wellhouse/hexicon.toml");
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    let saved = std::fs::read_to_string(&manifest).unwrap();
    // The manifest as the editor has it, unsaved: its language gone.
    let unsaved = saved.replace("LANGUAGE = \"english\"\n", "");
    assert_ne!(unsaved, saved);
    editor.open(&manifest, &unsaved);
    editor.open(&start, &std::fs::read_to_string(&start).unwrap());
    let problems = editor.problems_of(&manifest);
    assert!(
        problems
            .iter()
            .any(|p| p["message"].as_str().unwrap().contains("LANGUAGE")),
        "{problems:#?}"
    );
}

#[test]
fn a_problem_in_a_built_in_library_is_on_the_manifest_saying_where() {
    let editor = Editor::start();
    let manifest = repo("docs/guide/examples/wellhouse/hexicon.toml");
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    let saved = std::fs::read_to_string(&manifest).unwrap();
    // A macro that Hexad's sources are written with, made to stand for
    // something they cannot be.
    let unsaved = saved.replace(
        "LANGUAGE = \"english\"",
        "LANGUAGE = \"english\"\nFixture = \"3\"",
    );
    editor.open(&manifest, &unsaved);
    editor.open(&start, &std::fs::read_to_string(&start).unwrap());
    let problems = editor.problems_of(&manifest);
    let in_hexad = problems
        .iter()
        .find(|p| p["message"].as_str().unwrap().starts_with("hexad/"))
        .unwrap_or_else(|| panic!("a problem in Hexad in {problems:#?}"));
    let related = &in_hexad["relatedInformation"][0]["location"]["uri"];
    assert!(
        related.as_str().unwrap().starts_with("hexicon:/hexad/"),
        "{related}"
    );
}

#[test]
fn the_outline_nests_objects_as_plus_does() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/belfry/start.hxn");
    editor.open(&start, &std::fs::read_to_string(&start).unwrap());
    let names = outline_names(&editor.outline(&start));
    for expected in [
        "story 5 Story",
        "  IFID 6",
        "Toll 15 TAction",
        "verb Toll 18 'toll' singleDobj",
        "Thing 25 modify",
        "  dobj Toll 25 verify",
        "belfry 66 Room",
        "  me 71 Player",
        "    rag 74 Thing",
        "      iobj CleanWith 78 verify",
        "  bell 85 Fixture",
        "    dobj Toll 89 verify, action, report",
        "    startHumming 113",
        "  niche 157 Container, Fixture",
    ] {
        assert!(
            names.iter().any(|n| n == expected),
            "{expected} in {names:#?}"
        );
    }
    // What the action's declaration makes is not written there.
    assert!(
        !names.iter().any(|n| n.contains("baseActionClass")),
        "{names:#?}"
    );
}

#[test]
fn an_english_source_s_outline_is_of_the_objects_its_sentences_make() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/house-english/start.hxe");
    editor.open(&start, &std::fs::read_to_string(&start).unwrap());
    let names = outline_names(&editor.outline(&start));
    for expected in [
        "story 4 Story",
        "hall 10 Room",
        "  brassLamp 14 Thing",
        "    ActionChoice 'Light the lamp' 15",
        "hallMoment 34 RoomMoment",
        "  ActionChoice 'Take the lamp' 34",
    ] {
        assert!(
            names.iter().any(|n| n == expected),
            "{expected} in {names:#?}"
        );
    }
}

#[test]
fn a_built_in_file_s_text_is_given_for_its_uri() {
    let mut editor = Editor::start();
    let text = editor.ask(
        "hexicon/source",
        json!({ "uri": "hexicon:/hexad/thing.hxn" }),
    );
    let built_in = hexicon_compiler::builtin::file("<hexicon>/hexad/thing.hxn").unwrap();
    assert_eq!(text["text"].as_str().unwrap().as_bytes(), built_in);
    let missing = editor.answer(
        "hexicon/source",
        json!({ "uri": "hexicon:/hexad/none.hxn" }),
    );
    assert!(missing.unwrap_err().contains("hexicon:/hexad/none.hxn"));
}

#[test]
fn a_source_in_a_library_is_in_no_game() {
    let mut editor = Editor::start();
    let thing = repo("lib/hexad/thing.hxn");
    editor.open(&thing, &std::fs::read_to_string(&thing).unwrap());
    assert_eq!(editor.outline(&thing), Vec::<Value>::new());
}

#[test]
fn the_outline_stays_while_a_syntax_error_stops_the_reading() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    let saved = std::fs::read_to_string(&start).unwrap();
    editor.open(&start, &saved);
    let whole = outline_names(&editor.outline(&start));
    assert!(whole.iter().any(|n| n == "garden 24 Room"), "{whole:#?}");
    let broken = saved.replacen("keyList = [ironKey]", "keyList = [ironKey", 1);
    editor.change(&start, 2, &broken);
    editor.save(&start);
    assert!(!editor.problems_of(&start).is_empty());
    assert_eq!(outline_names(&editor.outline(&start)), whole);
}

#[test]
fn a_problem_in_a_file_not_open_is_shown_in_it() {
    let editor = Editor::start();
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    let tests = repo("docs/guide/examples/wellhouse/tests.hxn");
    // The lamp the scenarios use is gone from the game.
    let saved = std::fs::read_to_string(&start).unwrap();
    let unsaved = saved.replacen("+ lamp: Thing", "+ lantern: Thing", 1);
    assert_ne!(unsaved, saved);
    editor.open(&start, &unsaved);
    let problems = editor.problems_of(&tests);
    assert!(
        problems
            .iter()
            .any(|p| p["message"].as_str().unwrap().contains("lamp")),
        "{problems:#?}"
    );
}

/// A copy of one of the guide's games, in a folder of its own that is
/// removed when it is done with.
struct Copy(PathBuf);

impl Copy {
    fn of(example: &str) -> Copy {
        let from = PathBuf::from(repo(&format!("docs/guide/examples/{example}")));
        let to = std::env::temp_dir().join(format!(
            "hexicon-lsp-{example}-{}-{:?}",
            std::process::id(),
            std::thread::current().id()
        ));
        let _ = std::fs::remove_dir_all(&to);
        std::fs::create_dir_all(&to).unwrap();
        for entry in std::fs::read_dir(from).unwrap().filter_map(Result::ok) {
            if entry.path().is_file() {
                std::fs::copy(entry.path(), to.join(entry.file_name())).unwrap();
            }
        }
        Copy(to)
    }

    fn file(&self, name: &str) -> String {
        self.0.join(name).to_string_lossy().into_owned()
    }
}

impl Drop for Copy {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

#[test]
fn a_manifest_changed_on_disk_is_read_again() {
    let game = Copy::of("wellhouse");
    let editor = Editor::start();
    let manifest = game.file("hexicon.toml");
    let start = game.file("start.hxn");
    editor.open(&start, &std::fs::read_to_string(&start).unwrap());
    assert_eq!(editor.problems_of(&start), Vec::<Value>::new());

    let saved = std::fs::read_to_string(&manifest).unwrap();
    let changed_on_disk = |text: &str| {
        std::fs::write(&manifest, text).unwrap();
        editor.tell(
            "workspace/didChangeWatchedFiles",
            json!({ "changes": [{ "uri": uri_of(&manifest), "type": 2 }] }),
        );
    };
    changed_on_disk(&saved.replace("LANGUAGE = \"english\"\n", ""));
    let problems = editor.problems_of(&manifest);
    assert!(
        problems
            .iter()
            .any(|p| p["message"].as_str().unwrap().contains("LANGUAGE")),
        "{problems:#?}"
    );
    // Put back, its problems are gone.
    changed_on_disk(&saved);
    assert_eq!(editor.problems_of(&manifest), Vec::<Value>::new());
}

#[test]
fn a_manifest_made_above_a_source_on_its_own_takes_it_in() {
    let game = Copy::of("wellhouse");
    let manifest = game.file("hexicon.toml");
    let saved = std::fs::read_to_string(&manifest).unwrap();
    std::fs::remove_file(&manifest).unwrap();
    let editor = Editor::start();
    let start = game.file("start.hxn");
    // On its own, without Hexad, the source cannot be built.
    editor.open(&start, &std::fs::read_to_string(&start).unwrap());
    assert!(!editor.problems_of(&start).is_empty());
    std::fs::write(&manifest, saved).unwrap();
    editor.tell(
        "workspace/didChangeWatchedFiles",
        json!({ "changes": [{ "uri": uri_of(&manifest), "type": 1 }] }),
    );
    // Cleared as the source on its own is forgotten, and then none in
    // the game.
    loop {
        if editor.problems_of(&start).is_empty() {
            break;
        }
    }
}

/// Where a word is in a text: the line (from 0) of the first line with
/// `line_has` in it, and the column of `word` in that line, after `skip`
/// bytes of it.
fn find(text: &str, line_has: &str, word: &str) -> (u32, u32) {
    let (line, line_text) = text
        .lines()
        .enumerate()
        .find(|(_, l)| l.contains(line_has))
        .unwrap_or_else(|| panic!("a line with {line_has}"));
    let at = line_text.find(word).expect("the word on its line");
    (line as u32, line_text[..at].encode_utf16().count() as u32)
}

impl Editor {
    /// Where the name at a place is defined: each place's URI, with what
    /// it ends with kept, and its line (from 1), and the word there.
    fn definition(
        &mut self,
        path: &str,
        (line, character): (u32, u32),
    ) -> Vec<(String, u64, String)> {
        let result = self.ask(
            "textDocument/definition",
            json!({
                "textDocument": { "uri": uri_of(path) },
                "position": { "line": line, "character": character },
            }),
        );
        result
            .as_array()
            .cloned()
            .unwrap_or_default()
            .iter()
            .map(|location| {
                let uri = location["uri"].as_str().unwrap().to_owned();
                let line = location["range"]["start"]["line"].as_u64().unwrap();
                let file = uri.rsplit('/').next().unwrap().to_owned();
                let shown = if uri.starts_with("hexicon:") {
                    uri.clone()
                } else {
                    file
                };
                let start = location["range"]["start"]["character"].as_u64().unwrap();
                let end = location["range"]["end"]["character"].as_u64().unwrap();
                let text = if uri.starts_with("hexicon:") {
                    let path = crate::uri::path_of(&uri).unwrap();
                    String::from_utf8_lossy(hexicon_compiler::builtin::file(&path).unwrap())
                        .into_owned()
                } else {
                    std::fs::read_to_string(crate::uri::path_of(&uri).unwrap()).unwrap()
                };
                let line_text: Vec<u16> = text
                    .lines()
                    .nth(line as usize)
                    .unwrap()
                    .encode_utf16()
                    .collect();
                let word = String::from_utf16_lossy(&line_text[start as usize..end as usize]);
                (shown, line + 1, word)
            })
            .collect()
    }
}

#[test]
fn a_name_is_taken_to_where_it_is_defined() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    let text = std::fs::read_to_string(&start).unwrap();
    editor.open(&start, &text);
    // An object of the game's.
    let found = editor.definition(&start, find(&text, "keyList = [ironKey]", "ironKey"));
    assert_eq!(found, [("start.hxn".to_owned(), 42, "ironKey".to_owned())]);
    // A class of Hexad's, in its built-in file.
    let found = editor.definition(&start, find(&text, "+ me: Player", "Player"));
    assert_eq!(found.len(), 1, "{found:?}");
    assert!(found[0].0.starts_with("hexicon:/hexad/"), "{found:?}");
    assert_eq!(found[0].2, "Player");
    // A method of a class of Hexad's, by what the text before its `.`
    // names.
    let found = editor.definition(
        &start,
        find(&text, "gotIn.awardPointsOnce", "awardPointsOnce"),
    );
    assert_eq!(found.len(), 1, "{found:?}");
    assert!(found[0].0.starts_with("hexicon:/hexad/"), "{found:?}");
    assert_eq!(found[0].2, "awardPointsOnce");
    // A method on its own line of definition: the one it overrides.
    let found = editor.definition(&start, find(&text, "makeLocked(stat)", "makeLocked"));
    assert_eq!(found.len(), 1, "{found:?}");
    assert!(found[0].0.starts_with("hexicon:/hexad/"), "{found:?}");
    assert_eq!(found[0].2, "makeLocked");
    // A word in a string, and a keyword, are no names.
    assert!(
        editor
            .definition(&start, find(&text, "An old oil lamp", "lamp"))
            .is_empty()
    );
    assert!(
        editor
            .definition(&start, find(&text, "inherited(stat)", "inherited"))
            .is_empty()
    );
}

#[test]
fn an_action_and_a_property_of_the_object_it_is_in_are_found() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/belfry/start.hxn");
    let text = std::fs::read_to_string(&start).unwrap();
    editor.open(&start, &text);
    let found = editor.definition(&start, find(&text, "replaceAction(Toll, bell)", "Toll"));
    assert_eq!(found, [("start.hxn".to_owned(), 15, "Toll".to_owned())]);
    let found = editor.definition(
        &start,
        find(&text, "illogical(cannotTollMsg)", "cannotTollMsg"),
    );
    assert_eq!(
        found,
        [("start.hxn".to_owned(), 29, "cannotTollMsg".to_owned())]
    );
}

#[test]
fn a_search_of_the_workspace_finds_the_game_s_names_first() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    editor.open(&start, &std::fs::read_to_string(&start).unwrap());
    // Asked of a file, so that the game is read first.
    let _ = editor.outline(&start);
    let found = editor.ask("workspace/symbol", json!({ "query": "ironkey" }));
    let first = &found[0];
    assert_eq!(first["name"], "ironKey", "{found:#}");
    assert!(
        first["location"]["uri"]
            .as_str()
            .unwrap()
            .ends_with("start.hxn")
    );
    let found = editor.ask("workspace/symbol", json!({ "query": "Achievement" }));
    assert_eq!(found[0]["name"], "Achievement", "{found:#}");
    assert!(
        found[0]["location"]["uri"]
            .as_str()
            .unwrap()
            .starts_with("hexicon:/hexad/")
    );
    // A property, with its object.
    let found = editor.ask("workspace/symbol", json!({ "query": "awardPointsOnce" }));
    assert_eq!(found[0]["containerName"], "Achievement", "{found:#}");
}

impl Editor {
    fn at(&mut self, method: &str, path: &str, (line, character): (u32, u32)) -> Value {
        self.ask(
            method,
            json!({
                "textDocument": { "uri": uri_of(path) },
                "position": { "line": line, "character": character },
            }),
        )
    }

    /// What hovering says, in Markdown.
    fn hover(&mut self, path: &str, at: (u32, u32)) -> Option<String> {
        let result = self.at("textDocument/hover", path, at);
        result["contents"]["value"].as_str().map(str::to_owned)
    }

    /// The items offered, and whether there are more.
    fn complete(&mut self, path: &str, at: (u32, u32)) -> (Vec<Value>, bool) {
        let result = self.at("textDocument/completion", path, at);
        let items = result["items"].as_array().cloned().unwrap_or_default();
        (items, result["isIncomplete"] == true)
    }
}

#[test]
fn hovering_says_what_a_name_is() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    let text = std::fs::read_to_string(&start).unwrap();
    editor.open(&start, &text);
    let said = editor
        .hover(&start, find(&text, "keyList = [ironKey]", "ironKey"))
        .expect("something said");
    assert!(said.starts_with("```hexicon\nironKey: Key\n```"), "{said}");
    assert!(
        said.contains("An object, defined in start.hxn, line 42."),
        "{said}"
    );
    // A class of Hexad's, with its comment.
    let said = editor
        .hover(&start, find(&text, "+ me: Player", "Player"))
        .expect("something said");
    assert!(said.contains("class Player"), "{said}");
    assert!(said.contains("defined in hexad/"), "{said}");
    // A method, of the class that defines it.
    let said = editor
        .hover(
            &start,
            find(&text, "gotIn.awardPointsOnce", "awardPointsOnce"),
        )
        .expect("something said");
    assert!(said.contains("of `Achievement`"), "{said}");
    assert!(said.contains("awardPointsOnce("), "{said}");
    // Nothing for a word in a string.
    assert_eq!(
        editor.hover(&start, find(&text, "An old oil lamp", "lamp")),
        None
    );
}

#[test]
fn completion_offers_what_an_object_has_after_its_dot() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    let text = std::fs::read_to_string(&start).unwrap();
    editor.open(&start, &text);
    let (items, more) = editor.complete(
        &start,
        find(&text, "gotIn.awardPointsOnce", "awardPointsOnce"),
    );
    assert!(!more);
    let item = items
        .iter()
        .find(|i| i["label"] == "awardPointsOnce")
        .unwrap_or_else(|| panic!("awardPointsOnce in {items:#?}"));
    assert_eq!(item["detail"], "Achievement");
    // Its documentation, when the editor asks for it.
    let resolved = editor.ask("completionItem/resolve", item.clone());
    let documentation = resolved["documentation"]["value"].as_str().unwrap();
    assert!(
        documentation.contains("of `Achievement`"),
        "{documentation}"
    );
}

#[test]
fn completion_offers_names_and_an_object_s_properties_first() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    let saved = std::fs::read_to_string(&start).unwrap();
    // Opened as saved, and read; then, being written, unsaved: a property
    // of the lamp, and the name of an object.
    editor.open(&start, &saved);
    let _ = editor.outline(&start);
    let text = saved.replacen(
        "    isLightable = true\n",
        "    isLightable = true\n    isLi // here\n    otherKey = iro\n",
        1,
    );
    editor.change(&start, 2, &text);
    // Just after what is typed.
    let after = |(line, character): (u32, u32), typed: &str| (line, character + typed.len() as u32);
    let (items, _) = editor.complete(&start, after(find(&text, "isLi // here", "isLi"), "isLi"));
    let labels: Vec<&str> = items.iter().filter_map(|i| i["label"].as_str()).collect();
    // The lamp's classes' properties that start so come first, and no
    // handler, which is no name to write.
    assert!(labels[..3].contains(&"isLit"), "{labels:?}");
    assert!(labels.iter().all(|l| !l.contains(' ')), "{labels:?}");
    let (items, _) = editor.complete(&start, after(find(&text, "otherKey = iro", "iro"), "iro"));
    let labels: Vec<&str> = items.iter().filter_map(|i| i["label"].as_str()).collect();
    assert!(labels.contains(&"ironKey"), "{labels:?}");
    // Nothing in a string.
    let (items, _) = editor.complete(&start, find(&text, "An old oil lamp", "lamp"));
    assert!(items.is_empty());
}

impl Editor {
    /// Where the name at a place is used: each place's file name and line
    /// (from 1), and the text it marks.
    fn references(&mut self, path: &str, at: (u32, u32)) -> Vec<(String, u64, String)> {
        let result = self.ask(
            "textDocument/references",
            json!({
                "textDocument": { "uri": uri_of(path) },
                "position": { "line": at.0, "character": at.1 },
                "context": { "includeDeclaration": true },
            }),
        );
        result
            .as_array()
            .cloned()
            .unwrap_or_default()
            .iter()
            .map(|location| {
                let uri = location["uri"].as_str().unwrap();
                let file = uri.rsplit('/').next().unwrap().to_owned();
                let line = location["range"]["start"]["line"].as_u64().unwrap();
                let text = if uri.starts_with("hexicon:") {
                    let path = crate::uri::path_of(uri).unwrap();
                    String::from_utf8_lossy(hexicon_compiler::builtin::file(&path).unwrap())
                        .into_owned()
                } else {
                    std::fs::read_to_string(crate::uri::path_of(uri).unwrap()).unwrap()
                };
                let problem = json!({ "range": location["range"] });
                (file, line + 1, marked(&text, &problem))
            })
            .collect()
    }

    /// Rename the name at a place: the files' texts with the edits made,
    /// by path; or the error.
    fn rename(
        &mut self,
        path: &str,
        at: (u32, u32),
        new_name: &str,
    ) -> Result<Vec<(String, String)>, String> {
        let edit = self.answer(
            "textDocument/rename",
            json!({
                "textDocument": { "uri": uri_of(path) },
                "position": { "line": at.0, "character": at.1 },
                "newName": new_name,
            }),
        )?;
        let changes = edit["changes"].as_object().cloned().unwrap_or_default();
        let mut renamed = Vec::new();
        for (uri, edits) in changes {
            let file = crate::uri::path_of(&uri).unwrap();
            let text = std::fs::read_to_string(&file).unwrap();
            let mut lines: Vec<String> = text.split('\n').map(str::to_owned).collect();
            let mut edits = edits.as_array().cloned().unwrap();
            // From the last, so that each edit's columns still hold.
            edits.sort_by_key(|e| {
                let start = &e["range"]["start"];
                (start["line"].as_u64(), start["character"].as_u64())
            });
            for edit in edits.iter().rev() {
                let range = &edit["range"];
                let line = range["start"]["line"].as_u64().unwrap() as usize;
                let units: Vec<u16> = lines[line].encode_utf16().collect();
                let from = range["start"]["character"].as_u64().unwrap() as usize;
                let to = range["end"]["character"].as_u64().unwrap() as usize;
                let mut changed: Vec<u16> = units[..from].to_vec();
                changed.extend(edit["newText"].as_str().unwrap().encode_utf16());
                changed.extend(&units[to..]);
                lines[line] = String::from_utf16(&changed).unwrap();
            }
            renamed.push((file, lines.join("\n")));
        }
        renamed.sort();
        Ok(renamed)
    }

    /// Whether the name at a place can be renamed: what the editor shows
    /// to be renamed, or why not.
    fn prepare_rename(&mut self, path: &str, at: (u32, u32)) -> Result<String, String> {
        let result = self.answer(
            "textDocument/prepareRename",
            json!({
                "textDocument": { "uri": uri_of(path) },
                "position": { "line": at.0, "character": at.1 },
            }),
        )?;
        Ok(result["placeholder"].as_str().unwrap_or("").to_owned())
    }
}

#[test]
fn the_uses_of_a_name_are_found() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    let text = std::fs::read_to_string(&start).unwrap();
    editor.open(&start, &text);
    let _ = editor.outline(&start);
    let found = editor.references(&start, find(&text, "keyList = [ironKey]", "ironKey"));
    for expected in [("start.hxn", 42), ("start.hxn", 49)] {
        assert!(
            found
                .iter()
                .any(|(f, l, t)| f == expected.0 && *l == expected.1 && t == "ironKey"),
            "{expected:?} in {found:?}"
        );
    }
    assert!(found.iter().all(|(_, _, t)| t == "ironKey"), "{found:?}");
    // A property of Hexad's: its uses in the game, and where Hexad
    // defines it.
    let found = editor.references(&start, find(&text, "keyList = [ironKey]", "keyList"));
    assert!(found.iter().any(|(f, _, _)| f == "start.hxn"), "{found:?}");
    assert!(found.iter().any(|(f, _, _)| f == "thing.hxn"), "{found:?}");
}

#[test]
fn renaming_an_object_renames_every_use_and_the_game_still_builds() {
    let game = Copy::of("wellhouse");
    let mut editor = Editor::start();
    let start = game.file("start.hxn");
    let text = std::fs::read_to_string(&start).unwrap();
    editor.open(&start, &text);
    let _ = editor.outline(&start);
    let at = find(&text, "keyList = [ironKey]", "ironKey");
    assert_eq!(editor.prepare_rename(&start, at), Ok("ironKey".to_owned()));
    let renamed = editor.rename(&start, at, "rustyKey").expect("renamed");
    for (file, changed) in &renamed {
        assert!(!changed.contains("ironKey"), "{file}");
        std::fs::write(file, changed).unwrap();
    }
    assert!(renamed.iter().any(|(_, t)| t.contains("+++ rustyKey: Key")));
    // As the editor saves the files it changed.
    editor.change(&start, 2, &std::fs::read_to_string(&start).unwrap());
    editor.save(&start);
    assert_eq!(editor.problems_of(&start), Vec::<Value>::new());
}

#[test]
fn renaming_an_action_renames_its_rules_and_handlers() {
    let game = Copy::of("belfry");
    let mut editor = Editor::start();
    let start = game.file("start.hxn");
    let text = std::fs::read_to_string(&start).unwrap();
    editor.open(&start, &text);
    let _ = editor.outline(&start);
    let renamed = editor
        .rename(
            &start,
            find(&text, "replaceAction(Toll, bell)", "Toll"),
            "Ring2",
        )
        .expect("renamed");
    let (_, changed) = renamed
        .iter()
        .find(|(f, _)| f.ends_with("start.hxn"))
        .unwrap();
    for expected in [
        "action Ring2(dobj): TAction;",
        "verb Ring2 'toll' singleDobj",
        "verb Peal for Ring2",
        "replaceAction(Ring2, bell)",
    ] {
        assert!(changed.contains(expected), "{expected}");
    }
    for (file, changed) in &renamed {
        std::fs::write(file, changed).unwrap();
    }
    editor.change(&start, 2, &std::fs::read_to_string(&start).unwrap());
    editor.save(&start);
    assert_eq!(editor.problems_of(&start), Vec::<Value>::new());
}

#[test]
fn what_is_not_the_game_s_is_not_renamed() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/wellhouse/start.hxn");
    let text = std::fs::read_to_string(&start).unwrap();
    editor.open(&start, &text);
    let _ = editor.outline(&start);
    // A class of Hexad's, and a property Hexad defines.
    let why = editor
        .prepare_rename(&start, find(&text, "+ me: Player", "Player"))
        .unwrap_err();
    assert!(why.contains("library's"), "{why}");
    let why = editor
        .prepare_rename(&start, find(&text, "keyList = [ironKey]", "keyList"))
        .unwrap_err();
    assert!(why.contains("property a library defines"), "{why}");
    // Not a name, a word of the language, a name the program has.
    let at = find(&text, "keyList = [ironKey]", "ironKey");
    for (new_name, said) in [
        ("2key", "is not a name"),
        ("local", "a word of the language"),
        ("lamp", "already a name"),
    ] {
        let why = editor.rename(&start, at, new_name).unwrap_err();
        assert!(why.contains(said), "{new_name}: {why}");
    }
}

/// How long compiling takes, for problems and for symbols, of the
/// guide's games and the tutorial's last chapter (as
/// `tools/doc-check.py` builds it): `cargo test --release -p hexicon-lsp
/// -- --ignored --nocapture`.
#[test]
#[ignore = "a measurement"]
fn measure() {
    let mut games: Vec<String> = std::fs::read_dir(repo("docs/guide/examples"))
        .unwrap()
        .filter_map(Result::ok)
        .map(|e| e.path().join("hexicon.toml"))
        .filter(|p| p.is_file())
        .map(|p| p.to_string_lossy().into_owned())
        .collect();
    games.sort();
    let chapters = std::fs::read_dir(repo("build/doc-check/tutorial"))
        .map(|entries| {
            entries
                .filter_map(Result::ok)
                .map(|e| e.path().join("hexicon.toml"))
                .filter(|p| p.is_file())
                .collect::<Vec<_>>()
        })
        .unwrap_or_default();
    if let Some(last) = chapters.into_iter().max() {
        games.push(last.to_string_lossy().into_owned());
    }
    for manifest in games {
        let job = crate::games::Job {
            game: crate::games::Game::Manifest(manifest.clone()),
            open: std::collections::HashMap::new(),
            generation: 1,
        };
        let mut said = Vec::new();
        crate::games::run(job, &hexicon_compiler::ProjectPaths::default(), |done| {
            said.push(match done {
                crate::games::Done::Problems {
                    millis, problems, ..
                } => format!("problems {millis} ms ({})", problems.len()),
                crate::games::Done::Symbols { millis, .. } => format!("symbols {millis} ms"),
            });
        });
        println!("{manifest}: {}", said.join(", "));
    }
}

impl Editor {
    /// A game's map, asked of one of its files.
    fn map(&mut self, path: &str) -> Value {
        self.ask("hexicon/map", json!({ "uri": uri_of(path) }))
    }
}

/// A map's exits, each as `from direction kind to (via)`.
fn exits(map: &Value) -> Vec<String> {
    map["exits"]
        .as_array()
        .unwrap()
        .iter()
        .map(|e| {
            let via = e["via"]
                .as_str()
                .map(|v| format!(" ({v})"))
                .unwrap_or_default();
            format!(
                "{} {} {} {}{via}",
                e["from"].as_str().unwrap(),
                e["direction"].as_str().unwrap(),
                e["kind"].as_str().unwrap(),
                e["to"].as_str().unwrap_or("-"),
            )
        })
        .collect()
}

#[test]
fn the_map_has_the_rooms_doors_and_stairs_and_where_the_player_starts() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/lighthouse/start.hxn");
    let text = std::fs::read_to_string(&start).unwrap();
    editor.open(&start, &text);
    let map = editor.map(&start);
    let titles: Vec<&str> = map["rooms"]
        .as_array()
        .unwrap()
        .iter()
        .map(|r| r["title"].as_str().unwrap())
        .collect();
    assert_eq!(
        titles,
        ["Rocky Shore", "Foot of the Lighthouse", "Lamp Room"]
    );
    assert_eq!(
        exits(&map),
        [
            "shore north door lighthouseBase (lighthouseDoor)",
            "lighthouseBase south door shore (insideDoor)",
            "lighthouseBase up room lampRoom",
            "lampRoom down room lighthouseBase",
        ]
    );
    assert_eq!(map["start"], "shore");
    // Where each is written: the room's name, and the exit's direction.
    let shore = &map["rooms"][0];
    assert_eq!(shore["line"], find(&text, "shore: Room", "shore").0);
    assert_eq!(shore["character"], 0);
    let north = &map["exits"][0];
    let at = find(&text, "north = lighthouseDoor", "north");
    assert_eq!(
        (north["line"].as_u64(), north["character"].as_u64()),
        (Some(at.0.into()), Some(at.1.into()))
    );
    // Asked of the manifest, the same.
    let manifest = repo("docs/guide/examples/lighthouse/hexicon.toml");
    assert_eq!(editor.map(&manifest), map);
}

#[test]
fn the_map_has_a_door_s_other_side_a_refusal_and_code() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/lighthouse/start.hxn");
    let saved = std::fs::read_to_string(&start).unwrap();
    // Unsaved: the inside door's other side left to the outside door's;
    // a way the player is refused; and one the game decides.
    let text = saved
        .replacen("    otherSide = lighthouseDoor\n", "", 1)
        .replacen(
            "    north = lighthouseDoor\n",
            "    north = lighthouseDoor\n    west = \"The cliffs are too steep. \"\n    east()\n    {\n        return nil;\n    }\n",
            1,
        );
    assert_ne!(text, saved);
    editor.open(&start, &text);
    let map = editor.map(&start);
    let exits = exits(&map);
    for expected in [
        "lighthouseBase south door shore (insideDoor)",
        "shore west refused -",
        "shore east decided -",
    ] {
        assert!(
            exits.iter().any(|e| e == expected),
            "{expected} in {exits:#?}"
        );
    }
    let west = map["exits"]
        .as_array()
        .unwrap()
        .iter()
        .find(|e| e["direction"] == "west")
        .unwrap();
    assert_eq!(west["text"], "The cliffs are too steep. ");
}

#[test]
fn the_map_of_an_english_game_is_of_its_sentences() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/harbor/start.hxe");
    editor.open(&start, &std::fs::read_to_string(&start).unwrap());
    let map = editor.map(&start);
    assert_eq!(
        exits(&map),
        ["quay north room office", "office south room quay"]
    );
    assert_eq!(map["start"], "quay");
    assert!(
        map["rooms"][0]["uri"]
            .as_str()
            .unwrap()
            .ends_with("start.hxe")
    );
    // And a game played by choosing.
    let gorge = repo("docs/guide/examples/gorge/start.hxn");
    editor.open(&gorge, &std::fs::read_to_string(&gorge).unwrap());
    let map = editor.map(&gorge);
    assert_eq!(
        exits(&map),
        [
            "gorgeTop north room ropeBridge",
            "ropeBridge north room farSide",
            "ropeBridge south room gorgeTop",
            "farSide south room ropeBridge",
        ]
    );
}

#[test]
fn the_map_stays_while_a_syntax_error_stops_the_reading_and_says_when_it_changes() {
    let mut editor = Editor::start();
    let start = repo("docs/guide/examples/lighthouse/start.hxn");
    let saved = std::fs::read_to_string(&start).unwrap();
    editor.open(&start, &saved);
    let whole = editor.map(&start);
    // Broken: the last whole map.
    let broken = saved.replacen("    up = lampRoom\n", "    up = lampRoom +\n", 1);
    editor.change(&start, 2, &broken);
    editor.save(&start);
    assert!(!editor.problems_of(&start).is_empty());
    assert_eq!(editor.map(&start), whole);
    // Changed: a new way, and the editor is told.
    let changed = saved.replacen(
        "    up = lampRoom\n",
        "    up = lampRoom\n    west = shore\n",
        1,
    );
    editor.change(&start, 3, &changed);
    loop {
        if let Message::Notification(n) = editor.next_message()
            && n.method == "hexicon/mapChanged"
        {
            assert!(n.params["uri"].as_str().unwrap().ends_with("hexicon.toml"));
            break;
        }
    }
    assert!(
        exits(&editor.map(&start))
            .iter()
            .any(|e| e == "lighthouseBase west room shore")
    );
}

#[test]
fn a_file_in_no_game_has_no_map() {
    let mut editor = Editor::start();
    let thing = repo("lib/hexad/thing.hxn");
    let answer = editor.answer("hexicon/map", json!({ "uri": uri_of(&thing) }));
    assert!(answer.unwrap_err().contains("in no game"));
}

#[test]
fn the_map_has_regions_and_the_way_back_a_symmetric_connector_gives() {
    let game = Copy::of("lighthouse");
    let manifest = game.file("hexicon.toml");
    let saved = std::fs::read_to_string(&manifest).unwrap();
    std::fs::write(
        &manifest,
        saved.replace(
            "libraries = [\"system\", \"hexad\"]",
            "libraries = [\"system\", { name = \"hexad\", include = [\"extensions/symconn\"] }]",
        ),
    )
    .unwrap();
    let start = game.file("start.hxn");
    let source = std::fs::read_to_string(&start)
        .unwrap()
        .replacen(
            "    north = lighthouseDoor\n",
            "    north = lighthouseDoor\n    northwest = cliffPath\n",
            1,
        )
        .replacen(
            "    down = lighthouseBase\n",
            "    down = lighthouseBase\n    regions = [coast]\n",
            1,
        )
        + "\ncoast: Region\n    rooms = [shore]\n;\n\ncliffPath: SymConnector\n    destination = lampRoom\n;\n";
    std::fs::write(&start, &source).unwrap();
    let mut editor = Editor::start();
    editor.open(&start, &source);
    assert_eq!(editor.problems_of(&start), Vec::<Value>::new());
    let map = editor.map(&start);
    let exits = exits(&map);
    for expected in [
        "shore northwest connector lampRoom (cliffPath)",
        "lampRoom southeast connector shore (cliffPath)",
    ] {
        assert!(
            exits.iter().any(|e| e == expected),
            "{expected} in {exits:#?}"
        );
    }
    let regions = |name: &str| {
        map["rooms"]
            .as_array()
            .unwrap()
            .iter()
            .find(|r| r["name"] == name)
            .unwrap()["regions"]
            .clone()
    };
    assert_eq!(regions("shore"), json!(["coast"]));
    assert_eq!(regions("lampRoom"), json!(["coast"]));
    assert_eq!(regions("lighthouseBase"), json!([]));
}
