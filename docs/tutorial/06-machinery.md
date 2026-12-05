# 6. Machinery

The hangar is where the flatbed went, and its great door is shut. At night its motor is locked out, and the only way up is by hand, with a crank that the director keeps in his office. This chapter is about machinery: a door with a state of its own, a handle that does something when it's turned, and what is under the cover in the hangar. The game at the end of it is in [steps/06](steps/06).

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
```

## The crank handle

```hexicon
// The hangar door’s crank, kept where only the director can get it.
+ crankHandle: Thing 'crank handle; long yellow steel; crank tag'
    "A long steel crank handle, painted yellow, with a square end. "
    initSpecialDesc = "A long yellow crank handle leans in the corner, with a
        tag tied to it. "
    readDesc = "The tag says: HANGAR DOOR. MANUAL. DIRECTOR’S AUTHORITY ONLY. "

    // Turned, in the socket, it raises the door.
    dobj Turn
    {
        verify()
        {
            if (!isIn(crankSocket))
                illogicalNow('It needs something to turn in. ');
        }
        action() { hangarDoor.crank(); }
        report() { }
    }
;
```

Every thing answers TURN, and most answer that turning them does nothing. The handle has a **handler** of its own for it, `dobj Turn`: what TURN does when the handle is its direct object. A handler goes through stages, and the handle's replaces three of them:

- **`verify()`** says whether the command makes sense. `illogicalNow(...)` says it doesn't, for now: turning the handle makes sense once it is in the socket. A `verify()` that says nothing lets the command go ahead.
- **`action()`** is what happens: the door goes up.
- **`report()`** is what the player is told afterward. The door's `crank()` says it all, so the report is empty. Without one, TURN would add Hexad's own report, that turning it had no effect.

```transcript
>turn handle
It needs something to turn in.
```

The tag is one of the handle's nouns, so READ TAG reads the handle. [Actions and Their Handlers](../guide/actions.md) has all the stages, and what each can say.

## A door that won't open

The great door is a `Door`, the motor pool's `north`, with the hangar's side as its other side. The motor pool's `north` was a message, that the door is shut. Remove it: the exit is now the door itself.

```hexicon
motorPool: Room 'Motor Pool'
    "A gravel yard inside the fence, under floodlights that are off. The
    annex keeps its vehicles here, though only one is left: a flatbed truck,
    backed up to the hangar to the north. The guard post is to the east, and
    the culvert comes out in a ditch to the south. "

    north = hangarDoor
    east = guardPost
    south = yardCulvert
;
```

The yard's scenery changes too. The hangar's line loses `great` and `door` from its words, and the sentence that the door is shut. The door is a thing of its own now, and if the hangar still answered to DOOR, X DOOR in the yard would have to ask which was meant. A new line is the box for the door's motor, with a label to read:

```hexicon
+ scenery
    'chains; tie-down; chain; them': "Heavy chains, slack now, hooked to the
        bed of the flatbed. "
    'mud; red': "The red mud of the ridge road. "
    'floodlights; flood; lights lamps; them': "Floodlights on poles, all
        off. "
    'hangar; corrugated steel': "A hangar of corrugated steel, bigger than
        the rest of the annex together. "
    'control box; motor; padlock label': "A gray box for the door’s motor,
        padlocked shut, with a label on it." read "MOTOR LOCKED OUT 2200 TO
        0600. "
;
```

The door goes after the scenery, so that its `+` puts it in the motor pool. The player can't open it, though:

```hexicon
// The hangar’s great door, which only a crank opens at night. It goes up a
// little with each turn: its height is a property of its own, and the door
// is open, for going through, from the second turn on.
+ hangarDoor: Door 'great door; hangar roller steel'
    "The hangar’s great door, a wall of steel slats. <<if height == 0>>It is
        shut, all the way down.<<else if height == 1>>It is a foot off the
        ground.<<else>>It is waist high, enough to duck under.<<end>> A crank
        socket is set in the frame at its foot. "
    otherSide = hangarDoorInside
    isOpenable = nil
    cannotOpenMsg = 'It’s far too heavy to lift by hand. The motor is switched
        off at night, but there’s a socket in the frame for a crank. '
