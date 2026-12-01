//! Hexicon's language server: `hexicon lsp`.
//!
//! It speaks the Language Server Protocol over standard input and output,
//! for VS Code and any other editor that speaks it, and uses the compiler
//! as `hexicon build` and `hexicon doc` do, so that the editor and the
//! build never disagree.
//!
//! A source is in the game of the nearest manifest (`hexicon.toml`) above
//! it, as `hexicon build` finds one; a library's manifest is not a game.
//! A game is compiled when one of its sources is opened, changed (a
//! moment after the last change, so that typing is not held up), or
//! saved, or its manifest is changed (`workspace/didChangeWatchedFiles`),
//! with
//! the editor's text of the files it has open in place of the disk's,
//! and nothing is written. Compiling is done on a thread of its own, one
//! game at a time, so the editor's questions are answered meanwhile.
//!
//! What it gives:
//!
//! - **Problems** (`textDocument/publishDiagnostics`): what the build
//!   says of the game, each in its file and on its lines (a note after a
//!   newline). One in a library built into the program, or in no file, is
//!   on the game's manifest, saying where it is.
//! - **The outline** (`textDocument/documentSymbol`): what a file defines,
//!   nested as `+` places objects in each other.
//! - **Go to definition** (`textDocument/definition`) of the name under
//!   the cursor, in the game or a library, and **go to symbol in
//!   workspace** (`workspace/symbol`) over the names the games define (see
//!   [`defs`]).
//! - **Hover** (`textDocument/hover`): what the name under the cursor is,
//!   its declaration, comment, and places (see [`hover`]).
//! - **Completion** (`textDocument/completion`, after `.` too, and
//!   `completionItem/resolve` for an item's documentation; see
//!   [`complete`]).
//! - **The map** (`hexicon/map`, with `{ "uri": <a source of the game,
//!   or its manifest> }`): its rooms and their exits (see [`map`]); and
//!   `hexicon/mapChanged`, with the manifest's `uri`, after a compile that
//!   changes them.
//! - **References** (`textDocument/references`) of a name in the game's
//!   own sources, and **rename** (`textDocument/prepareRename`,
//!   `textDocument/rename`) of a name the game defines (see [`refs`]).
//! - **The text of a built-in file** (`hexicon/source`, with `{ "uri":
//!   "hexicon:/hexad/thing.hxn" }`, gives `{ "text": ... }`), whose places
//!   are `hexicon:` URIs, for the editor to show it.
//!
//! Positions are in UTF-16 units, as VS Code counts them. A problem found
//! at a token is marked where the token is, as the compiler says; one that
//! quotes a name written once on its line, at the name; and any other, from
//! the first character of its first line that is not a space to the end of
//! its last.

mod complete;
mod defs;
mod files;
mod games;
mod hover;
mod map;
mod outline;
mod refs;
mod uri;

use std::collections::{HashMap, HashSet};
use std::sync::Arc;
use std::time::{Duration, Instant};

use crossbeam_channel::{Receiver, Sender, select};
use hexicon_compiler::{DocPlace, Documented, ProjectPaths};
use lsp_server::{Connection, ErrorCode, Message, Notification, Request, RequestId, Response};
use lsp_types::notification::{
    DidChangeTextDocument, DidChangeWatchedFiles, DidCloseTextDocument, DidOpenTextDocument,
    DidSaveTextDocument, Notification as _, PublishDiagnostics,
};
use lsp_types::request::{
    Completion, DocumentSymbolRequest, GotoDefinition, HoverRequest, PrepareRenameRequest,
    References, Rename, Request as _, ResolveCompletionItem, WorkspaceSymbolRequest,
};
use lsp_types::{
    Diagnostic, DiagnosticRelatedInformation, DiagnosticSeverity, InitializeResult, Location,
    MessageType, Position, PositionEncodingKind, PublishDiagnosticsParams, Range, SaveOptions,
    ServerCapabilities, ServerInfo, TextDocumentSyncCapability, TextDocumentSyncKind,
    TextDocumentSyncOptions, TextDocumentSyncSaveOptions, Uri,
};
use serde_json::{Value, json};

use crate::games::{Done, Game, Job, Level, Problem, game_of};
use crate::uri::{key, path_of, uri_of};

/// The request for a built-in file's text.
pub const SOURCE_REQUEST: &str = "hexicon/source";

/// The request for a game's map.
pub const MAP_REQUEST: &str = "hexicon/map";

/// The notification that a game's map has changed.
pub const MAP_CHANGED: &str = "hexicon/mapChanged";

/// Serve over standard input and output until the editor says to stop.
/// `paths` are the library paths, as `hexicon build` has them.
pub fn run(paths: ProjectPaths) -> Result<(), String> {
    let (connection, threads) = Connection::stdio();
    serve(&connection, paths)?;
    drop(connection);
    threads.join().map_err(|e| e.to_string())
}

