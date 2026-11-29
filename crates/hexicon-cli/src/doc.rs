//! `hexicon doc`: a game's reference, as pages of HTML. Every class and
//! named object its sources define, its libraries' included, with what
//! it is built on, what is built on it, where it is defined and
//! modified, its properties and methods, those it inherits, and the
//! comments written above each, as [`hexicon_compiler::document`] reads
//! them.
//!
//! The pages go in a folder of their own: `index.html`, a page for each
//! class and object in `objects/`, and the style sheet. They are static,
//! and need nothing but a browser.

use std::collections::{HashMap, HashSet};
use std::fmt::Write as _;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use hexicon_compiler::{DocObject, DocPlace, ProjectError, document, read_project};

use crate::preprocess::DiskFiles;

/// The style sheet the pages share.
const STYLE: &str = include_str!("doc.css");

pub(crate) fn run(args: &[&str], usage: &str) -> ExitCode {
    let mut project_args: Vec<String> = Vec::new();
    let mut out: Option<&str> = None;
    let mut rest = args;
    while let Some((first, tail)) = rest.split_first() {
        match (*first, tail) {
            ("-f" | "--library-path", [value, tail @ ..]) => {
                project_args.push((*first).to_owned());
                project_args.push((*value).to_owned());
                rest = tail;
            }
            ("-o", [dir, tail @ ..]) => {
                out = Some(dir);
                rest = tail;
            }
            _ => {
                eprint!("{usage}");
                return ExitCode::from(2);
            }
        }
    }
    let project = match read_project(
        &mut DiskFiles,
        &project_args,
        &crate::build::default_paths(),
    ) {
        Ok(project) => project,
        Err(ProjectError::Usage(problem)) => {
            if !problem.is_empty() {
                eprintln!("hexicon: {problem}");
            }
            eprint!("{usage}");
            return ExitCode::from(2);
        }
        Err(ProjectError::Failed(lines)) => {
            for line in lines {
                eprintln!("{line}");
            }
            return ExitCode::FAILURE;
        }
    };
    let sources: Vec<&str> = project.sources.iter().map(String::as_str).collect();
    let documented = document(&mut DiskFiles, &sources, &project.options);
    if !documented.diagnostics.is_empty() {
        for d in &documented.diagnostics {
            eprintln!("{}({}): {}", d.file, d.line, d.message);
        }
        eprintln!("hexicon doc: the sources could not be read");
        return ExitCode::from(2);
    }
    let title = project_title(&project_args);
    let out = PathBuf::from(out.unwrap_or("reference"));
    match write_pages(&out, &title, &documented.objects) {
        Ok(count) => {
            println!("Wrote the reference, {count} pages, in {}.", out.display());
            ExitCode::SUCCESS
        }
        Err(error) => {
            eprintln!("hexicon doc: {}: {error}", out.display());
            ExitCode::FAILURE
        }
    }
}

/// The game's name, from its manifest, for the pages' titles.
fn project_title(project_args: &[String]) -> String {
    let manifest = project_args
        .iter()
        .position(|a| a == "-f")
        .and_then(|at| project_args.get(at + 1))
        .map_or_else(|| PathBuf::from("hexicon.toml"), PathBuf::from);
    std::fs::read_to_string(manifest)
        .ok()
        .and_then(|text| {
            text.lines()
                .find_map(|line| line.trim().strip_prefix("name").map(str::trim))
                .and_then(|rest| rest.strip_prefix('='))
                .map(|value| value.trim().trim_matches('"').to_owned())
        })
        .unwrap_or_else(|| "A game".to_owned())
}

/// The pages: what was written, counted.
fn write_pages(out: &Path, title: &str, objects: &[DocObject]) -> std::io::Result<usize> {
    std::fs::create_dir_all(out.join("objects"))?;
    std::fs::write(out.join("reference.css"), STYLE)?;
    let site = Site::new(objects);
    std::fs::write(out.join("index.html"), site.index(title))?;
    for object in objects {
        let page = site.object_page(title, object);
        std::fs::write(out.join("objects").join(&site.pages[&object.name]), page)?;
    }
    Ok(objects.len() + 1)
}

