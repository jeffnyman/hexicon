//! `hexicon doc`: a game's reference, as pages of HTML. Every class and
//! named object its sources define, its libraries' included, with what
//! it is built on, what is built on it, where it is defined and
//! modified, its properties and methods, those it inherits, and the
//! comments written above each, as [`hexicon_compiler::document`] reads
//! them.
//!
//! The pages go in a folder of their own: `index.html`, the classes and
//! objects; `files.html`, `functions.html`, `actions.html`, and
//! `messages.html`; a page for each class and object in `objects/`, and
//! for each source file, its lines numbered, in `files/`; and the style
//! sheet. They are static, and need nothing but a browser.

use std::collections::{HashMap, HashSet};
use std::fmt::Write as _;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use hexicon_compiler::{DocObject, DocPlace, Documented, ProjectError, document, read_project};

use crate::preprocess::DiskFiles;

/// The style sheet the pages share.
const STYLE: &str = include_str!("doc.css");

/// What the search page runs: it reads the index of names,
/// `search-index.js`, and lists those that match what is typed.
const SEARCH: &str = include_str!("doc-search.js");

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
    match write_pages(&out, &title, &documented) {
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
fn write_pages(out: &Path, title: &str, documented: &Documented) -> std::io::Result<usize> {
    std::fs::create_dir_all(out.join("objects"))?;
    std::fs::create_dir_all(out.join("files"))?;
    std::fs::write(out.join("reference.css"), STYLE)?;
    std::fs::write(out.join("search.js"), SEARCH)?;
    std::fs::write(
        out.join("search-index.js"),
        Site::new(documented).search_index(),
    )?;
    let site = Site::new(documented);
    let mut count = 0;
    for (name, page) in [
        ("index.html", site.index(title)),
        ("files.html", site.files_index(title)),
        ("functions.html", site.functions_index(title)),
        ("actions.html", site.actions_index(title)),
        ("messages.html", site.messages_index(title)),
        ("macros.html", site.macros_index(title)),
        ("search.html", site.search_page(title)),
    ] {
        std::fs::write(out.join(name), page)?;
        count += 1;
    }
    for object in &documented.objects {
        let page = site.object_page(title, object);
        std::fs::write(out.join("objects").join(&site.pages[&object.name]), page)?;
        count += 1;
    }
    for file in &documented.files {
        let page = site.file_page(title, file);
        std::fs::write(out.join("files").join(&site.file_pages[&file.name]), page)?;
        count += 1;
    }
    Ok(count)
}

/// What every page needs to know of the others.
struct Site<'a> {
    documented: &'a Documented,
    by_name: HashMap<&'a str, &'a DocObject>,
    /// Each source file's page, by the file's name as the build has it.
    file_pages: HashMap<String, String>,
    /// Each object's page, by its name: its name, unless another's
    /// differs from it only in case, which a file system may not tell
    /// apart.
    pages: HashMap<String, String>,
    /// What is built on each class, directly.
    children: HashMap<&'a str, Vec<&'a str>>,
}

impl<'a> Site<'a> {
    fn new(documented: &'a Documented) -> Self {
        let objects = &documented.objects;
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
        // A file's page is named for the file as a reader sees it, its
        // folders joined with hyphens.
        let mut file_pages = HashMap::new();
        let mut taken_files: HashSet<String> = HashSet::new();
        for file in &documented.files {
            let base: String = shown_file(&file.name)
                .chars()
                .map(|c| {
                    if c.is_ascii_alphanumeric() || c == '.' || c == '_' {
                        c
                    } else {
                        '-'
                    }
                })
                .collect();
            let mut page = format!("{base}.html");
            let mut n = 2;
            while !taken_files.insert(page.to_lowercase()) {
                page = format!("{base}~{n}.html");
                n += 1;
            }
            file_pages.insert(file.name.clone(), page);
        }
        Self {
            documented,
            by_name,
            file_pages,
            pages,
            children,
        }
    }

    /// A place, linked to its line on its file's page: from a page at
    /// `root` (`""` at the top, `"../"` in a folder).
    fn place(&self, at: &DocPlace, root: &str) -> String {
        let shown = format!(
            "<span class=\"file\">{}</span>, line {}",
            html(&shown_file(&at.file)),
            at.line
        );
        match self.file_pages.get(&at.file) {
            Some(page) => format!(
                "<a class=\"place\" href=\"{root}files/{}#L{}\">{shown}</a>",
                attr(page),
                at.line
            ),
            None => shown,
        }
    }