/// Serve over a connection until the editor says to stop.
pub fn serve(connection: &Connection, paths: ProjectPaths) -> Result<(), String> {
    let (id, _params) = connection.initialize_start().map_err(|e| e.to_string())?;
    let result = InitializeResult {
        capabilities: capabilities(),
        server_info: Some(ServerInfo {
            name: "hexicon".to_owned(),
            version: Some(env!("CARGO_PKG_VERSION").to_owned()),
        }),
    };
    let result = serde_json::to_value(result).map_err(|e| e.to_string())?;
    connection
        .initialize_finish(id, result)
        .map_err(|e| e.to_string())?;

    // The compiling is done on a thread of its own, with room for the
    // compiler's recursion.
    let (jobs, job_receiver) = crossbeam_channel::unbounded::<Job>();
    let (done_sender, done) = crossbeam_channel::unbounded::<Done>();
    let worker = std::thread::Builder::new()
        .name("hexicon-compile".to_owned())
        .stack_size(64 << 20)
        .spawn(move || {
            for job in &job_receiver {
                games::run(job, &paths, |result| {
                    let _ = done_sender.send(result);
                });
            }
        })
        .map_err(|e| e.to_string())?;

    let mut server = Server {
        sender: connection.sender.clone(),
        jobs,
        docs: HashMap::new(),
        games: HashMap::new(),
        typed: HashMap::new(),
    };
    let outcome = server.serve(&connection.receiver, &done, connection);
    drop(server);
    let _ = worker.join();
    outcome
}

/// What the server can do, as `initialize` tells the editor.
fn capabilities() -> ServerCapabilities {
    ServerCapabilities {
        position_encoding: Some(PositionEncodingKind::UTF16),
        text_document_sync: Some(TextDocumentSyncCapability::Options(
            TextDocumentSyncOptions {
                open_close: Some(true),
                change: Some(TextDocumentSyncKind::FULL),
                save: Some(TextDocumentSyncSaveOptions::SaveOptions(SaveOptions {
                    include_text: Some(false),
                })),
                ..TextDocumentSyncOptions::default()
            },
        )),
        document_symbol_provider: Some(lsp_types::OneOf::Left(true)),
        definition_provider: Some(lsp_types::OneOf::Left(true)),
        hover_provider: Some(lsp_types::HoverProviderCapability::Simple(true)),
        references_provider: Some(lsp_types::OneOf::Left(true)),
        rename_provider: Some(lsp_types::OneOf::Right(lsp_types::RenameOptions {
            prepare_provider: Some(true),
            work_done_progress_options: lsp_types::WorkDoneProgressOptions::default(),
        })),
        completion_provider: Some(lsp_types::CompletionOptions {
            trigger_characters: Some(vec![".".to_owned()]),
            resolve_provider: Some(true),
            ..lsp_types::CompletionOptions::default()
        }),
        workspace_symbol_provider: Some(lsp_types::OneOf::Left(true)),
        ..ServerCapabilities::default()
    }
}

/// A document the editor has open.
struct Doc {
    /// Its URI, as the editor gave it.
    uri: Uri,
    /// Its path.
    path: String,
    /// Its text, saved or not.
    text: String,
}

/// What is known of a game.
#[derive(Default)]
struct GameState {
    /// Which compile was asked for last, and which is running, if one is.
    generation: u64,
    running: Option<u64>,
    /// Another compile is wanted when the one running is done.
    again: bool,
    /// The files its problems were last published for, by URI.
    published: HashSet<String>,
    /// What its sources define, as last read.
    documented: Option<Arc<Documented>>,
    /// Its map, as last read, to tell when it changes.
    map: Option<map::Map>,
    /// What was asked of its files before it could be answered: each
    /// question, of a file.
    waiting: Vec<(RequestId, String, Asked)>,
}

/// What is asked of a file, which its game's reading answers.
#[derive(Debug, Clone)]
enum Asked {
    /// Its outline.
    Outline,
    /// Where the name at a line and column (from 0, in UTF-16 units) is
    /// defined.
    Definition(u32, u32),
    /// What the name there is.
    Hover(u32, u32),
    /// What may be written there.
    Complete(u32, u32),
    /// Where the name there is used; with `true`, where it is defined
    /// in a library too.
    References(u32, u32, bool),
    /// Whether the name there can be renamed.
    PrepareRename(u32, u32),
    /// What renaming the name there to this changes.
    Rename(u32, u32, String),
    /// The map of its game.
    Map,
}

impl Asked {
    /// It waits for a compile that is running: an outline, which the
    /// editor does not ask for again once a file is saved. The others are
    /// answered from the last reading, as they are asked as the author
    /// works.
    fn waits(&self) -> bool {
        matches!(self, Asked::Outline | Asked::Map)
    }
}

struct Server {
    sender: Sender<Message>,
    jobs: Sender<Job>,
    /// The documents open, by their keys.
    docs: HashMap<String, Doc>,
    /// The games, by their ids.
    games: HashMap<String, (Game, GameState)>,
    /// The games whose sources were changed, by their ids, with when
    /// they are to be compiled: a moment after the last change.
    typed: HashMap<String, (Game, Instant)>,
}

