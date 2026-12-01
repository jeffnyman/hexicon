//! What may be written where the cursor is (`textDocument/completion`):
//! after `obj.`, the properties and methods of `obj` and what it is built
//! on, when `obj` names an object or class (or is `self`); otherwise, the
//! names the game and its libraries define, the language's keywords, and,
//! in an object, first, the properties its classes have. Nothing in a
//! string or a comment, nor in an English source.
//!
//! An item's documentation is given when the editor asks for it
//! (`completionItem/resolve`), from what is kept in its `data`.

use std::collections::HashSet;

use hexicon_compiler::Documented;
use lsp_types::{CompletionItem, CompletionItemKind, Documentation, MarkupContent, MarkupKind};
use serde_json::{Value, json};

use crate::defs::{Found, KEYWORDS, chain_of, context, enclosing, objects_of, rank};
use crate::hover::describe;
use crate::uri::key;

/// The most items given at once; with more, the editor asks again as more
/// is typed.
const MOST: usize = 2000;

/// The items, and whether there are more than were given.
pub(crate) fn complete(
    documented: &Documented,
    path: &str,
    text: &str,
    (line, character): (u32, u32),
) -> (Vec<CompletionItem>, bool) {
    if key(path).ends_with(".hxe") {
        return (Vec::new(), false);
    }
    let Some(context) = context(path, text, line, character) else {
        return (Vec::new(), false);
    };
    let typed = &context.line_text[context.start..context.at.max(context.start)];
    let objects = objects_of(documented);
    let mut items: Vec<(u8, u8, CompletionItem)> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    let mut add = |items: &mut Vec<(u8, u8, CompletionItem)>,
                   group: u8,
                   label: &str,
                   kind: CompletionItemKind,
                   detail: Option<String>,
                   data: Value| {
        // A handler (`dobj Take`) is not a name to write.
        if label.contains(' ') {
            return;
        }
        let Some(rank) = rank(label, &typed.to_lowercase()) else {
            return;
        };
        if !seen.insert(label.to_owned()) {
            return;
        }
        items.push((
            group,
            rank,
            CompletionItem {
                label: label.to_owned(),
                kind: Some(kind),
                detail,
                sort_text: Some(format!("{group}{rank}{label}")),
                data: Some(data),
                ..CompletionItem::default()
            },
        ));
    };
    let member_item = |owner: &str, name: &str, is_method: bool| {
        let kind = if is_method {
            CompletionItemKind::METHOD
        } else {
            CompletionItemKind::PROPERTY
        };
        let data = json!({ "path": path, "what": "member", "owner": owner, "name": name });
        (kind, data)
    };

    // `obj.`: what `obj` has.
    if let Some(receiver) = context.receiver {
        let of = if receiver == "self" {
            enclosing(documented, path, context.line)
        } else {
            objects.get(receiver).copied()
        };
        match of {
            Some(object) => {
                for owner in chain_of(&objects, object) {
                    for member in &owner.members {
                        let (kind, data) = member_item(&owner.name, &member.name, member.is_method);
                        let detail = Some(owner.name.clone()).filter(|n| !n.is_empty());
                        add(&mut items, 0, &member.name, kind, detail, data);
                    }
                }
                return finish(items, false);
            }
            // Of what cannot be known, any property of its name, once
            // something of it is typed.
            None if typed.is_empty() => return (Vec::new(), true),
            None => {
                for object in documented.objects.iter().chain(&documented.anonymous) {
                    for member in &object.members {
                        let (kind, data) =
                            member_item(&object.name, &member.name, member.is_method);
                        add(&mut items, 0, &member.name, kind, None, data);
                    }
                }
                return finish(items, true);
            }
        }
    }

    // In an object, what its classes have, first.
    if let Some(object) = enclosing(documented, path, context.line) {
        for owner in chain_of(&objects, object).into_iter().skip(1) {
            for member in &owner.members {
                let (kind, data) = member_item(&owner.name, &member.name, member.is_method);
                add(
                    &mut items,
                    0,
                    &member.name,
                    kind,
                    Some(owner.name.clone()),
                    data,
                );
            }
        }
    }
    for object in &documented.objects {
        let kind = if object.is_class {
            CompletionItemKind::CLASS
        } else {
            CompletionItemKind::VARIABLE
        };
        let detail = Some(object.superclasses.join(", ")).filter(|d| !d.is_empty());
        let data = json!({ "path": path, "what": "object", "name": object.name });
        add(&mut items, 1, &object.name, kind, detail, data);
    }
    for function in &documented.functions {
        let data = json!({ "path": path, "what": "function", "name": function.name });
        let detail = Some(function.declaration.trim().to_owned());
        add(
            &mut items,
            1,
            &function.name,
            CompletionItemKind::FUNCTION,
            detail,
            data,
        );
    }
    for mac in &documented.macros {
        let data = json!({ "path": path, "what": "macro", "name": mac.name });
        let detail = Some(mac.params.clone()).filter(|p| !p.is_empty());
        add(
            &mut items,
            2,
            &mac.name,
            CompletionItemKind::CONSTANT,
            detail,
            data,
        );
    }
    for values in &documented.enums {
        for name in &values.names {
            let data = json!({ "path": path, "what": "value", "name": name });
            add(
                &mut items,
                2,
                name,
                CompletionItemKind::ENUM_MEMBER,
                None,
                data,
            );
        }
    }
    for keyword in KEYWORDS {
        add(
            &mut items,
            3,
            keyword,
            CompletionItemKind::KEYWORD,
            None,
            Value::Null,
        );
    }
    finish(items, typed.is_empty())
}

/// The items in order, at most [`MOST`] of them, and whether there are
/// more (or would be, as more is typed).
fn finish(mut items: Vec<(u8, u8, CompletionItem)>, more: bool) -> (Vec<CompletionItem>, bool) {
    items.sort_by(|a, b| (a.0, a.1, &a.2.label).cmp(&(b.0, b.1, &b.2.label)));
    let more = more || items.len() > MOST;
    items.truncate(MOST);
    (items.into_iter().map(|(_, _, item)| item).collect(), more)
}

/// An item with its documentation, as `data` says what it is.
pub(crate) fn resolve_item(
    documented: &Documented,
    mut item: CompletionItem,
    shown: &dyn Fn(&str) -> String,
) -> CompletionItem {
    let data = item.data.clone().unwrap_or(Value::Null);
    let name = data.get("name").and_then(Value::as_str).unwrap_or("");
    let objects = objects_of(documented);
    let found = match data.get("what").and_then(Value::as_str) {
        Some("object") => objects.get(name).map(|o| Found::Object(o)),
        Some("member") => {
            let owner = data.get("owner").and_then(Value::as_str).unwrap_or("");
            objects.get(owner).and_then(|owner| {
                owner
                    .members
                    .iter()
                    .find(|m| m.name == name)
                    .map(|m| Found::Member(owner, m))
            })
        }
        Some("function") => documented
            .functions
            .iter()
            .find(|f| f.name == name)
            .map(Found::Function),
        Some("macro") => documented
            .macros
            .iter()
            .find(|m| m.name == name)
            .map(Found::Macro),
        Some("value") => documented
            .enums
            .iter()
            .find(|e| e.names.iter().any(|n| n == name))
            .map(Found::Value),
        _ => None,
    };
    if let Some(found) = found {
        item.documentation = Some(Documentation::MarkupContent(MarkupContent {
            kind: MarkupKind::Markdown,
            value: describe(&found, shown),
        }));
    }
    item
}
