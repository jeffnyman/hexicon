# 5. Getting In

With the keycard, the admin building is open: a glass door from the guard post into the lobby, and from the lobby the records office, the staff locker room, and the director's office, whose door is locked with a key of its own. This chapter is about doors, locks, and keys. The game at the end of it is in [steps/05](steps/05).

```
                Director's Office
                        |
              Records -- Lobby -- Locker Room
                        |
 Motor Pool ------- Guard Post
     |
 (culvert)
     |
Service Road -- Fence Line
```

## A door is two objects

A door is seen from both sides, so it is two objects, one in each room, and each is the other's `otherSide`. The first is the glass door from the guard post. The guard post's description now says where the door is, and the room has an exit through it, to the north:

```hexicon
guardPost: Room 'Guard Post'
    "A hut of painted block by the gate, with a window onto the yard and a
    desk under it. A rota is pinned to the wall beside a tall steel locker.
    The chair is pushed back, and the coat hook by the door is empty: the
    guard is out on his rounds. The hut is built against the admin building,
    and a glass door in its north wall leads in. The yard is back to the
    west. "

    west = motorPool
    north = adminDoor
;
```

The door itself goes straight after the room, so that its `+` puts it in the guard post:

```hexicon
// The way into the admin building: a door that a card reader keeps locked
// to anyone without the card. Its lock is a rule, worked out each time.
+ adminDoor: Door 'glass door; admin building front'
    "A glass door, wired with an alarm strip, with a card reader beside it. "
    otherSide = lobbyDoor
    lockability = indirectLockable
    isLocked = (!keycard.isIn(me))
;
```

The guard post's `north = adminDoor` goes through it, to wherever its other side is: the lobby. Opening one side opens the other, since they are one door. Going through a closed door opens it first, if it can be opened:

```transcript
>north
(first trying to open the glass door)
The glass door is locked.
```

## A lock that is a rule

Most locks are a state, locked or not, that LOCK and UNLOCK change. This one is a **rule**: the door is locked whenever the player does not have the card. `isLocked = (!keycard.isIn(me))` is an expression in parentheses, so it is worked out each time the game asks, not once. `!` is "not": the door is locked when the keycard is not on the player.

`lockability` says how a thing is locked and unlocked:

| `lockability` | Locked and unlocked |
|---|---|
| `notLockable` | never: it has no lock |
| `lockableWithoutKey` | by LOCK and UNLOCK alone, like a bolt |
| `lockableWithKey` | by LOCK and UNLOCK with a key |
| `indirectLockable` | not by command at all, but by something the game does |

The reader is `indirectLockable`. UNLOCK can't open it, so the only way in is to have the card.

A door's other side follows its rule, unless it has one of its own. From inside, the glass door has a push bar, and opens for anyone. This side is in the lobby, so it goes after the lobby (below), with a `+` of its own:

```hexicon
// From inside, the glass door opens with a push bar: no card is needed,
// so this side's lock is a rule of its own, that it never is.
+ lobbyDoor: Door 'glass door; front'
    "The glass door out, with a push bar across it. "
    otherSide = adminDoor
    isLocked() { return nil; }
;
```

`isLocked()` is a method that always says nil, no. Without it, a player who put the card down in the lobby would be locked in.

## The reader

The card reader is something to look at, and its light shows the rule. It is in the guard post too, after the glass door:

```hexicon
+ cardReader: Decoration 'card reader; gray grey; reader light'
    "A gray box beside the door, with a light that is <<if keycard.isIn(me)
        >>green<<else>>red<<end>>. "
    notImportantMsg = 'The reader needs only to see the card. It reads the
        one in your pocket as you come to the door. '
;
```

`<<if ...>>`, `<<else>>` and `<<end>>` choose between two pieces of the text by a condition, each time the text is shown. A decoration's `notImportantMsg` answers every action but EXAMINE. A player who tries to swipe the card, touch the reader or push it is told what the game wants instead, which is better than "not important":

```transcript
>look under desk
Under the desk you find a keycard, which you take.

>x reader
A gray box beside the door, with a light that is green.

>touch reader
The reader needs only to see the card. It reads the one in your pocket as you
come to the door.
```