/// What every page needs to know of the others.
struct Site<'a> {
    by_name: HashMap<&'a str, &'a DocObject>,
    /// Each object's page, by its name: its name, unless another's
    /// differs from it only in case, which a file system may not tell
    /// apart.
    pages: HashMap<String, String>,
    /// What is built on each class, directly.
    children: HashMap<&'a str, Vec<&'a str>>,
}

impl<'a> Site<'a> {
    fn new(objects: &'a [DocObject]) -> Self {
        let mut by_name = HashMap::new();
        let mut pages = HashMap::new();
        let mut taken: HashSet<String> = HashSet::new();
        let mut children: HashMap<&str, Vec<&str>> = HashMap::new();
        for object in objects {
            by_name.insert(object.name.as_str(), object);
            let mut page = format!("{}.html", object.name);
            let mut n = 2;
            while !taken.insert(page.to_lowercase()) {
                page = format!("{}~{n}.html", object.name);
                n += 1;
            }
            pages.insert(object.name.clone(), page);
            for parent in &object.superclasses {
                children
                    .entry(parent.as_str())
                    .or_default()
                    .push(object.name.as_str());
            }
        }
        for list in children.values_mut() {
            list.sort_by_key(|name| name.to_lowercase());
        }
        Self {
            by_name,
            pages,
            children,
        }
    }

    /// A link to an object's page, from a page in `objects/` (or, with
    /// `from_index`, from the index); its name alone if it has none.
    fn link(&self, name: &str, from_index: bool) -> String {
        match self.pages.get(name) {
            Some(page) => {
                let prefix = if from_index { "objects/" } else { "" };
                format!("<a href=\"{prefix}{}\">{}</a>", attr(page), html(name))
            }
            None => html(name),
        }
    }

    fn index(&self, title: &str) -> String {
        let mut objects: Vec<&&DocObject> = self.by_name.values().collect();
        objects.sort_by_key(|o| (o.name.to_lowercase(), o.name.clone()));
        let mut body = String::new();
        let _ = write!(
            body,
            "<h1>{}</h1>\n<p class=\"lede\">The reference: every class and object the game's \
             sources define, its libraries' among them.</p>\n",
            html(title)
        );
        for (heading, classes) in [("Classes", true), ("Objects", false)] {
            let _ = write!(body, "<h2>{heading}</h2>\n<dl class=\"index\">\n");
            for object in objects.iter().filter(|o| o.is_class == classes) {
                let _ = writeln!(
                    body,
                    "<dt>{}</dt><dd>{}</dd>",
                    self.link(&object.name, true),
                    html(&summary(&object.comment))
                );
            }
            body.push_str("</dl>\n");
        }
        page(&format!("{title}: reference"), "", &body)
    }

