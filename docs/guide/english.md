# Writing in English

A game, or any part of one, can be written in sentences of English instead of in the language: "The Rocky Shore is a room." "The small brass key is a key in the tin box." Hexicon reads them as strictly as it reads the language. Each kind of sentence has one meaning, and one it cannot read is an error that says what it expected. What the sentences say becomes Hexicon source, built on Hexad, as if it had been written by hand.

The sentences describe the world: what things are, where they are, how rooms connect, what things are like, and their text. They also say its rules (what happens instead of, before, or after an action, and every turn, what scores, and how the story ends), what its characters say, its hints, its moments of choosing, and its tests. Anything more is written in the language, in a block of it in the same file.

This page has these examples. *The Lighthouse*, in [examples/lighthouse-english](examples/lighthouse-english), is the game [Getting Started](getting-started.md) writes, and plays as that one does, word for word. *The Gorge* and *The Locked House*, in [examples/gorge-english](examples/gorge-english) and [examples/house-english](examples/house-english), are the examples of [Choices](choices.md), and play as those do too; and so does *The Locked House* played by choices alone, in [examples/house-only-english](examples/house-only-english). *The Harbor*, in [examples/harbor](examples/harbor), is a little larger, and has tests, and blocks of Hexicon. Each piece of code here is part of one of them.

## An English source

An English source is a `.hxe` file, named in the manifest's `sources` with its extension:

```toml
sources = ["start.hxe"]
```

A game can mix English and Hexicon sources freely, since they make the same objects: `sources = ["start.hxe", "rules.hxn"]`. A game's English sources are read together, as one story, so a sentence in one can name what another makes.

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

These name the story and its author and say how it begins. "It begins" can also be "The story begins". The story's details are its IFID, byline (for one that is not "by" someone: "The story's byline is "An example for the Hexicon guide"."), version, headline, genre, description, and author's email, each as quoted text.

The IFID identifies this game and no other, in every version of it. Don't copy the one above: run `hexicon ifid`, which prints a new one, and give the story that. Keep it from then on. The build warns of a game with no IFID, or with one that is not an IFID.

Where the player starts is said once:

```english
The player is on the Rocky Shore.
```

A story must say it. One that does not fails to build:

```
error: Say where the player starts: “The player is in the Hall.”
```

and what the player starts with, as many times as there are things:

```english
The player carries the leather satchel.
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

A thing can be `openable`, `open`, `closed`, `locked`, `unlocked`, `lit`, `unlit`, `switchable`, `lightable`, `wearable`, `edible`, `fixed`, `portable`, `transparent`, `enterable`, `climbable`, or `familiar` (known before it is seen: "Everyone knows of it." or "Everybody knows about it." says the same). Several are said together: "The chest is closed and locked."

## Names

A thing's name is what the player sees and types: "the small brass key" is shown as "a small brass key", and is "key", "brass key", or "small brass key" to the player. A name with no article ("Mary is a woman.") is a proper name. "Some water" is water, not a water.

"Also called" gives more words for it, which the player can type but does not see, and can give several at once ("It is also called the brass lamp and the lantern."):

```english
The old keeper is a man in the Foot of the Lighthouse. He is also called
the gray-bearded keeper. "The keeper is old and gray-bearded, and he is
shivering."
```

A man is "him" and a woman "her", and each is also called "man" or "woman".

How a thing is listed in a room's description, in place of "You can see ... here", is said with "listed as":

```english
He is listed as "The harbor master dozes at his desk."
```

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

Both sides have the door's description, unless one is given its own:

```english
Seen from the Foot of the Lighthouse, the door is "The door you came in by."
```

## Rules

A rule says what happens when the player does something to a thing. It names the action and the thing, and after a colon says what happens:

```english
After switching on the lamp: "The lamp flares, and its beam swings out
over the water." It scores a point: "lighting the lamp". The story ends
in victory.
```

There are three kinds:

- **Instead of** an action, the rule happens and the action does not. The action is let through even where Hexad would refuse it, as taking a fixture, so the rule is what the player sees (though the player must still be able to reach the thing, where the action needs that). It shows quoted text, which is what the player sees instead:

```english
Instead of taking the bollard: "It has been here longer than the harbor."
```
- **After** an action, the action is done, and then the rule happens. Text it shows replaces the action's usual report ("Done.", "Taken."); what an action shows as it acts, as opening a box shows what is in it, is still shown.
- **Before** an action, the rule happens, and then the action is tried as it would be: "Before dropping the coin: "You hesitate.""

The actions are taking, picking up, dropping, examining, looking at, opening, closing, unlocking, locking, switching on and off, turning on and off, lighting, pushing, pulling, moving, turning, eating, drinking, wearing, taking off, entering, climbing, reading, touching, feeling, smelling, listening to, tasting, attacking, hitting, breaking, burning, throwing, searching, looking in, under, and behind, kissing, and talking to.

A rule can have conditions, after "when", joined by "and":

- what a thing is: "when the lamp is switched on", "when the box is not open". Anything a thing can be (above) can be tested, and "switched on", "switched off", "visited", "unvisited", "seen", "unseen", and "known" too;
- what the player has: "when the player has the key", "when the player does not have the key"; "carries" or "holds" says the same as "has", as do "is carrying" and "is holding", and "does not carry", "does not hold", "is not carrying", and "is not holding" the same as "does not have";
- what is here: "when the keeper is here", where the player is;
- where something is: "when the player is in the Lamp Room", "when the coin is in the box".

"For the first time", at the end, makes a rule happen only once:

```english
After taking the small key for the first time: "It is cold from the
night air."
```

Of an action's rules, those with conditions are tried first, in order, and the first that applies is the one that happens; then the one without, if there is one. Rules instead of the action are tried before those after it, so the boat refuses until the player has the oars:

```english
Instead of entering the rowing boat when the player does not have the
oars: "Without oars, you would only drift."
Instead of entering the rowing boat: "You cast off, and row out into the
dark, toward the far shore." It scores a point: "crossing the water". The
story ends in victory.
```

What a rule does is said after its colon, and in the sentences after it:

- quoted text, shown;
- a score: "It scores a point: "lighting the lamp"." or "It scores 2 points: ..." ("This scores ..." says the same), with what it is for, which FULL SCORE lists. It is scored once, however often the rule happens, and the story's total is the sum of its scores;
- an ending: "The story ends in victory.", "in defeat.", "in failure." (the same as defeat), "in death.", or simply "The story ends.";
- a change: "Now the box is open.", "Now the lamp is switched off.", "Now the key is in the box.", "Now the key is nowhere.", or "Now the storm is known." ("familiar" says the same), so the player can ask about it.

An action that scores and does nothing else can be said in one sentence:

```english
Unlocking the door scores a point: "unlocking the lighthouse".
```

A rule can also happen at the end of every turn, as the player waits or acts. It happens first at the end of the first turn:

```english
Every turn when the player is in the Office: "The clock on the wall ticks."
```

With no condition, "Every turn: ...", it happens at the end of every turn.

A rule becomes the thing's handler for its action, which [Actions and Their Handlers](actions.md) is about. An "instead" or an "after" is its `action()`: the rules instead of the action, or else the action itself, as its class does it, and then the rules after it. An "instead" also has a `verify()` and a `check()` that let the action through when the rule applies, and a "before" is the thing's `beforeAction()`. One thing differs in an action with two objects, as UNLOCK DOOR WITH KEY: the door's handler acts before the key's, so an "after" rule on the door happens just before the key unlocks it.

## What characters say

A character is a man, a woman, or a person, and what it says is said in sentences of their own:

```english
Greeted, the keeper says: "'Thank goodness,' the keeper says. 'My legs
won't take the stairs tonight.'"
Asked about the lamp, the keeper says: "'It's at the top of the stair,'
he says. 'Just switch it on.'"
Asked about the storm, the keeper says: "'Worst I've seen,' he says.
'There'll be ships out there.'"
Otherwise, the keeper says: "The keeper only shakes his head."
```

"Greeted" is what it says when the player greets it or talks to it, and "Said goodbye to" what it says as the conversation ends. "Asked about", "told about", "asked or told about", "shown", "given", and "shown or given" name a thing or a topic, or several ("Asked about the storm and the sea, ..."). Each of them can be about "anything else", for what it says to what it has no answer for, and "Otherwise" is what it says to anything at all it has no answer for. Each becomes one of Hexad's topic entries in the character, which [Characters and Conversation](characters.md) is about.

Something to talk about that is not a thing in the world is a topic:

```english
The storm is a topic.
```

A thing can be asked about once the player knows of it: seen it, or been told of it. One the player is to ask about first is known from the start:

```english
The pair of oars is a thing in the locker. "A pair of long wooden oars."
It is also called the oars. Everyone knows of it.
```

## Hints

A hint is a question the player can look up with HINTS, and the answers it gives, one at a time:

```english
The hint "How do I get into the lighthouse?" opens when the door is seen,
and closes when the door is unlocked. It says "The door is locked. Is
there a key nearby?", then "Look in the tin box on the shore."
```

It is listed once its "opens when" conditions are true, and no longer once its "closes when" conditions are; with no "opens when", it is listed from the start. Its conditions are those of rules. All of a game's hints are in one menu.

## Moments of choosing

A moment is a time when the player chooses from a list, as [Choices](choices.md) describes; it needs Hexad's choices extension (`include = ["extensions/choices"]`). A moment is named, with its text, and its choices follow it:

```english
The moment "the plank snaps" is "A plank snaps under your foot. You drop
to your knees, clinging to the ropes, and your satchel slides toward the
gap."
It begins the first time the player comes to the Rope Bridge.
The choice "Grab the satchel" leads to "swaying": "You lunge, and catch
the satchel by its strap."
The choice "Hold on to the ropes" ends the moment: "You hold on, and the
satchel tumbles into the river far below. The bridge stops swaying." Now
the satchel is nowhere.
The choice "Shout for help" stays in the moment: "Your voice is lost in
the roar of the river."
```

Each choice says where it goes, always: it "leads to" another moment, "ends the moment", or "stays in the moment", which shows the moment again. After the colon is what it shows when it is chosen, and the sentences after it say what else it does, as a rule's do: "Now ...", a score, an ending. A choice is offered once, unless "It can be chosen again."; "It is offered when ..." offers it only while its conditions, those of rules, are true; and "It is also chosen by "help"." gives it other words.

A moment begins the first time the player comes to a room, or when a rule says so: "After pushing the button: the moment "the alarm" begins." A moment can have a prompt of its own, can let the player type commands while it is current, and can say something when it ends:

```english
The moment "swaying" is "The satchel is safe, but the bridge sways harder."
Its prompt is "Which way? >".
```

```english
It allows commands, and when it ends: "The boy shrugs, and leads the goat
away."
```

Each can also be a sentence of its own: "It allows commands." and "When it ends: "...".".

A test can ask which moment is current: "the moment "swaying" is current", or "no moment is current".

### A story told in choices

A story can be told wholly in choices, with the world under it, as [A game told in choices](choices.md#a-game-told-in-choices) describes; it needs Hexad's hypothetical extension too (`extensions/hypothetical`), which offers a command only while it would be allowed:

```english
The story is told in choices.
```

A room has a moment of its own, what can be done there, which is current whenever the player is there and no other moment is. It lists its choices, then its things' choices, then its ways out, each a choice to go that way. A command offered as a choice names its action and what it is done to, and its words:

```english
Taking the lamp is a choice in the Hall: "Take the lamp".
Unlocking the front door with the brass key is a choice in the Hall:
"Unlock the front door with the key".
The choice "Listen at the stairs" is in the Hall: "Something creaks above."
```

The actions are those of rules, and, for two things, unlocking and locking with, putting in and on, and giving and showing to. Such a choice is offered only while the command would be allowed, and choosing it carries the command out; a choice that is not a command ("Listen at the stairs") is written as a moment's are, and stays in the room's moment.

A command offered as a choice without a room is the thing's own choice, offered wherever the thing can be acted on:

```english
Lighting the lamp is a choice: "Light the lamp".
```

A conversation is a moment of its own while it lasts, of the topics the character would be asked about, and saying goodbye. "The story is told in choices alone." makes it a game played by choosing alone, with nothing typed:

```english
The story is told in choices alone.
```

## Tests

A test is a way through part of the story, played by `hexicon test`, with what must be true at each step, as [Testing a Story](testing.md) describes. Tests go in a source of their own, named among the manifest's `tests`, so that a build for players leaves them out; and they need Hexad's scenarios extension:

```toml
libraries = ["system", { name = "hexad", include = ["extensions/scenarios"] }]
sources = ["start.hxe"]
tests = ["tests.hxe"]
```

A test is named, with what it is for, and its steps follow it:

```english
The test "the oars" is "The oars are locked in the office, and the harbor
master knows where the key is."
Type "enter boat" to find it needs oars: it says "without oars".
Type "north. ask master about oars" to learn where they are: it says
"in the locker".
Type "take key. unlock locker with key. open locker" to find them: the
pair of oars is in the locker and "opening the locker" is scored.
Type "take oars" to have them: the player has the oars.
```

Each step types a command, as a player would (several, with full stops between them), and says why it is there, before a colon; a walkthrough printed from the tests gives each command with its reason. After the colon is what must be true after it, joined by "and":

- a condition, as a rule has: "the player has the oars", "the pair of oars is in the locker";
- what the game said: "it says "in the locker"", "it does not say "ticks"", ignoring case and line breaks;
- a score: ""opening the locker" is scored", or "is not scored";
- the ending: "the story has ended in victory", "the story has ended", or "the story has not ended".

A test starts at the start of the game, or where another ends, or where it says:

```english
The test "crossing" is "With the oars, the boat crosses the water."
It starts after "the oars".
```

"It starts in the Office." puts the player there first, and "It starts with the player holding the small key." gives the player things. "Wait up to 2 turns for the farmer: the story has ended in victory." waits for something that happens on its own, a turn at a time.

A walkthrough is tests played one after another, from the start of the game, as a player would go:

```english
The walkthrough "the way across" plays "the oars", then "crossing".
```

`hexicon test` plays the tests, and `hexicon test --walkthroughs` the walkthroughs after them. A walkthrough printed for players (`--for-players`, as [A walkthrough for players](testing.md#a-walkthrough-for-players) describes) has no words for players from English tests, which have no way to give a `playerTitle` or a `tellPlayer`: each test is a part named by the test's name, and each step its command alone. A test that fails says which step, and its sentence:

```
FAILED   the oars
           at step 4: take oars
           why: To have them.
           failed: expect is not true, at tests.hxe:11
```

## Blocks of Hexicon

Where the sentences end, the language begins. "In Hexicon, for" a thing, and indented lines after it, add to that thing's definition: here, what the clock says to anything the player tries but looking at it, which no sentence says.

```english
In Hexicon, for the clock:
    notImportantMsg = 'The clock is too high on the wall to reach. '
```

Its lines go in the thing's definition until one that starts with `+`; from there, they are objects in it, such as a character's topic entries.

"In Hexicon:" alone is source as it stands, where it is. Here, a word of the game's own, which [Actions and Their Handlers](actions.md#new-actions) is about:

```english
In Hexicon:
    action Row: IAction
        execAction(cmd)
        {
            "You need to be in a boat, with oars, to row. ";
        }
    ;
```

A block names things by their names in the language. Each is made from its name's words: the small brass key is `smallBrassKey`, the Rocky Shore `rockyShore`. A score's achievement is named from what it is for: "unlocking the lighthouse" is `unlockingTheLighthouse`. A thing can be given a name of the author's choosing:

```english
He is called master in Hexicon.
```

So the harbor master is `master`. A problem in a block is reported at its own line.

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