/// How long after the last change to a game's source it is compiled.
const AFTER_TYPING: Duration = Duration::from_millis(400);

impl Server {
    fn serve(
        &mut self,
        messages: &Receiver<Message>,
        done: &Receiver<Done>,
        connection: &Connection,
    ) -> Result<(), String> {
        loop {
            // The games whose moment after typing has come are compiled.
            let now = Instant::now();
            let due: Vec<String> = self
                .typed
                .iter()
                .filter(|(_, (_, at))| *at <= now)
                .map(|(id, _)| id.clone())
                .collect();
            for id in due {
                if let Some((game, _)) = self.typed.remove(&id) {
                    self.compile(&game);
                }
            }
            let wait = self
                .typed
                .values()
                .map(|(_, at)| at.saturating_duration_since(now))
                .min()
                .unwrap_or(Duration::from_secs(3600));
            select! {
                recv(messages) -> message => {
                    let Ok(message) = message else { return Ok(()) };
                    match message {
                        Message::Request(request) => {
                            if connection.handle_shutdown(&request).map_err(|e| e.to_string())? {
                                return Ok(());
                            }
                            self.request(request);
                        }
                        Message::Notification(notification) => self.notification(notification),
                        Message::Response(_) => {}
                    }
                }
                recv(done) -> result => {
                    if let Ok(result) = result {
                        self.done(result);
                    }
                }
                default(wait) => {}
            }
        }
    }

    fn send(&self, message: impl Into<Message>) {
        let _ = self.sender.send(message.into());
    }

    fn reply(&self, id: RequestId, result: Value) {
        self.send(Response::new_ok(id, result));
    }

    fn fail(&self, id: RequestId, code: ErrorCode, message: String) {
        self.send(Response::new_err(id, code as i32, message));
    }

    /// Say something in the editor's log of the server.
    fn log(&self, message: String) {
        self.send(Notification::new(
            "window/logMessage".to_owned(),
            json!({ "type": MessageType::LOG, "message": message }),
        ));
    }

    fn request(&mut self, request: Request) {
        match request.method.as_str() {
            DocumentSymbolRequest::METHOD => self.about_file(request, Asked::Outline),
            GotoDefinition::METHOD
            | HoverRequest::METHOD
            | Completion::METHOD
            | References::METHOD
            | PrepareRenameRequest::METHOD
            | Rename::METHOD => {
                let at = |field: &str| {
                    request
                        .params
                        .pointer(&format!("/position/{field}"))
                        .and_then(Value::as_u64)
                        .and_then(|n| u32::try_from(n).ok())
                };
                let (Some(line), Some(character)) = (at("line"), at("character")) else {
                    self.fail(
                        request.id,
                        ErrorCode::InvalidParams,
                        "no position".to_owned(),
                    );
                    return;
                };
                let asked = match request.method.as_str() {
                    GotoDefinition::METHOD => Asked::Definition(line, character),
                    HoverRequest::METHOD => Asked::Hover(line, character),
                    References::METHOD => {
                        let declaration = request
                            .params
                            .pointer("/context/includeDeclaration")
                            .and_then(Value::as_bool)
                            .unwrap_or(true);
                        Asked::References(line, character, declaration)
                    }
                    PrepareRenameRequest::METHOD => Asked::PrepareRename(line, character),
                    Rename::METHOD => {
                        let name = request
                            .params
                            .get("newName")
                            .and_then(Value::as_str)
                            .unwrap_or("")
                            .to_owned();
                        Asked::Rename(line, character, name)
                    }
                    _ => Asked::Complete(line, character),
                };
                self.about_file(request, asked);
            }
            ResolveCompletionItem::METHOD => self.resolve_item(request),
            WorkspaceSymbolRequest::METHOD => self.workspace_symbols(request),
            SOURCE_REQUEST => self.source(request),
            MAP_REQUEST => {
                let path = request
                    .params
                    .get("uri")
                    .and_then(Value::as_str)
                    .and_then(path_of);
                match path {
                    Some(path) if self.game_of(&path).is_some() => {
                        self.ask_about(request.id, path, Asked::Map);
                    }
                    _ => self.fail(
                        request.id,
                        ErrorCode::InvalidParams,
                        "that file is in no game".to_owned(),
                    ),
                }
            }
            _ => self.fail(
                request.id,
                ErrorCode::MethodNotFound,
                format!("hexicon lsp does not answer {}", request.method),
            ),
        }
    }

