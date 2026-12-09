# Things and Rooms

Everything the player can see, touch, or carry is a **thing**, and every place they can be is a **room**. This page is about both, in Hexad. Its example, *The Attic*, is in [examples/attic](examples/attic); each piece of code here is part of it.

## Things

A thing is an object of the class `Thing`, or of a class built on it:

```hexicon
+ letter: Thing 'letter'
    "A letter, addressed to nobody. "
    initSpecialDesc = "A letter lies on the floor. "
    readDesc = "It is blank. "
;
```

Its **vocabulary** comes first, in single quotes: its name, then after a semicolon its adjectives, then its other nouns, then the pronouns it is called by (see [Getting Started](getting-started.md)). A thing whose name is plural says so with `them` among its pronouns, `'boards; bare; floorboards; them'`, or Hexad speaks of it as one ("The boards is not important"). Its **description** comes next, in double quotes: what EXAMINE shows. Both are given by the class's template, so they need no names.

### Can it be taken?

A `Thing` can be picked up and carried. These classes cannot be:

| Class | What it is | Trying to take it |
|---|---|---|
| `Fixture` | Fixed in place: furniture, a portrait on a wall | `The portrait is fixed in place.` |
| `Heavy` | A fixture too heavy to move | `The trunk is too heavy to move.` |
| `Component` | A fixture that is part of another thing, and is in it: a clock's pendulum | `You can’t have that, it’s part of the grandfather clock.` |
| `Immovable` | Not fixed in place, and so listed like a thing that can be taken; TAKE is refused only when the player tries it | `You cannot take the crate.` |
| `Decoration` | Scenery, only to be looked at: every action but EXAMINE and GO TO gets `The window is not important.` | as for any other action |
| `Distant` | A decoration out of reach: every action but EXAMINE gets `The church spire is too far away.` (GO TO too, unless it has a `destination`) | as for any other action |
| `Unthing` | Something not there at all, which the player may try to refer to: every action gets its `notImportantMsg` | as for any other action |

```hexicon
// Fixed in place, and so not listed: the room's description mentions it.
+ portrait: Fixture 'portrait; old oil; painting'
```

```hexicon
// Too far away to touch.
+ spire: Distant 'church spire; distant'
    "Through the window, a church spire rises over the roofs. "
;

// Not here at all.
+ ghost: Unthing 'ghost'
    notImportantMsg = 'There is no ghost. There never was. '
;
```

The message a fixture gives is its `cannotTakeMsg`, and a decoration's is its `notImportantMsg`; either can be given a value of its own. The actions a decoration does answer are its `decorationActions`.

### Parts of things

A part of a thing, such as a handle, a dial, or a pendulum, is a `Component`, put in the thing it is part of. It can be examined and referred to wherever the thing is, and it cannot be taken away from it:

```hexicon
// Part of the clock: it cannot be taken away from it.
++ pendulum: Component 'pendulum; brass'
    "A brass pendulum swings behind the glass. "
;
```

```transcript
>take pendulum
You can’t have that, it’s part of the grandfather clock.
```

`++` puts it in the clock, as `+` puts the clock in the landing. Like any fixture it is not listed, so the description of the thing it is part of is the place to mention it.

### What a room's description lists

When the player looks around, a room's description is followed by its contents:

```transcript
Landing
A narrow landing at the top of the house, with a portrait on one wall and a
small window in the other. A ladder leads up into the attic, and the stairs
lead down.

A letter lies on the floor.

A grandfather clock ticks in the corner.

You can see a sprig of lavender, an apple, a scarf, and a candle here.
```

