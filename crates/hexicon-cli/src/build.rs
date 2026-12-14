//! `hexicon build`: compile source files into a program image.

use std::process::ExitCode;
use std::time::{SystemTime, UNIX_EPOCH};

use hexicon_compiler::pp::Severity;
use hexicon_compiler::{CompileOptions, ProjectError, ProjectPaths, compile_program, read_project};

use crate::preprocess::DiskFiles;

/// The file Hexad's preinitialization writes the game's GameInfo to.
const GAME_INFO: &str = "GameInfo.txt";

/// When a file was last written, or nothing if there is no such file.
fn modified(path: &std::path::Path) -> Option<SystemTime> {
    std::fs::metadata(path)
        .and_then(|meta| meta.modified())
        .ok()
}

/// The time as an image records it: 24 characters, like
/// `Thu Nov 19 09:24:12 2026`. It is in UTC.
fn timestamp(now: SystemTime) -> [u8; 24] {
    const DAYS: [&str; 7] = ["Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed"];
    const MONTHS: [&str; 12] = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    let secs = now
        .duration_since(UNIX_EPOCH)
        .map_or(0, |since| since.as_secs());
    let days = secs / 86_400;
    let time = secs % 86_400;

    // The date from the count of days, by the usual arithmetic on
    // 400-year cycles, with years taken to start in March.
    let shifted = days + 719_468;
    let era = shifted / 146_097;
    let day_of_era = shifted % 146_097;
    let year_of_era =
        (day_of_era - day_of_era / 1_460 + day_of_era / 36_524 - day_of_era / 146_096) / 365;
    let day_of_year = day_of_era - (365 * year_of_era + year_of_era / 4 - year_of_era / 100);
    let shifted_month = (5 * day_of_year + 2) / 153;
    let day = day_of_year - (153 * shifted_month + 2) / 5 + 1;
    let month = if shifted_month < 10 {
        shifted_month + 3
    } else {
        shifted_month - 9
    };
    let year = year_of_era + era * 400 + u64::from(month <= 2);

    let text = format!(
        "{} {} {:2} {:02}:{:02}:{:02} {:04}",
        DAYS[(days % 7) as usize],
        MONTHS[(month - 1) as usize],
        day,
        time / 3600,
        time / 60 % 60,
        time % 60,
        year % 10_000,
    );
    let mut stamp = [b' '; 24];
    for (to, from) in stamp.iter_mut().zip(text.bytes()) {
        *to = from;
    }
    stamp
}

/// A problem in a Hexicon source, as Hexicon shows one: what it is,
/// where, the lines of the source, and a note on it.
///
/// ```text
/// error: the object above ends without a ';'
///   --> start.hxn:41
///    |
/// 41 |     "A battered tin box, wedged between two rocks. "
/// 42 | ++ brassKey: Key 'small brass key'
///    |
///    = each object ends with ';', and the next starts here
/// ```
pub(crate) fn show_hexicon(problem: &hexicon_compiler::pp::Diagnostic, kind: &str) -> String {
    let mut out = format!(
        "{kind}: {}\n  --> {}:{}\n",
        problem.message, problem.file, problem.line
    );
    let (first, last) = problem.lines.unwrap_or((problem.line, problem.line));
    let text = hexicon_compiler::builtin::file(&problem.file)
        .map(<[u8]>::to_vec)
        .or_else(|| std::fs::read(&problem.file).ok())
        .map(|bytes| String::from_utf8_lossy(&bytes).into_owned());
    let lines: Vec<(u32, &str)> = match &text {
        Some(text) => text
            .lines()
            .zip(1u32..)
            .map(|(line, n)| (n, line))
            .filter(|(n, _)| (first..=last).contains(n))
            .collect(),
        None => Vec::new(),
    };
    let width = last.to_string().len();
    let gutter = " ".repeat(width);
    if !lines.is_empty() {
        out += &format!("{gutter} |\n");
        for (n, line) in &lines {
            let shown = format!("{n:>width$} | {line}");
            out += shown.trim_end();
            out.push('\n');
        }
        out += &format!("{gutter} |\n");
    }
    if let Some(note) = &problem.note {
        out += &format!("{gutter} = {note}\n");
    }
    out.push('\n');
    out
}

/// The folders of the `HEXICON_LIB` environment variable, for more
/// libraries. The system library and Hexad are built in.
pub(crate) fn default_paths() -> ProjectPaths {
    let separator = if cfg!(windows) { ';' } else { ':' };
    let user_libraries = std::env::var("HEXICON_LIB")
        .map(|value| {
            value
                .split(separator)
                .filter(|dir| !dir.is_empty())
                .map(str::to_owned)
                .collect()
        })
        .unwrap_or_default();
    ProjectPaths { user_libraries }
}

pub(crate) fn run(args: &[&str], usage: &str) -> ExitCode {
    // The options are the project's, but for `--unspecified`.
    let mut unspecified: Option<&str> = None;
    let mut project_args: Vec<String> = Vec::new();
    let mut rest = args;
    while let Some((first, tail)) = rest.split_first() {
        if *first == "--unspecified" {
            let Some((path, tail)) = tail.split_first() else {
                eprint!("{usage}");
                return ExitCode::from(2);
            };
            unspecified = Some(path);
            rest = tail;
            continue;
        }
        project_args.push((*first).to_owned());
        rest = tail;
    }
    build_project(&project_args, usage, unspecified, None, None)
}

