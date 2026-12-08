"""Check the guide (docs/guide) and the tutorial (docs/tutorial) against
what Hexicon does.

usage: python tools/doc-check.py [--accept] [--hexicon PATH]

Each folder in docs/guide/examples is a game, and so is each folder in
docs/tutorial/steps: the tutorial's game as it stands at the end of each
chapter. It is built with Hexad as it is in lib/hexad, and has to build
without a warning. It is then played from its command script, walk.txt,
and what it prints has to be walk.out, the transcript recorded for it.
--accept records the transcripts as they now are, for a change meant to
change them.

Each Markdown file in docs/guide is checked too: a code block marked
`hexicon` or `toml` has to be, word for word, part of an example's source
or manifest, one marked `english` part of an example's English source
(.hxe), one marked `css` part of an example's style sheet, and one marked
`transcript` part of an example's transcript. A chapter of the
tutorial, a page whose name starts with its number (03-what-you-see.md),
is checked the same way against its own chapter's game alone (steps/03);
the tutorial's other pages, against any chapter's.

An example that is another written again (PLAYS_AS: the Lighthouse, the
Gorge, and the Locked House in English) has to print what that one does,
word for word.

An example with a walk.doc is played a second time with --rich, as on a
rich display, and the document its markup makes, checked, has to be
walk.doc; a block marked `document` has to be part of one.

An example with scenarios (a source that defines one, `name: Scenario`,
or, in English, `The test "name"`) has them and its walkthroughs played by `hexicon test`, and they have to
pass; a block marked `report` has to be part of what that reports, and
one marked `walkthrough` part of a walkthrough it prints (--print, and
--print --for-players).
So the guide and the tutorial show only code that builds and output that
a game gives.

Each chapter of the tutorial also has to show all of its game's new
source: every line that steps/NN adds or changes from steps/NN-1 has to
be in a block of chapter NN (blank lines, comments, and lone punctuation
aside). So a reader who writes what the chapters show has the game.

The examples are built and played side by side, each in a folder of its
own, and what each says is printed in their order, as if one at a time.

The reference `hexicon doc` writes is checked too, for the tutorial's
last chapter's game: it has to be written without a problem, and every
link in it has to lead to a page there, and to the place on it the link
names.

Exit status: 0 if all is as it should be, 1 otherwise.
"""

import argparse
import concurrent.futures
import difflib
import os
from urllib.parse import unquote
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GUIDE = os.path.join(ROOT, "docs", "guide")
EXAMPLES = os.path.join(GUIDE, "examples")
TUTORIAL = os.path.join(ROOT, "docs", "tutorial")
STEPS = os.path.join(TUTORIAL, "steps")
OUT = os.path.join(ROOT, "build", "doc-check")
EXE = ".exe" if os.name == "nt" else ""

# Examples that are others written again, and have to play as they do,
# word for word: The Lighthouse, The Gorge, and The Locked House (by
# choices, and by choices alone) in English sentences are the guide's.
PLAYS_AS = {
    "lighthouse-english": "lighthouse",
    "gorge-english": "gorge",
    "house-english": "house",
    "house-only-english": "house-only",
}

# What each example is: its sources, transcripts and documents, what its
# scenarios reported, and the walkthroughs it printed. Keyed by its name.
MATERIAL = {}


def text(path):
    with open(path, encoding="utf-8") as f:
        return f.read().replace("\r\n", "\n")


def image_of(folder):
    manifest = text(os.path.join(folder, "hexicon.toml"))
    found = re.search(r'^image\s*=\s*"([^"]+)"', manifest, re.MULTILINE)
    return found.group(1) if found else None


def material(name):
    return MATERIAL.setdefault(
        name,
        {
            "sources": [],
            "transcripts": [],
            "documents": [],
            "reports": [],
            "printed": [],
        },
    )


def has_scenarios(folder):
    """Whether an example defines scenarios, for `hexicon test` to play:
    in Hexicon, `name: Scenario`, and in English, `The test "name"`."""
    patterns = {
        ".hxn": re.compile(r"^\s*\w+\s*:\s*Scenario\b", re.MULTILINE),
        ".hxe": re.compile(r'^The test "', re.MULTILINE),
    }
    return any(
        pattern.search(text(os.path.join(folder, file)))
        for file in os.listdir(folder)
        for ext, pattern in patterns.items()
        if file.endswith(ext)
    )