    /// Where an object is defined, and modified.
    fn where_defined(&self, object: &DocObject) -> String {
        let mut text = format!(
            "Defined in {}{}",
            self.place(&object.place, "../"),
            if object.from_library {
                ""
            } else {
                ", the game's own"
            }
        );
        if !object.modified_in.is_empty() {
            let places: Vec<String> = object
                .modified_in
                .iter()
                .map(|at| self.place(at, "../"))
                .collect();
            let _ = write!(text, "; modified in {}", places.join(", "));
        }
        text.push('.');
        text
    }

    /// The files, the game's first, each with what it defines.
    fn files_index(&self, title: &str) -> String {
        let mut body = String::new();
        let _ = write!(
            body,
            "<h1>Files</h1>\n<p class=\"lede\">The source files the game is built from, its own and its libraries', and what each defines.</p>\n"
        );
        for (heading, library) in [("The game's", false), ("The libraries'", true)] {
            let files: Vec<_> = self
                .documented
                .files
                .iter()
                .filter(|f| f.from_library == library)
                .collect();
            if files.is_empty() {
                continue;
            }
            let _ = writeln!(body, "<h2>{heading}</h2>\n<dl class=\"index\">");
            for file in files {
                let mut defined: Vec<&str> = self
                    .documented
                    .objects
                    .iter()
                    .filter(|o| o.place.file == file.name)
                    .map(|o| o.name.as_str())
                    .collect();
                defined.sort_by_key(|n| n.to_lowercase());
                let links: Vec<String> = defined.iter().map(|n| self.link(n, true)).collect();
                let functions = self
                    .documented
                    .functions
                    .iter()
                    .filter(|f| f.place.file == file.name)
                    .count();
                let mut what = links.join(", ");
                if functions > 0 {
                    if !what.is_empty() {
                        what.push_str("; ");
                    }
                    let _ = write!(
                        what,
                        "{functions} function{}",
                        if functions == 1 { "" } else { "s" }
                    );
                }
                let _ = writeln!(
                    body,
                    "<dt><a href=\"files/{}\">{}</a> <span class=\"from\">{} lines</span></dt><dd>{}</dd>",
                    attr(&self.file_pages[&file.name]),
                    html(&shown_file(&file.name)),
                    file.lines.len(),
                    what
                );
            }
            body.push_str("</dl>\n");
        }
        page(&format!("Files: {title}"), "", &body)
    }

    /// The functions, each with its declaration, its place, and its
    /// comment.
    fn functions_index(&self, title: &str) -> String {
        let mut functions: Vec<_> = self.documented.functions.iter().collect();
        functions.sort_by_key(|f| (f.name.to_lowercase(), f.name.clone()));
        let mut body = String::from("<h1>Functions</h1>\n");
        for function in functions {
            let _ = write!(
                body,
                "<div class=\"member\" id=\"{}\">\n<h3><code>{}</code></h3>\n\
                 <p class=\"where\">{}{}</p>\n{}</div>\n",
                attr(&function.name),
                html(&function.declaration),
                self.place(&function.place, ""),
                if function.from_library {
                    ""
                } else {
                    ", the game's own"
                },
                paragraphs(&function.comment)
            );
        }
        page(&format!("Functions: {title}"), "", &body)
    }

    /// The actions, each with the words that mean it: every object built
    /// on Action, and the grammar's rules for it.
    fn actions_index(&self, title: &str) -> String {
        let mut actions: Vec<&DocObject> = self
            .documented
            .objects
            .iter()
            .filter(|o| o.name != "Action" && self.ancestors(o).iter().any(|(_, a)| a == "Action"))
            .collect();
        actions.sort_by_key(|o| (o.name.to_lowercase(), o.name.clone()));
        let mut body = String::from(
            "<h1>Actions</h1>\n<p class=\"lede\">Every action, and the rules of the \
             grammar that say the words for it.</p>\n<dl class=\"index\">\n",
        );
        for action in actions {
            let verbs: Vec<String> = self
                .documented
                .verbs
                .iter()
                .filter(|v| v.action == action.name)
                .map(|v| {
                    format!(
                        "<code>{}</code> <span class=\"from\">({})</span>",
                        html(&v.words),
                        self.place(&v.place, "")
                    )
                })
                .collect();
            let _ = writeln!(
                body,
                "<dt>{}</dt><dd>{}{}</dd>",
                self.link(&action.name, true),
                html(&summary(&action.comment)),
                if verbs.is_empty() {
                    String::new()
                } else {
                    format!("<br>{}", verbs.join("<br>"))
                }
            );
        }
        body.push_str("</dl>\n");
        page(&format!("Actions: {title}"), "", &body)
    }