```

`isOpenable = nil` means OPEN won't open it, and `cannotOpenMsg` says why, and where to look instead. Going north tries to open it, and is told the same:

```transcript
>north
(first trying to open the great door)
It’s far too heavy to lift by hand. The motor is switched off at night, but
there’s a socket in the frame for a crank.
```

## A state of its own

The door goes up a little with each turn of the crank. How far up it is is a property, `height`, which the game makes up and changes:

```hexicon
    // How far up it is: 0, shut; 1, a foot; 2, waist high.
    height = 0

    // One turn of the crank.
    crank()
    {
        if (height == 0)
            "The crank turns stiffly, and the door rises with a shriek of steel,
            a foot off the ground. ";
        else if (height == 1)
        {
            "Another long turn, and the door is waist high: enough to duck
            under. ";
            makeOpen(true);
        }
        else
            "The crank won’t turn any further. That is as high as the door goes
            by hand. ";
        if (height < 2)
            height++;
    }
;
```

`crank()` is a method of the door's own, which the handle calls. It says what this turn does, by how high the door is, and then raises it, up to 2. `if`, `else if` and `else` choose one of the three. The braces hold the two statements the second one needs. `height++` adds one to `height`.

At the second turn, `makeOpen(true)` opens the door, which is what going through it asks. A door's `isOpen` could have been worked out from its height. But a door is opened and closed through `makeOpen()`, which keeps its two sides together, so the door is opened that way when it is high enough.

The door's description reads `height` too, with an `<<else if>>` between its pieces, so EXAMINE always says how far up it is:

```transcript
>x great door
The hangar’s great door, a wall of steel slats. It is a foot off the ground. A
crank socket is set in the frame at its foot.
```

## The socket

The crank goes in a socket, and nothing else does. The socket is in the motor pool too, after the door:

```hexicon
// A socket the crank handle goes in, and nothing else does.
+ crankSocket: Container, Fixture 'socket; crank square'
    "A square socket, in the frame at the foot of the great door. "

    iobj PutIn
    {
        check()
        {
            if (now.dobj != crankHandle)
                "Only a crank would fit the socket. ";
        }
    }
;
```

In PUT KEYCARD IN SOCKET, the socket is the **indirect object**, so its handler is `iobj PutIn`. Its `check()` stops anything but the handle: a `check()` that shows anything stops the command. `now.dobj` is the command's direct object, the thing being put in. `!=` is "is not".

```transcript
>put keycard in socket
Only a crank would fit the socket.

>put handle in socket
You put the crank handle in the socket.

>turn handle
The crank turns stiffly, and the door rises with a shriek of steel, a foot off
the ground.
```

```transcript
>turn handle
Another long turn, and the door is waist high: enough to duck under.

>turn handle
The crank won’t turn any further. That is as high as the door goes by hand.
```

`verify()` is for what makes sense at all, and `check()` for what is allowed: the handle's `verify()` says turning it makes no sense out of the socket, and the socket's `check()` refuses what doesn't fit. The difference matters when the player's words could mean more than one thing. Hexad picks the one whose `verify()` says the command makes sense.

## Under the cover

The hangar holds something under a plastic cover, and it is the cover that the player meets first. The cover is in the hangar, a new room, shown below:

```hexicon
// A cover over what came down: pulled off, it shows the craft.
+ cover: Heavy 'cover; plastic dust; sheet'
    "A sheet of heavy plastic, over something with curved sides. "
    specialDesc = "<<if craft.isHidden>>A plastic cover is draped over it.<<else
        >>A plastic cover lies heaped on the floor.<<end>> "

    pulled = nil
    dobj Pull
    {
        verify()
        {
            if (pulled)
                illogicalAlready('It’s off already. ');
        }
        action()
        {
            pulled = true;
            craft.discover();
            "You take hold of the plastic and drag. It slides off with a hiss
            and heaps on the floor, and the thing beneath is uncovered. ";
        }
        report() { }
    }
    dobj Take as Pull
    dobj LookUnder as Pull
    dobj Doff as Pull
;
```

PULL COVER is the handler, and the player might say it several ways. `dobj Take as Pull` has TAKE COVER do what PULL does, and so do LOOK UNDER COVER and TAKE OFF COVER, which is the action for clothing, Doff. `illogicalAlready(...)` is for what is done already.

What is under the cover is hidden: the craft has `isHidden = true`, and can't be seen or referred to until `craft.discover()` is called. Then the room's description changes with it. It said "something the size of a small truck", and now says what it is. The hangar goes after the director's office and its crank handle:

```hexicon
hangar: Room 'Hangar'
    "A hangar of corrugated steel, cold and echoing, lit by work lamps on
    stands. <<if craft.isHidden>>Something the size of a small truck stands
    in the middle of it<<else>>The craft stands in the middle of it<<end>>,
    and a workbench runs along one wall. The great door is to the south. "

    south = hangarDoorInside
;
```

Right after the room come the great door's inside and the work lamps, and then the cover:

```hexicon
+ hangarDoorInside: Door 'great door; hangar roller steel'
    "The great door, raised waist high. "
    otherSide = hangarDoor
    isOpenable = nil
