# Hexicon Language Plan

Status: draft for discussion, 2026-11-23

## Goal

Hexicon's own language is TADS 3 with the changes that writing games in it has shown are worth making, and room to keep growing apart from it. It is the language of the Hexad library ([hexad-plan.md](hexad-plan.md)) and of new games.

The long-term direction (2026-11-23) is that Hexicon becomes its own thing, as if it had always been, and TADS 3 is retired: TADS 3 gave Hexicon its foundation, not its identity. Hexicon may in the end not play TADS 3 games at all. Until then, TADS 3 stays as it is. Every existing game and library keeps compiling and running exactly as it does with the reference, because that comparison is what checks the compiler and the VM. [Retiring TADS 3](#retiring-tads-3) says when that can change.

## Decided

- Source files are `.hxn` and projects and libraries are `hexicon.toml` (2026-11-23).
- Hexad starts from adv3Lite and lives in this repository as the built-in library ([hexad-plan.md](hexad-plan.md)).
- Nothing in Hexicon's own language keeps a TADS name for its own sake. Names such as `t3GetGlobalSymbols` get Hexicon names.

## Retiring TADS 3

TADS 3 is retired in stages, each one bought by having something else take over its job of checking the toolchain.

1. **Now: both.** The reference comparison is the backbone of testing, and Hexicon's language is checked by lowering to TADS 3.
2. **Hexicon checks itself.** The converter's round trip is done. Hexad, the converted games, and Hexicon's own conformance programs have recorded transcripts that serve as Hexicon's own regression tests. Hexicon's language and library use no TADS names. TADS 3 is now a compatibility mode kept apart from the rest, in its own crate or module, so that nothing in Hexicon's own code carries its names or its quirks. Begun (2026-11-24): Hexicon ships its own system library and headers (`lib/system`, built into the compiler), so a game builds with nothing from TADS 3 installed, and they and Hexad have Hexicon's own names (change 0). TADS 3 games build on an installed TADS 3. Hexad is built in too, and `hexicon new <folder>` starts a game on it that builds and plays with the `hexicon` program alone.

   Hexicon's own regression tests, begun (2026-11-24): `tests/programs` holds the compiler's 534 test programs (`tools/compile-tests`, and those `gen-cases.py` writes) converted to Hexicon, each with a fingerprint of its image, its messages, and what it prints. They were recorded once against the reference: each was kept only if the reference's build and run of the original did what Hexicon's build and run of the converted program did. `tools/program-check.py` checks them in seconds with nothing but `hexicon`. Recording them found a compiler bug the comparisons had missed: an object declared `transient` and modified in another source file was not transient (I Am Prey, built from its sources, showed it). The converter now also gives an `intrinsic` declaration Hexicon's identifier (`intrinsic 'tads-gen/030008'` is `intrinsic 'hexicon-gen/030008'`), for programs that declare the built-in functions themselves.

   Decided with it: the reference is no longer the backbone of testing. Matching a game's original `.t3` proved not worth it: of the games whose sources we have, each was a different version from its `.t3`, or written for an older library, or missing files. Built from the same sources by the reference compiler, Mrs Pepper, Ruins, and I Am Prey gave images identical to Hexicon's (I Am Prey once the bug above was fixed). From here, a game that builds and plays is a test, its transcript recorded, and new games written in Hexicon are the main source of tests. The comparisons with the reference still run, as an extra check, until what is recorded covers enough.

   The break, step 1 (2026-11-24): the comparisons with the reference are removed, with the TADS 3 test programs, the generators that wrote them, `tools/reference` (the reference's toolchain and a C++ token lister), the conformance runner, and the tools that read the reference's files: the benchmark, the explorer, and the generators of the VM's tables. The tables stay, as data (character sets, case folding, character types, and time zones). What testing is left needs only Hexicon: the unit tests, `tests/programs`, the guide's games (`tools/doc-check.py`), and Airport and the exercises of adv3Lite's manual, in Hexicon and kept outside the repository, played on Hexad by `tools/game-check.py`. For those, `hexicon run --clock` starts the clock at a given time and moves it on a millisecond at each reading, so that a game showing the time of day plays the same on every run. Steps 2 and 3 take TADS 3 out of the compiler and out of the VM (which then runs only games Hexicon builds).

   The break, step 2c (2026-11-24): a project is a manifest, and a library a folder with a manifest or a manifest of its name. TADS 3's project files (`.t3m`) and libraries (`.tl`) are no longer read, nor `-FL`, `-FI`, and `TADSLIB`, which pointed at a TADS 3 installation, nor the options of `t3make` that did nothing in Hexicon (`-a`, `-nobanner`, `-q`, `-errnum`, `-statprefix`, `-Fy`, `-Fo`, `-FC`). The system library is the one built in, or one named `system` in a folder `-Fs` or `HEXICON_LIB` names. A source named without an extension is a `.hxn` file, and a game is a `.hxg` file, from the command line too. That mended a bare `hexicon build start.hxn`, which looked for the system library's `_main.t` and failed. The fuzzer's probe program is Hexicon's (`probe.hxn`).

   The break, step 2b (2026-11-24): the TADS 3 dialect is removed (see "Two dialects, one compiler"). The compiler's unit tests are Hexicon programs, with Hexicon's names and words; those that compared the dialects keep their Hexicon half.

   The break, step 2a (2026-11-24): `hexicon convert` is removed. It did its work: Hexad, the system library, and the games kept for testing were made Hexicon with it. A game written in TADS 3 is now rewritten in Hexicon by hand, which suits the plan to rewrite games rather than run them. Where this plan speaks of the converter, that is what it did at the time.
3. **Hexicon's VM goes its own way.** When a feature needs a change that T3 images cannot have, such as a new image format or a different object model, TADS 3 support is either dropped or kept as a frozen loader for old images. That is decided then, knowing what it costs. The games in the playground are all TADS 3 games, and dropping TADS 3 means they no longer play. Begun (2026-11-24): what Hexicon builds is a Hexicon image, with its own signature and names (below, under change 0). Decided with it: running TADS 3 games is no longer a goal. Games are to be rewritten in Hexicon from their sources instead. The break, step 3 (2026-11-24): the VM reads only Hexicon images. A T3 image (`.t3`) or a state a T3 VM saved is "not a game file", and the VM binds the built-in functions and the class of the program's objects by Hexicon's names alone (`hexicon-gen`, `hexicon-object`, `StackInfo`). The playground's TADS 3 games no longer play. What is left of TADS 3 is in the design (category 3: the image's layout and instruction set, the built-in classes' names and versions, the VM's error codes) and in what the VM matches of the reference while it runs (how it counts memory for collecting garbage, and the reference's quirks that programs can see).

Stage 2 has to come before stage 3. Without the reference or tests of its own, nothing would tell us that the compiler or the VM is right.

## Two dialects, one compiler

Until 2026-11-24 (the break, step 2b) the compiler had two dialects, as this section describes. Now it has one: every source is Hexicon, whatever its extension, and what is said below of Hexicon files is said of all. A source is told it is Hexicon's (`__HEXICON`); `__TADS3` and the reference's other predefined macros are gone. The compiler finds what it needs by Hexicon's names alone (`namedArg`, `ProgramObject`), the program's objects' class is `hexicon-object`, and every image is a Hexicon image. Checked names, Hexicon's wording, and the messages that show the source apply to every source. One message changed with it: a missing `;` on the line where the next object starts is said as the reference said it ("missing semicolon at end of object definition - found ..."), since "the object above" would be wrong there.

- **A source file is TADS 3 or Hexicon, and its extension says which.** TADS 3 files compile exactly as they do now, with the reference's quirks. Nothing in this plan changes them.
- **Both dialects compile to the same symbols, objects, and image.** A Hexicon file can use adv3Lite's classes, and a TADS 3 file can use what a Hexicon file defines. That makes the move gradual: a library or a game can change one file at a time.
- **Hexicon files drop behavior kept only for parity.** So far (2026-11-24) there are three such changes:
  - A warning is reported once. The reference reads each source twice and reports a warning from the first reading again in the second.
  - An `#if`, `#elif`, or `#line` with something after its expression is an error. The reference checks for the end of the line one token late, so `#if 1 2` passes there.
  - A postfix `++` or `--` is on the line of what it applies to, and a `+` that starts a line naming an object (`+ key: Key`) starts that object rather than adding to the line before. The reference reads both as carrying on the expression, which is how a missing `;` after an object becomes two messages about the next line.

  `'ab' + nil` already adds nothing in both dialects, since the reference's result depends on its memory. Messages for Hexicon files are in Hexicon's words and show the source (change 4). An included file is read in the dialect of the source that includes it.
- **The image is Hexicon's, laid out as T3's.** A Hexicon image starts with `HX-image` and names the VM's built-in functions and classes by Hexicon's identifiers (2026-11-24). Its blocks and their layout are still T3's. A feature that needs the VM's help gets it as an addition. A different layout is a decision for when a feature requires one, not before.

## How a language with no reference stays tested

Today every stage is checked against the reference. A Hexicon-only feature has nothing to compare against, so the checking has to come from somewhere else. Three methods keep most of the byte-for-byte checking:

1. **Each change is defined by what it means in TADS 3.** A change has a lowering: the TADS 3 it stands for. Two programs, one written with the feature and one written out in TADS 3, must produce identical images. Anything that lowers is checked byte for byte, the way the compiler is checked now.
2. **A converter rewrites TADS 3 source as Hexicon source** (`hexicon convert`). It is checked by a round trip: adv3, adv3Lite, Airport, and Ditch Day are converted and compiled, and each image must be identical to the original's when the program is not preinitialized. With preinitialization, each game must play the same. The same tool is how authors move their games, so the check is also what lets them trust it.
3. **Changes that do not lower are tested as the VM's own features are,** with unit tests and conformance programs of our own. The aim is to keep this group small.

## File extensions

| What | TADS 3 | Hexicon |
|---|---|---|
| Source | `.t` | `.hxn` |
| Header | `.h` | `.hxh` (2026-11-30), so that no editor takes Hexicon's headers for C's. None needed once modules exist (below). `#include` takes a file of any name, so a `.h` can still be included. |
| Library manifest | `.tl` | `hexicon.toml` |
| Project | `.t3m` | `hexicon.toml` |
| Game (the image) | `.t3` | `.hxg` (2026-11-24), a Hexicon image: T3's layout under its own signature, `HX-image`. Since step 3 of the break, `hexicon run` and the web player take nothing else |
| Saved game | `.t3v` | `.t3v` while the format is T3 |

The obvious names are taken: `.hex` is Intel HEX and `.hx` is Haxe. As far as I know, `.hxn` is not in common use.

One manifest format for games and libraries replaces `.t3m` and `.tl`, and their command-line options (`-D`, `-I`, `-lib`, `-o`). It is in the spirit of `Cargo.toml`, and it fits the goal of a modern toolchain. `hexicon build` reads `hexicon.toml` in the current folder by default, before `makefile.t3m`. It can also be given a manifest with `-f`, a folder holding one, or a `.toml` file among its arguments.

A game's manifest is read by turning it into the options a project file would give, so it builds what the same `.t3m` builds:

```toml
[game]
name = "Airport"                         # not used yet
sources = ["start", "gatearea", "plane", "npcs"]
libraries = ["system", "adv3Lite"]       # or { name = "adv3Lite", exclude = ["scene"] }
# or, where the order of libraries and sources matters, one list:
# modules = [{ library = "system" }, "reflect.t", { library = "adv3/adv3" }, "main"]
image = "airport.hxg"                    # default: the first source's name, as .hxg
resources = ["pics"]                     # as after --resources: file, or file=name

[defines]                                # -D; true is -D NAME, false is -U NAME
LANGUAGE = "english"

[build]
preinit = true                           # --preinit and --no-preinit
debug = false                            # -d
warnings = true                          # --no-warnings when false
warnings-as-errors = false               # --warnings-as-errors
verbose = false                          # -v
source-text-group = false                # --source-text-groups
charset = "cp1252"                       # --charset
include-paths = ["include"]              # -I
library-paths = ["../libs"]              # --library-path
system = true                            # false is --no-system: no system library
```

A library's manifest says what a `.tl` says:

```toml
[library]
name = "adv3Lite Library"
sources = ["action.t", "actions.t"]      # ...
libraries = ["$(LANGUAGE)"]              # $(NAME) is a macro's value, as in a .tl
# or modules = [...], as for a game, where the order matters
resources = ["webuires"]
header = "advlite.h"                     # what `import adv3Lite;` gives a file
text-tags = ["p", "reveal"]              # the tags its output filters read in a
                                         # game's text (<.p>), besides its StyleTags
object-tags = ["reveal", "convnode"]     # the tags whose argument is an object's
                                         # name, which the build checks
object-keys = ["revealed", "ConvNode"]   # where a key is an object: a string
                                         # given there is an error

[needs]                                  # needmacro
LANGUAGE = "this selects the language the library uses"
```

- **A source named without an extension is a `.hxn` file.** A TADS 3 source in a manifest is named with its `.t`.
- **A module is named without its extension**, as in a `.tl` or `.t3m`. Programs can see the names, so this keeps images the same.
- **A library is a folder with a manifest, a `.toml` manifest, or a `.tl` file, named without its extension.** A library named `adv3Lite` is `adv3Lite/hexicon.toml`, `adv3Lite.toml`, or `adv3Lite.tl`, looked for in that order where its name says and then along the library paths. A manifest can sit beside other libraries this way, as adv3Lite's several `.tl` files do in one folder. Any kind can be built on any other.
- **The order of sources and libraries is kept.** With `sources` and `libraries`, a game's libraries come before its sources and a library's sources before its libraries, as is usual. A `modules` list gives any other order, which a project such as Ditch Day's needs, since the order shows in the image.
- **A name the manifest does not know is an error**, so a misspelled key is not silently ignored.
- **`header` is Hexicon's own** (milestone 5): the file a Hexicon source gets when it imports the library, relative to the library's folder. A `.tl` has none.

`.t3m` and `.tl` stay accepted for TADS 3 projects.

## What earns a change

- **It removes a common kind of mistake or a lot of ceremony.** A change that is only a different spelling is not worth the move.
- **A TADS 3 author can read Hexicon source on sight.** These stay as they are:
  - objects and classes, the `+` location syntax, and templates;
  - double-quoted strings that print, `<<...>>`, and `<<one of>>`;
  - `modify` and `replace`;
  - `nil`.
- **It lowers to TADS 3 where it can,** for the testing reasons above.

Since the break, a clearer word is reason enough to rename: see [vocabulary.md](vocabulary.md).

## Candidate changes

These are in rough order of value for the cost. The syntax shown is illustrative only; settling it is part of each change's own design.

### 0. Hexicon names for the built-in functions and classes

The VM's function sets are bound by their identifiers (`hexicon-vm/010006`, `hexicon-gen/030008`), not by the names a header gives their functions. A header written for Hexicon can give the same functions new names. The identifiers themselves changed with stage 3 of retiring TADS 3 (below).

Done (2026-11-23) for the functions and constants. `#include <hexicon.hxh>` gives these names:

| TADS 3 | Hexicon |
|---|---|
| `t3RunGC` | `collectGarbage` |
| `t3SetSay` | `setSay` |
| `t3GetVMVsn` | `vmVersion` |
| `t3GetVMID` | `vmId` |
| `t3GetVMBanner` | `vmBanner` |
| `t3GetVMPreinitMode` | `inPreinit` |
| `t3DebugTrace` | `debugTrace` |
| `t3GetGlobalSymbols` | `globalSymbols` |
| `t3AllocProp` | `newProperty` |
| `t3GetStackTrace` | `stackTrace` |
| `t3GetNamedArg` | `namedArg` |
| `t3GetNamedArgList` | `namedArgList` |
| `tadsSay` | `print` |
| `T3DebugCheck`, `T3DebugBreak`, `T3DebugLog` | `DebugTraceCheck`, `DebugTraceBreak`, `DebugTraceLog` |
| `T3SetSayNoFunc`, `T3SetSayNoMethod` | `SetSayNoFunc`, `SetSayNoMethod` |
| `T3GlobalSymbols`, `T3PreprocMacros` | `GlobalSymbolTable`, `MacroTable` |
| `T3GetStackLocals`, `T3GetStackDesc` | `StackTraceLocals`, `StackTraceDesc` |
| `T3MacroHasArgs`, `T3MacroHasVarargs` | `MacroHasArgs`, `MacroHasVarargs` |

None of the new names is defined anywhere in adv3, adv3Lite, the system library, Airport, or Ditch Day. `say` was not used for `tadsSay`, because both libraries define a `say` function of their own.

**Hexicon's own system library** (2026-11-24) has these names, and no others, and its own names for the rest:

| TADS 3 | Hexicon |
|---|---|
| `tads.h` | `hexicon.hxh`, which brings in the rest as `tads.h` did |
| `t3.h`, `tadsgen.h`, `tadsio.h`, `tadsiox.h`, `tadsnet.h`, `t3test.h` | `vm.hxh`, `general.hxh`, `io.hxh`, `ioext.hxh`, `net.hxh`, `vmtest.hxh` |
| `TadsObject` | `ProgramObject` |
| `T3StackInfo` | `StackInfo` |
| `FileTypeT3Save`, `FileTypeT3Image` | `FileTypeSave`, `FileTypeGame` |
| `TADS_IO_HEADER`, `_tads_io_say`, `TADS_INCLUDE_NET` | `HEXICON_IO_HEADER`, `_hexicon_io_say`, `HEXICON_INCLUDE_NET` |
| `t3test_get_obj_id` and the rest | `vmTestObjId`, `vmTestObjGcState`, `vmTestCharCode` |
| `__TADS3`, `__TADS_VERSION_MAJOR`, ... (predefined) | `__HEXICON`, `__HEXICON_VERSION_MAJOR`, `__HEXICON_VERSION_MINOR`, for a Hexicon source |

Its sources are Hexicon's (`.hxn`), and it ships `reflect` as well as the five a game always has.

**The image's names are Hexicon's too (2026-11-24).** The system library declares the VM's function sets and the class of the program's objects by Hexicon's identifiers, with the same versions:

| T3's | Hexicon's |
|---|---|
| `t3vm`, `t3vmTEST` | `hexicon-vm`, `hexicon-vm-test` |
| `tads-gen`, `tads-io`, `tads-io-ext`, `tads-net` | `hexicon-gen`, `hexicon-io`, `hexicon-io-ext`, `hexicon-net` |
| `tads-object` | `hexicon-object` |
| `StackInfo` exported as `'T3StackInfo'` | exported as `StackInfo` |
| an image's signature, `T3-image` | `HX-image` |
| a saved game's, `T3-state-v000A` | `HX-state-v000A` |
| the input font, `tads-input` | `hexicon-input` |

A game built on Hexicon's system library has no TADS names in its image. At first the compiler also wrote `T3-image` for a program built on a TADS 3 installation's library, for the comparisons with the reference, and the VM took both names and both signatures. Since the break (steps 2b and 3), every image is a Hexicon image, and the VM takes nothing else. The other built-in classes' identifiers (`string`, `list`, `vector`, and the rest) never named TADS, and are unchanged.

**Decided with it (2026-11-24): converted games move fully.** What is built in is Hexicon's alone. `hexicon convert` rewrites a game onto Hexicon's names, headers included, and it builds on the built-in system library with nothing installed. A TADS 3 game builds unconverted when pointed at a TADS 3 installation (`-FL`, `-FI`), as the reference checks do. The compiler takes either name for what it calls itself (`t3GetNamedArg` or `namedArg`, `TadsObject` or `ProgramObject`).

What was found before that, when `hexicon.hxh` gave TADS 3's headers a second set of names. All of it was settled by Hexicon's own system library, above (checked 2026-11-29): `hexicon.hxh` includes Hexicon's headers (`vm.hxh`, `general.hxh`, `io.hxh`, `systype.hxh`), `tadsSay` is declared nowhere, and `TadsObject` and `T3StackInfo` are `ProgramObject` and `StackInfo`.

- **`hexicon.hxh` is part of the compiler**, with the rest of the system library (`lib/system`, built in since 2026-11-24). It is now the system header itself. An `#include` that finds nothing on the include path looks among the compiler's own headers last, so a file of the same name on the include path comes first. Messages place it in `<hexicon>/system/hexicon.hxh`. Because it is built in, it works wherever the compiler does, in WebAssembly too.
- **A function set can be declared twice in one program, under different names.** The reference accepts it, and gives the image one entry for the set; the second declaration only adds names. Declaring the same name again in the same place is accepted too. So `hexicon.hxh` and `tads.h` can be included together, which Hexad needs while its sources still include `advlite.h`.
- **`hexicon.hxh` includes the reference's `tadsgen.h`, `tadsio.h`, and `systype.hxh`**, whose names are already neutral, rather than copies of them. So `tadsSay` is still declared beside `print`, until Hexicon has its own copies of the system headers.
- **An intrinsic class cannot be renamed this way.** The reference says "intrinsic class has been previously defined as \"TadsObject\"" when a second name is given to one. `TadsObject` keeps its name for now. Authors rarely write it, since `object` and `class` stand for it. `T3StackInfo` is a class in the system library's `_main.t`, not in a header, so renaming it waits for Hexicon's own system library.
- **The check is a lowering check.** The same program written with each set of names gives an identical image (a unit test, and a test program that calls most of the renamed functions). With preinitialization, one object's number differs, because the build gives preinitialization the program's symbols and macros, and the two programs define different names.

### 1. Names the compiler checks

TADS 3 creates a property the first time any source names it, so a misspelling is silent. If a game says `isTakable` where the library means `isTakeable`, the object simply never gets the property and the test is `nil`. `dobjFor(Takee)` is the same mistake at the scale of a whole handler: it defines `verifyDobjTakee` and the rest, and nothing ever calls them. The reference never warns about either.

Once a program is linked, the compiler knows every property that anything defines, assigns, or declares. A property that is only ever read is almost always a misspelling. Hexicon files get a warning for it, with the nearest defined name as a suggestion. A program that builds property names at run time can declare them. The check changes no code, so there is nothing to lower.

As built (milestone 3), the check is the other way round. A misspelled *read* is already reported, as an undefined symbol, because a name that nothing defines is not a property at all. What is silent is a misspelled *definition*: `isTakable = nil` defines a property that nothing reads, and the library's `isTakeable` keeps its inherited value. So the compiler reports a value given in a game's own Hexicon source to a property that:

- nothing in the program reads, by name or by address (`&name`, which is how libraries ask whether a hook is defined);
- no library gives a value, and no source declares (`property name;`);
- is one slip from a property the program does read: a letter left out, added, or changed, two swapped, or a difference of case. Names that differ only in a final `_` or a final digit are a family, not a slip.

```
warning: "isSwitchabel" is given a value here, but nothing reads it
  --> start.hxn:94
   |
94 |     isSwitchabel = true
   |
   = did you mean "isSwitchable"?
```

Libraries' sources are not checked: a library defines properties for games to read, and which it reads depends on what a game includes. TADS 3 sources are not checked either.

### 2. Actions and their handlers as declarations, not macros

In both libraries an action is made with macros from `adv3.h` or `advlite.h`:

- `DefineTAction(Take)` makes the class and its property pointers;
- `VerbRule(Take)` makes the grammar;
- `dobjFor(Take)` is `propertyset '*DobjTake'`;
- `logical` is a macro too.

Because these are macros, the compiler does not know what an action is, and a mistake inside one is reported in the expansion. In Hexicon, an action and a handler are declarations the compiler understands:

```
action Take: TAction
    grammar ('take' | 'pick' 'up' | 'get') multiDobj | 'pick' multiDobj 'up';

Thing
    handle Take as dobj {
        preCond = [touchObj]
        verify { if (!isTakeable) illogical(cannotTakeMsg); }
        check { ... }
        action { ... }
    }
```

Each declaration lowers to exactly what the macros produce today, so the images are identical. The main open question is that adv3 and adv3Lite lower handlers to slightly different property names. Two answers are possible: the library could declare its own lowering, much as templates are declared now, or Hexicon could support only Hexad's lowering.

As built (milestone 4, 2026-11-24), the syntax is:

```
action Take(dobj): TAction;
action PutIn(dobj, iobj): TIAction;
action Jump: IAction
    execAction(cmd) { ... }
;

Thing
    dobj Take {
        preCond = [touchObj]
        verify() { if (!isTakeable) illogical(cannotTakeMsg); }
        action() { actionMoveInto(gActor); }
    }
    dobj Search as LookIn
    iobj PutIn { ... }
;
```

- **An action** names the objects it takes (`dobj`, `iobj`, `aobj`, in that order) and its classes, and then has the properties of any object definition. It lowers to what adv3Lite's `DefineTIActionSub(PutIn, TIAction)` makes: the object, `baseActionClass = PutIn`, and for each stage and each object the property that names its handler (`verDobjProp = &verifyDobjPutIn`, `verIobjProp = &verifyIobjPutIn`, `remapDobjProp = ...`, in the macros' order). The objects are written out rather than worked out from the class, so the compiler needs to know nothing of Hexad's classes.
- **A handler** is the role and the action, then a block of the handler's methods and properties, which lowers to `propertyset '*DobjTake' { ... }`. `dobj Search as LookIn` handles one action as another of the same role, and lowers to the six methods `asDobjFor(LookIn)` makes. Anything that expands to a block can follow `dobj Search` instead, so adv3Lite's other redirecting macros (`asIobjFor`, `asDobjWithoutVerifyFor`) still work. A handler, like any property, ends without a semicolon.
- **The words are not reserved.** `action`, `dobj`, `iobj`, and `aobj` start these forms only when a name follows them, where nothing in TADS 3 could, so a property called `action` or a local called `dobj` is still a name.
- **The lowering is to tokens.** The parser reads the tokens the macros would have made, each given the place of the form, so messages and the debugger's line records are the same as the macros give.
- **Verb rules** (2026-11-24, milestone 6). `VerbRule(Ring) 'ring' singleDobj : VerbProduction action = Ring` is now:

  ```
  verb Ring 'ring' singleDobj:
      verbPhrase = 'ring/ringing (what)'
      missingQ = 'what do you want to ring'
  ;
  verb LookAtWhat for Examine ('look' | 'l') 'at' singleDobj: ... ;
  modify verb Jump ('jump' | 'leap'): ;
  replace verb Take ('take' | 'grab') multiDobj: ... ;
  ```

  The name is the rule's, and its action's unless `for` names another. The words end at the colon, which needs no more than that: a grammar rule's words have no colon of their own, though they can have a name followed by `(`, so the properties cannot be told from them by their look. A rule lowers to `grammar predicate(Ring): 'ring' singleDobj : VerbProduction action = Ring`, which is what the macro makes. After `modify`, a rule keeps its class and action, so it lowers to `modify grammar predicate(Jump): ... :`, with `action =` only if `for` gives one; with no words, it keeps its words. After `replace`, a rule lowers as a new one does. The keyword is `verb` and not `grammar`, which already starts a grammar production in TADS 3 (`grammar Ring: ...` defines a production called `Ring`). Like `action`, `verb` starts the form only when a name follows it.
- **The lowering is adv3Lite's, and so Hexad's** (open question 2). A Hexicon file on adv3 can use the handler form, but adv3's own macros also check the action's name in a debug build, which this does not.

### 3. Modules instead of headers

Every file of a TADS 3 game starts with `#include <adv3.h>` or `<advlite.h>`, and every name in the game and its library shares one namespace. Hexicon files would say `import hexad;` instead. That brings in the library's declarations (templates, actions, and the macros that remain) without pasting text, and a name that clashes can be qualified. Names in the image stay global, made unique where they need to be, so modules lower without a VM change. The preprocessor stays for conditional compilation.

As built (milestone 5, 2026-11-24), the first step of this, decided as the one to take now:

```toml
# lib/hexad/hexicon.toml
[library]
name = "Hexad"
header = "advlite.h"
```

```
// start.hxn
import hexad;
```

- **A library names its interface.** `header` in its manifest is the file a source gets by importing it. `import hexad;` is the library a build names `hexad` (its folder, or its `.toml` file's name), and gives the file that header, read exactly as `#include` reads it. So the program, and its image, are the same.
- **Only what is in the build can be imported.** `import hexad;` with no Hexad in the build says `import hexad: no library "hexad" in this build`. A library with no `header` (any `.tl`) says it has none to import.
- **An import is a line of its own** (`import name;`) in a Hexicon source, read by the preprocessor as a directive is, and skipped in a block `#if` leaves out. Importing a library twice in one file is importing it once.
- **What it buys now** is that games no longer name a library's files: what sits behind `import` is the library's to change. **What it leaves for later:**
  - **A compiled interface:** the header read once per build and its macros, templates, and declarations reused by each importing file, rather than read again by every one (Airport's build reads `advlite.h` once for each of its 50 or so modules). The language and the images stay as they are.
  - **Namespaces:** qualified names and clashes made unique. Large, and at odds with libraries that find objects and macros by their global names while a program runs, so they are listed here only so as not to close them off.
  - **The converter** does not yet write `import`: a converted adv3Lite game is on the converted adv3Lite, whose manifest, made from a `.tl`, names no header. Games on Hexad write `import hexad;`.

### 4. Messages written for the reader

Hexicon files get messages with the line of source itself, and they come from declarations rather than from inside a macro expansion. TADS 3 files keep the reference's messages, which the comparison checks.

As built (2026-11-24):

- **The form.** `hexicon build` shows a problem in a Hexicon source as what it is, where, the lines of source, and a note:

  ```
  error: the object above ends without a ';'
    --> start.hxn:40
     |
  40 |     "A battered tin box, wedged between two rocks. "
  41 |
  42 | ++ brassKey: Key 'small brass key'
     |
     = each object ends with ';', and the next starts here
  ```

  A message is shown once. After a string with no end, the rest of that file's messages follow from it, so they are counted rather than shown. A TADS 3 source's messages keep the reference's form, `start.t(42): error: ...`.
- **The words.** The compiler finds problems as the reference does and says them in its words. For a Hexicon source, `crates/hexicon-compiler/src/wording.rs` says the common ones again: names not defined, names defined twice, strings with no end, objects with no `;` or `}`, a definition that cannot start, an include not found, values that fit no template, and the three warnings about local variables. A message not in its table keeps the reference's words.
- **What the parser knows.** A missing `;` after an object is said where the object ends, with the next object's first line, rather than as two messages about that line. The dialect's reading of `++` and `+` at the start of a line makes that possible (see "Two dialects").
- **Suggestions.** A name that is not defined anywhere gets the program's name it is one slip from, by the same rule as checked names: `"weigth" is not defined anywhere`, `did you mean "weight"?`.
- **Not yet.** The column, and messages from inside a macro's expansion, which keep the line of the macro's use.

### Later, and only if wanted

- Optional type annotations (`isTakeable: bool`), checked by the compiler and erased in the image.
- Pattern matching over lists and objects.

Both are large and neither is needed for Hexad. They are listed so that the early changes do not close them off.

### 5. Where a program starts (done, 2026-11-28)

TADS 3's start was a module, `_main.t`, that the build added to every program unless told not to (`-nodef`, or a library's `system-main = false`), though the system library, which every manifest names, had it among its sources too; that called the program's `main` through a helper that tolerates its taking no arguments; it had a second entry, `mainRestore`, exported for an interpreter starting a program with a saved game, reached through a function pointer looked up in the symbol table; and it was a file of 1,532 lines that held, besides, every exception class, the initialization framework, stack traces, and the utilities. The user found it a kludge, and wanted Hexicon to diverge from TADS where it can (2026-11-28). Now:

- **Every program is built on the system library**, the whole of it, first, whether its manifest names it or not, as a language's standard library is; a manifest that names it has it where it says, once. `--no-system`, or `system = false` in a manifest's `[build]`, builds without it, for a program that defines its own `_main`: the compiler's test programs. `-nodef` and `system-main` are gone.
- **One entry.** The virtual machine calls `_main(args)`, in the system library, which initializes the program and calls its `main(args)` (or `main()`), again after each RESTART. The restore entry is gone from the VM, the system library, and Hexad: nothing called it, as no host starts a program with a saved game; if one does, that is designed then. A program with no `main` is told so when it is built: "the program has no main(args) function, which the system library calls when it starts", where it was an unresolved external reference.
- **The system library by what each part is for:** `lifecycle.hxn` (the entry, restart, the default output, and what is done at exit), `initobjects.hxn` (`PreinitObject` and `InitObject`), `exceptions.hxn` (with stack traces), and `utilities.hxn`. (Their names were chosen not to clash with a game's, when no module of a game could share a library's name; since the next change, that no longer matters.)
- Games play the same. A stack trace of Hexad Fixes' RECURSE counts one level fewer in the built-in libraries, where `_main` no longer goes through `_mainCommon`.

### 6. Source files as they are (done, 2026-11-28)

Two habits of TADS 3's that came along by inertia, found in a survey of what was left (2026-11-28):

- **`#charset "us-ascii"`** opened 123 of the library's files. Hexicon reads a source as UTF-8 unless it says otherwise, so the lines said nothing; and three files were not in what they said, but in Windows' Latin-1, each for one character in a comment (`misc.hxn`'s pound sign, `thing.hxn`'s curly apostrophe, `httpreq.hxh`'s accented letter). The three are UTF-8, and the lines are gone. `#charset` still works, for a source that is not in UTF-8.
- **No two modules could have one name**, wherever their files were, "as their object files would be one file". Hexicon compiles a program in memory and has no object files, and a module's name is used only as the `sourceTextGroupName` of a program that asks for source text groups, which two can share. The rule reserved every name of Hexad's 45 files (`status`, `score`, `events`, `input`, `main`, and the rest) and of the system library's from every game. Now two files of one name in different folders are two modules, and what is refused is one file among the sources twice ("is among the sources twice"), which would define everything in it twice. A game with its own `status.hxn` and `score.hxn` built, played, and built for debugging.

### 7. The command line's options (done, 2026-11-28)

`hexicon build` took `t3make`'s options: words after one dash (`-Fs`, `-nopre`, `-pre`, `-nosystem`, `-w0`, `-w1`, `-we`, `-Gstg`, `-cs`, `-res`, `-norecurse`, `-source`, `-lib`, `-test`) and letters that are not a compiler's (`-x`, `-with`); `hexicon run` had words after two dashes, but run together as TADS's interpreters write them (`--norand`, `--nomore`), and `-I` for its script, which is a folder for included files to `build`. The user chose one style (2026-11-28): the letters every compiler has stay (`-f`, `-o`, `-I`, `-D`, `-U`, `-d`, `-v`), and every other option is a word after two dashes, named as the manifest names it, with its value after `=` or in the next word, as gcc, cargo, and git write theirs:

- `build`: `--library-path`, `--charset`, `--preinit` and `--no-preinit`, `--no-system`, `--warnings`, `--no-warnings`, and `--warnings-as-errors`, `--source-text-groups`, `--source`, `--library` with `--exclude` and `--include` after it, `--test`, and `--resources` with `--recurse` and `--no-recurse` among them (in a manifest's `resources` list too).
- `run`: `--no-random`, `--no-pause`, and `--script` (no `-I`); `test` and `preprocess` take `--library-path` and `--charset` as `build` does.

No old spelling is kept: each is an unknown option, which a test checks with the long form and `=`. The tools that run Hexicon (program-check, game-check, doc-check, `hexicon test`) use the new ones, and with them every check is the same. Dated records, here and in the other plans, keep the options of their time.

### 8. The names an object can't have (done, 2026-11-29)

The tutorial's car could not be called `car`: `"car" is already the name of a property, so it cannot also name an object`. A name was one thing's throughout a program, as in TADS 3, and every property's name was taken from every object, the library's properties included. The user worried about it (2026-11-29).

**What `car()` was.** A list's first element, as Lisp names it; `cdr()` was the rest of the list. `[1, 2, 3].car()` was 1, and `.cdr()` was `[2, 3]`. Of an empty list, each was nil. Both were the VM's own list methods, numbers 7 and 8. Hexad used them six times, one `car()` and five `cdr()`s: a character's route, the two debugging ASSERT commands, a message's arguments, and a location's history. The guide's language example used both, once, in a line its page quotes. No game in the playground used either.

**`car` was not alone.** Trying ordinary nouns as objects' names found these taken:
- **by the built-in methods:** `car`, `match`, `find`, `sort`, `join`, `split`, `length`;
- **by Hexad's properties:** `first`, `location`, `name`, `desc`, and every other word Hexad uses as a property name.

**The options were:** A, remove `car()` and `cdr()`; B, let an object's name take a word that is a property's; C, both. Recommended C, and the user chose it (2026-11-29).

**A: `car()` and `cdr()` are gone.** They are gone from the VM's list class, whose later methods are numbered down by two, and from the system library's declaration of it. Hexad's uses read `lst[1]` and `lst.sublist(2)`. A character's route keeps what it did for an empty route: nothing to take, and the route over. The guide's line shows `sublist(2)` and `sublist(2, 2)`. Renaming them to `head()` and `tail()` would have taken two more nouns.

**B: an object and a property can share a name.** The table of global names has the object, and the property is kept apart (`Program::hidden_props`), by the parser, by the merging of what each source makes known, and by the linker, in whichever order the two come.
- **On its own, the name is the object.** `match.isLit`, `[match]`, and `location = match` mean the object.
- **After a dot, after `&`, and where an object gives it a value, it is the property.** So is it in a template, a built-in class's list of methods, a grammar rule's properties, an export, and the properties the compiler needs by name.
- **In a library's code, where there is a `self`, the name alone is the property**, as it was before the game had the object. A library is written without a game's objects in mind: Hexad's methods that read `location` read their own, whatever a game calls its objects. A game's own code has no such rule. Its methods write `self.name` for a property that an object of the game is also called, since the compiler does not know a library's classes' properties when it compiles a game's source.
- **Giving the object a value is an error that says how to give the property one:** `"match" here is the object match, which can't be given a value; for this object's property, write self.match`.
- **Not done:** code compiled while the game runs (the debugger's) does not know the properties kept apart, and takes such a name for the object.

**Checked:**
- A scratch game had objects called `car`, `match`, `find`, `sort`, `join`, `split`, `length`, `first`, `location`, `name`, and `desc`. It built, its objects could be examined and taken, and Hexad's room listing, which reads `location` and `name`, was right.
- The compiler's tests gained three: a library and a game sharing names, the object defined before the property, and the error.
- program-check gained `hand/sharednames`, which runs objects called `match` and `length` beside the properties of those names.
- Two cases changed because what they tested is now allowed. `gen/e_addr2` (`&later`, then an object `later`) now builds. `gen/obj6` (an object `c` with a property `c`) now fails one line later, at `c = x`, with the new error. The other 49 cases' images changed only by the list methods' numbers.
- Every game plays as it did, and chapter 3 of the tutorial calls its car `car`.

## Open questions

1. How far should the language go? This plan is conservative: TADS 3 plus checks and declarations. A bolder language is possible, at the cost of the converter round trip and of authors reading it on sight. With TADS 3 to be retired, reading it on sight matters less over time than it does now.
2. Should handler syntax serve both libraries or only Hexad? With TADS 3 to be retired, Hexad alone is the likely answer. Decided (2026-11-24): the declarations lower as adv3Lite's macros do, which is Hexad's lowering.
3. Should a game be writable in English sentences, as Inform 7's are? Yes, as a prototype first (decided 2026-11-30), in [english-plan.md](english-plan.md): a controlled language for describing the world and its common rules, translated into Hexicon source an author can read, with blocks of the language for the rest. Every stage of it is built: the world, its rules, its characters' talk, its hints, its tests, its moments of choosing, and stories told in choices, in sentences, in `.hxe` sources, with `hexicon english`.

## Milestones

1. **The dialect switch and the manifest.** `.hxn` files compile as `.t` files do, without the parity-only behavior, and `hexicon.toml` builds a project. Exit: Airport's sources, renamed and built from a manifest, give an image identical to the one built from `airport.t3m`. Done (2026-11-23). `tools/compile-tests/manifest-compare.sh` builds Airport as `.hxn` sources from a `hexicon.toml`, with adv3Lite and its English library described by manifests written from their `.tl` files. The image is identical to the one built from `airport.t3m`.
2. **The converter.** Exit: adv3, adv3Lite, Airport, and Ditch Day each convert, compile, and give images identical to the originals'. Done (2026-11-23), with one qualification about preinitialization (below). `hexicon convert <folder> <new-folder>` converts a game or a library into a new folder: Since 2026-11-24, a converted game builds on Hexicon's own system library, which no longer has TADS 3's names, so the round trip is checked by play: Airport, and Ditch Day through its whole walkthrough, on converted adv3Lite and adv3, play as the originals do on TADS 3's.
   - **Sources:** `.t` files become `.hxn` files and headers stay `.h`. Each has Hexicon's names for the built-in functions in its code and comments, but never in the text of a string, and gets `#include <hexicon.hxh>` where its code uses one. The scanner that finds names knows comments, the three kinds of quotes, regular expressions (`R'...'`), expressions embedded in strings, and the directives whose text is not code (`#include`, `#error`, `#charset`, `#line`).
   - **Names already in use:** a rename is not made if its new name is already used in the code being converted. The converter says so.
   - **Project and library files:** a `.t3m` becomes `hexicon.toml`, or `<name>.toml` if its folder has more than one. A `.tl` becomes `<name>.toml` beside it. A source the folder holds is named without its extension, and one from elsewhere (Ditch Day's `reflect`, from the system library) with its `.t`. `-FL` and `-FI` name where one computer keeps the system library, so they are left out with a note.
   - **Everything else** is copied.

   `tools/compile-tests/convert-compare.sh` checks the round trip for adv3, adv3Lite, Airport, and Ditch Day. Without preinitialization, the images are identical. With it, the objects the program makes while preinitializing are numbered differently. The converted program's tables of symbols and macros have the 13 names and 11 macros `hexicon.hxh` declares and nothing else new, and adv3Lite and Ditch Day's reflection keep those tables in the image. So the preinitialized builds are compared by play instead. Ditch Day's whole walkthrough (7,104 lines) and a short Airport script give the same transcripts. The compilers' messages are the same too: none.
3. **Checked names.** Exit: no false warnings over adv3Lite, Hexad, and the converted games, and every misspelling a test plants is caught. Done (2026-11-24), as described under change 1 (`crates/hexicon-compiler/src/names.rs`):
   - **Over 15 games converted to Hexicon** (Airport, Ditch Day, the ten exercises of adv3Lite's manual, the adv3 sample game, and Heidi from *Getting Started in TADS 3*), on adv3, adv3Lite, and Hexad, it gives no false warnings. Every warning it gave was a real bug:
     - Airport and Exercises 11 and 23: `missinqQ` where the library reads `missingQ`, so the question written for it is not the one used.
     - Exercise 19: `travelBarrier = [alarmBarrier]` where the library reads `travelBarriers`, so the connector has no barrier.
     - Exercise 21: `dobjFor(ClimpUp) asDobjFor(Board)`, which redirects an action that does not exist rather than CLIMB UP.
     - Ditch Day: `openWhenRevaled` where the library reads `openWhenRevealed`, in a hint.
     - Heidi: `is asExit(south)` where `in asExit(south)` was meant, so the room has no IN exit.
   - **Planted misspellings are caught**, a property's and a handler's, in the unit tests.
   - **Run over Hexad's own sources** while it was being built, it found two of adv3Lite's own slips, now fixed in Hexad (see the Hexad plan).
   - **The comparisons that build Hexicon sources** (`convert-compare.sh`, `manifest-compare.sh`) show these warnings and leave them out of what they compare. The converted Ditch Day treats warnings as errors, so its comparison turns that off.
4. **Action declarations.** Exit: the converter writes them for adv3Lite's actions, and the round trip still gives identical images. Done (2026-11-24), as described under change 2:
   - **The converter writes them** in any file that includes `advlite.h`: each `DefineTAction(Take)` and the other `Define...Action` macros as an `action`, each `dobjFor(Take)` as `dobj Take`, and `dobjFor(Search) asDobjFor(LookIn)` as `dobj Search as LookIn`. Macro definitions, strings, comments, and files on adv3 are left alone. It now also takes Hexicon sources, which brings them up to date, and it no longer notes a rename it could not make when the program uses only the new name.
   - **The round trip** (`convert-compare.sh`): adv3Lite, with its extensions and English, and Airport converted with the declarations give images identical to the originals'. Ditch Day and adv3 are not touched.
   - **Hexad adopted them** (548 declarations in 25 files). Airport and the ten exercises built on it give images identical to those built on the Hexad before, preinitialized and not, and in debug builds, line records included, but for the build time and the folder's name.
   - **Checked names speak the new form:** `the handler "dobj ClimpUp" is never called`, with `did you mean "dobj ClimbUp"?` for its note (change 4).
5. **Modules.** Exit: Hexad and a game built with `import` rather than headers, with identical images. Done (2026-11-24), as described under change 3:
   - **Hexad imports itself:** its manifest names `advlite.h` as its header, and its 77 sources say `import hexad;` where they included it. Airport and the ten exercises built on it give images identical to those on the Hexad before, preinitialized, and in debug builds but for the build time and the folder's name.
   - **A game imports Hexad:** `hexad-compare.sh` now also builds Airport from `.hxn` sources that say `import hexad;`, from a manifest, and checks that its image is the one built from Airport's TADS 3 sources on Hexad.
   - **Tests** cover an import against an include, an import twice, one inside `#if 0`, a library not in the build or without a header, a TADS 3 source, and a manifest's `header`.
6. **Verb declarations.** Exit: the converter writes them for Hexad's verb rules, and the games built on Hexad give identical images. Done (2026-11-24), as described under change 2:
   - **The converter writes them** in any file that includes adv3Lite's header or Hexad's, or imports Hexad, for a `VerbRule` whose words end at `: VerbProduction` and whose `action = X` is a line of its own among the simple properties. The action line goes, or becomes `for X`. A rule after `modify` or `replace`, in a macro, or of another shape is left as it is, and the macro still works.
   - **Hexad adopted them:** all 288 of its rules. Airport and the ten exercises built on it give images identical to those built on the Hexad before. Five rules in `debug.hxn` had their action after another property, which the declaration puts first. Those rules are only in debug builds, and they work there as before.
   - **Converted games:** the exercises' own rules are converted too, and play as before (`hexad-compare.sh`).
   - **Tests** check that the declarations, with `for`, `modify` (with words and without), and `replace`, make the image the macro does; that a TADS 3 source has no such form; that `verb` is still a name; and the converter's cases, including those it leaves alone.