def check_scenarios(name, work, hexicon, problems, log):
    """Play an example's scenarios and walkthroughs, which have to pass,
    and print its walkthroughs."""
    lib = os.path.join(ROOT, "lib")

    def test(*args):
        done = subprocess.run(
            [hexicon, "test", "--library-path", lib, *args],
            cwd=work,
            capture_output=True,
            stdin=subprocess.DEVNULL,
            check=False,
        )
        out = done.stdout.decode("utf-8", "replace").replace("\r\n", "\n")
        err = done.stderr.decode("utf-8", "replace").replace("\r\n", "\n")
        return done.returncode, out, err

    status, report, err = test("--walkthroughs")
    if status != 0:
        problems.append(f"{name}: its scenarios did not all pass:\n{report}{err}")
        return
    material(name)["reports"].append(report)
    walkthroughs = re.findall(
        r"^passed   walkthrough: (.+) \(\d+ steps?\)$", report, re.MULTILINE
    )
    for walkthrough in walkthroughs:
        # As the author's, and as players'.
        for extra in ([], ["--for-players"]):
            status, printed, err = test("--print", walkthrough, *extra)
            if status != 0:
                problems.append(f"{name}: {walkthrough} did not print:\n{err}")
                return
            material(name)["printed"].append(printed)
    log.append(f"SAME {name}/scenarios ({report.count('passed   ')} passed)")


def check_example(name, source, hexicon, accept, problems, log):
    """Check one example; what it has to say goes in `log`, to be printed
    in the examples' order."""
    work = os.path.join(OUT, name)
    shutil.rmtree(work, ignore_errors=True)
    shutil.copytree(source, work)
    found = material(name)
    for file in sorted(os.listdir(source)):
        if file.endswith((".hxn", ".hxe", ".toml", ".hxh", ".css")):
            found["sources"].append(text(os.path.join(source, file)))
    image = image_of(work)
    if image is None:
        problems.append(f"{name}: its manifest names no image")
        return
    built = subprocess.run(
        [hexicon, "build", "--library-path", os.path.join(ROOT, "lib")],
        cwd=work,
        capture_output=True,
        text=True,
        stdin=subprocess.DEVNULL,
        check=False,
    )
    said = (built.stdout + built.stderr).replace("\r\n", "\n").strip()
    if built.returncode != 0 or said != f"Built {image}.":
        problems.append(f"{name}: the build said:\n{said}")
        return
    played = subprocess.run(
        [hexicon, "run", "--plain", "--no-pause", "--no-random", "--script", "walk.txt", image],
        cwd=work,
        capture_output=True,
        stdin=subprocess.DEVNULL,
        check=False,
    )
    transcript = played.stdout.decode("utf-8", "replace").replace("\r\n", "\n")
    recorded = os.path.join(source, "walk.out")
    if accept:
        with open(recorded, "w", encoding="utf-8", newline="\n") as f:
            f.write(transcript)
    elif not os.path.exists(recorded) or text(recorded) != transcript:
        with open(
            os.path.join(work, "walk.out"), "w", encoding="utf-8", newline="\n"
        ) as f:
            f.write(transcript)
        problems.append(f"{name}: the transcript is not walk.out; see {work}")
        return
    found["transcripts"].append(transcript)
    log.append(f"SAME {name} ({transcript.count(chr(10))} lines)")

    # An example that is another written again has to play as it does.
    same = PLAYS_AS.get(name)
    if same is not None:
        other = os.path.join(EXAMPLES, same, "walk.out")
        if not os.path.exists(other) or text(other) != transcript:
            problems.append(f"{name}: it does not play as {same} does")
        else:
            log.append(f"SAME {name} as {same}")

    if has_scenarios(work):
        check_scenarios(name, work, hexicon, problems, log)

    # On a rich display, where the example has a document recorded.
    recorded = os.path.join(source, "walk.doc")
    if not os.path.exists(recorded):
        return
    played = subprocess.run(
        [hexicon, "run", "--rich", "--no-pause", "--no-random", "--script", "walk.txt", image],
        cwd=work,
        capture_output=True,
        stdin=subprocess.DEVNULL,
        check=False,
    )
    document = played.stdout.decode("utf-8", "replace").replace("\r\n", "\n")
    if accept:
        with open(recorded, "w", encoding="utf-8", newline="\n") as f:
            f.write(document)
    elif text(recorded) != document:
        with open(
            os.path.join(work, "walk.doc"), "w", encoding="utf-8", newline="\n"
        ) as f:
            f.write(document)
        problems.append(f"{name}: the document is not walk.doc; see {work}")
        return
    found["documents"].append(document)
    log.append(f"SAME {name} (rich) ({document.count(chr(10))} lines)")


def check_reference(hexicon, problems, log):
    """Write the reference of the tutorial's last chapter's game, and
    check that every link in it leads somewhere."""
    chapters = sorted(
        name for name in os.listdir(STEPS) if os.path.isdir(os.path.join(STEPS, name))
    ) if os.path.isdir(STEPS) else []
    if not chapters:
        return
    write_reference(
        hexicon,
        [],
        os.path.join(STEPS, chapters[-1]),
        os.path.join(OUT, "reference"),
        f"reference of tutorial/{chapters[-1]}",
        problems,
        log,
    )