;

+ scenery
    'lamps; work; lamp stands; them': "Work lamps on stands, all pointed at
        the middle of the floor. "
;
```

The inside of the door can't be opened or closed either. The player is only ever in the hangar once the door is up, so its description can say it is waist high.

```transcript
>pull cover
You take hold of the plastic and drag. It slides off with a hiss and heaps on
the floor, and the thing beneath is uncovered.

>look
Hangar
A hangar of corrugated steel, cold and echoing, lit by work lamps on stands.
The craft stands in the middle of it, and a workbench runs along one wall. The
great door is to the south.

A plastic cover lies heaped on the floor.
```

## The craft, and its parts

```hexicon
// The craft: a thing with parts, and one the player can get into.
+ craft: Booth, Heavy 'craft; small gray grey; ship capsule vehicle aircraft
    hatch window'
    "Smaller than you thought it would be: a capsule of dull gray panels,
    three meters long, with a hatch in one side and a curved window over two
    seats. There are rivets. There are fasteners. To all appearances,
    someone built it. "
    isHidden = true
    isOpenable = true
    isOpen = nil
    // Its window: what is inside can be seen with the hatch shut.
    isTransparent = true
;

++ seats: Component 'seats; two; seat; them'
    "Two seats, side by side, molded for people of about your size. "
;

++ panel: Component 'control panel; controls; switches dials'
    "A panel of controls, dark. Some of the markings could be numbers. "
;
```

- **A `Booth`** is a container the player can get into: GET IN CRAFT, and GET OUT.
- **`isOpenable`** gives it a hatch that opens and closes, starting closed. Getting in opens it first.
- **`isTransparent`** lets the player see in through the window while the hatch is shut.
- **A `Component`** is part of the thing it is in: the seats and the panel are the craft's, and can't be taken from it.

```transcript
>x seats
Two seats, side by side, molded for people of about your size.

>take panel
You can’t have that, it’s part of the craft.

>get in craft
(first opening the craft)
You get in the craft.
```

The craft's description says it looks like something people built, and for now that is all it says. What else there is to find in the hangar, the engineers' notes and the plate on the hull, comes with the rest of the evidence in chapter 10.

## The badge

The engineers left one thing the player will want, on the workbench. It is a `Surface`, like the cleaner's cart, and a `Fixture`. It goes last in the hangar, after the craft's parts, with the badge on it:

```hexicon
// The workbench, and what the engineers left on it.
+ workbench: Surface, Fixture 'workbench; work; bench'
    "A long workbench, covered in tools. "
;

++ badge: Thing 'badge; engineer’s engineer\'s id; lanyard'
    "An engineer’s badge on a lanyard, with a photograph worn too faint to
    make out, and a stripe of red: LEVEL B. "
;
```

LEVEL B is what the lobby's board calls the floor below. The next chapter uses the badge to open the steel door.

## The scenario

```hexicon
// Into the hangar: the director’s crank, turned twice in the door’s socket.
intoHangar: Scenario 'into the hangar'
    'The crank handle raises the great door, two turns for enough to duck
    under, and the cover hides the craft.'
    after = getIn
;
+ Step 'take handle' 'The crank is in the director’s office.'
    expect = (crankHandle.isIn(me))
;
+ Step 'south. south. west' 'The hangar is north of the yard.'
    expect = (me.isIn(motorPool))
;
+ Step 'north' 'The door is too heavy to lift.'
    expect = (me.isIn(motorPool) && !hangarDoor.isOpen)
;
+ Step 'put handle in socket. turn handle' 'One turn is a foot.'
    expect = (hangarDoor.height == 1 && !hangarDoor.isOpen)
;
+ Step 'turn handle' 'Two turns, and the door is high enough.'
    expect = (hangarDoor.isOpen)
;
+ Step 'north' 'Under the door, and in.'
    expect = (me.isIn(hangar))
;
+ Step 'pull cover' 'The cover hides the craft.'
    expect = (!craft.isHidden)
;
+ Step 'take badge' 'The engineer’s badge is on the workbench.'
    expect = (badge.isIn(me))
;
```

The steps check the door's state as well as where the player is. A change to `crank()` that opened the door at the first turn would fail the fourth step, though the player would still get in.

```report
passed   reaching the yard (3 steps)
passed   finding the keycard (3 steps)
passed   into the director’s office (4 steps)
passed   the glass door without the card (1 step)
passed   into the hangar (8 steps)

5 passed, 0 failed, 0 not run
```

The badge says LEVEL B, and the steel door in the lobby leads down. The next chapter goes there, where there is no light.