    fn notification(&mut self, notification: Notification) {
        let params = notification.params;
        match notification.method.as_str() {
            DidOpenTextDocument::METHOD => {
                let Ok(params) =
                    serde_json::from_value::<lsp_types::DidOpenTextDocumentParams>(params)
                else {
                    return;
                };
                let document = params.text_document;
                let Some(path) = path_of(document.uri.as_str()) else {
                    return;
                };
                self.docs.insert(
                    key(&path),
                    Doc {
                        uri: document.uri,
                        path: path.clone(),
                        text: document.text,
                    },
                );
                // A game not compiled yet, or with this text as it was
                // not when it was, is compiled.
                if let Some(game) = self.game_of(&path) {
                    let fresh = self
                        .games
                        .get(&game.id())
                        .is_some_and(|(_, state)| state.documented.is_some());
                    let saved = std::fs::read_to_string(&path).ok();
                    let changed =
                        saved.as_deref() != self.docs.get(&key(&path)).map(|d| d.text.as_str());
                    if !fresh || changed {
                        self.compile(&game);
                    }
                }
            }
            DidChangeTextDocument::METHOD => {
                let Ok(params) =
                    serde_json::from_value::<lsp_types::DidChangeTextDocumentParams>(params)
                else {
                    return;
                };
                let Some(path) = path_of(params.text_document.uri.as_str()) else {
                    return;
                };
                // The whole text comes with each change.
                if let (Some(doc), Some(change)) = (
                    self.docs.get_mut(&key(&path)),
                    params.content_changes.into_iter().last(),
                ) {
                    doc.text = change.text;
                }
                // Its game is compiled a moment after the last change.
                if let Some(game) = self.game_of(&path) {
                    let at = Instant::now() + AFTER_TYPING;
                    self.typed.insert(game.id(), (game, at));
                }
            }
            DidSaveTextDocument::METHOD => {
                let Ok(params) =
                    serde_json::from_value::<lsp_types::DidSaveTextDocumentParams>(params)
                else {
                    return;
                };
                if let Some(path) = path_of(params.text_document.uri.as_str())
                    && let Some(game) = self.game_of(&path)
                {
                    self.compile(&game);
                }
            }
            DidCloseTextDocument::METHOD => {
                let Ok(params) =
                    serde_json::from_value::<lsp_types::DidCloseTextDocumentParams>(params)
                else {
                    return;
                };
                let Some(path) = path_of(params.text_document.uri.as_str()) else {
                    return;
                };
                // A file closed unsaved is the disk's again.
                if let Some(doc) = self.docs.remove(&key(&path)) {
                    let saved = std::fs::read_to_string(&path).ok();
                    if saved.as_deref() != Some(doc.text.as_str())
                        && let Some(game) = self.game_of(&path)
                    {
                        self.compile(&game);
                    }
                }
            }
            DidChangeWatchedFiles::METHOD => {
                let Ok(params) =
                    serde_json::from_value::<lsp_types::DidChangeWatchedFilesParams>(params)
                else {
                    return;
                };
                let manifests: HashSet<String> = params
                    .changes
                    .iter()
                    .filter_map(|change| path_of(change.uri.as_str()))
                    .filter(|path| key(path).ends_with(&format!("/{}", hexicon_compiler::MANIFEST)))
                    .map(|path| key(&path))
                    .collect();
                if !manifests.is_empty() {
                    self.manifests_changed(&manifests);
                }
            }
            "$/cancelRequest" => {
                let Some(id) = params.get("id").cloned() else {
                    return;
                };
                let Ok(id) = serde_json::from_value::<RequestId>(id) else {
                    return;
                };
                let mut cancelled = false;
                for (_, state) in self.games.values_mut() {
                    let before = state.waiting.len();
                    state.waiting.retain(|(waiting, _, _)| *waiting != id);
                    cancelled |= state.waiting.len() != before;
                }
                if cancelled {
                    self.fail(id, ErrorCode::RequestCanceled, "cancelled".to_owned());
                }
            }
            _ => {}
        }
    }

    /// Some manifests were made, changed, or deleted, by their keys: the
    /// games they are compiled again, and the open sources' games found
    /// again, since a source may be in a game it was not in before. A
    /// game no open source is in now, whose manifest it was, or that was
    /// a source on its own, is forgotten, and its problems cleared.
    fn manifests_changed(&mut self, manifests: &HashSet<String>) {
        let mut now: Vec<Game> = Vec::new();
        for doc in self.docs.values() {
            if let Some(game) = self.game_of(&doc.path)
                && !now.contains(&game)
            {
                now.push(game);
            }
        }
        let now_ids: HashSet<String> = now.iter().map(Game::id).collect();
        let gone: Vec<String> = self
            .games
            .iter()
            .filter(|(id, (game, _))| {
                !now_ids.contains(*id)
                    && (manifests.contains(*id) || matches!(game, Game::Alone(_)))
            })
            .map(|(id, _)| id.clone())
            .collect();
        for id in gone {
            if let Some((_, state)) = self.games.remove(&id) {
                for uri in state.published {
                    if let Ok(uri) = uri.parse::<Uri>() {
                        self.send_diagnostics(uri, Vec::new());
                    }
                }
                for (waiting, _, _) in state.waiting {
                    self.reply(waiting, Value::Null);
                }
            }
        }
        for game in now {
            if manifests.contains(&game.id()) || !self.games.contains_key(&game.id()) {
                self.compile(&game);
            }
        }
    }