def check_library_reference(hexicon, problems, log):
    """Write Hexad's own reference, with no game, and check that every
    link in it leads somewhere, and that it has its extensions."""
    out = os.path.join(OUT, "reference-hexad")
    if write_reference(
        hexicon, ["--library", "hexad"], ROOT, out, "reference of Hexad", problems, log
    ):
        extensions = text(os.path.join(out, "extensions.html"))
        if "<code>extensions/rules</code>" not in extensions:
            problems.append("the reference of Hexad: its extensions' page lists no rules extension")


def check_choices_reference(hexicon, problems, log):
    """Write the reference of the guide's example of choices, The Gorge,
    and check its links, and that its choices' page maps its moments."""
    source = os.path.join(ROOT, "docs", "guide", "examples", "gorge")
    if not os.path.isdir(source):
        return
    out = os.path.join(OUT, "reference-gorge")
    if write_reference(hexicon, [], source, out, "reference of the gorge", problems, log):
        choices = os.path.join(out, "choices.html")
        page = text(choices) if os.path.exists(choices) else ""
        if 'id="plankSnaps"' not in page or "Grab the satchel" not in page:
            problems.append("the reference of the gorge: its choices' page does not map plankSnaps")


def write_reference(hexicon, args, cwd, out, label, problems, log):
    """Write a reference with hexicon doc, and check its links; whether
    it was written."""
    shutil.rmtree(out, ignore_errors=True)
    done = subprocess.run(
        [hexicon, "doc", *args, "--library-path", os.path.join(ROOT, "lib"), "-o", out],
        cwd=cwd,
        capture_output=True,
        text=True,
        stdin=subprocess.DEVNULL,
        check=False,
    )
    said = (done.stdout + done.stderr).replace("\r\n", "\n").strip()
    if done.returncode != 0 or not said.startswith("Wrote the reference"):
        problems.append(f"the {label}: hexicon doc said:\n{said}")
        return False
    # Every page's anchors, and then every link.
    anchors = {}
    pages = []
    for folder, _, names in os.walk(out):
        for name in names:
            if name.endswith(".html"):
                path = os.path.join(folder, name)
                page = text(path)
                anchors[os.path.normcase(os.path.abspath(path))] = set(
                    re.findall(r'id="([^"]+)"', page)
                )
                pages.append((path, page))
    links = 0
    broken = []
    for path, page in pages:
        for href in re.findall(r'href="([^"]+)"', page):
            target, _, anchor = href.partition("#")
            target = unquote(target)
            full = os.path.normcase(
                os.path.abspath(os.path.join(os.path.dirname(path), target) if target else path)
            )
            links += 1
            if target and not target.endswith(".html"):
                # The style sheet, the icon: a file, which must be there.
                if not os.path.isfile(full):
                    broken.append(f"{os.path.relpath(path, out)}: {href}")
            elif full not in anchors or (anchor and unquote(anchor) not in anchors[full]):
                broken.append(f"{os.path.relpath(path, out)}: {href}")
    if broken:
        shown = "\n".join(broken[:10])
        problems.append(
            f"the {label}: {len(broken)} of its {links} links lead nowhere:\n{shown}"
        )
        return False
    log.append(f"SAME {label} ({len(pages)} pages, {links} links)")
    return True


KINDS = {
    "hexicon": "sources",
    "english": "sources",
    "toml": "sources",
    "css": "sources",
    "transcript": "transcripts",
    "document": "documents",
    "report": "reports",
    "walkthrough": "printed",
}


def check_page(folder, page, names, problems):
    """Check a page's blocks against what the named examples are; return
    how many there were."""
    shown = os.path.relpath(os.path.join(folder, page), os.path.join(ROOT, "docs"))
    shown = shown.replace(os.sep, "/")
    lines = text(os.path.join(folder, page)).split("\n")
    blocks = 0
    i = 0
    while i < len(lines):
        fence = re.match(r"^```(\w*)\s*$", lines[i])
        if not fence:
            i += 1
            continue
        kind, start = fence.group(1), i + 1
        j = start
        while j < len(lines) and lines[j] != "```":
            j += 1
        block = "\n".join(lines[start:j]) + "\n"
        where = KINDS.get(kind)
        if where is not None:
            blocks += 1
            if not any(
                block in whole
                for name in names
                for whole in MATERIAL.get(name, {}).get(where, [])
            ):
                problems.append(
                    f"{shown}:{start}: this {kind} block is in no example"
                    f" it is checked against:\n{block}"
                )
        i = j + 1
    return blocks


