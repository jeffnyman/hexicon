//! A file's outline: what it defines, as the editor lists it, nested as
//! `+` places objects in each other, from what [`document`] reads.
//!
//! [`document`]: hexicon_compiler::document

use hexicon_compiler::{DocObject, DocPlace, Documented};
use lsp_types::{DocumentSymbol, Position, Range, SymbolKind};

use crate::games::utf16_len;
use crate::uri::key;

/// Something the outline lists, before it is nested.
struct Item {
    name: String,
    detail: Option<String>,
    kind: SymbolKind,
    /// Its line, counting from 1, and the last line it takes, before
    /// what is in it is counted.
    line: u32,
    end: u32,
    /// The name of the object it is, and of the one it is in, written
    /// with `+`.
    object: Option<String>,
    location: Option<String>,
    children: Vec<Item>,
}

/// The outline of a file, as `documented` has it, with its text as the
/// editor shows it. (`documented` has the Hexicon an English source
/// becomes, which its places are in the English of.)
pub(crate) fn outline(documented: &Documented, path: &str, text: &str) -> Vec<DocumentSymbol> {
    let file_key = key(path);
    if !documented.files.iter().any(|f| key(&f.name) == file_key) {
        return Vec::new();
    }
    let lines: Vec<String> = text.lines().map(str::to_owned).collect();
    let lines = &lines;
    let here = |place: &DocPlace| key(&place.file) == file_key;
    let mut items: Vec<Item> = Vec::new();
    let item = |name: String, detail: Option<String>, kind: SymbolKind, line: u32| Item {
        name,
        detail,
        kind,
        line,
        end: line,
        object: None,
        location: None,
        children: Vec::new(),
    };

    // The objects and classes, each where it is defined and where it is
    // modified, with the members it has there.
    let mut objects: Vec<(&DocObject, Item)> = Vec::new();
    for object in &documented.objects {
        let kind = if object.is_class {
            SymbolKind::CLASS
        } else {
            SymbolKind::OBJECT
        };
        if here(&object.place) {
            let detail = (!object.superclasses.is_empty()).then(|| object.superclasses.join(", "));
            let mut it = item(object.name.clone(), detail, kind, object.place.line);
            it.object = Some(object.name.clone());
            it.location = object.value("location").map(str::to_owned);
            objects.push((object, it));
        }
        for place in object.modified_in.iter().filter(|p| here(p)) {
            let it = item(
                object.name.clone(),
                Some("modify".to_owned()),
                kind,
                place.line,
            );
            objects.push((object, it));
        }
    }
    for object in documented.anonymous.iter().filter(|o| here(&o.place)) {
        let mut it = item(
            anonymous_name(object),
            None,
            SymbolKind::OBJECT,
            object.place.line,
        );
        it.location = object.value("location").map(str::to_owned);
        objects.push((object, it));
    }
    for function in documented.functions.iter().filter(|f| here(&f.place)) {
        let detail = Some(function.declaration.trim().to_owned());
        items.push(item(
            function.name.clone(),
            detail,
            SymbolKind::FUNCTION,
            function.place.line,
        ));
    }
    for verb in documented.verbs.iter().filter(|v| here(&v.place)) {
        items.push(item(
            format!("verb {}", verb.action),
            Some(verb.words.clone()),
            SymbolKind::EVENT,
            verb.place.line,
        ));
    }
    for mac in documented.macros.iter().filter(|m| here(&m.place)) {
        let detail = (!mac.params.is_empty()).then(|| mac.params.clone());
        items.push(item(
            mac.name.clone(),
            detail,
            SymbolKind::CONSTANT,
            mac.place.line,
        ));
    }
    for template in documented.templates.iter().filter(|t| here(&t.place)) {
        items.push(item(
            format!("{} template", template.class),
            Some(template.text.clone()),
            SymbolKind::STRUCT,
            template.place.line,
        ));
    }
    for declared in documented.enums.iter().filter(|e| here(&e.place)) {
        let name = if declared.is_token {
            "enum token"
        } else {
            "enum"
        };
        let mut it = item(name.to_owned(), None, SymbolKind::ENUM, declared.place.line);
        it.children = declared
            .names
            .iter()
            .map(|n| {
                item(
                    n.clone(),
                    None,
                    SymbolKind::ENUM_MEMBER,
                    declared.place.line,
                )
            })
            .collect();
        items.push(it);
    }

    // Each takes the lines from its own to the next's.
    let mut starts: Vec<u32> = items
        .iter()
        .map(|i| i.line)
        .chain(objects.iter().map(|(_, i)| i.line))
        .collect();
    starts.sort_unstable();
    starts.dedup();
    let end_of = |line: u32, starts: &[u32]| {
        let next = starts
            .iter()
            .find(|&&s| s > line)
            .copied()
            .unwrap_or(u32::try_from(lines.len()).unwrap_or(u32::MAX) + 1);
        last_written(lines, line, next)
    };
    for it in &mut items {
        it.end = end_of(it.line, &starts);
        for child in &mut it.children {
            child.end = it.end;
        }
    }
    for (object, it) in &mut objects {
        it.end = end_of(it.line, &starts);
        let mut members: Vec<Item> = object
            .members
            .iter()
            .filter(|m| here(&m.place) && m.place.line >= it.line && m.place.line <= it.end)
            // Those a template, a macro, or an English sentence gives
            // are not written by name, and are left out.
            .filter(|m| {
                let text = lines
                    .get(m.place.line as usize - 1)
                    .map_or("", String::as_str);
                m.name
                    .split(' ')
                    .all(|word| find_word(text, word).is_some())
            })
            .map(|m| {
                let (kind, detail) = if !m.stages.is_empty() {
                    (SymbolKind::METHOD, Some(m.stages.join(", ")))
                } else if m.is_method {
                    (SymbolKind::METHOD, None)
                } else {
                    (SymbolKind::PROPERTY, None)
                };
                item(m.name.clone(), detail, kind, m.place.line)
            })
            .collect();
        members.sort_by_key(|m| m.line);
        let member_starts: Vec<u32> = members.iter().map(|m| m.line).collect();
        for member in &mut members {
            let next = member_starts
                .iter()
                .find(|&&s| s > member.line)
                .copied()
                .unwrap_or(it.end + 1);
            member.end = last_written(lines, member.line, next).min(it.end);
        }
        it.children = members;
    }
    items.extend(objects.into_iter().map(|(_, it)| it));
    items.sort_by_key(|i| i.line);

    // An object written with `+` goes in the one above it that it is
    // in: the one it names, among those that the `+`s have open.
    let mut tops: Vec<Item> = Vec::new();
    // The path, by index, into `tops` and their children, of the objects
    // open: those that come before, each in the one before it.
    let mut open: Vec<usize> = Vec::new();
    for it in items {
        let found = it.location.as_ref().and_then(|location| {
            (0..open.len())
                .rev()
                .find(|&depth| item_at(&tops, &open[..=depth]).object.as_ref() == Some(location))
        });
        match found {
            Some(depth) => {
                open.truncate(depth + 1);
                let parent = item_at_mut(&mut tops, &open);
                parent.children.push(it);
                let index = parent.children.len() - 1;
                if parent.children[index].object.is_some() {
                    open.push(index);
                }
            }
            None => {
                open.clear();
                let is_object = it.object.is_some();
                tops.push(it);
                if is_object {
                    open.push(tops.len() - 1);
                }
            }
        }
    }
    tops.into_iter().map(|it| symbol(it, lines)).collect()
}