    /// The game a file is in, if it is a source on disk.
    fn game_of(&self, path: &str) -> Option<Game> {
        if path.starts_with(hexicon_compiler::builtin::ROOT) {
            return None;
        }
        game_of(path)
    }

    /// Compile a game: now, or when the compile running is done.
    fn compile(&mut self, game: &Game) {
        // Typed into or not, it is compiled now.
        self.typed.remove(&game.id());
        let (_, state) = self
            .games
            .entry(game.id())
            .or_insert_with(|| (game.clone(), GameState::default()));
        if state.running.is_some() {
            state.again = true;
            return;
        }
        state.generation += 1;
        state.running = Some(state.generation);
        let open = self
            .docs
            .iter()
            .filter(|(_, doc)| !doc.path.starts_with(hexicon_compiler::builtin::ROOT))
            .map(|(k, doc)| (k.clone(), doc.text.clone()))
            .collect();
        let _ = self.jobs.send(Job {
            game: game.clone(),
            open,
            generation: state.generation,
        });
    }

    fn done(&mut self, result: Done) {
        match result {
            Done::Problems {
                game,
                problems,
                millis,
                ..
            } => {
                self.log(format!(
                    "{}: compiled in {millis} ms, {} problems",
                    game.home(),
                    problems.len()
                ));
                self.publish(&game, problems);
            }
            Done::Symbols {
                game,
                generation,
                documented,
                millis,
            } => {
                if documented.is_some() {
                    self.log(format!("{}: read its symbols in {millis} ms", game.home()));
                }
                let Some((_, state)) = self.games.get_mut(&game.id()) else {
                    return;
                };
                if state.running == Some(generation) {
                    state.running = None;
                }
                // A reading a problem stopped (a syntax error) has little
                // or nothing in it; the last whole one is kept instead,
                // until the problem is mended.
                let stopped = documented
                    .as_ref()
                    .is_some_and(|d| !d.diagnostics.is_empty());
                if documented.is_some() && !(stopped && state.documented.is_some()) {
                    state.documented = documented;
                }
                // The map, if it changed, is said to have.
                let drawn = state.documented.as_deref().map(map::map);
                let changed = drawn.is_some() && drawn != state.map;
                if changed {
                    state.map = drawn;
                }
                let again = std::mem::take(&mut state.again);
                let waiting = std::mem::take(&mut state.waiting);
                let documented = state.documented.clone();
                for (id, path, asked) in waiting {
                    self.answer(id, documented.as_deref(), &path, asked);
                }
                if changed {
                    let uri = self.uri_for(game.home());
                    self.send(Notification::new(
                        MAP_CHANGED.to_owned(),
                        json!({ "uri": uri.as_str() }),
                    ));
                }
                if again {
                    self.compile(&game);
                }
            }
        }
    }

    /// Publish a game's problems, and that those of the files it had
    /// problems in before and has none in now are gone.
    fn publish(&mut self, game: &Game, problems: Vec<Problem>) {
        // The game's files the editor has open are said to have none, if
        // they have none.
        let mut by_file: HashMap<String, (Uri, Vec<Diagnostic>)> = self
            .docs
            .values()
            .filter(|doc| self.game_of(&doc.path).as_ref() == Some(game))
            .map(|doc| (doc.uri.as_str().to_owned(), (doc.uri.clone(), Vec::new())))
            .collect();
        for problem in problems {
            let uri = self.uri_for(&problem.file);
            let diagnostic = Diagnostic {
                range: Range::new(
                    Position::new(problem.start.0, problem.start.1),
                    Position::new(problem.end.0, problem.end.1),
                ),
                severity: Some(match problem.level {
                    Level::Error => DiagnosticSeverity::ERROR,
                    Level::Warning => DiagnosticSeverity::WARNING,
                    Level::Note => DiagnosticSeverity::INFORMATION,
                }),
                source: Some("hexicon".to_owned()),
                message: problem.message,
                related_information: problem.really.and_then(|(file, line)| {
                    let uri = uri_of(&file).parse::<Uri>().ok()?;
                    let at = Position::new(line, 0);
                    Some(vec![DiagnosticRelatedInformation {
                        location: Location::new(uri, Range::new(at, at)),
                        message: "where it is".to_owned(),
                    }])
                }),
                ..Diagnostic::default()
            };
            by_file
                .entry(uri.as_str().to_owned())
                .or_insert_with(|| (uri, Vec::new()))
                .1
                .push(diagnostic);
        }
        let Some((_, state)) = self.games.get_mut(&game.id()) else {
            return;
        };
        let before = std::mem::take(&mut state.published);
        state.published = by_file.keys().cloned().collect();
        let gone: Vec<String> = before.difference(&state.published).cloned().collect();
        for gone in gone {
            if let Ok(uri) = gone.parse::<Uri>() {
                self.send_diagnostics(uri, Vec::new());
            }
        }
        for (_, (uri, diagnostics)) in by_file {
            self.send_diagnostics(uri, diagnostics);
        }
    }