## The lobby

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
    down = "The steel door is locked, and its reader stays red for the
        guard’s card. "
;
```

The records office and the locker room are open doorways, so their exits are rooms. The director's door is a door. The steel door leads down, and the guard's card doesn't open it. For now it is a fixture, and its exit only says so:

```hexicon
+ stairDoor: Fixture 'steel door; stair; reader'
    "A steel door with a card reader of its own. Its light is red. "
    cannotOpenMsg = 'It’s locked, and the reader is red. The guard’s card
        isn’t enough for this one. '
;
```

`cannotOpenMsg` is what OPEN says to something that can't be opened. A thing that can't be done has a message like it for most actions, and a game gives one its own wording where the player will try it.

The lobby's description mentions a board on the wall, so there is one, to read:

```hexicon
+ board: Fixture 'board; office; directory list'
    "A directory board, white letters on black felt. "
    readDesc = "RECORDS — WEST. STAFF — EAST. DIRECTOR — NORTH. LEVEL B —
        AUTHORIZED PERSONNEL ONLY. "
;
```

So the lobby has four things in it, each with a `+`, after the lobby itself: the glass door's inside, `lobbyDoor`; the director's door, below; the steel door; and the board.

## Three doors in a room

The lobby has three doors, and DOOR fits each:

```transcript
>x door
Which do you mean, (1) the glass door, (2) the director’s door, or (3) the
steel door?

>2
A wooden door, with a name plate: DR. H. CALLOWAY, DIRECTOR. It’s closed.
```

Hexad asks, and the player answers with a number or a word. Asking is right when the player could mean any of them. So each door has a name of its own and an adjective to pick it out by: GLASS DOOR, DIRECTOR'S DOOR, STEEL DOOR. A door named only "door" would leave the player no way to say which.

## A key

The director's door locks with a key:

```hexicon
+ directorsDoor: Door 'director’s door; director\'s office wooden; name'
    "A wooden door, with a name plate: DR. H. CALLOWAY, DIRECTOR. "
    otherSide = officeDoor
    keyList = [officeKey]
;
```

`keyList` names the keys that fit. A door with keys starts out locked.

Its other side is in the director's office, the room through it:

```hexicon
directorsOffice: Room 'Director’s Office'
    "A corner office, carpeted and quiet, with a broad desk and a window over
    the yard. The door to the lobby is south. "

    south = officeDoor
;
```

The office's side is a plain door that names the lobby's, after the office:

```hexicon
+ officeDoor: Door 'door; wooden'
    "The wooden door back to the lobby. "
    otherSide = directorsDoor
;
```

The office has scenery as well, for what its description names:

```hexicon
+ scenery
    'desk; broad director’s director\'s': "A broad desk, bare and tidy. "
    'window': "Below, the yard and the flatbed, and the hangar beyond. "
;
```

The director's door's adjectives have `director's` twice: once with ’, as its name shows it, and once with `'`, which is what a player types. In a single-quoted string, a `'` is written `\'`, so that it doesn't end the string.

The key is on the cleaner's keyring, on the cleaner's cart, in the locker room. The locker room is east of the lobby:

```hexicon
lockerRoom: Room 'Locker Room'
    "Staff lockers line both walls, with a bench between them. A cleaner’s
    cart is parked by the door. The lobby is back to the west. "

    west = lobby
;
```

The cart goes after the room's other things (its lockers and bench, which come below), with its keyring on it and the key on the ring:

```hexicon
// The cleaner’s cart, and on it the keys to every office.
+ cart: Surface, Heavy 'cart; cleaner’s cleaner\'s; trolley'
    "A cleaner’s cart, with a mop and a bucket. "
;

++ keyring: Keyring 'keyring; cleaner’s cleaner\'s; ring keys'
    "The cleaner’s keyring, heavy with keys. Only one has a label. "
;

+++ officeKey: Key 'brass key; labeled; label'
    "A brass key on a paper label: DIR. "
;
```

