//! The tags in a game's text: `<.p>`, `<.parser>`, `<.reveal key>`, and
//! the rest, which a library's output filters read as the text is shown
//! and which nothing shows. A misspelled one is dropped with nothing said,
//! so the build looks at the strings of a game's own sources and warns of
//! a tag no library and no source defines.
//!
//! What is defined: the tags a library's manifest lists (`text-tags`, for
//! those its filters handle), every `StyleTag` or `HtmlStyleTag` a source
//! makes (`roomnameStyleTag: HtmlStyleTag 'roomname'`, or `tagName =
//! 'roomname'`), and those a source adds to a filter (`customTags =
//! 'foo|bar'`). Tags are compared without regard to case, as the filters
//! compare them.

use std::collections::HashSet;

use crate::pp::{Diagnostic, Severity};

/// A tag found in a string: its name, in lower case, and its line.
#[derive(Debug, PartialEq, Eq)]
pub(crate) struct TagUse {
    pub(crate) name: String,
    pub(crate) line: u32,
}

/// The tags written in a source's strings, outside its comments. The
/// strings inside a string's `<<...>>` are strings too.
pub(crate) fn tags_in_strings(text: &str) -> Vec<TagUse> {
    let bytes = text.as_bytes();
    let mut found = Vec::new();
    let mut line = 1u32;
    let mut i = 0;
    while i < bytes.len() {
        match bytes[i] {
            b'\n' => {
                line += 1;
                i += 1;
            }
            b'/' if bytes.get(i + 1) == Some(&b'/') => {
                while i < bytes.len() && bytes[i] != b'\n' {
                    i += 1;
                }
            }
            b'/' if bytes.get(i + 1) == Some(&b'*') => {
                i += 2;
                while i < bytes.len() && !(bytes[i] == b'*' && bytes.get(i + 1) == Some(&b'/')) {
                    if bytes[i] == b'\n' {
                        line += 1;
                    }
                    i += 1;
                }
                i += 2;
            }
            quote @ (b'"' | b'\'') => {
                i = string(bytes, i, quote, &mut line, &mut found);
            }
            _ => i += 1,
        }
    }
    found
}

/// Read the string that starts at `start` with `quote`, noting its tags;
/// where it ends.
fn string(bytes: &[u8], start: usize, quote: u8, line: &mut u32, found: &mut Vec<TagUse>) -> usize {
    let triple = bytes.get(start + 1) == Some(&quote) && bytes.get(start + 2) == Some(&quote);
    let mut i = start + if triple { 3 } else { 1 };
    while i < bytes.len() {
        let c = bytes[i];
        if c == b'\\' {
            if bytes.get(i + 1) == Some(&b'\n') {
                *line += 1;
            }
            i += 2;
            continue;
        }
        if c == b'\n' {
            *line += 1;
        }
        if c == quote {
            if !triple {
                return i + 1;
            }
            if bytes.get(i + 1) == Some(&quote) && bytes.get(i + 2) == Some(&quote) {
                return i + 3;
            }
        }
        // An expression in the string, which can have strings of its own.
        if c == b'<' && bytes.get(i + 1) == Some(&b'<') {
            i += 2;
            while i < bytes.len() && !(bytes[i] == b'>' && bytes.get(i + 1) == Some(&b'>')) {
                match bytes[i] {
                    b'\n' => {
                        *line += 1;
                        i += 1;
                    }
                    q @ (b'"' | b'\'') => i = string(bytes, i, q, line, found),
                    _ => i += 1,
                }
            }
            i += 2;
            continue;
        }
        if c == b'<' && bytes.get(i + 1) == Some(&b'.') {
            let mut j = i + 2;
            if bytes.get(j) == Some(&b'/') {
                j += 1;
            }
            let name_start = j;
            while j < bytes.len() && bytes[j].is_ascii_alphanumeric() {
                j += 1;
            }
            if j > name_start && bytes[name_start].is_ascii_alphabetic() {
                found.push(TagUse {
                    name: String::from_utf8_lossy(&bytes[name_start..j]).to_ascii_lowercase(),
                    line: *line,
                });
            }
            i = j;
            continue;
        }
        i += 1;
    }
    i
}

/// The tags a source defines: its style tags, by their templates or their
/// `tagName`, and what it adds with `customTags`.
pub(crate) fn tags_defined(text: &str) -> Vec<String> {
    let mut out = Vec::new();
    let quoted_after = |rest: &str| -> Option<String> {
        let rest = rest.trim_start();
        let rest = rest.strip_prefix('\'')?;
        let end = rest.find('\'')?;
        Some(rest[..end].to_owned())
    };
    for line in text.lines() {
        let mut rest = line;
        while let Some(at) = rest.find("StyleTag") {
            let after = &rest[at + "StyleTag".len()..];
            if let Some(name) = quoted_after(after) {
                out.push(name.to_ascii_lowercase());
            }
            rest = after;
        }
        for key in ["tagName", "customTags"] {
            if let Some(at) = line.find(key) {
                let after = line[at + key.len()..].trim_start();
                if let Some(after) = after.strip_prefix('=')
                    && let Some(value) = quoted_after(after)
                {
                    out.extend(value.split('|').map(|n| n.trim().to_ascii_lowercase()));
                }
            }
        }
    }
    out
}