    fn send_diagnostics(&self, uri: Uri, diagnostics: Vec<Diagnostic>) {
        let params = PublishDiagnosticsParams {
            uri,
            diagnostics,
            version: None,
        };
        self.send(Notification::new(
            PublishDiagnostics::METHOD.to_owned(),
            params,
        ));
    }

    /// The URI of a file: the editor's, if it has it open, so that the
    /// two are the same.
    fn uri_for(&self, path: &str) -> Uri {
        if let Some(doc) = self.docs.get(&key(path)) {
            return doc.uri.clone();
        }
        uri_of(path).parse::<Uri>().unwrap_or_else(|_| {
            self.docs
                .values()
                .next()
                .map_or_else(|| "file:///".parse().expect("a URI"), |doc| doc.uri.clone())
        })
    }

    /// Answer a question about a file, from its game's reading: now, if
    /// there is one and no compile is running; otherwise, when the compile
    /// running, or one started now, is done.
    fn about_file(&mut self, request: Request, asked: Asked) {
        let Some(path) = request
            .params
            .pointer("/textDocument/uri")
            .and_then(Value::as_str)
            .and_then(path_of)
        else {
            self.fail(
                request.id,
                ErrorCode::InvalidParams,
                "no document".to_owned(),
            );
            return;
        };
        self.ask_about(request.id, path, asked);
    }

    /// Answer a question about a file, as [`Server::about_file`] does.
    fn ask_about(&mut self, request_id: RequestId, path: String, asked: Asked) {
        // A built-in file's is any game's that reads it.
        if path.starts_with(hexicon_compiler::builtin::ROOT) {
            let file_key = key(&path);
            let found = self.games.values().find_map(|(_, state)| {
                state
                    .documented
                    .as_ref()
                    .filter(|d| d.files.iter().any(|f| key(&f.name) == file_key))
                    .cloned()
            });
            self.answer(request_id, found.as_deref(), &path, asked);
            return;
        }
        let Some(game) = self.game_of(&path) else {
            self.answer(request_id, None, &path, asked);
            return;
        };
        let id = game.id();
        let ready = self.games.get(&id).is_some_and(|(_, s)| {
            s.documented.is_some() && (s.running.is_none() || !asked.waits())
        });
        if ready {
            let documented = self.games.get(&id).and_then(|(_, s)| s.documented.clone());
            self.answer(request_id, documented.as_deref(), &path, asked);
            return;
        }
        let idle = self.games.get(&id).is_none_or(|(_, s)| s.running.is_none());
        self.games
            .entry(id)
            .or_insert_with(|| (game.clone(), GameState::default()))
            .1
            .waiting
            .push((request_id, path, asked));
        if idle {
            self.compile(&game);
        }
    }

