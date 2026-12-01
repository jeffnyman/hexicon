//! Where a name is defined (`textDocument/definition`), and the names a
//! workspace's games define (`workspace/symbol`), from what [`document`]
//! reads.
//!
//! The compiler keeps no columns, and not where each name is used, so the
//! name under the cursor is found in the text, as a word: in code, not in
//! a string (but in a string's `<< >>`) or a comment. What it names is
//! found as the compiler would, as far as the text shows: a class, object,
//! function, macro, or value of an enumeration of its name; failing those,
//! a property, of the object the text before its `.` names, or of the
//! object it is written in, or of any object. A property on its own line
//! of definition is taken to the definition it overrides.
//!
//! [`document`]: hexicon_compiler::document

use std::collections::{HashMap, HashSet};

use hexicon_compiler::{
    DocEnum, DocFunction, DocMacro, DocMember, DocObject, DocPlace, Documented,
};
use lsp_types::SymbolKind;

use crate::uri::key;

/// A place a name is defined: its file, its line (from 1), and the name
/// as it is written there.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct Place {
    pub(crate) file: String,
    pub(crate) line: u32,
    pub(crate) name: String,
}

impl Place {
    fn at(place: &DocPlace, name: &str) -> Place {
        Place {
            file: place.file.clone(),
            line: place.line,
            name: name.to_owned(),
        }
    }
}

/// The words of the language that name nothing a program defines.
pub(crate) const KEYWORDS: &[&str] = &[
    "argcount",
    "break",
    "case",
    "catch",
    "class",
    "continue",
    "default",
    "definingobj",
    "delegated",
    "dictionary",
    "do",
    "else",
    "enum",
    "export",
    "extern",
    "finally",
    "for",
    "foreach",
    "function",
    "goto",
    "grammar",
    "if",
    "import",
    "in",
    "inherited",
    "intrinsic",
    "is",
    "local",
    "method",
    "modify",
    "new",
    "nil",
    "object",
    "operator",
    "property",
    "propertyset",
    "replace",
    "return",
    "self",
    "static",
    "switch",
    "targetobj",
    "targetprop",
    "template",
    "throw",
    "token",
    "transient",
    "true",
    "try",
    "while",
];

/// The most places given for a name that could be any of many.
const MOST: usize = 100;

/// What a name is.
#[derive(Debug, Clone, Copy)]
pub(crate) enum Found<'a> {
    /// A class or an object.
    Object(&'a DocObject),
    /// A property or method, and the class or object it is of.
    Member(&'a DocObject, &'a DocMember),
    Function(&'a DocFunction),
    Macro(&'a DocMacro),
    /// A value of an enumeration.
    Value(&'a DocEnum),
}

impl Found<'_> {
    /// Where it is defined, as a name.
    pub(crate) fn place(&self, name: &str) -> Place {
        let place = match self {
            Found::Object(object) => &object.place,
            Found::Member(_, member) => &member.place,
            Found::Function(function) => &function.place,
            Found::Macro(mac) => &mac.place,
            Found::Value(values) => &values.place,
        };
        Place::at(place, name)
    }
}

/// Where the cursor is in a file, as what it is written in.
pub(crate) struct Context<'t> {
    /// Its line, without its end.
    pub(crate) line_text: &'t str,
    /// Where the word it is in, or just after, starts and ends, in bytes
    /// of the line; the same if it is in none.
    pub(crate) start: usize,
    pub(crate) end: usize,
    /// The bytes of the line before it.
    pub(crate) at: usize,
    /// Its line, from 1.
    pub(crate) line: u32,
    /// The name a `.` before the word follows: `lamp` of `lamp.isLit`.
    pub(crate) receiver: Option<&'t str>,
}

impl<'t> Context<'t> {
    /// The word, whole.
    pub(crate) fn word(&self) -> &'t str {
        &self.line_text[self.start..self.end]
    }
}

