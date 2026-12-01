//! What a name is, said when the cursor is over it (`textDocument/hover`),
//! and in a completion's documentation: its declaration, its comment, what
//! it is built on, and where it is defined and modified, as its page in
//! `hexicon doc` has them, in Markdown.

use hexicon_compiler::{DocPlace, Documented};

use crate::defs::{Found, context, resolve};
use crate::games::utf16_len;
use crate::outline::anonymous_name;

/// The longest a macro's expansion is shown.
const LONGEST: usize = 300;

/// What is said of the name at a line (from 0) and column (UTF-16 units)
/// of `text`, the file as the editor has it: the line, the columns of the
/// name, and what is said. `shown` names a file as the reader knows it.
pub(crate) fn hover(
    documented: &Documented,
    path: &str,
    text: &str,
    (line, character): (u32, u32),
    shown: &dyn Fn(&str) -> String,
) -> Option<(u32, (u32, u32), String)> {
    let context = context(path, text, line, character)?;
    let found = resolve(documented, path, &context);
    let first = found.first()?;
    let mut said = describe(first, shown);
    if found.len() > 1 {
        said += &format!(
            "\n\n---\n\nOne of {} definitions of `{}`, which is not known here: Go to \
             Definition lists them.",
            found.len(),
            context.word()
        );
    }
    let start = utf16_len(&context.line_text[..context.start]);
    let end = utf16_len(&context.line_text[..context.end]);
    Some((line, (start, end), said))
}

/// What is said of a name that is this.
pub(crate) fn describe(found: &Found<'_>, shown: &dyn Fn(&str) -> String) -> String {
    let at = |place: &DocPlace| format!("{}, line {}", shown(&place.file), place.line);
    let (declaration, comment, about) = match found {
        Found::Object(object) => {
            let built_on = object.superclasses.join(", ");
            let declaration = match (object.is_class, built_on.is_empty()) {
                (true, true) => format!("class {}", object.name),
                (true, false) => format!("class {}: {built_on}", object.name),
                (false, true) => object.name.clone(),
                (false, false) => format!("{}: {built_on}", object.name),
            };
            let mut about = format!(
                "{} defined in {}",
                if object.is_class {
                    "A class,"
                } else {
                    "An object,"
                },
                at(&object.place)
            );
            if !object.modified_in.is_empty() {
                let modified: Vec<String> = object.modified_in.iter().map(&at).collect();
                about += &format!("; modified in {}", modified.join("; "));
            }
            about.push('.');
            (declaration, object.comment.as_str(), about)
        }
        Found::Member(owner, member) => {
            let what = if !member.stages.is_empty() {
                format!("A handler ({})", member.stages.join(", "))
            } else if member.is_method {
                "A method".to_owned()
            } else {
                "A property".to_owned()
            };
            let owner = if owner.name.is_empty() {
                anonymous_name(owner)
            } else {
                owner.name.clone()
            };
            let about = format!("{what} of `{owner}`, in {}.", at(&member.place));
            (
                member.declaration.trim().to_owned(),
                member.comment.as_str(),
                about,
            )
        }
        Found::Function(function) => (
            function.declaration.trim().to_owned(),
            function.comment.as_str(),
            format!("A function, in {}.", at(&function.place)),
        ),
        Found::Macro(mac) => {
            let mut expansion = mac.expansion.clone();
            if expansion.len() > LONGEST {
                let mut end = LONGEST;
                while !expansion.is_char_boundary(end) {
                    end -= 1;
                }
                expansion.truncate(end);
                expansion.push_str(" ...");
            }
            (
                format!("#define {}{} {expansion}", mac.name, mac.params),
                mac.comment.as_str(),
                format!("A macro, in {}.", at(&mac.place)),
            )
        }
        Found::Value(values) => (
            format!(
                "enum{} {};",
                if values.is_token { " token" } else { "" },
                values.names.join(", ")
            ),
            values.comment.as_str(),
            format!("A value of an enumeration, in {}.", at(&values.place)),
        ),
    };
    let mut said = format!("```hexicon\n{declaration}\n```\n\n");
    if !comment.trim().is_empty() {
        said += comment.trim();
        said += "\n\n";
    }
    said += &about;
    said
}