    /// Answer a question about a file from a game's reading, if there is
    /// one: an outline (none without it), or where a name is defined
    /// (nowhere known).
    fn answer(&self, id: RequestId, documented: Option<&Documented>, path: &str, asked: Asked) {
        let text = self.text_of(path);
        let shown = |file: &str| self.shown(path, file);
        let text_of = |file: &str| self.text_of(file);
        match asked {
            Asked::Map => {
                let drawn = documented.map(|d| self.map_json(&map::map(d)));
                self.reply(id, json!(drawn));
            }
            Asked::References(line, character, declaration) => {
                let found = documented.and_then(|d| {
                    refs::references(d, path, &text, (line, character), declaration, &text_of)
                });
                let mut texts: HashMap<String, String> = HashMap::new();
                let locations: Option<Vec<Location>> = found.map(|(spots, elsewhere)| {
                    let mut locations = Vec::new();
                    for spot in &spots {
                        locations.push(self.spot_location(spot, &mut texts));
                    }
                    for place in &elsewhere {
                        locations.push(self.location(place, &mut texts));
                    }
                    locations
                });
                self.reply(id, json!(locations));
            }
            Asked::PrepareRename(line, character) => {
                let Some(documented) = documented else {
                    self.fail(
                        id,
                        ErrorCode::RequestFailed,
                        "the game is not read yet".to_owned(),
                    );
                    return;
                };
                match refs::renamable(documented, path, &text, (line, character)) {
                    Ok(name) => {
                        let range = defs::context(path, &text, line, character).map(|c| {
                            Range::new(
                                Position::new(line, games::utf16_len(&c.line_text[..c.start])),
                                Position::new(line, games::utf16_len(&c.line_text[..c.end])),
                            )
                        });
                        self.reply(id, json!({ "range": range, "placeholder": name }));
                    }
                    Err(why) => self.fail(id, ErrorCode::RequestFailed, why),
                }
            }
            Asked::Rename(line, character, new_name) => {
                let Some(documented) = documented else {
                    self.fail(
                        id,
                        ErrorCode::RequestFailed,
                        "the game is not read yet".to_owned(),
                    );
                    return;
                };
                match refs::rename(
                    documented,
                    path,
                    &text,
                    (line, character),
                    &new_name,
                    &text_of,
                ) {
                    Ok(spots) => {
                        // Each file's edits, by its URI.
                        let mut texts: HashMap<String, String> = HashMap::new();
                        let mut changes = serde_json::Map::new();
                        for spot in &spots {
                            let location = self.spot_location(spot, &mut texts);
                            let edit = lsp_types::TextEdit::new(location.range, new_name.clone());
                            let edits = changes
                                .entry(location.uri.as_str().to_owned())
                                .or_insert_with(|| json!([]));
                            if let Some(edits) = edits.as_array_mut() {
                                edits.push(json!(edit));
                            }
                        }
                        self.reply(id, json!({ "changes": changes }));
                    }
                    Err(why) => self.fail(id, ErrorCode::RequestFailed, why),
                }
            }
            Asked::Hover(line, character) => {
                let hovered = documented
                    .and_then(|d| hover::hover(d, path, &text, (line, character), &shown));
                let result = hovered.map(|(line, (start, end), said)| lsp_types::Hover {
                    contents: lsp_types::HoverContents::Markup(lsp_types::MarkupContent {
                        kind: lsp_types::MarkupKind::Markdown,
                        value: said,
                    }),
                    range: Some(Range::new(
                        Position::new(line, start),
                        Position::new(line, end),
                    )),
                });
                self.reply(id, json!(result));
            }
            Asked::Complete(line, character) => {
                let (items, more) = documented
                    .map(|d| complete::complete(d, path, &text, (line, character)))
                    .unwrap_or_default();
                let list = lsp_types::CompletionList {
                    is_incomplete: more || documented.is_none(),
                    items,
                };
                self.reply(id, json!(list));
            }
            Asked::Outline => {
                let symbols = documented
                    .map(|d| outline::outline(d, path, &text))
                    .unwrap_or_default();
                self.reply(id, json!(symbols));
            }
            Asked::Definition(line, character) => {
                let places = documented
                    .map(|d| defs::definitions(d, path, &text, line, character))
                    .unwrap_or_default();
                let mut texts: HashMap<String, String> = HashMap::new();
                let locations: Vec<Location> = places
                    .iter()
                    .map(|place| self.location(place, &mut texts))
                    .collect();
                self.reply(id, json!(locations));
            }
        }
    }

    /// A map as the editor takes it: each room and exit with where it is
    /// written, as a URI and a position from 0 (in UTF-16 units).
    fn map_json(&self, map: &map::Map) -> Value {
        let mut texts: HashMap<String, String> = HashMap::new();
        let mut at = |place: &DocPlace, written: &str| {
            let place = defs::Place {
                file: place.file.clone(),
                line: place.line,
                name: written.to_owned(),
            };
            let location = self.location(&place, &mut texts);
            (
                location.uri.as_str().to_owned(),
                location.range.start.line,
                location.range.start.character,
            )
        };
        let rooms: Vec<Value> = map
            .rooms
            .iter()
            .map(|room| {
                let (uri, line, character) = at(&room.place, &room.written);
                json!({
                    "name": room.name,
                    "title": room.title,
                    "uri": uri,
                    "line": line,
                    "character": character,
                    "regions": room.regions,
                    "library": room.library,
                })
            })
            .collect();
        let exits: Vec<Value> = map
            .exits
            .iter()
            .map(|exit| {
                let (uri, line, character) = at(&exit.place, &exit.written);
                json!({
                    "from": exit.from,
                    "direction": exit.direction,
                    "to": exit.to,
                    "via": exit.via,
                    "kind": exit.kind,
                    "text": exit.text,
                    "uri": uri,
                    "line": line,
                    "character": character,
                })
            })
            .collect();
        json!({ "rooms": rooms, "exits": exits, "start": map.start })
    }

    /// Where a place a name is written is, for the editor: its bytes of
    /// its line, as UTF-16 columns of the file's text.
    fn spot_location(&self, spot: &refs::Spot, texts: &mut HashMap<String, String>) -> Location {
        let text = texts
            .entry(key(&spot.file))
            .or_insert_with(|| self.text_of(&spot.file));
        let line = spot.line.saturating_sub(1);
        let line_text = text.lines().nth(line as usize).unwrap_or("");
        let column = |byte: u32| {
            let byte = (byte as usize).min(line_text.len());
            line_text.get(..byte).map_or(0, games::utf16_len)
        };
        Location::new(
            self.uri_for(&spot.file),
            Range::new(
                Position::new(line, column(spot.columns.0)),
                Position::new(line, column(spot.columns.1)),
            ),
        )
    }