    fn object_page(&self, title: &str, object: &DocObject) -> String {
        let mut body = String::new();
        let kind = if object.is_class { "class" } else { "object" };
        let _ = writeln!(
            body,
            "<p class=\"crumbs\"><a href=\"../index.html\">{}</a></p>",
            html(title)
        );
        let _ = writeln!(
            body,
            "<h1>{} <span class=\"kind\">{kind}</span></h1>",
            html(&object.name)
        );

        // What it is built on.
        let supers: Vec<String> = object
            .superclasses
            .iter()
            .map(|s| self.link(s, false))
            .collect();
        let _ = writeln!(
            body,
            "<p class=\"decl\"><code>{}{}: {}</code></p>",
            if object.is_class { "class " } else { "" },
            html(&object.name),
            if supers.is_empty() {
                "object".to_owned()
            } else {
                supers.join(", ")
            }
        );
        let _ = writeln!(body, "<p class=\"where\">{}</p>", where_defined(object));
        body.push_str(&paragraphs(&object.comment));

        // Its lineage, and what comes of it.
        let ancestors = self.ancestors(object);
        if !ancestors.is_empty() {
            body.push_str("<h2>Built on</h2>\n<ul class=\"tree\">\n");
            for (depth, name) in &ancestors {
                let _ = writeln!(
                    body,
                    "<li style=\"margin-left: {}em\">{}</li>",
                    *depth as f64 * 1.5,
                    self.link(name, false)
                );
            }
            body.push_str("</ul>\n");
        }
        if let Some(kids) = self.children.get(object.name.as_str()) {
            body.push_str("<h2>Built on it</h2>\n");
            for (label, classes) in [("Classes", true), ("Objects", false)] {
                let links: Vec<String> = kids
                    .iter()
                    .filter(|k| self.by_name.get(**k).is_some_and(|o| o.is_class == classes))
                    .map(|k| self.link(k, false))
                    .collect();
                if !links.is_empty() {
                    let _ = writeln!(
                        body,
                        "<p class=\"kids\"><span class=\"from\">{label}:</span> {}</p>",
                        links.join(", ")
                    );
                }
            }
        }

        // Its own.
        for (heading, kind) in [
            ("Properties", Kind::Property),
            ("Methods", Kind::Method),
            ("Handlers", Kind::Handler),
        ] {
            let mut members: Vec<_> = object
                .members
                .iter()
                .filter(|m| Kind::of(m) == kind)
                .collect();
            if members.is_empty() {
                continue;
            }
            members.sort_by_key(|m| m.name.to_lowercase());
            let _ = writeln!(body, "<h2>{heading}</h2>");
            for member in members {
                let stages = if member.stages.is_empty() {
                    String::new()
                } else {
                    format!(
                        "<p class=\"stages\">Stages: {}</p>\n",
                        html(&member.stages.join(", "))
                    )
                };
                let _ = write!(
                    body,
                    "<div class=\"member\" id=\"{}\">\n<h3><code>{}</code></h3>\n\
                     <p class=\"where\">{}</p>\n{stages}{}</div>\n",
                    attr(&anchor(&member.name)),
                    html(&member.declaration),
                    place(&member.place),
                    paragraphs(&member.comment)
                );
            }
        }

        // What it inherits, from where: properties and methods, and
        // handlers, apart.
        let mut seen: HashSet<&str> = object.members.iter().map(|m| m.name.as_str()).collect();
        let mut inherited = String::new();
        for (_, name) in &ancestors {
            let Some(ancestor) = self.by_name.get(name.as_str()) else {
                continue;
            };
            let page = &self.pages[&ancestor.name];
            let mut lines: Vec<String> = Vec::new();
            for handlers in [false, true] {
                let mut names: Vec<&str> = ancestor
                    .members
                    .iter()
                    .filter(|m| (Kind::of(m) == Kind::Handler) == handlers)
                    .map(|m| m.name.as_str())
                    .filter(|n| seen.insert(n))
                    .collect();
                if names.is_empty() {
                    continue;
                }
                names.sort_by_key(|n| n.to_lowercase());
                let links: Vec<String> = names
                    .iter()
                    .map(|n| {
                        format!(
                            "<a href=\"{}#{}\">{}</a>",
                            attr(page),
                            attr(&anchor(n)),
                            html(n)
                        )
                    })
                    .collect();
                lines.push(format!(
                    "<span class=\"from\">{}</span> {}",
                    if handlers {
                        "Handlers:"
                    } else {
                        "Properties and methods:"
                    },
                    links.join(", ")
                ));
            }
            if lines.is_empty() {
                continue;
            }
            let _ = writeln!(
                inherited,
                "<h3>From {}</h3>\n<p class=\"inherited\">{}</p>",
                self.link(&ancestor.name, false),
                lines.join("<br>\n")
            );
        }
        if !inherited.is_empty() {
            body.push_str("<h2>Inherited</h2>\n");
            body.push_str(&inherited);
        }
        page(&format!("{}: {title}", object.name), "../", &body)
    }

