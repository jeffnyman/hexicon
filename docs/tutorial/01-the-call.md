# 1. The Call

This tutorial builds one game, *Calder Ridge*, a chapter at a time. A week ago something lit up the sky over a government site in the hills, and a flatbed truck went in under a tarp that night. Your friend Sam, who runs a small website about such things, is sure it was a craft from somewhere else. Tonight you are going in to look, with Sam on the phone. What you find, and whether you can make sense of it, is the game.

Each chapter adds to the game and says how. By the end it has about fourteen rooms, a guard on his rounds, a phone that loses its signal, evidence to piece together, and endings that depend on what you worked out. The game as it stands at the end of each chapter is in [steps](steps), one folder for each chapter: this chapter's is [steps/01](steps/01). The [guide](../guide/README.md) is where to look things up; each chapter links to the pages that say more.

This chapter starts the game: the story, its first room, and the player in it.

## Starting the game

If you don't have Hexicon yet, [Getting Started](../guide/getting-started.md#getting-hexicon) says how to get it: from an installer, from crates.io, or by building it. Then start a game:

```
hexicon new calder-ridge
cd calder-ridge
```

The folder's name gives the game its title, *Calder Ridge*. It has two files. The first is its **manifest**, `hexicon.toml`, which says what the game is built from, and what file to build:

```toml
# Calder Ridge, a game for Hexicon.

[game]
name = "Calder Ridge"
libraries = ["system", "hexad"]
sources = ["start"]
image = "calder-ridge.hxg"

[defines]
LANGUAGE = "english"
```

The manifest's `name` is the project's: `hexicon doc` puts it on the pages of the game's reference. The title players see is the story's `name`, below, in `start.hxn`. `hexicon new` gives both the same, and a change to one does not change the other.

The game is built on two **libraries**: `system`, the language's own, and `hexad`, which knows about rooms, things, characters, and what the player types. Its one **source** is `start`, the file `start.hxn`. As the game grows, it can be split into more sources, each named here.

The second file is `start.hxn` itself: a small game that builds and plays as it is. This chapter replaces what is in it.

## The story

Every game has one object that says what the game is. In *Calder Ridge*, it is `story`:

```hexicon
// Calder Ridge: the tutorial's game.

import hexad;

// The story: what it is called, who wrote it, and how it begins.
story: Story
    IFID = 'E73FB2D6-AAE3-422C-82DE-8DB11DA6FEEE'
    name = 'Calder Ridge'
    byline = 'by the Hexicon tutorial'
    version = '1'

    protagonist = me
```

`import hexad;` lets this file use what Hexad defines, as every source of a game does.

An **object** is written as its name (`story`), a colon, and its **class**, the kind of object it is (`Story`). After that come its **properties**, the ways it differs from others of its class, and a semicolon ends it. Most properties are a name, `=`, and a value.

- The `IFID` identifies this game, and no other, in all its versions. `hexicon new` made one for your game; keep the one you were given, not the one above.
- `name`, `byline` and `version` say what the game is called, who wrote it, and which version this is.
- `protagonist` is the character the player plays: `me`, defined below.

Text in single quotes, like `'Calder Ridge'`, is a **string** the game keeps and uses. Text in double quotes is shown to the player, as the story's last property shows.

## How it begins

`showIntro()` is shown before the game's first room:

```hexicon
    showIntro()
    {
        "Your phone buzzes at ten past one. It’s Sam.<.p>
        <q>Are you there? Are you actually there?</q> He sounds as if he
        hasn’t slept since the lights. <q>Okay. Somewhere past the trees
        there’s a fence, and past the fence is the Calder Ridge Annex, and
        in the annex is whatever came down a week ago. I just need you to
        look.</q><.p>
        You tell him you’re looking. Then you put the phone in your pocket,
        still on the call, and get out of the car.\b";
    }
;
```

It is a **method**: a property whose value is code, between braces, run when Hexad asks for it. The code here is a single double-quoted string, which shows its text when it runs.

A few things in that text are not shown as they are written:

- **`<.p>` starts a new paragraph.** It is Hexad's paragraph break, and it never leaves more than one blank line, however many pieces of text ask for a break in the same place.
- **`<q>` and `</q>` are quotation marks**, which come out as curly quotes.
- **`\b` leaves a blank line**, here the one between the introduction and the first room.
- **The lines are joined.** A string can run over as many lines as it needs; its line breaks and indentation become single spaces, and the game wraps the text to fit the screen.

The apostrophes are typed as ’, the real character. A source is UTF-8, so any character can be typed into the text as itself.

## The first room

The game begins on a road outside the fence:

```hexicon
// The first room, where the game begins.
serviceRoad: Room 'Service Road'
    "A dirt road ends here, at a turning place in the pines. Your car is
    pulled off under the trees, its lights off. To the north a chain-link
    fence crosses the road, with a gate in it, and beyond it the annex is a
    few low roofs against the ridge. A track follows the fence east. "
;
```

This object's properties have no names. `Room` has a **template**, which says that its first single-quoted string is the room's title, and its double-quoted string its description, shown when the player arrives or looks around. Each description ends with a space before the closing quote, so that whatever Hexad shows after it is not run together with it.

## The player

Last comes the player:

```hexicon
// The player, who starts on the road.
+ me: Player 'you'
;
```

The `+` puts `me` inside the object defined just before it, the road, which is where the player starts. `'you'` is how the game refers to the player.

## Building and playing

In the game's folder:

```
hexicon build
hexicon run calder-ridge.hxg
```

`hexicon build` reads the manifest and the sources and writes the game, `calder-ridge.hxg`, or says what is wrong with them (see [When something goes wrong](../guide/getting-started.md#when-something-goes-wrong)). `hexicon run` plays it:

```transcript
You tell him you’re looking. Then you put the phone in your pocket, still on
the call, and get out of the car.

Service Road
A dirt road ends here, at a turning place in the pines. Your car is pulled off
under the trees, its lights off. To the north a chain-link fence crosses the
road, with a gate in it, and beyond it the annex is a few low roofs against the
ridge. A track follows the fence east.

>north
You can’t go that way. It’s not clear where you can go from here.
```

The road leads nowhere yet. Nor is the car there to look at:

```transcript
>x car
(x ear)
Generally speaking, there is no need to refer to your body parts individually
in interactive fiction. WEAR SHOES ON FEET will not necessarily be implemented,
for instance; WEAR SHOES is enough. And unless you get some hint to the
contrary, you probably cannot OPEN DOOR WITH FOOT or PUT THE SAPPHIRE RING IN
MY MOUTH.
```

The room's description mentions a car, but there is no car in the game, so Hexad takes CAR for a misspelling of a word it does know: the player's ear. A room's description is only text. What the player can go to, or look at, has to be in the game as well. [Chapter 2](02-the-perimeter.md) adds the ways out, and [chapter 3](03-what-you-see.md) the things to look at.

QUIT ends the game.