    /// The messages a game can give text of its own for, by their ids.
    /// The messages, in the order their page lists them: by id.
    fn sorted_messages(&self) -> Vec<&'a hexicon_compiler::DocMessage> {
        let mut messages: Vec<_> = self.documented.messages.iter().collect();
        messages.sort_by_key(|m| (m.id.to_lowercase(), m.place.file.clone(), m.place.line));
        messages
    }

    fn messages_index(&self, title: &str) -> String {
        let messages = self.sorted_messages();
        let mut body = String::from(
            "<h1>Messages</h1>\n<p class=\"lede\">The messages Hexad and the game show by an \
             id, which a game can give text of its own for, with the text they have.</p>\n\
             <table class=\"messages\">\n<tr><th>Id</th><th>Text</th><th>Where</th></tr>\n",
        );
        for (n, message) in messages.iter().enumerate() {
            let _ = writeln!(
                body,
                "<tr id=\"m{n}\"><td><code>{}</code></td><td>{}</td><td>{}</td></tr>",
                html(&message.id),
                if message.text.is_empty() {
                    "<span class=\"from\">(made by the code)</span>".to_owned()
                } else {
                    html(&message.text)
                },
                self.place(&message.place, "")
            );
        }
        body.push_str("</table>\n");
        page(&format!("Messages: {title}"), "", &body)
    }

    /// The macros, and the enumerations.
    fn macros_index(&self, title: &str) -> String {
        let mut macros: Vec<_> = self.documented.macros.iter().collect();
        macros.sort_by_key(|m| (m.name.to_lowercase(), m.name.clone()));
        let mut body = String::from(
            "<h1>Macros and enumerations</h1>\n<p class=\"lede\">The macros the sources \
             define, and the values of their enumerations.</p>\n<h2>Macros</h2>\n",
        );
        let mut seen: HashSet<&str> = HashSet::new();
        for m in macros {
            // A macro defined in several places, as a header's guard or
            // for each language, has its anchor at the first.
            let id = if seen.insert(m.name.as_str()) {
                format!(" id=\"{}\"", attr(&m.name))
            } else {
                String::new()
            };
            let _ = write!(
                body,
                "<div class=\"member\"{id}>\n<h3><code>{}{}</code></h3>\n\
                 <p class=\"where\">{}</p>\n<p><code>{}</code></p>\n{}</div>\n",
                html(&m.name),
                html(&m.params),
                self.place(&m.place, ""),
                html(&m.expansion),
                paragraphs(&m.comment)
            );
        }
        body.push_str("<h2>Enumerations</h2>\n");
        for e in &self.documented.enums {
            let ids: String = e
                .names
                .iter()
                .map(|n| format!("<code id=\"e-{}\">{}</code>", attr(n), html(n)))
                .collect::<Vec<_>>()
                .join(", ");
            let _ = write!(
                body,
                "<div class=\"member\">\n<p>{}{ids}</p>\n<p class=\"where\">{}</p>\n{}</div>\n",
                if e.is_token { "Kinds of token: " } else { "" },
                self.place(&e.place, ""),
                paragraphs(&e.comment)
            );
        }
        page(&format!("Macros: {title}"), "", &body)
    }

    /// The search page: a box, and what matches it, from the index.
    fn search_page(&self, title: &str) -> String {
        let body = "<h1>Search</h1>\n<p><input id=\"query\" type=\"search\" \
                    placeholder=\"A name: Thing, isLit, dobj Take, cannot take\" \
                    autofocus></p>\n<p id=\"count\" class=\"where\"></p>\n\
                    <ul id=\"results\" class=\"results\"></ul>\n\
                    <script src=\"search-index.js\"></script>\n<script src=\"search.js\"></script>\n";
        page(&format!("Search: {title}"), "", body)
    }

    /// The index the search page searches: every name, its kind, what
    /// it is part of, and its page, as a script that sets `SEARCH`.
    fn search_index(&self) -> String {
        let mut entries: Vec<[String; 4]> = Vec::new();
        for object in &self.documented.objects {
            let page = format!("objects/{}", self.pages[&object.name]);
            entries.push([
                object.name.clone(),
                if object.is_class { "class" } else { "object" }.to_owned(),
                summary(&object.comment),
                page.clone(),
            ]);
            for member in &object.members {
                let kind = match Kind::of(member) {
                    Kind::Property => "property",
                    Kind::Method => "method",
                    Kind::Handler => "handler",
                };
                entries.push([
                    member.name.clone(),
                    kind.to_owned(),
                    object.name.clone(),
                    format!("{page}#{}", anchor(&member.name)),
                ]);
            }
        }
        for function in &self.documented.functions {
            entries.push([
                function.name.clone(),
                "function".to_owned(),
                summary(&function.comment),
                format!("functions.html#{}", function.name),
            ]);
        }
        for (n, message) in self.sorted_messages().iter().enumerate() {
            entries.push([
                message.id.clone(),
                "message".to_owned(),
                message.text.chars().take(80).collect(),
                format!("messages.html#m{n}"),
            ]);
        }
        let mut seen: HashSet<&str> = HashSet::new();
        for m in &self.documented.macros {
            if seen.insert(m.name.as_str()) {
                entries.push([
                    m.name.clone(),
                    "macro".to_owned(),
                    summary(&m.comment),
                    format!("macros.html#{}", m.name),
                ]);
            }
        }
        for e in &self.documented.enums {
            for name in &e.names {
                entries.push([
                    name.clone(),
                    "enum".to_owned(),
                    String::new(),
                    format!("macros.html#e-{name}"),
                ]);
            }
        }
        for file in &self.documented.files {
            entries.push([
                shown_file(&file.name),
                "file".to_owned(),
                String::new(),
                format!("files/{}", self.file_pages[&file.name]),
            ]);
        }
        let mut out = String::from("var SEARCH = [\n");
        for entry in entries {
            let fields: Vec<String> = entry.iter().map(|f| js_string(f)).collect();
            let _ = writeln!(out, "[{}],", fields.join(","));
        }
        out.push_str("];\n");
        out
    }

    /// A source file, its lines numbered, each line an anchor.
    fn file_page(&self, title: &str, file: &hexicon_compiler::DocFile) -> String {
        let mut body = String::new();
        let _ = writeln!(
            body,
            "<h1><span class=\"file\">{}</span></h1>\n<p class=\"where\">{} lines, {}.</p>",
            html(&shown_file(&file.name)),
            file.lines.len(),
            if file.from_library {
                "a library's"
            } else {
                "the game's own"
            }
        );
        body.push_str("<pre class=\"source\">");
        for (index, line) in file.lines.iter().enumerate() {
            let n = index + 1;
            let _ = writeln!(
                body,
                "<span class=\"line\" id=\"L{n}\"><a class=\"n\" href=\"#L{n}\">{n}</a>{}</span>",
                html(line)
            );
        }
        body.push_str("</pre>\n");
        page(
            &format!("{}: {title}", shown_file(&file.name)),
            "../",
            &body,
        )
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
        let _ = writeln!(
            body,
            "<p class=\"where\">{}</p>",
            self.where_defined(object)
        );
        body.push_str(&paragraphs(&object.comment));
        let templates: Vec<String> = self
            .documented
            .templates
            .iter()
            .filter(|t| t.class == object.name)
            .map(|t| {
                format!(
                    "<li><code>{}</code> <span class=\"from\">({})</span></li>",
                    html(&t.text),
                    self.place(&t.place, "../")
                )
            })
            .collect();
        if !templates.is_empty() {
            let _ = write!(
                body,
                "<h2>Templates</h2>\n<p>What values written without names stand for, in an \
                 object of the class:</p>\n<ul>\n{}</ul>\n",
                templates.join("\n")
            );
        }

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
                    self.place(&member.place, "../"),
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
         </head>\n<body>\n<nav class=\"bar\"><a href=\"{root}index.html\">Classes and \
         objects</a> <a href=\"{root}files.html\">Files</a> <a href=\"{root}functions.html\">\
         Functions</a> <a href=\"{root}actions.html\">Actions</a> <a \
         href=\"{root}messages.html\">Messages</a> <a href=\"{root}macros.html\">Macros</a> \
         <form class=\"search\" action=\"{root}search.html\"><input name=\"q\" \
         type=\"search\" placeholder=\"Search\" aria-label=\"Search\"></form></nav>\n\
         <main>\n{body}</main>\n</body>\n</html>\n",
        html(title)
    )
}

/// A string as JavaScript writes one, in double quotes.
fn js_string(text: &str) -> String {
    let mut out = String::with_capacity(text.len() + 2);
    out.push('"');
    for c in text.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '<' => out.push_str("\\u003c"),
            c if (c as u32) < 0x20 => {
                let _ = write!(out, "\\u{:04x}", c as u32);
            }
            c => out.push(c),
        }
    }
    out.push('"');
    out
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