- **Things that can be taken are listed**, together, in the last paragraph, in the order they are defined in the source; a thing with a lower `listOrder` (100 by default) comes first.
- **Fixtures, and the classes built on them, are not**, since a room's own description is the place to mention them, as the landing's mentions the portrait and the window. `isListed` decides it: `true` for a thing that is not fixed in place, `nil` for one that is (a thing whose `isFixed` is `true`, as every fixture's is), and either can be given to any thing. A thing that is not fixed is listed even if it cannot be taken, such as a `Thing` with `isTakeable = nil`.
- **A `specialDesc` is a paragraph of its own**, shown whenever the thing is there, whether or not it is listed:

```hexicon
+ clock: Fixture 'grandfather clock'
    "A tall clock in a dark case. "
    specialDesc = "A grandfather clock ticks in the corner. "
    listenDesc = "Tick. Tock. "
;
```

- **An `initSpecialDesc` is a paragraph of its own until the thing is first moved**, and then it is listed with the rest. The letter lies on the floor until the player picks it up:

```transcript
>take letter
Taken.

>look
Landing
A narrow landing at the top of the house, with a portrait on one wall and a
small window in the other. A ladder leads up into the attic, and the stairs
lead down.

A grandfather clock ticks in the corner.
```

### The senses

Besides its description, a thing can have something for each sense:

| Property | The command it answers |
|---|---|
| `readDesc` | READ |
| `smellDesc` | SMELL |
| `listenDesc` | LISTEN TO |
| `feelDesc` | FEEL, TOUCH |
| `tasteDesc` | TASTE |

A thing without one gets Hexad's own reply: `There is nothing to read on the apple`, `You smell nothing out of the ordinary`, and so on. A smell or a sound is also part of what SMELL or LISTEN on its own reports, unless the thing says otherwise (`isProminentSmell = nil`, `isProminentNoise = nil`):

```transcript
>listen
Tick. Tock.
```

### Scenery

A room's description names things the player may want to look at, and that are there for nothing else: the dust, the boards, the roof. Each could be a `Decoration` of its own, but `scenery` writes them together, one to a line, each its vocabulary, a colon, and its description:

```hexicon
// What the attic's description mentions, only to be looked at: a
// decoration for each line.
+ scenery
    'dust; thick': "Thick gray dust, undisturbed for years. "
    'boards; bare; floor floorboards; them': "Bare boards, under the dust. "
    'roof; low; rafters beams': "The rafters are close enough to touch<<if
        candle.isLit>>, and the candle's smoke curls along them<<end>>. "
;
```

Each line is a `Decoration` where the `scenery` is, here in the attic, and its description is like any other: the roof's says more while the candle is lit. A line can also say what the piece reads, for a sign or a label, after its description: `'plate; brass': "A brass plate. " read "NO ENTRY. "` answers READ PLATE with its words, and EXAMINE with its description. One that needs anything else, a smell, a message of its own for what cannot be done to it, or a handler, is written as a `Decoration` in full.

```transcript
>take boards
The boards are not important.

>x roof
The rafters are close enough to touch, and the candle’s smoke curls along them.
```

### When one word fits several things

The player's words can fit more than one thing. Hexad decides between them as the [Actions](actions.md) page says, by what makes sense for the action in each one's `verify()`, and asks if that does not settle it. Two properties settle it ahead of that, for things that should step aside:

- **`yieldsToOthers = true`**: the thing gives way to any other the words fit. It suits a thing that stands for many, of which only one or two are implemented: the boxes in the attic, of which only the hatbox can be picked up.
- **`yieldsTo`**: a list of things, or classes of things, it gives way to, and no others.

```hexicon
// Boxes, only one of which is implemented: BOX means the hatbox.
+ boxes: Fixture 'boxes; old cardboard; box; them'
    "Old cardboard boxes, stacked under the eaves. "
    yieldsToOthers = true
;
```

```transcript
>x box
A round hatbox.

>take box
Taken.
```

A word can also be **weak**: written in parentheses, it is one of the thing's words, but on its own it gives way to anything else it fits, and names the thing only when nothing else is there to name. WINDOW SEAT is the seat; WINDOW is still the window:

```hexicon
// WINDOW SEAT is the seat, but WINDOW is still the window: a word in
// parentheses is weak, and does not name the seat on its own.
+ windowSeat: Fixture 'window seat; (window); bench'
    "A narrow window seat. "
;
```

```transcript
>x window
Rain runs down the small window.

>x window seat
A narrow window seat.
```

A weak word in the name, `'Q1 (glyph)'`, is shown without its parentheses.

Neither gives way when the player asks for all of them, by ALL or a plural, and a thing gives way only to things its words fit as well: when the player's word is part of one thing's name and only another word for the other, Hexad has chosen already. `vocabLikelihood`, a number added to a thing's score whenever the player's words fit it (0 by default), makes a thing likelier or less likely to be chosen without ruling it out.

A `CollectiveGroup` answers for several things at once, for some actions only. Each thing names it in its `collectiveGroups`, and when the player's words fit more than one of them, the group takes the actions in its `collectiveActions` (EXAMINE, by default) and the things take the rest. With a gold coin and a silver coin in a group called `'coins; ; coin; them'`, X COINS says `There’s a gold coin and a silver coin here.`, while TAKE COIN asks which and TAKE COINS takes both. The group is a fixture, and is not listed.

### One thing in several places

Some things are in more than one room at once: the sky, a river along its bank. A `MultiLoc` is, with its rooms in `locationList`: `sky: MultiLoc, Distant 'sky' "..." locationList = [lane, yard];`. And some are one thing seen as separate objects, as a door is from each of its sides: each lists the others in `getFacets`, so that IT, HIM, or HER after one can mean another (a door's two sides are facets of each other already).

### Food and clothing

A `Food` can be eaten, and a `Wearable` worn:

```hexicon
+ apple: Food 'apple; red'
    "A red apple. "
    tasteDesc = "Sweet. "
;

+ scarf: Wearable 'scarf; woollen wool'
    "A long woollen scarf. "
;
```

They are `Thing`s with `isEdible` or `isWearable` set, which any thing can be given. The player need not pick them up first: Hexad does that for them.

Clothes a character wears from the start are `InitiallyWorn`: put in the character, they are worn when the game begins, and are left out of TAKE ALL and DROP ALL while they are. `AlwaysWorn` is the same, and cannot be taken off: the player's own clothes, which the game has no reason to let them remove.

```transcript
>eat apple
(first taking the apple)
You eat the apple.

>wear scarf
(first taking the scarf)
Okay, you’re now wearing the scarf.
```

Furniture the player can get on is a `Platform`, as [Containers and Doors](containers-and-doors.md) says. With Hexad's postures extension (`include = ["extensions/postures"]`), which keeps track of whether the player is standing, sitting, or lying, a `Chair` is a platform for sitting on, not lying on, and a `Bed` one for lying on: GET ON CHAIR sits on the chair, and GET ON BED lies on the bed.

### Hidden things

A thing with `isHidden = true` is there, but cannot be seen or referred to, until something calls its `discover()` method:

```hexicon
+ note: Thing 'folded note'
    "A note, folded small. "
    readDesc = "<q>Do not go up without a light.</q> "
    isHidden = true
;
```

Here the portrait finds it, the first time it is examined:

```hexicon
    "An old oil portrait of a stern woman<<if note.isHidden>>. Something
    is tucked behind the frame<<note.discover()>><<end>>. "
```

A description can have code in it, between `<<` and `>>`. `<<if ...>>` shows what follows only if the condition holds, up to `<<end>>`; and `<<note.discover()>>` runs the method, showing nothing. So the note is mentioned, and found, once:

```transcript
>x portrait
An old oil portrait of a stern woman. Something is tucked behind the frame.

>take note
Taken.
```

## Rooms

A room is an object of the class `Room`. Its template takes its title, then its description:

```hexicon
// A room, with an exit that only says something.
landing: Room 'Landing'
    "A narrow landing at the top of the house, with a portrait on one wall
    and a small window in the other. A ladder leads up into the attic, and
    the stairs lead down. "
```

A room is also a thing the game can name, in the ways out of another room ("up to the landing"). Its name is its title, in lower case, with "the": right for "Landing", not for a name of its own. A room whose name is its own says so with its vocabulary, `vocab = 'Hollin Cutting box; signal; box'`, whose capitals Hexad keeps ("up to Hollin Cutting box").

### Exits

An exit is a property named for its direction: `north`, `south`, `east`, `west`, `northeast`, `northwest`, `southeast`, `southwest`, `up`, `down`, `in`, and `out`, and on board ship `port`, `starboard`, `fore`, and `aft`. Its value says what happens when the player goes that way:

- **a room**, to go there;
- **a door**, a ladder or a stair, or another connector, to go through it or up it to wherever it leads;
- **a string in double quotes**, to show it and go nowhere.

```hexicon
    up = landingLadder
    down = "You have not finished up here yet. "
    cannotGoThatWayMsg = 'The walls of the landing close in on every side. '
```

A direction with no exit gets the room's `cannotGoThatWayMsg`, and Hexad adds the ways the player can go:

```transcript
>west
The walls of the landing close in on every side. From here you could go down or
up.

>down
You have not finished up here yet.
```

Exits go one way. The landing's `up` reaches the attic, and the attic has a `down` of its own to come back.

To ask whether that list shows a way, as a compass or a map would, a room has `isExitListed(dir)`: on the landing, `isExitListed(upDir)` is true and `isExitListed(westDir)` nil. An exit that only says something is listed until the player has tried it and found it leads nowhere.

### Stairs, ladders, and passages

The landing's way up is a ladder, which the player can also climb. A `StairwayUp` is a thing and an exit at once: going up it, CLIMB LADDER, or CLIMB UP LADDER goes to its `destination`. A `StairwayDown` is the way down: going down it, or CLIMB DOWN LADDER, goes to its `destination`, and CLIMB LADDER on its own does not:

```hexicon
// A ladder, which leads up, and can be climbed: UP and CLIMB LADDER
// both go to the attic.
+ landingLadder: StairwayUp 'ladder; wooden'
    "A wooden ladder, up through a hatch in the ceiling. "
    destination = attic
;
```

```hexicon
+ atticLadder: StairwayDown 'ladder; wooden'
    "The ladder, down through the hatch. "
    destination = landing
;
```

```transcript
>climb ladder
You can’t climb the ladder, but you could go down it.

>climb down ladder
Landing
```

A `Passage` is a thing and an exit for a way through: a gap, an arch, a tunnel. Going its way, GO THROUGH it, ENTER it, or GO ALONG it goes to its `destination`. The attic's `west` is a gap:

```hexicon
// A way through: WEST, GO THROUGH GAP, and ENTER GAP all go to the crawl
// space.
+ gap: Passage 'gap; narrow'
    "A gap between the joists, just wide enough to crawl through. "
    destination = crawlSpace
;
```

```transcript
>go through gap
Crawl space
A cramped space under the eaves, where the roof comes down to the boards. The
gap leads back east.
```

An `Enterable` is the outside of somewhere the player can go into, such as a shed seen from a garden. It is a fixture, not an exit: ENTER SHED, LOOK IN SHED, and SEARCH SHED go to its `destination`, or through its `connector` if the way in is a door, while the room's `in` is written as for any other exit.

A `SecretDoor` is a door that does not look like one, and that OPEN does not open: the game opens it with `makeOpen(true)`, from a button or a lever. Until then it is no exit at all: going its way is as if there were none, and it is not among the ways the player could go. Once open, CLOSE closes it. It can have other words while it is open, in its `vocabWhenOpen`; with a `vocab` of `''` the player cannot refer to it at all while it is closed. Doors in general are on the [Containers and Doors](containers-and-doors.md) page.

A thing that is not an exit itself can still send the player one way, from a handler: `goInstead(north)` goes north instead of doing the action, so that ENTER MILL, say, is going in by the mill's door.

An exit can tell a story instead: a connector that is also an event list (a `StopEventList` here, which shows each message in turn and then keeps to the last) shows the next of its messages each time the player goes that way. One that leads nowhere has no `destination`, and Hexad takes a connector with no destination as no exit at all, so it says otherwise with `nilBlocksTravel = nil`. Without it, EAST would only say that the player cannot go that way. `isConnectorListed = nil` keeps it out of the ways the player can go.

```hexicon
    // A connector that leads nowhere, and says something new each time.
    east: TravelConnector, StopEventList
    {
        eventList = [
            'You open the small window and lean out: roofs and chimneys, and a
            long way down. You close it again. ',
            'Still roofs, and still a long way down. '
        ]
        nilBlocksTravel = nil
        isConnectorListed = nil
    }
```

```transcript
>east
You open the small window and lean out: roofs and chimneys, and a long way
down. You close it again.

>east
Still roofs, and still a long way down.
```

### Pushing things from room to room

A thing with `canPushTravel = true` can be pushed from room to room, PUSH CHEST NORTH or PUSH CHEST THROUGH THE DOOR, and the player goes with it. `canPushTravelVia(connector, dest)` says which ways it can go (`dest` is the room the way leads to, and may be nil), and `cannotPushTravelViaMsg` why not:

```hexicon
// Pushed about the attic, but it will not go down the ladder.
+ teaChest: Thing 'tea chest; wooden'
    "A wooden tea chest. "
    isTakeable = nil
    canPushTravel = true
    canPushTravelVia(connector, dest) { return connector != atticLadder; }
    cannotPushTravelViaMsg(connector, dest)
    {
        return 'The tea chest would never go down the ladder. ';
    }
;
```

```transcript
>push tea chest down
The tea chest would never go down the ladder.
```

`describePushTravel(via)` is what is said as it goes, and `describeMovePushable(connector, dest)` what is said when it gets there.

### Regions and outdoor rooms

A `Region` is a group of rooms, such as a house or a village. Its `rooms` lists them (or each room names its regions in its `regions`), and a region can be in a larger one by its own `regions`; `isIn(region)` asks whether a room is in one. A region has methods of its own that Hexad calls:

- `regionBeforeAction()` and `regionAfterAction()`, before and after each action in any of its rooms;
- `travelerEntering(traveler, origin)` and `travelerLeaving(traveler, dest)`, as someone comes into it from a room outside it, or leaves it for one;
- `regionDaemon()`, each turn the player is in it.

```
house: Region
    rooms = [hall, study]
    travelerLeaving(traveler, dest) { "You leave the house. "; }
;
```

With Hexad's roomparts extension (`include = ["extensions/roomparts"]`), every room has four walls and a ceiling the player can examine. An `OutdoorRoom` has no walls, and a sky in place of the ceiling.

### Light and dark

A room is lit, unless it says it is not:

```hexicon
attic: Room 'Attic'
    "Dust lies thick on the boards, and the roof slopes low. A ladder leads
    down, and a narrow gap in the west wall leads into a crawl space. "

    down = atticLadder
    west = gap
    isLit = nil
;
```

A dark room can be seen in only by a light in it. In the dark the player sees the room's `darkName` and `darkDesc`, which say so, and can do little but leave:

```transcript
>up
In the dark
It is pitch black; you can’t see a thing.
```

Any thing with `isLit = true` is a light. A thing with `isLightable = true` can be lit by the player, and put out:

```hexicon
+ candle: Thing 'candle'
    "A stub of candle. "
    isLightable = true
;
```

```transcript
>light candle
Done.

>climb ladder
Attic
Dust lies thick on the boards, and the roof slopes low. A ladder leads down,
and a narrow gap in the west wall leads into a crawl space.
```

A lightable thing answers LIGHT and PUT OUT; TURN ON and TURN OFF are for things that switch (`isSwitchable`), such as a `Switch`, which FLIP also turns on or off. A `Flashlight` is a switch that gives light while it is on, and it takes LIGHT as TURN ON and PUT OUT as TURN OFF:

```hexicon
// A light that switches: LIGHT TORCH is TURN ON TORCH.
+ torch: Flashlight 'torch; electric; flashlight'
    "An electric torch. "
;
```

```transcript
>light torch
Done.

>turn off torch
Done.
```

A lightable thing the player will want to turn on can take it as lighting the other way round, with `dobj SwitchOn as Light` and `dobj SwitchOff as Extinguish`.

A thing with `visibleInDark = true` can be seen in the dark without lighting anything else, like the stars.

Smoke, mist, and steam can be seen, and smelled, but not touched: a `Vaporous` is a decoration that answers EXAMINE, SMELL, LISTEN TO, LOOK THROUGH, LOOK IN, and SEARCH, and tells any other action that it is too insubstantial for that. An `Odor` and a `Noise` are a smell and a sound as things, which answer EXAMINE and SMELL, or EXAMINE and LISTEN TO. Their description is also what SMELL or LISTEN on its own reports, unless they have a `smellDesc` or `listenDesc` of their own.