- **A `Surface`** holds things on it: PUT ON puts them there, and the room lists them. With `Heavy` as well, the cart stays where it is.
- **A `Keyring`** holds keys, and only keys. A key on a ring the player carries can be used without being taken off it.
- **A `Key`** needs nothing more. What it opens is said by the things that list it in their `keyList`.

So the player needs only to take the ring. UNLOCK without saying with what finds the key that fits:

```transcript
>take keyring
Taken.

>i
You are carrying a keyring (on which is a brass key) and a keycard.
```

```transcript
>unlock director's door
(with the brass key)
Unlocked.

>open it
Opened.
```

## Lockers that won't open

The locker room's lockers are padlocked, every one. They are a fixture that says so when the player tries:

```hexicon
// Lockers, of which none will open: LOCKER means the guard post's, where
// that is here too.
+ staffLockers: Fixture 'lockers; staff; locker; them'
    "Gray lockers, each with a padlock. "
    cannotOpenMsg = 'They’re padlocked, every one. '
;
```

A game can't have everything in it, and a room that names a row of lockers will have players trying them. An answer that says no, and why, closes them off quickly.

The bench is scenery, after the lockers:

```hexicon
+ scenery
    'bench': "A wooden bench, worn smooth. "
;
```

## Records

The records office is west of the lobby:

```hexicon
recordsOffice: Room 'Records Office'
    "A narrow room of filing cabinets, with a photocopier at the end. The
    lobby is back to the east. "

    east = lobby
;
```

Its filing cabinets are a plural `OpenableContainer`, and what they hold is dull, as the cover story would have it. The Bureau is, after all, an atmospheric survey:

```hexicon
+ cabinets: OpenableContainer, Fixture 'filing cabinets; gray grey metal;
    cabinet drawer drawers; them'
    "Gray filing cabinets, a whole wall of them. "
;

++ folders: Thing 'folders; manila; folder files reports; them'
    "Manila folders of weather reports: balloon launches, wind speeds,
    rainfall at the ridge. Years of them, and every one dull. "
;
```

And the photocopier its description names is scenery, after the cabinets:

```hexicon
+ scenery
    'photocopier; copier; copy machine': "A photocopier, switched off for
        the night. "
;
```

## The scenarios

Getting in is the next step through the game:

```hexicon
// Into the admin building with the card, and the director’s office with the
// cleaner’s key.
getIn: Scenario 'into the director’s office'
    'The card opens the glass door, and the cleaner’s key the director’s.'
    after = findCard
;
+ Step 'north' 'The card is in hand, so the reader lets the player in.'
    expect = (me.isIn(lobby))
;
+ Step 'north' 'The director’s door is locked.'
    expect = (me.isIn(lobby) && directorsDoor.isLocked)
;
+ Step 'east. take keyring' 'The cleaner’s keys are in the locker room.'
    expect = (officeKey.isIn(me))
;
+ Step 'west. unlock director’s door. north' 'The labeled key is the director’s.'
    expect = (me.isIn(directorsOffice))
;
```

`officeKey.isIn(me)` is true though the key is on the ring and the ring in the player's hands: `isIn` is in, however deep.

A rule is worth a scenario of its own: without the card, the glass door stays shut. `startAt` puts the player in the guard post without playing up to it, and without the card:

```hexicon
// Without the card, the glass door stays shut.
noCard: Scenario 'the glass door without the card'
    'The reader keeps the admin building locked to anyone without the card.'
    startAt = guardPost
;
+ Step 'north' 'There is no card in hand.'
    expect = (me.isIn(guardPost) && adminDoor.isLocked)
;
```

```report
passed   reaching the yard (3 steps)
passed   finding the keycard (3 steps)
passed   into the director’s office (4 steps)
passed   the glass door without the card (1 step)

4 passed, 0 failed, 0 not run
```

## Playing it

```transcript
>north
Director’s Office
A corner office, carpeted and quiet, with a broad desk and a window over the
yard. The door to the lobby is south.
```

The director's office is bare for now: what it holds comes with the evidence, in chapter 10. Before that, there is the steel door, and what is down there in the dark.