def significant(line):
    """Whether a line of source is one a reader has to write: not blank,
    not a comment, and not only punctuation, such as a lone ';'."""
    stripped = line.strip()
    if not stripped or stripped.startswith(("//", "/*", "*", "#")):
        return False
    return re.search(r"[A-Za-z0-9]", stripped) is not None


def shown_lines(page):
    """Each line of a tutorial page's source blocks, stripped."""
    shown, kind = set(), None
    for line in text(os.path.join(TUTORIAL, page)).split("\n"):
        if kind is None:
            fence = re.match(r"^```(\w*)\s*$", line)
            if fence:
                kind = fence.group(1)
        elif line == "```":
            kind = None
        elif KINDS.get(kind) == "sources":
            shown.add(line.strip())
    return shown


def check_continuity(problems):
    """A chapter of the tutorial has to show every line of source its
    game adds or changes, so that a reader who writes what each chapter
    shows has the game its step has. Each line that steps/NN has, and
    steps/NN-1 has not in that place, has to be in a block of chapter
    NN; blank lines, comments, and lone punctuation are left out."""
    if not os.path.isdir(STEPS):
        return
    pages = {}
    for page in os.listdir(TUTORIAL):
        chapter = re.match(r"^(\d+)-.*\.md$", page)
        if chapter:
            pages[chapter.group(1)] = page
    previous = None
    for step in sorted(os.listdir(STEPS)):
        folder = os.path.join(STEPS, step)
        if not os.path.isdir(folder) or step not in pages:
            continue
        shown = shown_lines(pages[step])
        for file in sorted(os.listdir(folder)):
            if not file.endswith((".hxn", ".hxh", ".toml", ".css")):
                continue
            new = text(os.path.join(folder, file)).split("\n")
            before = os.path.join(previous, file) if previous else None
            old = text(before).split("\n") if before and os.path.exists(before) else []
            matcher = difflib.SequenceMatcher(None, old, new, autojunk=False)
            for tag, _, _, first, last in matcher.get_opcodes():
                if tag not in ("replace", "insert"):
                    continue
                for number in range(first, last):
                    line = new[number]
                    if significant(line) and line.strip() not in shown:
                        problems.append(
                            f"tutorial/{pages[step]}: steps/{step}/{file}:{number + 1}"
                            f" is in no block of the chapter: {line.strip()}"
                        )
        previous = folder


def check_pages(guide, steps, problems):
    blocks = 0
    for page in sorted(os.listdir(GUIDE)):
        if page.endswith(".md"):
            blocks += check_page(GUIDE, page, guide, problems)
    if os.path.isdir(TUTORIAL):
        for page in sorted(os.listdir(TUTORIAL)):
            if not page.endswith(".md"):
                continue
            chapter = re.match(r"^(\d+)-", page)
            if chapter:
                name = "tutorial/" + chapter.group(1)
                if name not in steps:
                    problems.append(f"tutorial/{page}: there is no steps/{chapter.group(1)}")
                    continue
                blocks += check_page(TUTORIAL, page, [name], problems)
            else:
                blocks += check_page(TUTORIAL, page, steps, problems)
    print(f"{blocks} blocks checked")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--accept", action="store_true")
    parser.add_argument(
        "--hexicon",
        # Where cargo builds: target/, unless CARGO_TARGET_DIR says elsewhere.
        default=os.path.join(
            os.environ.get("CARGO_TARGET_DIR", os.path.join(ROOT, "target")),
            "release",
            "hexicon" + EXE,
        ),
    )
    args = parser.parse_args()
    guide, steps, examples = [], [], []
    for name in sorted(os.listdir(EXAMPLES)):
        source = os.path.join(EXAMPLES, name)
        if os.path.isdir(source):
            guide.append(name)
            examples.append((name, source))
    if os.path.isdir(STEPS):
        for name in sorted(os.listdir(STEPS)):
            source = os.path.join(STEPS, name)
            if os.path.isdir(source):
                steps.append("tutorial/" + name)
                examples.append(("tutorial/" + name, source))
    # Each example on a thread of its own: the work is the hexicon
    # processes it runs, which go on side by side.
    def check(example):
        name, source = example
        found, log = [], []
        check_example(name, source, args.hexicon, args.accept, found, log)
        return found, log

    def reference(check):
        found, log = [], []
        check(args.hexicon, found, log)
        return found, log

    problems = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=os.cpu_count() or 4) as pool:
        written = [
            pool.submit(reference, check_reference),
            pool.submit(reference, check_library_reference),
            pool.submit(reference, check_choices_reference),
        ]
        for found, log in pool.map(check, examples):
            for line in log:
                print(line)
            problems.extend(found)
        for future in written:
            found, log = future.result()
            for line in log:
                print(line)
            problems.extend(found)
    check_pages(guide, steps, problems)
    check_continuity(problems)
    for problem in problems:
        print("DIFF " + problem)
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
