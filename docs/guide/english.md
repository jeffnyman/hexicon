# Writing in English

A game, or any part of one, can be written in sentences of English instead of in the language: "The Rocky Shore is a room." "The small brass key is a key in the tin box." Hexicon reads them as strictly as it reads the language. Each kind of sentence has one meaning, and one it cannot read is an error that says what it expected. What the sentences say becomes Hexicon source, built on Hexad, as if it had been written by hand.

The sentences describe the world: what things are, where they are, how rooms connect, what things are like, and their text. Anything more is written in the language, in a block of it in the same file. Rules, conversation, scoring, and hints are written in blocks for now; sentences for them are planned.

This page's example, *The Lighthouse* in English, is in [examples/lighthouse-english](examples/lighthouse-english). It is the game [Getting Started](getting-started.md) writes, and plays as that one does, word for word; each piece of code here is part of it.

## An English source

An English source is a `.hxe` file, named in the manifest's `sources` with its extension:

```toml
sources = ["start.hxe"]
```

A game can mix English and Hexicon sources freely, since they make the same objects: `sources = ["start.hxe", "rules.hxn"]`.

A sentence ends with a full stop. Quoted text whose last mark is a full stop, a question mark, or an exclamation mark ends its sentence, so a description needs no full stop after it. Text in square brackets is a comment:

```english
[The shore, where the game begins.]
```

## The story and the player

```english
The story is "The Lighthouse", by the Hexicon guide.
The story's IFID is "5C2A6E7B-1D4F-4A83-9E21-7B3C0F8D2A64".
The story's version is "1".
It begins: "The storm has been building all afternoon, and the lighthouse
has not been lit. Somebody has to do it."
```

These name the story and its author and say how it begins. "It begins" can also be "The story begins". The story's details are its IFID, version, headline, genre, description, and author's email, each as quoted text.

Where the player starts is said once:

```english
The player is on the Rocky Shore.
```

## Rooms, and the ways between them

```english
The Foot of the Lighthouse is a room. "A spiral stair climbs into the dark.
The door leads back out, to the south."
Up from the Foot of the Lighthouse is the Lamp Room.
```

A room is made with "is a room", and the quoted text after it is its description. A way between two rooms is said either way round: "North of the Hall is the Kitchen.", "The Kitchen is north of the Hall.", or, as the room is made, "The Kitchen is a room north of the Hall." The directions are north, south, east, west, northeast, northwest, southeast, southwest, up, down, inside, outside, and, aboard a ship, fore, aft, port, and starboard.

Each way has its way back: up from the Foot to the Lamp Room is down from the Lamp Room to the Foot. A way with none is said to be one way: "Down from the Ledge is the Pit, one way." A way that a sentence says is kept over a way back, so a winding passage can lead north and back east.

A room can be `dark` ("The Cellar is a dark room."), or `lit`, as it is unless the sentence says otherwise.

## Things, and where they are

```english
The small brass key is a key in the tin box. "A small brass key, green
with age."
```

A thing is made with "is a" and its kind, and can be put somewhere in the same sentence ("in the tin box", "on the table") or in one of its own ("The key is in the tin box."). Its description is the quoted text after it. The kinds are:

| Kind | What it is |
| --- | --- |
| thing | a thing, which can be taken |
| container | a thing that others go in |
| surface, supporter | a thing that others go on |
| key | a key |
| fixture | a thing fixed in place |
| decoration | a fixture that is only there to be looked at |
| door | a door between two rooms (below) |
| man, woman, person | a character |
| topic | something to talk about, not in the world |
| room | a room |

What a thing is like is said with its kind, or after it:

```english
The tin box is an openable container on the Rocky Shore. "A battered tin
box, wedged between two rocks." It is also called the battered tin box.
```

A thing can be `openable`, `open`, `closed`, `locked`, `unlocked`, `lit`, `unlit`, `switchable`, `wearable`, `edible`, `fixed`, `portable`, `transparent`, `enterable`, `climbable`, or `familiar` (known before it is seen: "Everyone knows of it." says the same). Several are said together: "The chest is closed and locked."

## Names

A thing's name is what the player sees and types: "the small brass key" is shown as "a small brass key", and is "key", "brass key", or "small brass key" to the player. A name with no article ("Mary is a woman.") is a proper name. "Some water" is water, not a water.

"Also called" gives more words for it, which the player can type but does not see:

```english
The old keeper is a man in the Foot of the Lighthouse. He is also called
the grey-bearded keeper. "The keeper is old and grey-bearded, and he is
shivering."
```

A man is "him" and a woman "her", and each is also called "man" or "woman".

A later sentence names a thing by its name, or by any of its words that name only it: "the keeper" is the old keeper, and "the lamp" the great lamp, not the Lamp Room, since "lamp" is what the great lamp is. "It", "he", and "she" are what the sentence before was about.

## Doors and keys

A door is made in one sentence, by the way it leads from each of its rooms, and the key that unlocks it in another:

```english
The door is a door, north of the Rocky Shore and south of the Foot of the
Lighthouse. "A heavy wooden door, studded with iron."
It is also called the heavy wooden door.
The small brass key unlocks it.
```

That is the two sides of Hexad's door, each in its room and each the other's other side, and the ways through it. A door that a key unlocks starts locked. Containers are locked and unlocked the same way.

## Blocks of Hexicon

Where the sentences end, the language begins. "In Hexicon, for" a thing, and indented lines after it, add to that thing's definition:

```english
In Hexicon, for the lamp:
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

Its lines go in the thing's definition, until one that starts with `+`: from there, they are objects in it, such as a character's topic entries:

```english
In Hexicon, for the keeper:
    + HelloTopic
        "<q>Thank goodness,</q> the keeper says. <q>My legs won't take the
        stairs tonight.</q> "
    ;
```

"In Hexicon:" alone is source as it stands, where it is:

```english
In Hexicon:
    openedDoor: Achievement +1 "unlocking the lighthouse";
    litLamp: Achievement +1 "lighting the lamp";
```

A block names things by their names in the language. Each is made from its name's words: the small brass key is `smallBrassKey`, the Rocky Shore `rockyShore`, the great lamp `greatLamp`. A problem in a block is reported at its own line.

## What it becomes

`hexicon english` shows the Hexicon source an English source becomes:

```
hexicon english start.hxe
```

So nothing is hidden: the tin box is

```
tinBox: OpenableContainer 'tin box; battered'
    "A battered tin box, wedged between two rocks. "
    location = rockyShore
;
```

and an author who outgrows the sentences has the code to go on from.

In quoted text, single quotation marks are Hexad's `<q>` and `</q>`, so 'Thank goodness,' is shown with the display's quotation marks; one between two letters is an apostrophe, as in "won't". A blank line in quoted text starts a new paragraph.

## When a sentence cannot be read

A sentence that cannot be read, or that names nothing, is an error at its line, saying what was expected:

```
error: Nothing in the story is called “the small brass kye”. Did you mean “the small brass key”?
  --> start.hxe:19
   |
19 | The small brass kye unlocks it.
   |
```

Nothing is guessed: a sentence means what its pattern says, or it is an error.