/// The item at a path of indexes into `tops` and their children.
fn item_at<'a>(tops: &'a [Item], path: &[usize]) -> &'a Item {
    let mut it = &tops[path[0]];
    for &index in &path[1..] {
        it = &it.children[index];
    }
    it
}

fn item_at_mut<'a>(tops: &'a mut [Item], path: &[usize]) -> &'a mut Item {
    let mut it = &mut tops[path[0]];
    for &index in &path[1..] {
        it = &mut it.children[index];
    }
    it
}

/// An object with no name, as the outline calls it: its class and what
/// it is first given in single quotes (`Choice 'Grab the root'`), which
/// names it; not in double quotes, which is what it prints.
pub(crate) fn anonymous_name(object: &DocObject) -> String {
    let class = object.superclasses.join(", ");
    let quoted = object
        .values
        .iter()
        .map(|(_, value)| value)
        .find(|value| value.starts_with('\''));
    match quoted {
        Some(value) if class.is_empty() => value.clone(),
        Some(value) => format!("{class} {value}"),
        None if class.is_empty() => "(object)".to_owned(),
        None => class,
    }
}

/// The last line from `line` that something is written on before
/// `next`: not blank, and not a comment, which goes with what is below
/// it.
fn last_written(lines: &[String], line: u32, next: u32) -> u32 {
    let mut end = next.saturating_sub(1).max(line);
    while end > line {
        let text = lines.get(end as usize - 1).map_or("", |l| l.trim());
        let comment = text.starts_with("//") || text.starts_with("/*") || text.starts_with('*');
        if !text.is_empty() && !comment {
            break;
        }
        end -= 1;
    }
    end
}

