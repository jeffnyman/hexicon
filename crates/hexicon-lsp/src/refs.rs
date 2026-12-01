//! Where a name is used (`textDocument/references`), and giving it a new
//! name everywhere (`textDocument/prepareRename`, `textDocument/rename`).
//!
//! The uses are those the compiler kept as it read the game's own sources
//! ([`Documented::uses`]): every place a name is written in code that is
//! not a local's or a parameter's, its definitions' too, each with where on
//! its line it is. A property is one name wherever it is written, as it is
//! to the compiler. A macro's uses are gone by the time the compiler reads
//! the code they become, so they are found in the text of the game's files,
//! in code; and so are the names in the preprocessor's lines (`#define`,
//! `#ifdef`), which the compiler does not read as code.
//!
//! Only what the game defines is renamed, in its own Hexicon sources: not a
//! library's class, object, function, or property (a property any library
//! defines, the game's definitions of it override), nor an object an
//! English sentence makes, whose name comes from the English.

use std::collections::HashSet;

use hexicon_compiler::{DocPlace, Documented};

use crate::defs::{Found, KEYWORDS, Place, context, resolve};
use crate::uri::key;

/// A place a name is written: its file, its line (from 1), and the bytes
/// of the line it is.
#[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub(crate) struct Spot {
    pub(crate) file: String,
    pub(crate) line: u32,
    pub(crate) columns: (u32, u32),
}

/// The name at a place, and what it is.
struct Target<'a> {
    name: String,
    found: Vec<Found<'a>>,
}

/// The name at a line (from 0) and column (UTF-16 units) of `text`, the
/// file as the editor has it, if it is one.
fn target<'a>(
    documented: &'a Documented,
    path: &str,
    text: &str,
    (line, character): (u32, u32),
) -> Option<Target<'a>> {
    let context = context(path, text, line, character)?;
    let name = context.word().to_owned();
    if name.is_empty()
        || KEYWORDS.contains(&name.as_str())
        || name.starts_with(|c: char| c.is_ascii_digit())
    {
        return None;
    }
    let found = resolve(documented, path, &context);
    let used = documented.uses.iter().any(|u| u.name == name);
    (!found.is_empty() || used).then_some(Target { name, found })
}

/// Where the name at a place is used in the game's own sources; with
/// `declaration`, where it is defined in a library too. `text_of` gives
/// a file's text as the editor has it.
pub(crate) fn references(
    documented: &Documented,
    path: &str,
    text: &str,
    at: (u32, u32),
    declaration: bool,
    text_of: &dyn Fn(&str) -> String,
) -> Option<(Vec<Spot>, Vec<Place>)> {
    let target = target(documented, path, text, at)?;
    let spots = spots(documented, &target, text_of);
    // A definition elsewhere than the game's sources, which are among the
    // spots already, is said as a place.
    let mut elsewhere: Vec<Place> = Vec::new();
    if declaration {
        for found in &target.found {
            let place = found.place(&target.name);
            let ours = spots.iter().any(|s| key(&s.file) == key(&place.file));
            if !ours && !elsewhere.contains(&place) {
                elsewhere.push(place);
            }
        }
    }
    Some((spots, elsewhere))
}

/// Every place the target's name is written in the game's own sources.
fn spots(
    documented: &Documented,
    target: &Target<'_>,
    text_of: &dyn Fn(&str) -> String,
) -> Vec<Spot> {
    let mut spots: Vec<Spot> = documented
        .uses
        .iter()
        .filter(|u| u.name == target.name)
        .map(|u| Spot {
            file: u.place.file.clone(),
            line: u.place.line,
            columns: u.columns,
        })
        .collect();
    let is_macro = target.found.iter().any(|f| matches!(f, Found::Macro(_)));
    for file in own_files(documented) {
        let text = text_of(&file);
        spots.extend(in_text(&file, &text, &target.name, is_macro));
    }
    let mut seen = HashSet::new();
    spots.retain(|s| seen.insert(s.clone()));
    spots.sort();
    spots
}

/// The game's own Hexicon sources: what it reads that no library does,
/// nor is English, nor built in.
fn own_files(documented: &Documented) -> Vec<String> {
    documented
        .files
        .iter()
        .filter(|f| {
            !f.from_library
                && !f.name.starts_with(hexicon_compiler::builtin::ROOT)
                && !hexicon_compiler::english::is_english(&f.name)
        })
        .map(|f| f.name.clone())
        .collect()
}