/// Where the cursor is, at a line (from 0) and column (UTF-16 units) of
/// `text`, the file as the editor has it; none if it is not in code
/// (but in a string, or a comment), or not in the file.
pub(crate) fn context<'t>(
    path: &str,
    text: &'t str,
    line: u32,
    character: u32,
) -> Option<Context<'t>> {
    let line_text = text.split('\n').nth(line as usize)?;
    let line_text = line_text.strip_suffix('\r').unwrap_or(line_text);
    let at = byte_of(line_text, character);
    let english = key(path).ends_with(".hxe");
    if !english {
        let line_start: usize = text
            .split('\n')
            .take(line as usize)
            .map(|l| l.len() + 1)
            .sum();
        if !in_code(&text[..(line_start + at).min(text.len())]) {
            return None;
        }
    }
    let (start, end) = match word_at(line_text, at) {
        Some((start, word)) => (start, start + word.len()),
        None => (at, at),
    };
    Some(Context {
        line_text,
        start,
        end,
        at,
        line: line + 1,
        receiver: receiver_of(&line_text[..start]),
    })
}

/// The classes and named objects, by name.
pub(crate) fn objects_of(documented: &Documented) -> HashMap<&str, &DocObject> {
    documented
        .objects
        .iter()
        .map(|o| (o.name.as_str(), o))
        .collect()
}

/// What the name at a place is, as far as the text shows: none, one, or
/// (for a property of what cannot be known) any of many.
pub(crate) fn resolve<'a>(
    documented: &'a Documented,
    path: &str,
    context: &Context<'_>,
) -> Vec<Found<'a>> {
    let word = context.word();
    if word.is_empty() || KEYWORDS.contains(&word) || word.starts_with(|c: char| c.is_ascii_digit())
    {
        return Vec::new();
    }
    let objects = objects_of(documented);

    // `obj.prop`: what `obj` is, if the text says.
    if let Some(receiver) = context.receiver {
        let of = if receiver == "self" {
            enclosing(documented, path, context.line)
        } else {
            objects.get(receiver).copied()
        };
        if let Some(object) = of
            && let Some(found) = member_in(&objects, object, word, false)
        {
            return vec![found];
        }
        return members_named(documented, word);
    }

    // A name of its own.
    if let Some(object) = objects.get(word) {
        return vec![Found::Object(object)];
    }
    let found: Vec<Found<'a>> = documented
        .functions
        .iter()
        .filter(|f| f.name == word)
        .map(Found::Function)
        .chain(
            documented
                .macros
                .iter()
                .filter(|m| m.name == word)
                .map(Found::Macro),
        )
        .chain(
            documented
                .enums
                .iter()
                .filter(|e| e.names.iter().any(|n| n == word))
                .map(Found::Value),
        )
        .collect();
    if !found.is_empty() {
        return found;
    }

    // A property of the object it is written in: the one it overrides,
    // on its own line of definition.
    if let Some(object) = enclosing(documented, path, context.line) {
        let own_line = object.members.iter().any(|m| {
            m.name == word && key(&m.place.file) == key(path) && m.place.line == context.line
        });
        if let Some(found) = member_in(&objects, object, word, own_line) {
            return vec![found];
        }
        if own_line {
            return Vec::new();
        }
    }
    members_named(documented, word)
}

/// Where the name at a position of a file is defined: the line, from 0,
/// and the column, in UTF-16 units, of `text`, the file as the editor has
/// it.
pub(crate) fn definitions(
    documented: &Documented,
    path: &str,
    text: &str,
    line: u32,
    character: u32,
) -> Vec<Place> {
    let Some(context) = context(path, text, line, character) else {
        return Vec::new();
    };
    let mut places: Vec<Place> = Vec::new();
    for found in resolve(documented, path, &context) {
        let place = found.place(context.word());
        if !places.contains(&place) {
            places.push(place);
        }
    }
    places
}

/// The byte of a line at a column in UTF-16 units.
fn byte_of(line: &str, character: u32) -> usize {
    let mut units = 0;
    for (at, c) in line.char_indices() {
        if units >= character as usize {
            return at;
        }
        units += c.len_utf16();
    }
    line.len()
}