    /// Where a place is, for the editor: the name on its line, or the
    /// line's text where the name is not written there. `texts` keeps the
    /// files read for it.
    fn location(&self, place: &defs::Place, texts: &mut HashMap<String, String>) -> Location {
        let text = texts
            .entry(key(&place.file))
            .or_insert_with(|| self.text_of(&place.file));
        let line = place.line.saturating_sub(1);
        let line_text = text.lines().nth(line as usize).unwrap_or("");
        Location::new(
            self.uri_for(&place.file),
            outline::name_range(line_text, line, &place.name),
        )
    }

    /// A completion's item, with its documentation, from the reading of
    /// the game of the file it was asked in.
    fn resolve_item(&self, request: Request) {
        let Ok(item) = serde_json::from_value::<lsp_types::CompletionItem>(request.params.clone())
        else {
            self.fail(request.id, ErrorCode::InvalidParams, "no item".to_owned());
            return;
        };
        let path = item
            .data
            .as_ref()
            .and_then(|d| d.get("path"))
            .and_then(Value::as_str)
            .map(str::to_owned);
        let documented = path.as_deref().and_then(|path| self.documented_for(path));
        let item = match (documented, path) {
            (Some(documented), Some(path)) => {
                let shown = |file: &str| self.shown(&path, file);
                complete::resolve_item(&documented, item, &shown)
            }
            _ => item,
        };
        self.reply(request.id, json!(item));
    }

    /// The last reading of the game a file is in, or for a built-in file,
    /// of any game that reads it.
    fn documented_for(&self, path: &str) -> Option<Arc<Documented>> {
        if path.starts_with(hexicon_compiler::builtin::ROOT) {
            let file_key = key(path);
            return self.games.values().find_map(|(_, state)| {
                state
                    .documented
                    .as_ref()
                    .filter(|d| d.files.iter().any(|f| key(&f.name) == file_key))
                    .cloned()
            });
        }
        let game = self.game_of(path)?;
        self.games
            .get(&game.id())
            .and_then(|(_, state)| state.documented.clone())
    }

    /// A file as a reader of `from`, a file of a game, knows it: a
    /// built-in one as its library names it (`hexad/thing.hxn`), one in
    /// the game's folder from there on, and any other whole.
    fn shown(&self, from: &str, file: &str) -> String {
        let file = file.replace('\\', "/");
        if let Some(rest) = file.strip_prefix(&format!("{}/", hexicon_compiler::builtin::ROOT)) {
            return rest.to_owned();
        }
        let folder = self.game_of(from).and_then(|game| {
            std::path::Path::new(game.home())
                .parent()
                .map(|p| p.to_string_lossy().replace('\\', "/"))
        });
        if let Some(folder) = folder {
            let folder = format!("{}/", folder.trim_end_matches('/'));
            if key(&file).starts_with(&key(&folder)) {
                return file[folder.len()..].to_owned();
            }
        }
        file.strip_prefix("./").unwrap_or(&file).to_owned()
    }

    /// The names the games read so far define that a search matches.
    #[allow(deprecated)] // `SymbolInformation::deprecated` has to be given.
    fn workspace_symbols(&self, request: Request) {
        let query = request
            .params
            .get("query")
            .and_then(Value::as_str)
            .unwrap_or("");
        let games: Vec<&Documented> = self
            .games
            .values()
            .filter_map(|(_, state)| state.documented.as_deref())
            .collect();
        let mut texts: HashMap<String, String> = HashMap::new();
        let symbols: Vec<lsp_types::SymbolInformation> = defs::workspace_symbols(&games, query)
            .into_iter()
            .map(|symbol| lsp_types::SymbolInformation {
                location: self.location(&symbol.place, &mut texts),
                name: symbol.name,
                kind: symbol.kind,
                tags: None,
                deprecated: None,
                container_name: symbol.container,
            })
            .collect();
        self.reply(request.id, json!(symbols));
    }

    /// A file's text: the editor's, a built-in one's, or the disk's.
    fn text_of(&self, path: &str) -> String {
        if let Some(doc) = self.docs.get(&key(path)) {
            return doc.text.clone();
        }
        files::text_of(&HashMap::new(), path).unwrap_or_default()
    }

    /// The text of a built-in file, for the editor to show.
    fn source(&self, request: Request) {
        let path = request
            .params
            .get("uri")
            .and_then(Value::as_str)
            .filter(|uri| uri.starts_with(uri::BUILT_IN))
            .and_then(path_of);
        let text = path
            .as_deref()
            .and_then(hexicon_compiler::builtin::file)
            .map(|bytes| String::from_utf8_lossy(bytes).into_owned());
        match text {
            Some(text) => self.reply(request.id, json!({ "text": text })),
            None => {
                let asked = request
                    .params
                    .get("uri")
                    .and_then(Value::as_str)
                    .unwrap_or("");
                self.fail(
                    request.id,
                    ErrorCode::InvalidParams,
                    format!("no file built into hexicon is at \"{asked}\""),
                );
            }
        }
    }
}

#[cfg(test)]
mod tests;