/// A message of a build, as `hexicon test --report` keeps it: how bad it
/// is (`error`, `warning`, ... or `message`), and the file and line it is
/// about, if it is about one.
pub(crate) struct BuildMessage {
    pub(crate) severity: &'static str,
    pub(crate) file: String,
    pub(crate) line: u32,
    pub(crate) message: String,
}

/// Where a build's messages are kept, besides being printed.
struct Heard<'a>(Option<&'a mut Vec<BuildMessage>>);

impl Heard<'_> {
    fn add(&mut self, severity: &'static str, file: &str, line: u32, message: &str) {
        if let Some(kept) = self.0.as_deref_mut() {
            kept.push(BuildMessage {
                severity,
                file: file.to_owned(),
                line,
                message: message.to_owned(),
            });
        }
    }
}

/// Build a game as `project_args` say, as `hexicon build` does; or, with
/// `image_path`, into that file instead of the one the project names, and
/// without saying so (as `hexicon test` builds the game it plays). With
/// `kept`, its messages are kept there too.
pub(crate) fn build_project(
    project_args: &[String],
    usage: &str,
    unspecified: Option<&str>,
    image_path: Option<&str>,
    kept: Option<&mut Vec<BuildMessage>>,
) -> ExitCode {
    let mut heard = Heard(kept);
    let project = match read_project(&mut DiskFiles, project_args, &default_paths()) {
        Ok(project) => project,
        Err(ProjectError::Usage(problem)) => {
            if !problem.is_empty() {
                eprintln!("hexicon: {problem}");
                heard.add("error", "", 0, &problem);
            }
            eprint!("{usage}");
            return ExitCode::from(2);
        }
        Err(ProjectError::Failed(lines)) => {
            for line in lines {
                eprintln!("{line}");
                heard.add(
                    "error",
                    "",
                    0,
                    line.strip_prefix("error: ").unwrap_or(&line),
                );
            }
            return ExitCode::FAILURE;
        }
    };
    for line in &project.messages {
        eprintln!("{line}");
        heard.add("message", "", 0, line);
    }
    let Some(output) = image_path
        .map(str::to_owned)
        .or_else(|| project.image.clone())
    else {
        eprint!("{usage}");
        return ExitCode::from(2);
    };
    let options = CompileOptions {
        timestamp: timestamp(SystemTime::now()),
        ..project.options
    };
    let sources: Vec<&str> = project.sources.iter().map(String::as_str).collect();
    // What is built, as the reference shows its steps: each on a line
    // of its own, after a tab.
    if project.verbose {
        eprintln!("	Files to build: {}", sources.len());
        for source in &sources {
            eprintln!("	compile {source}");
        }
        eprintln!("	link -> {output}");
    }

    let compiled = compile_program(&mut DiskFiles, &sources, &options);
    let mut warned = false;
    let shown = hexicon_compiler::shown(&compiled.diagnostics);
    for problem in shown.problems {
        let kind = match problem.severity {
            Severity::Error => "error",
            Severity::Fatal => "fatal error",
            Severity::Internal => "internal error",
            Severity::Warning if !project.warnings => continue,
            Severity::Warning => {
                warned = true;
                "warning"
            }
            Severity::Message => {
                eprintln!("{}", problem.message);
                heard.add("message", &problem.file, problem.line, &problem.message);
                continue;
            }
        };
        heard.add(kind, &problem.file, problem.line, &problem.message);
        if problem.hexicon && !problem.file.is_empty() {
            eprint!("{}", show_hexicon(problem, kind));
        } else if problem.file.is_empty() {
            eprintln!("{kind}: {}", problem.message);
        } else {
            eprintln!(
                "{}({}): {kind}: {}",
                problem.file, problem.line, problem.message
            );
        }
    }
    for (file, count) in shown.unshown {
        if count > 0 {
            eprintln!(
                "({count} more problems in {file} follow from the string with no end, \
                 and are not shown)\n"
            );
        }
    }
    let Some(image) = compiled.image else {
        return ExitCode::FAILURE;
    };
    // With `-we`, a warning is as bad as an error.
    if warned && project.warnings_as_errors {
        return ExitCode::FAILURE;
    }
    // The program is run once before the image is written, unless told
    // not to, and the image is what that run leaves: preinitialization.
    // It is given the program's symbols and macros, and no arguments,
    // and goes by the name of the image it makes.
    //
    // Hexad's preinitialization writes the game's GameInfo.txt beside the
    // image: its IFID, name, byline, and the rest. The file is new or
    // changed when it has been written, and not when the program writes
    // none.
    let game_info = std::path::Path::new(&output).with_file_name(GAME_INFO);
    let game_info_before = modified(&game_info);
    let (image, image_unspecified) = if project.preinit {
        if project.verbose {
            eprintln!("	preinit -> {output}");
        }
        let name = output.clone();
        let symbols = (
            compiled.symbols.iter().map(global_symbol).collect(),
            compiled.macros.iter().map(runtime_macro).collect(),
        );
        match crate::preinit_image(&name, &image, &compiled.unspecified, &[], Some(symbols)) {
            Ok(rebuilt) => (rebuilt.bytes, rebuilt.unspecified),
            // No image is written: one would only run its failed
            // preinitialization again when the game starts.
            Err(message) => {
                eprintln!("error: preinitialization failed: {message}");
                heard.add(
                    "error",
                    "",
                    0,
                    &format!("preinitialization failed: {message}"),
                );
                return ExitCode::FAILURE;
            }
        }
    } else {
        (image, compiled.unspecified.clone())
    };
    // The resources go on the end, after preinitialization: the files
    // themselves, or in a build for debugging links to them.
    let mut image = image;
    if !project.resources.is_empty() {
        let link = if project.debug { " link" } else { "" };
        if project.verbose {
            eprintln!("	add_resource{link}s -> {output}");
        }
        let resources = crate::resources::list(&project.resources);
        let mut step = |message: &str| {
            if project.verbose {
                eprintln!("	{message}");
            }
        };
        if let Err(message) =
            crate::resources::bundle(&mut image, &output, &resources, project.debug, &mut step)
        {
            eprintln!("{message}");
            heard.add("error", "", 0, &message);
            return ExitCode::FAILURE;
        }
    }
    // GameInfo.txt, if the game has just written one, goes in the image
    // too, as a resource of that name, for whatever reads a game's file
    // to say what the game is: a catalog, or the browser's player, which
    // keeps a game's saved games by its IFID. It is the file itself, even
    // in a build for debugging, and is not added again if the manifest's
    // resources have it.
    let written =
        project.preinit && game_info.is_file() && modified(&game_info) != game_info_before;
    let listed = crate::resources::list(&project.resources)
        .iter()
        .any(|resource| resource.name.eq_ignore_ascii_case(GAME_INFO));
    if written && !listed {
        let resource = hexicon_compiler::Resource {
            file: game_info.to_string_lossy().into_owned(),
            name: GAME_INFO.to_string(),
        };
        if project.verbose {
            eprintln!("	add_resources -> {output}");
        }
        let mut step = |message: &str| {
            if project.verbose {
                eprintln!("	{message}");
            }
        };
        if let Err(message) =
            crate::resources::bundle(&mut image, &output, &[resource], false, &mut step)
        {
            eprintln!("{message}");
            heard.add("error", "", 0, &message);
            return ExitCode::FAILURE;
        }
    }
    if let Err(error) = std::fs::write(&output, image) {
        eprintln!("hexicon: {output}: {error}");
        heard.add("error", &output, 0, &error.to_string());
        return ExitCode::FAILURE;
    }
    // A build from a manifest says what it made.
    if project.manifest && image_path.is_none() {
        println!("Built {output}.");
    }
    if let Some(path) = unspecified {
        let list: String = image_unspecified
            .iter()
            .map(|(offset, len)| format!("{offset} {len}\n"))
            .collect();
        if let Err(error) = std::fs::write(path, list) {
            eprintln!("hexicon: {path}: {error}");
            return ExitCode::FAILURE;
        }
    }
    ExitCode::SUCCESS
}