/// An item as the editor takes it, its range taking in its children's.
#[allow(deprecated)] // `DocumentSymbol::deprecated` has to be given.
fn symbol(it: Item, lines: &[String]) -> DocumentSymbol {
    let children: Vec<DocumentSymbol> = it.children.into_iter().map(|c| symbol(c, lines)).collect();
    let line_text = |n: u32| lines.get(n as usize - 1).map_or("", String::as_str);
    let mut end = Position::new(it.end - 1, utf16_len(line_text(it.end).trim_end()));
    let mut start = Position::new(it.line - 1, 0);
    for child in &children {
        if child.range.end > end {
            end = child.range.end;
        }
        if child.range.start < start {
            start = child.range.start;
        }
    }
    let selection = name_range(line_text(it.line), it.line - 1, &it.name);
    DocumentSymbol {
        name: it.name,
        detail: it.detail,
        kind: it.kind,
        tags: None,
        deprecated: None,
        range: Range::new(start, end.max(selection.end)),
        selection_range: selection,
        children: (!children.is_empty()).then_some(children),
    }
}

/// Where a name is on its line: its first word, as a whole word; or, if
/// it is not there, what is written on the line.
pub(crate) fn name_range(text: &str, line: u32, name: &str) -> Range {
    let word = first_word(name);
    match find_word(text, word) {
        Some(at) => Range::new(
            Position::new(line, utf16_len(&text[..at])),
            Position::new(line, utf16_len(&text[..at + word.len()])),
        ),
        None => {
            let indent = text.len() - text.trim_start().len();
            Range::new(
                Position::new(line, utf16_len(&text[..indent])),
                Position::new(line, utf16_len(text.trim_end())),
            )
        }
    }
}

/// A name's first word: `dobj` of `dobj Take`.
fn first_word(name: &str) -> &str {
    name.split(|c: char| !(c.is_alphanumeric() || c == '_'))
        .find(|w| !w.is_empty())
        .unwrap_or("")
}

/// Where a word is in a text as a whole word, if it is.
fn find_word(text: &str, word: &str) -> Option<usize> {
    if word.is_empty() {
        return None;
    }
    let is_word = |c: char| c.is_alphanumeric() || c == '_';
    text.match_indices(word)
        .find(|(at, _)| {
            !text[..*at].chars().next_back().is_some_and(is_word)
                && !text[at + word.len()..].chars().next().is_some_and(is_word)
        })
        .map(|(at, _)| at)
}