/// Whether text that comes before a place leaves it in code: not in a
/// string (unless in its `<< >>`), and not in a comment.
pub(crate) fn in_code(before: &str) -> bool {
    #[derive(Clone, Copy, PartialEq)]
    enum In {
        Code,
        LineComment,
        BlockComment,
        /// A string, by its quote, and whether it is tripled.
        Str(u8, bool),
    }
    let bytes = before.as_bytes();
    let mut state = In::Code;
    // The strings a `<<` is in, outermost first.
    let mut embedded: Vec<In> = Vec::new();
    let mut i = 0;
    while i < bytes.len() {
        let c = bytes[i];
        let next = bytes.get(i + 1).copied();
        match state {
            In::Code => match c {
                b'/' if next == Some(b'/') => {
                    state = In::LineComment;
                    i += 1;
                }
                b'/' if next == Some(b'*') => {
                    state = In::BlockComment;
                    i += 1;
                }
                b'"' | b'\'' => {
                    let tripled = bytes.get(i + 1..i + 3) == Some(&[c, c][..]);
                    state = In::Str(c, tripled);
                    if tripled {
                        i += 2;
                    }
                }
                b'>' if next == Some(b'>') && !embedded.is_empty() => {
                    state = embedded.pop().unwrap_or(In::Code);
                    i += 1;
                }
                _ => {}
            },
            In::LineComment => {
                if c == b'\n' {
                    state = In::Code;
                }
            }
            In::BlockComment => {
                if c == b'*' && next == Some(b'/') {
                    state = In::Code;
                    i += 1;
                }
            }
            In::Str(quote, tripled) => {
                if c == b'\\' {
                    i += 1;
                } else if c == b'<' && next == Some(b'<') {
                    embedded.push(state);
                    state = In::Code;
                    i += 1;
                } else if c == quote {
                    if !tripled {
                        state = In::Code;
                    } else if bytes.get(i + 1..i + 3) == Some(&[quote, quote][..]) {
                        state = In::Code;
                        i += 2;
                    }
                }
            }
        }
        i += 1;
    }
    state == In::Code
}

fn is_word(c: char) -> bool {
    c.is_alphanumeric() || c == '_'
}

/// The word a byte of a line is in, or just after, and where it starts.
fn word_at(line: &str, at: usize) -> Option<(usize, &str)> {
    let start = line[..at]
        .char_indices()
        .rev()
        .take_while(|(_, c)| is_word(*c))
        .last()
        .map_or(at, |(i, _)| i);
    let end = line[at..]
        .char_indices()
        .find(|(_, c)| !is_word(*c))
        .map_or(line.len(), |(i, _)| at + i);
    (start < end).then(|| (start, &line[start..end]))
}

/// The name a `.` before a word follows, if it does: `lamp` of `lamp.`.
fn receiver_of(before: &str) -> Option<&str> {
    let before = before.trim_end().strip_suffix('.')?.trim_end();
    let start = before
        .char_indices()
        .rev()
        .take_while(|(_, c)| is_word(*c))
        .last()
        .map(|(i, _)| i)?;
    Some(&before[start..])
}

/// The object a line of a file is written in: the last whose definition,
/// or `modify`, starts at or above it, with nothing else defined between.
pub(crate) fn enclosing<'a>(
    documented: &'a Documented,
    path: &str,
    line: u32,
) -> Option<&'a DocObject> {
    let file = key(path);
    let here = |place: &DocPlace| key(&place.file) == file && place.line <= line;
    let object = documented
        .objects
        .iter()
        .chain(&documented.anonymous)
        .flat_map(|o| {
            std::iter::once(&o.place)
                .chain(&o.modified_in)
                .filter(|p| here(p))
                .map(move |p| (p.line, o))
        })
        .max_by_key(|(start, _)| *start)?;
    let others = documented
        .functions
        .iter()
        .map(|f| &f.place)
        .chain(documented.verbs.iter().map(|v| &v.place))
        .chain(documented.templates.iter().map(|t| &t.place))
        .chain(documented.enums.iter().map(|e| &e.place));
    let interrupted = others.filter(|p| here(p)).any(|p| p.line > object.0);
    (!interrupted).then_some(object.1)
}