    /// What an object is built on, however far up, each once, in the
    /// order its definition looks for what it inherits: the first
    /// superclass and all of its, then the next.
    fn ancestors(&self, object: &DocObject) -> Vec<(usize, String)> {
        let mut out = Vec::new();
        let mut seen = HashSet::new();
        self.walk(object, 0, &mut seen, &mut out);
        out
    }

    fn walk(
        &self,
        object: &DocObject,
        depth: usize,
        seen: &mut HashSet<String>,
        out: &mut Vec<(usize, String)>,
    ) {
        for parent in &object.superclasses {
            if !seen.insert(parent.clone()) {
                continue;
            }
            out.push((depth, parent.clone()));
            if let Some(next) = self.by_name.get(parent.as_str()) {
                self.walk(next, depth + 1, seen, out);
            }
        }
    }
}

/// What kind of member: a property, a method, or a handler.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Kind {
    Property,
    Method,
    Handler,
}

impl Kind {
    fn of(member: &hexicon_compiler::DocMember) -> Self {
        if !member.stages.is_empty() {
            Self::Handler
        } else if member.is_method {
            Self::Method
        } else {
            Self::Property
        }
    }
}

/// A member's anchor on its page: its name, with the space in a
/// handler's (`dobj Take`) made a hyphen.
fn anchor(name: &str) -> String {
    name.replace(' ', "-")
}

/// Where an object is defined, and modified.
fn where_defined(object: &DocObject) -> String {
    let mut text = format!(
        "Defined in {}{}",
        place(&object.place),
        if object.from_library {
            ""
        } else {
            ", the game's own"
        }
    );
    if !object.modified_in.is_empty() {
        let places: Vec<String> = object.modified_in.iter().map(place).collect();
        let _ = write!(text, "; modified in {}", places.join(", "));
    }
    text.push('.');
    text
}

/// A place, as a reader wants it: the file as its library or game names
/// it, and its line.
fn place(at: &DocPlace) -> String {
    format!(
        "<span class=\"file\">{}</span>, line {}",
        html(&shown_file(&at.file)),
        at.line
    )
}

/// A file as a reader wants it: a built-in library's as the library names
/// it (`hexad/thing.hxn`); one in the game's folder as the game does; and
/// one in a library folder elsewhere from the library's own folder on.
fn shown_file(file: &str) -> String {
    let file = file.replace('\\', "/");
    if let Some(rest) = file.strip_prefix("<hexicon>/") {
        return rest.to_owned();
    }
    if let Ok(here) = std::env::current_dir() {
        let here = here.to_string_lossy().replace('\\', "/");
        let here = here.trim_end_matches('/');
        if let Some(rest) = file.strip_prefix(&format!("{here}/")) {
            return rest.to_owned();
        }
    }
    match file.rfind("/lib/") {
        Some(at) => file[at + 5..].to_owned(),
        None => file,
    }
}

/// A comment's paragraphs, as HTML.
fn paragraphs(comment: &str) -> String {
    comment
        .split("\n\n")
        .filter(|p| !p.trim().is_empty())
        .map(|p| format!("<p>{}</p>\n", html(p)))
        .collect()
}

/// A comment's first sentence, for the index.
fn summary(comment: &str) -> String {
    let first = comment.split("\n\n").next().unwrap_or_default();
    let end = first
        .match_indices(". ")
        .map(|(at, _)| at + 1)
        .next()
        .unwrap_or(first.len());
    let mut text: String = first[..end].to_owned();
    if text.chars().count() > 200 {
        text = text.chars().take(197).collect::<String>() + "...";
    }
    text
}

/// A whole page.
fn page(title: &str, root: &str, body: &str) -> String {
    format!(
        "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n\
         <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n\
         <title>{}</title>\n<link rel=\"stylesheet\" href=\"{root}reference.css\">\n\
         </head>\n<body>\n<main>\n{body}</main>\n</body>\n</html>\n",
        html(title)
    )
}

/// Text made safe for HTML.
fn html(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    for c in text.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            _ => out.push(c),
        }
    }
    out
}

/// Text made safe for an attribute, or a link's address.
fn attr(text: &str) -> String {
    html(text).replace(' ', "%20")
}
