//! Which game a file is in, and what compiling it finds: its problems,
//! as `hexicon build` would say them, and what its sources define, as
//! `hexicon doc` reads them.

use std::collections::HashMap;
use std::path::Path;
use std::sync::Arc;
use std::time::Instant;

use hexicon_compiler::pp::{Diagnostic, Severity};
use hexicon_compiler::{
    Compiled, Documented, Project, ProjectError, ProjectPaths, compile_and_document, read_project,
};

use crate::files::{Overlay, text_of};
use crate::uri::key;

/// The game a file is built in.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) enum Game {
    /// A game with a manifest: its path.
    Manifest(String),
    /// A source with no manifest above it, built on its own, as
    /// `hexicon build start.hxn` would.
    Alone(String),
}

impl Game {
    /// The file its problems in no file of its own go on: its manifest,
    /// or the source alone.
    pub(crate) fn home(&self) -> &str {
        match self {
            Game::Manifest(path) | Game::Alone(path) => path,
        }
    }

    /// What tells it apart from the others.
    pub(crate) fn id(&self) -> String {
        key(self.home())
    }

    /// What `hexicon build` is given for it. It is built for debugging,
    /// so its tests (its scenarios) are among what it reads.
    fn args(&self) -> Vec<String> {
        match self {
            Game::Manifest(path) => vec!["-d".to_owned(), "-f".to_owned(), path.clone()],
            Game::Alone(path) => vec!["-d".to_owned(), path.clone()],
        }
    }
}

/// The game a source on disk is in: that of the nearest manifest above
/// it, as `hexicon build` finds one. A library's manifest is not a game,
/// and a source in a library is in none. A Hexicon source with no
/// manifest above it is a game of its own.
pub(crate) fn game_of(path: &str) -> Option<Game> {
    let file = Path::new(path);
    let mut folder = file.parent();
    while let Some(dir) = folder {
        let manifest = dir.join(hexicon_compiler::MANIFEST);
        if manifest.is_file() {
            let text = std::fs::read_to_string(&manifest).unwrap_or_default();
            if text.lines().any(|line| line.trim() == "[library]") {
                return None;
            }
            return Some(Game::Manifest(manifest.to_string_lossy().into_owned()));
        }
        folder = dir.parent();
    }
    let is_source = file
        .extension()
        .is_some_and(|e| e.eq_ignore_ascii_case("hxn"));
    is_source.then(|| Game::Alone(path.to_owned()))
}

/// How bad a problem is.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Level {
    Error,
    Warning,
    Note,
}

/// A problem, where the editor shows it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct Problem {
    /// The file it is shown in.
    pub(crate) file: String,
    /// Where in it, from the first line to the last, counting from 0,
    /// each a line and a column in UTF-16 units.
    pub(crate) start: (u32, u32),
    pub(crate) end: (u32, u32),
    pub(crate) level: Level,
    /// What it says, its note after a newline.
    pub(crate) message: String,
    /// Where it really is, when that is not where it is shown: a file
    /// of a library built into the program, and its line, from 0.
    pub(crate) really: Option<(String, u32)>,
}

/// What compiling a game is for.
pub(crate) struct Job {
    pub(crate) game: Game,
    /// The editor's text of the files it has open, by their keys.
    pub(crate) open: HashMap<String, String>,
    /// Which compile of the game it is.
    pub(crate) generation: u64,
}

/// What came of it, said in two parts: its problems as soon as they are
/// known, and then what its sources define.
pub(crate) enum Done {
    Problems {
        game: Game,
        problems: Vec<Problem>,
        millis: u128,
    },
    Symbols {
        game: Game,
        generation: u64,
        /// None if its sources could not be read, as when its manifest
        /// has a problem.
        documented: Option<Arc<Documented>>,
        millis: u128,
    },
}

/// Compile a game, and say what came of it as it comes.
pub(crate) fn run(job: Job, paths: &ProjectPaths, mut tell: impl FnMut(Done)) {
    let started = Instant::now();
    let mut files = Overlay {
        open: job.open.clone(),
    };
    let game = job.game;
    let home = game.home().to_owned();
    let mut problems = Vec::new();
    let project = match read_project(&mut files, &game.args(), paths) {
        Ok(project) => Some(project),
        Err(ProjectError::Usage(problem)) => {
            problems.push(on_home(&job.open, &home, Level::Error, &problem, None));
            None
        }
        Err(ProjectError::Failed(lines)) => {
            for line in lines {
                let line = line.strip_prefix("error: ").unwrap_or(&line);
                problems.push(on_home(&job.open, &home, Level::Error, line, None));
            }
            None
        }
    };
    let Some(project) = project else {
        tell(Done::Problems {
            game: game.clone(),
            problems,
            millis: started.elapsed().as_millis(),
        });
        tell(Done::Symbols {
            game,
            generation: job.generation,
            documented: None,
            millis: 0,
        });
        return;
    };
    for line in &project.messages {
        problems.push(on_home(&job.open, &home, Level::Note, line, None));
    }
    // The problems and what the sources define, from one reading.
    let sources: Vec<&str> = project.sources.iter().map(String::as_str).collect();
    let (compiled, documented) = compile_and_document(&mut files, &sources, &project.options);
    problems.extend(problems_of(&compiled, &project, &job.open, &home));
    let millis = started.elapsed().as_millis();
    tell(Done::Problems {
        game: game.clone(),
        problems,
        millis,
    });
    tell(Done::Symbols {
        game,
        generation: job.generation,
        documented: Some(Arc::new(documented)),
        millis,
    });
}