/// Where an object, or what it is built on, defines a property: the
/// object first, then its classes, each before what it is built on. With
/// `skip_own`, the object's own is passed by, for the one it overrides.
fn member_in<'a>(
    objects: &HashMap<&str, &'a DocObject>,
    object: &'a DocObject,
    name: &str,
    skip_own: bool,
) -> Option<Found<'a>> {
    chain_of(objects, object).into_iter().find_map(|next| {
        let skipped = skip_own && std::ptr::eq(next, object);
        let member = next.members.iter().find(|m| m.name == name);
        member.filter(|_| !skipped).map(|m| Found::Member(next, m))
    })
}

/// An object, and what it is built on, in the order a property is looked
/// for in them: each before its classes, the first class first.
pub(crate) fn chain_of<'a>(
    objects: &HashMap<&str, &'a DocObject>,
    object: &'a DocObject,
) -> Vec<&'a DocObject> {
    let mut chain = Vec::new();
    let mut seen: HashSet<&str> = HashSet::new();
    let mut stack: Vec<&DocObject> = vec![object];
    while let Some(next) = stack.pop() {
        if !next.name.is_empty() && !seen.insert(next.name.as_str()) {
            continue;
        }
        chain.push(next);
        for class in next.superclasses.iter().rev() {
            if let Some(class) = objects.get(class.as_str()) {
                stack.push(class);
            }
        }
    }
    chain
}

/// Every definition of a property of a name: the classes' first.
fn members_named<'a>(documented: &'a Documented, name: &str) -> Vec<Found<'a>> {
    let mut found: Vec<(bool, Found<'a>)> = documented
        .objects
        .iter()
        .chain(&documented.anonymous)
        .flat_map(|o| {
            o.members
                .iter()
                .filter(|m| m.name == name)
                .map(move |m| (!o.is_class, Found::Member(o, m)))
        })
        .collect();
    found.sort_by_key(|(not_class, _)| *not_class);
    found.truncate(MOST);
    found.into_iter().map(|(_, found)| found).collect()
}

/// A name a workspace's games define, for `workspace/symbol`.
#[derive(Debug, Clone)]
pub(crate) struct Symbol {
    pub(crate) name: String,
    pub(crate) kind: SymbolKind,
    /// What it is in: a property's object.
    pub(crate) container: Option<String>,
    pub(crate) place: Place,
    /// It is the game's own, not a library's.
    pub(crate) own: bool,
}

/// The most symbols given for a search.
const MOST_SYMBOLS: usize = 300;

/// The names the games define that a search matches: those with its
/// letters in order, case aside; exact ones first, then those that start
/// so, then the games' own before the libraries'. With no search, the
/// games' own classes, objects, and functions.
pub(crate) fn workspace_symbols(games: &[&Documented], query: &str) -> Vec<Symbol> {
    let query = query.to_lowercase();
    let mut seen: HashSet<(String, u32, String)> = HashSet::new();
    let mut found: Vec<(u8, Symbol)> = Vec::new();
    let mut add = |symbol: Symbol, found: &mut Vec<(u8, Symbol)>| {
        if query.is_empty() && (!symbol.own || symbol.container.is_some()) {
            return;
        }
        let Some(rank) = rank(&symbol.name, &query) else {
            return;
        };
        let id = (
            key(&symbol.place.file),
            symbol.place.line,
            symbol.name.clone(),
        );
        if seen.insert(id) {
            found.push((rank, symbol));
        }
    };
    for documented in games {
        for object in &documented.objects {
            let kind = if object.is_class {
                SymbolKind::CLASS
            } else {
                SymbolKind::OBJECT
            };
            add(
                Symbol {
                    name: object.name.clone(),
                    kind,
                    container: None,
                    place: Place::at(&object.place, &object.name),
                    own: !object.from_library,
                },
                &mut found,
            );
            for member in &object.members {
                let kind = if member.is_method || !member.stages.is_empty() {
                    SymbolKind::METHOD
                } else {
                    SymbolKind::PROPERTY
                };
                add(
                    Symbol {
                        name: member.name.clone(),
                        kind,
                        container: Some(object.name.clone()),
                        place: Place::at(&member.place, &member.name),
                        own: !object.from_library,
                    },
                    &mut found,
                );
            }
        }
        let library = |place: &DocPlace| {
            documented
                .files
                .iter()
                .find(|f| f.name == place.file)
                .is_some_and(|f| f.from_library)
        };
        for function in &documented.functions {
            add(
                Symbol {
                    name: function.name.clone(),
                    kind: SymbolKind::FUNCTION,
                    container: None,
                    place: Place::at(&function.place, &function.name),
                    own: !function.from_library,
                },
                &mut found,
            );
        }
        for mac in &documented.macros {
            add(
                Symbol {
                    name: mac.name.clone(),
                    kind: SymbolKind::CONSTANT,
                    container: None,
                    place: Place::at(&mac.place, &mac.name),
                    own: !library(&mac.place),
                },
                &mut found,
            );
        }
        for verb in &documented.verbs {
            add(
                Symbol {
                    name: format!("verb {}", verb.action),
                    kind: SymbolKind::EVENT,
                    container: None,
                    place: Place::at(&verb.place, "verb"),
                    own: !library(&verb.place),
                },
                &mut found,
            );
        }
    }
    found.sort_by(|(a_rank, a), (b_rank, b)| {
        (a_rank, !a.own, a.name.len(), &a.name).cmp(&(b_rank, !b.own, b.name.len(), &b.name))
    });
    found.truncate(MOST_SYMBOLS);
    found.into_iter().map(|(_, symbol)| symbol).collect()
}