/// Whether two tag names are one slip apart: a letter added, dropped,
/// changed, or two swapped.
fn slip(a: &str, b: &str) -> bool {
    crate::names::is_slip(a.as_bytes(), b.as_bytes())
}

/// The warnings for a game's source: each tag in its strings that is not
/// one of `known`.
pub(crate) fn check(file: &str, text: &str, known: &HashSet<String>) -> Vec<Diagnostic> {
    let mut sorted: Vec<&String> = known.iter().collect();
    sorted.sort();
    let mut out: Vec<Diagnostic> = Vec::new();
    for tag in tags_in_strings(text) {
        if known.contains(&tag.name) {
            continue;
        }
        let note = match sorted.iter().find(|k| slip(&tag.name, k)) {
            Some(meant) => format!("did you mean \"<.{meant}>\"?"),
            None => "a tag is one the library defines, or a StyleTag a source makes".to_owned(),
        };
        let message = format!(
            "\"<.{}>\" is not a tag: nothing defines it, so it is dropped from the text",
            tag.name
        );
        if !out
            .iter()
            .any(|d| d.line == tag.line && d.message == message)
        {
            out.push(Diagnostic {
                file: file.to_owned(),
                line: tag.line,
                severity: Severity::Warning,
                message,
                note: Some(note),
                hexicon: true,
                ..Default::default()
            });
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_tags_in_strings_and_not_in_comments() {
        let text = "// <.notme>\n\
                    a = \"one<.p>two\";\n\
                    /* <.notme> */ b = 'x<./parser>';\n\
                    c = '<<x ? 'on<.inner>' : 'off'>> <.after>';\n";
        let names: Vec<(String, u32)> = tags_in_strings(text)
            .into_iter()
            .map(|t| (t.name, t.line))
            .collect();
        assert_eq!(
            names,
            [
                ("p".to_owned(), 2),
                ("parser".to_owned(), 3),
                ("inner".to_owned(), 4),
                ("after".to_owned(), 4),
            ]
        );
    }

    #[test]
    fn the_tags_a_source_defines() {
        let text = "roomnameStyleTag: HtmlStyleTag 'roomname';\n\
                    tipStyleTag: StyleTag 'Tip' '' '';\n\
                    myTag: StyleTag\n    tagName = 'mine'\n;\n\
                    modify conversationManager customTags = 'foo|bar';\n";
        assert_eq!(
            tags_defined(text),
            ["roomname", "tip", "mine", "foo", "bar"]
        );
    }

    #[test]
    fn hexad_writes_only_the_tags_it_defines() {
        // Hexad's own text, held to what a game's is: every tag in it is
        // one its manifest lists or one of its style tags.
        let manifest = crate::builtin::FILES
            .iter()
            .find(|(path, _)| *path == "hexad/hexicon.toml")
            .expect("Hexad's manifest");
        let library = crate::manifest::library(manifest.1).expect("a library");
        let sources: Vec<(&str, String)> = crate::builtin::FILES
            .iter()
            .filter(|(path, _)| {
                path.starts_with("hexad/") && (path.ends_with(".hxn") || path.ends_with(".h"))
            })
            .map(|(path, bytes)| (*path, String::from_utf8_lossy(bytes).into_owned()))
            .collect();
        let mut known: HashSet<String> = library.text_tags.iter().cloned().collect();
        for (_, text) in &sources {
            known.extend(tags_defined(text));
        }
        let mut problems = Vec::new();
        for (path, text) in &sources {
            for warning in check(path, text, &known) {
                problems.push(format!("{}:{}: {}", path, warning.line, warning.message));
            }
        }
        assert!(problems.is_empty(), "{problems:#?}");
    }

    #[test]
    fn a_misspelled_tag_is_said_with_what_was_meant() {
        let known: HashSet<String> = ["p", "reveal"].iter().map(|s| s.to_string()).collect();
        let warnings = check("start.hxn", "x = 'a<.reveel key> b<.P> c<.zzz>';\n", &known);
        let said: Vec<(&str, Option<&str>)> = warnings
            .iter()
            .map(|d| (d.message.as_str(), d.note.as_deref()))
            .collect();
        assert_eq!(
            said,
            [
                (
                    "\"<.reveel>\" is not a tag: nothing defines it, so it is dropped from the text",
                    Some("did you mean \"<.reveal>\"?")
                ),
                (
                    "\"<.zzz>\" is not a tag: nothing defines it, so it is dropped from the text",
                    Some("a tag is one the library defines, or a StyleTag a source makes")
                ),
            ]
        );
    }
}