/// The places in a file's text a name is written as a whole word: in its
/// preprocessor's lines (`#define`, `#ifdef`), and, for a macro, in all
/// its code too.
fn in_text(file: &str, text: &str, name: &str, everywhere: bool) -> Vec<Spot> {
    let is_word = |c: char| c.is_alphanumeric() || c == '_';
    let mut spots = Vec::new();
    let mut before = 0;
    for (index, line) in text.split('\n').enumerate() {
        let directive = line.trim_start().starts_with('#');
        if directive || everywhere {
            for (at, _) in line.match_indices(name) {
                let whole = !line[..at].chars().next_back().is_some_and(is_word)
                    && !line[at + name.len()..].chars().next().is_some_and(is_word);
                // In code: a directive's line is, but for a comment on it.
                let in_code = if directive {
                    !line[..at].contains("//") && !line[..at].contains("/*")
                } else {
                    crate::defs::in_code(&text[..before + at])
                };
                if whole && in_code {
                    spots.push(Spot {
                        file: file.to_owned(),
                        line: u32::try_from(index + 1).unwrap_or(u32::MAX),
                        columns: (
                            u32::try_from(at).unwrap_or(u32::MAX),
                            u32::try_from(at + name.len()).unwrap_or(u32::MAX),
                        ),
                    });
                }
            }
        }
        before += line.len() + 1;
    }
    spots
}

/// Whether the name at a place can be renamed: the name, or why not.
pub(crate) fn renamable(
    documented: &Documented,
    path: &str,
    text: &str,
    at: (u32, u32),
) -> Result<String, String> {
    let Some(target) = target(documented, path, text, at) else {
        return Err("there is no name here that can be renamed".to_owned());
    };
    let name = &target.name;
    let library = |place: &DocPlace| {
        place.file.starts_with(hexicon_compiler::builtin::ROOT)
            || documented
                .files
                .iter()
                .any(|f| f.from_library && f.name == place.file)
    };
    let english = |place: &DocPlace| hexicon_compiler::english::is_english(&place.file);
    let property = target.found.iter().all(|f| matches!(f, Found::Member(..)));
    if property {
        // A property is one name everywhere: it is the game's to rename
        // only if no library defines it.
        let theirs = documented
            .objects
            .iter()
            .chain(&documented.anonymous)
            .filter(|o| o.from_library)
            .any(|o| o.members.iter().any(|m| m.name == *name));
        if theirs {
            return Err(format!(
                "\"{name}\" is a property a library defines: renamed, the game's \
                 definitions of it would override nothing"
            ));
        }
        return Ok(name.clone());
    }
    for found in &target.found {
        let place = found.place(name);
        let place = DocPlace {
            file: place.file,
            line: place.line,
        };
        if library(&place) {
            return Err(format!(
                "\"{name}\" is a library's, defined in {}, not the game's",
                shown(&place.file)
            ));
        }
        if english(&place) {
            return Err(format!(
                "\"{name}\" is made by an English sentence, which its name comes from: \
                 rename it there"
            ));
        }
    }
    Ok(name.clone())
}

/// What renaming the name at a place to `new_name` changes, each place by
/// its file, line (from 1), and bytes; or why it cannot be done. `text_of`
/// gives a file's text as the editor has it, which each place must still
/// have the name in.
pub(crate) fn rename(
    documented: &Documented,
    path: &str,
    text: &str,
    at: (u32, u32),
    new_name: &str,
    text_of: &dyn Fn(&str) -> String,
) -> Result<Vec<Spot>, String> {
    let name = renamable(documented, path, text, at)?;
    let is_word = |c: char| c.is_ascii_alphanumeric() || c == '_';
    if new_name.is_empty()
        || new_name.starts_with(|c: char| c.is_ascii_digit())
        || !new_name.chars().all(is_word)
    {
        return Err(format!(
            "\"{new_name}\" is not a name: a name is letters, digits, and '_', and does \
             not start with a digit"
        ));
    }
    if KEYWORDS.contains(&new_name) {
        return Err(format!("\"{new_name}\" is a word of the language"));
    }
    let taken = documented.objects.iter().any(|o| o.name == new_name)
        || documented.functions.iter().any(|f| f.name == new_name)
        || documented.macros.iter().any(|m| m.name == new_name)
        || documented
            .enums
            .iter()
            .any(|e| e.names.iter().any(|n| n == new_name))
        || documented
            .objects
            .iter()
            .chain(&documented.anonymous)
            .any(|o| o.members.iter().any(|m| m.name == new_name));
    if taken {
        return Err(format!("\"{new_name}\" is already a name in the program"));
    }
    let Some(target) = target(documented, path, text, at) else {
        return Err("there is no name here that can be renamed".to_owned());
    };
    let spots = spots(documented, &target, text_of);
    // Each place must still have the name, as the editor has the file.
    for spot in &spots {
        let text = text_of(&spot.file);
        let line = text.split('\n').nth(spot.line as usize - 1).unwrap_or("");
        let (from, to) = (spot.columns.0 as usize, spot.columns.1 as usize);
        if line.get(from..to) != Some(name.as_str()) {
            return Err(format!(
                "{} has changed since the game was last read: try again in a moment",
                shown(&spot.file)
            ));
        }
    }
    Ok(spots)
}

/// A file as a message names it: a built-in one as its library names it
/// (`hexad/thing.hxn`), and any other by its name, without its folders.
fn shown(file: &str) -> &str {
    match file.strip_prefix(&format!("{}/", hexicon_compiler::builtin::ROOT)) {
        Some(rest) => rest,
        None => file.rsplit(['/', '\\']).next().unwrap_or(file),
    }
}