/// How well a name matches a search, best first: the same, starting with
/// it, having it in it, having its letters in order; or not at all.
pub(crate) fn rank(name: &str, query: &str) -> Option<u8> {
    let name = name.to_lowercase();
    if query.is_empty() {
        return Some(0);
    }
    if name == query {
        return Some(0);
    }
    if name.starts_with(query) {
        return Some(1);
    }
    if name.contains(query) {
        return Some(2);
    }
    let mut letters = name.chars();
    query.chars().all(|q| letters.any(|c| c == q)).then_some(3)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn code_is_told_from_strings_and_comments() {
        assert!(in_code("x = "));
        assert!(!in_code("x = 'a b"));
        assert!(in_code("x = 'a b' + "));
        assert!(!in_code(
            "desc = \"An old lamp, <<lamp.isLit ? 'lit' : 'dark'>> and "
        ));
        assert!(in_code("desc = \"An old lamp, <<lamp."));
        assert!(in_code("desc = \"An old lamp, <<lamp.isLit ? "));
        assert!(!in_code("desc = \"An old lamp, <<lamp.isLit ? 'li"));
        assert!(!in_code("// a comment about lamp"));
        assert!(in_code("// a comment\nlamp"));
        assert!(!in_code("/* lamp"));
        assert!(in_code("/* lamp */ "));
        assert!(!in_code("x = 'it\\'s "));
        assert!(!in_code("\"\"\"a \" b"));
        assert!(in_code("\"\"\"a \" b\"\"\" "));
        // A string over more than one line.
        assert!(!in_code("desc = \"The farm is empty,\n    the "));
    }

    #[test]
    fn a_word_and_what_it_follows_are_found() {
        assert_eq!(word_at("    lamp.isLit", 6), Some((4, "lamp")));
        assert_eq!(word_at("    lamp.isLit", 8), Some((4, "lamp")));
        assert_eq!(word_at("    lamp.isLit", 9), Some((9, "isLit")));
        assert_eq!(word_at("    ", 2), None);
        assert_eq!(receiver_of("    lamp."), Some("lamp"));
        assert_eq!(receiver_of("    lamp . "), Some("lamp"));
        assert_eq!(receiver_of("    lamp"), None);
        assert_eq!(byte_of("é lamp", 2), 3);
    }

    #[test]
    fn a_search_ranks_the_same_name_first() {
        assert_eq!(rank("lamp", "lamp"), Some(0));
        assert_eq!(rank("lampHolder", "lamp"), Some(1));
        assert_eq!(rank("brassLamp", "lamp"), Some(2));
        assert_eq!(rank("brassLamp", "bl"), Some(3));
        assert_eq!(rank("brassLamp", "lb"), None);
    }
}