/// A global symbol as the VM takes it.
fn global_symbol(symbol: &hexicon_compiler::RuntimeSymbol) -> hexicon_image::GlobalSymbol {
    use hexicon_compiler::RuntimeValue;
    use hexicon_image::GlobalSymbolKind;
    let kind = match symbol.value {
        RuntimeValue::Function(code_offset) => GlobalSymbolKind::Function {
            code_offset,
            argc: 0,
            varargs: false,
            has_return: true,
            optional_argc: 0,
        },
        RuntimeValue::Object(id) => GlobalSymbolKind::Object { id, modifier: 0 },
        RuntimeValue::Property(id) => GlobalSymbolKind::Property {
            id,
            dictionary: false,
        },
        RuntimeValue::Enum(id) => GlobalSymbolKind::Enumerator { id, token: false },
        RuntimeValue::BuiltIn { set, index } => GlobalSymbolKind::BuiltinFunction {
            index,
            set,
            has_return: true,
            min_argc: 0,
            max_argc: 0,
            varargs: false,
        },
        RuntimeValue::Class(class_object) => GlobalSymbolKind::BuiltinClass {
            metaclass_index: 0,
            class_object,
        },
    };
    hexicon_image::GlobalSymbol {
        name: String::from_utf8_lossy(&symbol.name).into_owned(),
        kind,
    }
}

/// A macro as the VM takes it.
fn runtime_macro(mac: &hexicon_compiler::pp::LinkMacro) -> hexicon_image::Macro {
    let text = |bytes: &[u8]| String::from_utf8_lossy(bytes).into_owned();
    hexicon_image::Macro {
        name: text(&mac.name),
        function_like: mac.has_args,
        varargs: mac.has_varargs,
        parameters: mac.params.iter().map(|param| text(param)).collect(),
        expansion: text(&mac.expansion),
    }
}
