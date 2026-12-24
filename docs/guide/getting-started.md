# Getting Started with Hexicon

Hexicon is a system for writing interactive fiction: games the player reads, and plays by typing commands such as `open the box` or `go north`. It has three parts:

- **the language** a game is written in, in `.hxn` files;
- **Hexad**, the library every game is built on: rooms, things, doors, characters, the parser that understands what the player types, and all the messages a game prints;
- **the `hexicon` program**, which builds a game from its sources into a single `.hxg` file, and plays it.

This guide takes you from nothing to a small finished game, *The Lighthouse*. Its full source is in [examples/lighthouse](examples/lighthouse).

## Getting Hexicon

Writing a game needs one program, `hexicon` (`hexicon.exe` on Windows). It builds games, plays them in a terminal, and starts new ones. Hexad and everything else a game is built on are inside it, so there is nothing else to install. Playing a game in a window, with its pictures, sounds, and styled text, is the work of a second program, the **player**.

There are four ways to get Hexicon.

### An installer

[The releases](https://github.com/jeffnyman/hexicon/releases/latest) have an installer for each system:

- **Windows:** `hexicon-<version>-setup.exe` installs the player and the `hexicon` program, and puts `hexicon` on your `PATH` unless you untick that option. It installs for you alone, and needs no administrator rights.
- **Linux:** the `.deb` (for Debian, Ubuntu, and distributions based on them) installs the player and the `hexicon` program. Install it with `sudo apt install ./hexicon_<version>_<arch>.deb`. For other distributions, the `.tar.gz` has the same files, with a README listing what to install alongside them.
- **macOS:** `Hexicon-<version>.dmg` has the app, `Hexicon.app`: drag it to Applications. The app is the player, and it carries the `hexicon` program too, in `Hexicon.app/Contents/MacOS/hexicon`. The VS Code extension finds it there. A disk image can't put anything on your `PATH`, so to use `hexicon` in a terminal, link it into a folder that is on it, once:

  ```
  sudo mkdir -p /usr/local/bin
  sudo ln -sf /Applications/Hexicon.app/Contents/MacOS/hexicon /usr/local/bin/hexicon
  ```

The installers of the releases after 0.5.0 are signed, so macOS opens the app like any other, though Windows may still warn you before the installer runs, for a while. Those of 0.5.0 and earlier are not signed, so Windows may warn you, and macOS will not open the app, or run `hexicon`, the first time. The [README](../../README.md#playing-in-a-window-or-in-a-browser) says what to do about each.

### With Homebrew

On a Mac, or on Linux, [Homebrew](https://brew.sh) can install the `hexicon` program, from [Hexicon's tap](https://github.com/jeffnyman/homebrew-tap):

```
brew install jeffnyman/tap/hexicon
```

Homebrew builds it on your machine the first time, which takes a few minutes, and puts it on your `PATH`. Because it was built there, macOS runs it without holding it back. `brew upgrade` brings it up to date with each release.

It gives you the `hexicon` program, and not the player. To play games in a window, install the player as well, from the installer for your system. On a Mac, `Hexicon.app` has its own copy of `hexicon` inside it, but the one Homebrew installs is the one your terminal and the VS Code extension use, so there is no need to link the app's copy onto your `PATH`.

### From crates.io

If you have Rust 1.98 or later (from [rustup.rs](https://rustup.rs)), this installs the `hexicon` program, and not the player:

```
cargo install hexicon
```

### From the source

Hexicon is written in Rust, and needs Rust 1.98 or later. In Hexicon's source folder:

```
cargo build --release
```

That builds the `hexicon` program into `target/release`. Copy it wherever you like, or add its folder to your `PATH`. Building the player as well takes more tools; the [README](../../README.md#playing-in-a-window-or-in-a-browser) says how.

### Checking it works

However you got it, this prints the version you have:

```
hexicon --version
```

If your shell says it cannot find `hexicon`, its folder is not on your `PATH`.

## Your first game

`hexicon new` starts a game in a new folder:

```
hexicon new my-game
cd my-game
hexicon build
hexicon run my-game.hxg
```

The folder has two files:

- `hexicon.toml`, the game's **manifest**: its sources, the libraries it is built on, and the file to build. Its `name` is the project's, which `hexicon doc` puts on the reference's pages; the name players see is the story's, in `start.hxn`.
- `start.hxn`, its first **source**: a room, a note to read, and the player.

`hexicon build` reads the manifest and writes the game, `my-game.hxg`. `hexicon run` plays it in the terminal. Type `x note`, then `take note`, then `quit`. That is a whole game, if not a long one. If you have the player, you can also open `my-game.hxg` with it, from its window or from your file manager.

`hexicon new` also gave the game its own **IFID**, the identifier that tells it from every other game. It is in `start.hxn`, and [The game's IFID](#the-games-ifid), below, says what it is for and how to look after it.

From here on, the way to work is to change `start.hxn`, build, and play again.

## How a game is written

A game is a set of **objects**: rooms, things in them, the player. Each is written as a name, a colon, the kind of thing it is (its **class**), and then what makes it different from others of its kind, ending with a semicolon:

```hexicon
shore: Room 'Rocky Shore'
    "Waves break on the rocks behind you. The lighthouse rises to the north,
    its door set into the stone. "

    north = lighthouseDoor
;
```

`shore` is the object's name, which the rest of the source refers to it by. `Room` is its class. Then come its **properties**. The first two have no names: a class says what such values mean, in a **template**. For a `Room`, the first string in single quotes is the room's title, and the one in double quotes is what the player reads on entering it. `north = lighthouseDoor` is a property with a name: going north from the shore leads through the lighthouse door.

A string in double quotes is text the game shows. A string in single quotes is text the game keeps, such as a name.

## The Lighthouse, step by step

### What the game is

Every game says what it is called, and how it begins:

```hexicon
import hexad;

// The story: what it is called, who wrote it, and how it begins.
story: Story
    IFID = '5C2A6E7B-1D4F-4A83-9E21-7B3C0F8D2A64'
    name = 'The Lighthouse'
    byline = 'by the Hexicon guide'
    version = '1'

    protagonist = me
    maxScore = 2

    showIntro()
    {
        "The storm has been building all afternoon, and the lighthouse has
        not been lit. Somebody has to do it.\b";
    }
;
```

`import hexad;` makes Hexad's classes and templates available to this file. Every source of a game starts with it.

`story` is the game, described once. Its `IFID` identifies this game and no other; the next section says more. Its `name`, `byline`, and `version` are what the game is called, who wrote it, and which version it is; VERSION shows the name and the version.

The rest says how the story begins: its `protagonist`, the character the player plays (`me`, below), what the best score is, and what to show before the first room. `showIntro()` is a **method**: a property whose value is code, run when the game asks for it. `\b` leaves a blank line.

### The game's IFID

An **IFID** (Interactive Fiction ID) is the identifier that archives, catalogs, and players' programs use to tell one game from every other, as the [Treaty of Babel](https://babel.ifarchive.org) sets out. It is usually a random UUID, written in capitals, such as `5C2A6E7B-1D4F-4A83-9E21-7B3C0F8D2A64`.

A game has one IFID for its whole life. Give it one when you start the game, and keep it in every version after that, even a new version with large changes: that is how an archive knows that version 2 is the same game as version 1. A new IFID makes it, as far as anything else can tell, a different game.

Where the IFID comes from:

- `hexicon new` writes a new one into each game it starts. Keep it.
- For a game started any other way, `hexicon ifid` prints a new one, to give the story:

  ```
  hexicon ifid
  ```

- Don't copy an IFID from an example, this guide's included. The Lighthouse's is in every copy of this guide, and so is not this game's alone.

Every build checks the IFID, and warns of a game that gives none:

```
warning: the game has no IFID, the identifier that tells it from every other game: give the story one, as its IFID, and keep it in every version; `hexicon ifid` makes a new one
```

or one that is not an IFID. An IFID is 8 to 63 characters, each a digit, a capital letter, or a hyphen:

```
warning: "my-game" is not an IFID: an IFID is 8 to 63 characters, each a digit, a capital letter, or a hyphen
  --> start.hxn:8
  |
8 |     IFID = 'my-game'
  |
  = `hexicon ifid` makes a new one
```

An IFID in small letters is the same IFID, written wrongly. The build says how to write it, and you should keep that one, not make a new one:

```
warning: an IFID is written in capitals: "5C2A6E7B-1D4F-4A83-9E21-7B3C0F8D2A64", not "5c2a6e7b-1d4f-4a83-9e21-7b3c0f8d2a64"
```

A game that has had more than one IFID, such as an older game first released without one, gives them all, separated by commas: `IFID = 'TADS2-0123456789ABCDEF, ZCODE-88-840726'`. Don't do this on purpose: one game, one IFID.

`hexicon build` also writes `GameInfo.txt` in the game's folder (except in a build for debugging, `-d`): the game's IFID, name, byline, version, and the date it was built, in the GameInfo format that archives and catalogs read. It puts the same file in the game, too, as a resource called `GameInfo.txt`, so that what reads a game's file can tell what the game is. The browser's player keeps a game's saved games by its IFID.

### Rooms and exits

The shore is above. The lighthouse has two more rooms:

```hexicon
lighthouseBase: Room 'Foot of the Lighthouse'
    "A spiral stair climbs into the dark. The door leads back out, to the
    south. "

    south = insideDoor
    up = lampRoom
;
```

```hexicon
lampRoom: Room 'Lamp Room'
    "Glass on every side, and the sea black beyond it. The stair leads back
    down. "

    down = lighthouseBase
;
```

An exit names where it leads: a room (`up = lampRoom`), or a door, which leads to wherever its other side is. Exits only go one way, so each room names its own: going up from the foot of the lighthouse reaches the lamp room, and the lamp room says that down leads back.

### Things, and things in things

```hexicon
+ tinBox: OpenableContainer 'tin box; battered'
    "A battered tin box, wedged between two rocks. "
;

++ brassKey: Key 'small brass key'
    "A small brass key, green with age. "
;
```

A `+` in front of an object puts it in the object defined before it with one fewer: the box is on the shore, and with `++` the key is in the box. An `OpenableContainer` is something that holds things and opens and closes; it starts closed, so the key is out of sight until the player opens the box.

The first string is the thing's **vocabulary**, the words the player can call it by. Before a semicolon is its name (`tin box`); after it, adjectives (`battered`). A third part, after another semicolon, can give more nouns, and a fourth the pronouns it is called by:

```hexicon
+ keeper: Actor 'old keeper; gray-bearded; man; him'
```

The keeper can be called `old keeper`, `gray-bearded keeper`, or `man`, and is `him`.

### A locked door

A door is seen from both sides, so it is two objects, one in each room, each the `otherSide` of the other:

```hexicon
+ lighthouseDoor: Door 'door; heavy wooden'
    "A heavy wooden door, studded with iron. "
    otherSide = insideDoor
    keyList = [brassKey]
;
```

```hexicon
+ insideDoor: Door 'door; heavy wooden'
    "The door you came in by. "
    otherSide = lighthouseDoor
;
```

`keyList` names the keys that fit. A door with keys starts out locked; unlocking one side unlocks the other, since they are the same door. `[brassKey]` is a **list**: a door could have several keys.

### A character to talk to

```hexicon
+ keeper: Actor 'old keeper; gray-bearded; man; him'
    "The keeper is old and gray-bearded, and he is shivering. "
;

++ HelloTopic
    "<q>Thank goodness,</q> the keeper says. <q>My legs won't take the
    stairs tonight.</q> "
;

++ AskTopic @lamp
    "<q>It's at the top of the stair,</q> he says. <q>Just switch it on.</q> "
;

++ AskTopic @tStorm
    "<q>Worst I've seen,</q> he says. <q>There'll be ships out there.</q> "
;

++ DefaultAnyTopic
    "The keeper only shakes his head. "
;

tStorm: Topic 'storm';
```

An `Actor` is a character. What the keeper says is in **topic entries** inside him (`++`). A `HelloTopic` answers `talk to keeper`; an `AskTopic` answers `ask keeper about` whatever its `@` names; a `DefaultAnyTopic` answers anything else. `<q>` and `</q>` are quotation marks, which come out curled.

A topic can be a thing in the game (`@lamp`), or a `Topic`, which is something that can be talked about but is not a thing (`tStorm`, the storm). The player can only ask about things they know of, and they have not seen the lamp when they meet the keeper. So the lamp says it is known from the start:

```hexicon
    // Everyone knows of the lamp, so the player can ask about it before
    // seeing it.
    familiar = true
```

### Winning

The game ends when the player lights the lamp:

```hexicon
+ lamp: Fixture 'great lamp; brass'
    "A great brass lamp, cold and dark. "
    isSwitchable = true
```

A `Fixture` cannot be taken. `isSwitchable = true` lets the player switch it on and off. What happens when they do is in its `makeOn()` method:

```hexicon
    makeOn(stat)
    {
        inherited(stat);
        if (stat)
        {
            "The lamp flares, and its beam swings out over the water. ";
            litLamp.awardPointsOnce();
            endStory(storyVictory, [endOptionUndo]);
        }
    }
```

`makeOn(stat)` is what Hexad calls to switch the lamp on (`stat` is `true`) or off (`nil`, which is Hexicon's false). The lamp's own `makeOn()` replaces the one every switchable thing has, so it starts by calling that one, `inherited(stat)`, to do the switching. Then, if the lamp is now on, it says so, awards a point, and ends the story, won (`endStory(storyVictory, ...)`), offering UNDO among the choices.

Points come from **achievements**:

```hexicon
openedDoor: Achievement +1 "unlocking the lighthouse";
litLamp: Achievement +1 "lighting the lamp";
```

Each is worth a point, and `FULL SCORE` lists those the player has. The door's point is awarded when it is unlocked. Rather than write the door's `makeLocked()` method into the door, the game adds it with `modify`, which changes an object defined elsewhere:

```hexicon
modify lighthouseDoor
    makeLocked(stat)
    {
        inherited(stat);
        if (!stat)
            openedDoor.awardPointsOnce();
    }
;
```

`!stat` is "not `stat`": the door has just been unlocked. `awardPointsOnce()` awards the point only the first time, however often the door is locked and unlocked again.

Last, the player:

```hexicon
me: Player 'you'
    location = shore
;
```

`location` says where an object starts, which is what `+` says for the objects after a room.

### Hints

HINT shows a menu of the game's **goals**, each with hints the player reads one at a time, the last usually the answer. A goal appears in the menu once its `openWhen...` condition holds, and leaves it once the achievement given after `->` is scored:

```hexicon
// Hints: a menu of goals, each with its hints, shown one at a time.
TopHintMenu 'Hints';

+ Goal ->openedDoor 'How do I get into the lighthouse?'
    [
        'The door is locked. Is there a key nearby?',
        'Look in the tin box on the shore.'
    ]
    openWhenSeen = lighthouseDoor
;
```

A goal can open when a thing is seen (`openWhenSeen`), examined (`openWhenExamined`), or moved (`openWhenMoved`), when an achievement is scored (`openWhenAchieved`), when a fact is revealed (`openWhenRevealed = island`), or when anything at all holds (`openWhenTrue = (...)`); each has a `closeWhen...` too. A game without a `TopHintMenu` has no hints, and HELP does not offer them.

### Playing it

Build the game in its folder and play it:

```
cd docs/guide/examples/lighthouse
hexicon build
hexicon run lighthouse.hxg
```

```transcript
>north
(first trying to open the door)
The door is locked.

>x box
A battered tin box, wedged between two rocks. It’s closed.

>open box
Opening the tin box reveals a small brass key.
```

Hexad does a good deal on its own: going north into a closed door tries to open it first, and opening the box shows what it held. Unlocking the door earns the first point:

```transcript
>unlock door with key
You unlock the door with the small brass key.

(Your score has just increased by one point.)
```

At the top of the stair:

```transcript
>turn on lamp
The lamp flares, and its beam swings out over the water.

(Your score has just increased by one point.)

*** YOU HAVE WON ***
```

## When something goes wrong

`hexicon build` says what it finds wrong: what the problem is, the file and line it is on, the line itself, and often a note on what to do about it. Some problems are **warnings**: the game is built, but something in it is probably not what you meant. Hexicon looks out for one kind of mistake that is otherwise silent, a misspelled property:

```
warning: "isSwitchabel" is given a value here, but nothing reads it
  --> start.hxn:94
   |
94 |     isSwitchabel = true
   |
   = did you mean "isSwitchable"?
```

Without the warning, the lamp would simply not switch on, and the player would be told they cannot do that. The same goes for a handler for an action that does not exist:

```
warning: the handler "dobj Opne" is never called
  --> start.hxn:132
    |
132 |     dobj Opne { verify() { } }
    |
    = did you mean "dobj Open"?
```

A name on its own in a method's code, that nothing defines, is a warning as well, not an error: Hexicon takes it to be a property of the object the method is in, which has no value until something gives it one. A misspelled parameter, `stats` for the lamp's `stat`, is always `nil`, and the lamp would never light:

```
warning: "stats" is not defined anywhere
  --> start.hxn:103
    |
103 |         if (stats)
    |
    = did you mean "stat"?
```

Other problems are **errors**, and stop the build. The commonest is a missing semicolon at the end of an object. Hexicon sees that the next object starts before this one has ended, and shows both:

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

A name that is not defined anywhere, often a misspelling, gets the name it is most like, if there is one:

```
error: "Kye" is not defined anywhere
  --> start.hxn:43
   |
43 | ++ brassKey: Kye 'small brass key'
   |
   = did you mean "Key"?
```

A name can be taken already, by something of Hexad's. A game that defines its own class, object, or function of the same name, perhaps one written before Hexad had it, is told where, and what to do:

```
error: "Vaporous" is already a class of the built-in library's
  --> start.hxn:7
  |
7 | class Vaporous: Decoration
  |
  = rename yours, or write "replace class Vaporous" to use it in place of the library's
```

An action or a rule of the grammar is different: one of the game's own with the name of one of Hexad's takes its place, with a warning (see [Actions and Their Handlers](actions.md#new-actions)).

Some mistakes show only when the game runs: a property asked of `nil`, or a method given the wrong number of arguments. The game then says what went wrong and where: the line in your source, then the lines of yours that led there, and how many lines inside Hexad it left out. Play goes on with the next command, and UNDO takes back what the failed one had done:

```
>x box
It belongs to
Runtime error: nil object reference
  --> start.hxn:35
      (and 29 more in the built-in libraries)
```

A method called with the wrong number of arguments is named by where it is, with what it takes:

```
Runtime error: wrong number of arguments: the function at start.hxn:51 takes 3,
and was given 2
```

A method that calls itself without end runs out of stack. The line it ran away on is shown once, followed by the line that started it:

```
Runtime error: stack overflow
  --> start.hxn:72
      (the same, again and again)
      start.hxn:63
```

## Where to go next

- Change *The Lighthouse*: add a room, a thing to find, something to ask the keeper about.
- Read about [the language](language.md) itself.
- Read more about Hexad: [Things and Rooms](things-and-rooms.md), [Containers, Surfaces, Doors, and Keys](containers-and-doors.md), [Characters and Conversation](characters.md), and [Actions and Their Handlers](actions.md).
- Hexad's classes are in its sources, which are part of Hexicon (`lib/hexad` in its source folder): `thing.hxn` for things, `travel.hxn` for rooms, exits, and doors, `actor.hxn` for characters and conversation.
- `hexicon doc`, in a game's folder, writes the game's reference as pages of HTML, in a folder called `reference`: every class and object, the game's and Hexad's, with what each is built on and what is built on it, its properties, methods, and handlers, those it inherits and from where (on a class's page in full, each class's under its name, opened with a click), and the comments written above each in the sources; and indexes of the source files, each with its lines numbered, the functions, the actions and the words for each, the messages a game can give text of its own for (each also on the page of the class or object that shows it), the extensions the game is built with, and the macros and enumerations. A search box on every page finds any name. Open `reference/index.html` in a browser.
- `hexicon doc --library hexad`, anywhere, writes Hexad's own reference, with no game: Hexad, every one of its extensions (each listed with what it is for, and the name a manifest includes it by), and the system library it is built on.