/// The problems of compiling a project, those `hexicon build` shows.
fn problems_of(
    compiled: &Compiled,
    project: &Project,
    open: &HashMap<String, String>,
    home: &str,
) -> Vec<Problem> {
    let shown = hexicon_compiler::shown(&compiled.diagnostics);
    let mut problems = Vec::new();
    for diagnostic in shown.problems {
        let level = match diagnostic.severity {
            Severity::Error | Severity::Fatal | Severity::Internal => Level::Error,
            Severity::Warning if !project.warnings => continue,
            Severity::Warning => Level::Warning,
            Severity::Message => Level::Note,
        };
        problems.push(placed(open, home, level, diagnostic));
    }
    for (file, count) in shown.unshown {
        if count > 0 {
            let message = format!(
                "{count} more problems in this file follow from the string with no end, \
                 and are not shown"
            );
            let problem = Diagnostic {
                file,
                line: 1,
                message,
                ..Diagnostic::default()
            };
            problems.push(placed(open, home, Level::Note, &problem));
        }
    }
    problems
}

/// A problem where the editor shows it: in its own file and lines, if
/// it has a file the editor can open as a source; otherwise on the
/// game's manifest, saying where it is.
fn placed(
    open: &HashMap<String, String>,
    home: &str,
    level: Level,
    diagnostic: &Diagnostic,
) -> Problem {
    let mut message = diagnostic.message.clone();
    if let Some(note) = &diagnostic.note {
        message.push('\n');
        message.push_str(note);
    }
    let file = &diagnostic.file;
    let built_in = hexicon_compiler::builtin::file(file).is_some();
    let on_disk = !built_in && !file.is_empty() && open_or_on_disk(open, file);
    if !on_disk {
        if file.is_empty() {
            return on_home(open, home, level, &message, None);
        }
        let shown = file.replace('\\', "/");
        let shown = shown
            .strip_prefix(&format!("{}/", hexicon_compiler::builtin::ROOT))
            .unwrap_or(&shown);
        let message = format!("{shown}, line {}: {message}", diagnostic.line);
        let really = built_in.then(|| (file.clone(), diagnostic.line.saturating_sub(1)));
        return on_home(open, home, level, &message, really);
    }
    let (first, last) = diagnostic
        .lines
        .unwrap_or((diagnostic.line, diagnostic.line));
    let text = text_of(open, file).unwrap_or_default();
    let (mut start, mut end) = lines_range(&text, first.max(1) - 1, last.max(first).max(1) - 1);
    // On one line, where on it, if that is known: an English source's
    // columns are those of the Hexicon it becomes, and are not its own.
    if diagnostic.lines.is_none() && !key(file).ends_with(".hxe") {
        let line = first.max(1) - 1;
        let line_text = text.lines().nth(line as usize).unwrap_or("");
        let found = diagnostic
            .columns
            .and_then(|(from, to)| {
                let (from, to) = (from as usize, to as usize);
                (to <= line_text.len()
                    && line_text.is_char_boundary(from)
                    && line_text.is_char_boundary(to))
                .then_some((from, to))
            })
            .or_else(|| named_on(line_text, &diagnostic.message));
        if let Some((from, to)) = found {
            start = (line, utf16_len(&line_text[..from]));
            end = (line, utf16_len(&line_text[..to]));
        }
    }
    Problem {
        file: file.clone(),
        start,
        end,
        level,
        message,
        really: None,
    }
}

/// Where on a line the name a message quotes is (`undefined symbol
/// "lampp"`): the first name in double quotes that is written on the line
/// once, as a whole word.
fn named_on(line: &str, message: &str) -> Option<(usize, usize)> {
    let is_word = |c: char| c.is_alphanumeric() || c == '_';
    message
        .split('"')
        .skip(1)
        .step_by(2)
        .filter(|name| !name.is_empty() && name.chars().all(is_word))
        .find_map(|name| {
            let mut places = line.match_indices(name).filter(|(at, _)| {
                !line[..*at].chars().next_back().is_some_and(is_word)
                    && !line[at + name.len()..].chars().next().is_some_and(is_word)
            });
            match (places.next(), places.next()) {
                (Some((at, _)), None) => Some((at, at + name.len())),
                _ => None,
            }
        })
}

/// Whether a file is one the editor has open, or is on disk.
fn open_or_on_disk(open: &HashMap<String, String>, file: &str) -> bool {
    open.contains_key(&key(file)) || Path::new(file).is_file()
}

/// A problem on the game's manifest (or its one source), on its first
/// line.
fn on_home(
    open: &HashMap<String, String>,
    home: &str,
    level: Level,
    message: &str,
    really: Option<(String, u32)>,
) -> Problem {
    let text = text_of(open, home).unwrap_or_default();
    let (start, end) = lines_range(&text, 0, 0);
    Problem {
        file: home.to_owned(),
        start,
        end,
        level,
        message: message.to_owned(),
        really,
    }
}

/// The range of some lines, counting from 0: from the first character
/// of the first that is not a space, to the end of the last.
pub(crate) fn lines_range(text: &str, first: u32, last: u32) -> ((u32, u32), (u32, u32)) {
    let line_text = |n: u32| text.lines().nth(n as usize).unwrap_or("");
    let first_text = line_text(first);
    let indent = first_text.len() - first_text.trim_start().len();
    let start = (first, utf16_len(&first_text[..indent]));
    let end = (last, utf16_len(line_text(last).trim_end()));
    (start, end)
}

/// How long a text is in UTF-16 units, as the editor counts columns.
pub(crate) fn utf16_len(text: &str) -> u32 {
    u32::try_from(text.encode_utf16().count()).unwrap_or(u32::MAX)
}
