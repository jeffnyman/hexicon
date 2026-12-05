# 7. Lights Out

The engineer's badge says LEVEL B, and the steel door in the lobby leads down. Below, there are no lights: the corridor is dark, and so are the lab and the cold room off it. Only the comms room glows, with its own screens. This chapter is about darkness and light, and the light the player has had all along: the flashlight on their phone. The game at the end of it is in [steps/07](steps/07).

```
                Director's Office
                        |
 Hangar     Records -- Lobby -- Locker Room
   |                    |
 Motor Pool ------- Guard Post
   |
 (culvert)
   |
Service Road -- Fence Line

Below, down from the Lobby:

        Comms Room
            |
 Lab -- Corridor -- Cold Room
```

## The steel door

In chapter 5 the steel door was a stand-in, a fixture that wouldn't open and an exit that only said so. Now it is a door, which the badge opens as the keycard opens the glass door:

```hexicon
// The way down, which takes the engineer's badge, LEVEL B: the guard's card
// is not enough.
+ stairDoor: Door 'steel door; stair level b; reader'
    "A steel door with a card reader of its own, whose light is <<if
        badge.isIn(me)>>green<<else>>red<<end>>. Stairs go down behind it. "
    otherSide = stairDoorBelow
    lockability = indirectLockable
    isLocked = (!badge.isIn(me))
;
```

It takes the old fixture's place in the lobby, after the director's door. Remove the old `stairDoor`, the `Fixture`, and its `cannotOpenMsg` with it: the door is locked or not by its rule, and Hexad says so when it is.

The lobby's `down` is the door now, where it was a string. Remove the string, which said the door was locked:

```hexicon
lobby: Room 'Lobby'
    "A low lobby, carpeted in brown, lit only by the exit sign over the
    glass door to the south. A board on the wall lists the offices. The
    records office is to the west, and the staff locker room to the east. A
    door to the north has the director’s name on it, and a steel door in
    the corner leads down. "

    south = lobbyDoor
    west = recordsOffice
    east = lockerRoom
    north = directorsDoor
    down = stairDoor
;
```

A stand-in like the old one is a good way to build a game: the room says what is there from the start, and the thing itself comes when the chapter, or the game, is ready for it.

## A dark room

The corridor is the first room of level B. It goes after the hangar and its things:

```hexicon
corridor: Room 'Corridor'
    "A concrete corridor at the foot of the stairs, with pipes along the
    ceiling. A door to the west is marked LAB, and one to the east COLD
    ROOM. At the north end, light leaks from under a door marked COMMS. The
    stairs go back up. "

    up = stairDoorBelow
    west = lab
    east = coldRoom
    north = commsRoom
    isLit = nil
    darkDesc = "It is pitch black. Above you, a thin line of light shows
        under the door at the top of the stairs, and far off to the north
        another. "
;
```

Every room is lit unless it says otherwise. `isLit = nil` says the corridor isn't. In a dark room the player sees nothing but the room's `darkDesc`, under its `darkName`, which is "In the dark" unless the room gives it another. Nothing in it can be seen or touched:

```transcript
>down
(first opening the steel door)

In the dark
It is pitch black. Above you, a thin line of light shows under the door at the
top of the stairs, and far off to the north another.

>x pipes
You see no pipes here.
```

The pipes are there, as scenery, but in the dark they can't be seen. They go after the corridor's other thing, the door back up, below:

```hexicon
+ scenery
    'pipes; ceiling; pipe; them': "Pipes, lagged in silver, along the
        ceiling. "
;
```

Hexad's own `darkDesc` says only that it is pitch black. The corridor's says where there is light, because that is what the player can still do something with.

## What can be done in the dark

Not much, but some things:

- **Going toward light.** An exit can be found in the dark when the room it leads to is lit, and light comes through: the comms room, north, glows under its door. So NORTH works.
- **Going back.** The steel door is closed and lets no light through, but the lobby's light shows under it, so it says it can be seen in the dark: `visibleInDark = true`. Without that, a player who went down without a light would be stuck at the foot of the stairs. This side of the door goes straight after the corridor:

```hexicon
// The steel door, from below: it opens without a badge, so this side's lock
// is a rule of its own, as the glass door's inside is.
+ stairDoorBelow: Door 'steel door; stair'
    "The steel door back up to the lobby. "
    otherSide = stairDoor
    isLocked() { return nil; }
    // The light from the lobby shows under it, so the way back up can be
    // found in the dark.
    visibleInDark = true
;
```

- **Listening, and smelling.** A sound needs no light. The cold room's refrigeration unit hums in the dark as well as in the light:

```hexicon
// A sound in the dark: LISTEN hears it, with a light or without one.
+ fridgeUnit: Decoration 'refrigeration unit; fridge; hum'
    "A refrigeration unit, set into the wall. "
    listenDesc = "A low hum, and now and then a click. "
;
```

- **Things that glow.** The phone's screen is lit, so the phone can be seen in the dark, and examining it reminds the player what it has.

## The phone, and its flashlight

The player has carried a phone since the first chapter's introduction, but it wasn't in the game. Now it is, in the player's pocket:

```hexicon
// The phone in the player's pocket, still on the call to Sam. For now it is
// only a light: chapter 9 gives it its calls.
++ phone: Thing 'phone; smart your; cellphone mobile'
    "Your phone, the call to Sam still on its screen. It has a flashlight on
    the back. "
    // Its screen is lit, so it can be seen in the dark.
    visibleInDark = true
;

// The phone's flashlight, a part of it that switches on and off and is a
// light while it is on.
+++ phoneLight: Flashlight, Component 'flashlight; phone phone’s phone\'s;
    light torch'
    "The little flashlight on the back of your phone, <<if isOn>>on<<else
        >>off<<end>>. "
;
```

The player is `+ me`, on the service road, so `++ phone` is in the player: something the player carries from the start. The flashlight is `+++`, in the phone.

- **A `Flashlight`** switches on and off, with TURN ON and TURN OFF (and LIGHT and PUT OUT), and is a light while it is on. `isOn` says whether it is.
- **A `Component`** is part of the phone, and goes where the phone goes.

A light the player carries lights the room the player is in:

```transcript
>x phone
Your phone, the call to Sam still on its screen. It has a flashlight on the
back.
```

```transcript
>turn on flashlight
Done.

Corridor
A concrete corridor at the foot of the stairs, with pipes along the ceiling. A
door to the west is marked LAB, and one to the east COLD ROOM. At the north
end, light leaks from under a door marked COMMS. The stairs go back up.
```

And turning it off, it goes dark again:

```transcript
>turn off flashlight
Done.
You are plunged into darkness.
```

Chapter 9 makes the phone more than a light: the call to Sam, which drops below ground, and a battery that the flashlight runs down.

## The rooms below

The lab and the cold room are dark too, each with `isLit = nil`. What they hold comes with the evidence, in chapter 10, and the lab's terminal in chapter 11. For now they have what a player would expect to find, and nothing to find in it. They go after the corridor's pipes, the lab first, with its scenery:

```hexicon
lab: Room 'Lab'
    "A laboratory, long and windowless, with benches down the middle and a
    terminal at the far end. The corridor is east. "

    east = corridor
    isLit = nil
;

+ scenery
    'benches; lab; bench; them': "Lab benches, cleared of everything but
        their sinks. "
    'terminal; computer; screen': "A computer terminal, its screen dark. "
;
```

Then the cold room, with its tables, and after them the refrigeration unit:

```hexicon
coldRoom: Room 'Cold Room'
    "A cold white room, with a refrigeration unit humming in one wall and
    two steel tables in the middle. The corridor is west. "

    west = corridor
    isLit = nil
;

+ scenery
    'tables; steel; table; them': "Two steel tables, empty, with drains in
        them. "
;
```

The comms room comes last, after the refrigeration unit. It is lit, by its screens, so it says nothing about light at all:

```hexicon
// The comms room, lit by its own screens.
commsRoom: Room 'Comms Room'
    "A small room of radio sets and screens, lit green by a radar display
    that sweeps and sweeps. The corridor is south. "

    south = corridor
;

+ scenery
    'radio sets; radios; radio set sets; them': "Racks of radio sets, their
        lights blinking. "
    'radar display; green; screen screens radar': "A radar display. Its line
        sweeps round, and finds nothing. "
;
```

## The scenarios

```hexicon
// Below, in the dark: the badge opens the steel door, and the phone's
// flashlight lights the corridor.
goBelow: Scenario 'finding the way below'
    'The badge opens the steel door, and below it is dark until the phone’s
    flashlight is on.'
    after = intoHangar
;
+ Step 'south. east. north' 'The steel door is in the lobby.'
    expect = (me.isIn(lobby))
;
+ Step 'down' 'The badge opens it, and below there is no light.'
    expect = (me.isIn(corridor) && !corridor.isIlluminated)
;
+ Step 'west' 'In the dark, the way west can’t be found.'
    expect = (me.isIn(corridor))
;
+ Step 'turn on flashlight' 'The phone has a light.'
    expect = (phoneLight.isOn && corridor.isIlluminated)
;
+ Step 'west' 'With a light, the lab is west.'
    expect = (me.isIn(lab))
;
```

`isIlluminated` is whether a room can be seen in right now: lit itself, or lit by a light in it. A step can check what can't be done as well as what can: the third step is there to fail if the dark ever stopped mattering.

The badge's rule gets a scenario of its own. `holding` gives the player things to start with: the keycard, so it is the badge and not the card that is missing:

```hexicon
// Without the badge, the steel door stays shut.
noBadge: Scenario 'the steel door without the badge'
    'The guard’s card is not enough for level B.'
    startAt = lobby
    holding = [keycard]
;
+ Step 'down' 'There is no badge in hand.'
    expect = (me.isIn(lobby) && stairDoor.isLocked)
;
```

```report
passed   reaching the yard (3 steps)
passed   finding the keycard (3 steps)
passed   into the director’s office (4 steps)
passed   the glass door without the card (1 step)
passed   into the hangar (8 steps)
passed   finding the way below (5 steps)
passed   the steel door without the badge (1 step)

7 passed, 0 failed, 0 not run
```

So far the annex has been empty, its guard always somewhere else. The next chapter brings him back, on his rounds.
