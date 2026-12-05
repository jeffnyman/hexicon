# 3. What You See

The rooms describe a car, a gate, a flatbed truck, but none of them is in the game yet: the player can read about them, and not look at them. This chapter puts them in, with a fourth room, the guard post, and the game's first test. The game at the end of it is in [steps/03](steps/03).

```
                 Motor Pool --- Guard Post
                     |
                 (culvert)
                     |
Service Road --- Fence Line
```

## A thing

The flatbed's load is gone, but the tarp that covered it is still in the yard. It goes in the motor pool, after the flatbed (below), which goes after the yard's culvert:

```hexicon
+ tarp: Thing 'tarp; folded canvas; tarpaulin'
    "A heavy canvas tarp, big enough to cover the bed of the flatbed. "
    initSpecialDesc = "A tarp lies folded on the gravel by the flatbed. "
    smellDesc = "Diesel, and something burned. "
;
```

A `Thing` is anything the player can see, refer to, and, unless it says otherwise, pick up and carry. Its template takes its vocabulary and then its description, which is what EXAMINE shows.

`initSpecialDesc` is a paragraph of the room's description of its own, shown until the thing is first moved. A thing that can be taken is otherwise only listed ("You can see a tarp here"), which says nothing about where or how it is. Once the player has picked it up and put it down again, the list is right.

`smellDesc` answers SMELL TARP. A thing can have something for each sense:

| Property | It answers |
|---|---|
| `smellDesc` | SMELL |
| `listenDesc` | LISTEN TO |
| `feelDesc` | FEEL, TOUCH |
| `tasteDesc` | TASTE |
| `readDesc` | READ |

```transcript
>smell tarp
Diesel, and something burned.

>take tarp
Taken.
```

## Its words

A thing's vocabulary is one string, in up to four parts with semicolons between them:

1. its **name**, which is how the game refers to it: `tarp`;
2. its **adjectives**: `folded canvas`, so FOLDED TARP and CANVAS TARP are the tarp too;
3. its other **nouns**: `tarpaulin`;
4. the **pronouns** it is called by, if it is not an "it".

A part can be left out, or left empty, and the rest written after it. The chains on the flatbed are "them":

```hexicon
    'chains; tie-down; chain; them': "Heavy chains, slack now, hooked to the
        bed of the flatbed. "
```

The player can call a thing by its adjectives together with a noun, or by a noun alone. Every word the player might reasonably use is worth having. The flatbed's nouns include `lorry`, for players who say that, and its tires, which its description mentions but which are not worth an object of their own. The flatbed goes straight after `yardCulvert`, before the tarp:

```hexicon
+ flatbed: Heavy 'flatbed truck; flatbed; lorry bed tires tyres'
    "An old flatbed, with B.A.S. stenciled on its doors. Its bed is bare but
    for the chains that held something down, and its tires are caked with
    red mud. "
;
```

A word in parentheses is **weak**. It is one of the thing's words, but it gives way to anything else the player's words fit. The coat hook is in the guard post, which comes later in this chapter, and goes after the rota there:

```hexicon
// COAT HOOK is the hook, and COAT on its own is no coat at all.
+ coatHook: Fixture 'coat hook; (coat); peg'
    "An empty hook. Wherever the guard is, he has his coat. "
;
```

With no coat in the room, COAT is the hook, and that is the answer the player needs:

```transcript
>x coat
An empty hook. Wherever the guard is, he has his coat.
```

When the guard is in the room, wearing his coat, COAT will mean the coat.

## What can be taken

The tarp can be carried off. The flatbed can't, and the class it is made from says so: it is `Heavy`. These classes are things that can't be taken:

| Class | What it is | TAKE |
|---|---|---|
| `Fixture` | fixed in place: the desk, the rota on the wall, the coat hook | `The desk is fixed in place.` |
| `Heavy` | too heavy to move: the flatbed | `The flatbed truck is too heavy to move.` |
| `Decoration` | there to be looked at, and nothing else | `The chains are not important.` |
| `Distant` | too far away to touch | `The ridge is too far away.` |

A fixture can say why it can't be taken, with a `cannotTakeMsg` of its own. The car is on the service road, after `me`:

```hexicon
+ car: Fixture 'car; your; hatchback'
    "Your hatchback, nosed in under the pines where it can’t be seen from the
    road. "
    cannotTakeMsg = 'It’s a car. '
;
```

```transcript
>take car
It’s a car.
```

A thing that can't be taken is not listed among what the player can see. The room's description is where to mention it, as the road's mentions the car.

## Scenery

Most of what a description mentions is only to be looked at: the pines, the floodlights, the chains. Each could be a `Decoration` of its own, but `scenery` writes them together, one to a line, each its vocabulary, a colon, and its description. The motor pool's scenery goes after the tarp:

```hexicon
+ scenery
    'chains; tie-down; chain; them': "Heavy chains, slack now, hooked to the
        bed of the flatbed. "
    'mud; red': "The red mud of the ridge road. "
    'floodlights; flood; lights lamps; them': "Floodlights on poles, all
        off. "
    'hangar; great corrugated; door': "A hangar of corrugated steel, bigger
        than the rest of the annex together. Its great door is shut. "
;
```

Every line is a `Decoration` in the motor pool. EXAMINE shows its description, and everything else is not important.

The service road has scenery of its own, after the car: the pines, the road, and the gate. A line can also say what it reads, after its description, as the gate's sign does:

```hexicon
+ scenery
    'pines; pine; trees woods; them': "Dark pines, close on either side. "
    'road; dirt; turning place': "Dirt, rutted by heavier things than your
        car. "
    'gate; chained': "A chain-link gate, chained and padlocked, with a sign
        on it. " read "U.S. GOVERNMENT PROPERTY. BUREAU OF ATMOSPHERIC SURVEY.
        NO ADMITTANCE. "
;
```

```transcript
>read gate
U.S. GOVERNMENT PROPERTY. BUREAU OF ATMOSPHERIC SURVEY. NO ADMITTANCE.
```

What is to be looked at should be. A player who reads "under floodlights that are off" may well type X FLOODLIGHTS, and "You see no floodlights here" tells them the game wasn't listening. A decoration's description is short, and it answers them.

## One thing in several rooms

The fence is seen from the road, from the fence line, and from inside the yard. It is one thing, in all three:

```hexicon
// The fence, seen from both sides of it.
fence: MultiLoc, Decoration 'fence; chain-link chain link; wire'
    "Chain link, three meters high, with razor wire along the top. "
    locationList = [serviceRoad, fenceLine, motorPool]
;
```

A `MultiLoc` is in each room of its `locationList`, and it is a `Decoration` as well: an object can be of more than one class, written with commas between them. The ridge is the same, and `Distant`, too far away for anything but looking at:

```hexicon
// The ridge, too far away to reach, and seen from everywhere outside.
ridge: MultiLoc, Distant 'ridge; calder'
    "Calder Ridge, a black line against the stars. "
    locationList = [serviceRoad, fenceLine, motorPool]
;
```

These two have no `+`: they are in no one place, so their `locationList` says where they are.

## The guard post

The yard's fourth room is the guard's hut. The guard himself is out on his rounds, and comes in [chapter 8](08-the-guard.md). The room goes after the motor pool's scenery:

```hexicon
guardPost: Room 'Guard Post'
    "A hut of painted block by the gate, with a window onto the yard and a
    desk under it. A rota is pinned to the wall. The chair is pushed back,
    and the coat hook by the door is empty: the guard is out on his rounds.
    The yard is back to the west. "

    west = motorPool
;
```

The motor pool gains `east = guardPost`, and a sentence in its description to say so:

```hexicon
motorPool: Room 'Motor Pool'
    "A gravel yard inside the fence, under floodlights that are off. The
    annex keeps its vehicles here, though only one is left: a flatbed truck,
    backed up to the hangar to the north. The guard post is to the east, and
    the culvert comes out in a ditch to the south. "

    north = "The hangar’s great door is shut. "
    east = guardPost
    south = yardCulvert
;
```

The desk goes straight after the guard post, and the thermos on it after the desk. For now the thermos is only on the desk in words, its `initSpecialDesc`:

```hexicon
+ desk: Fixture 'desk; gray grey metal'
    "A gray metal desk, bare but for a thermos. "
;

+ thermos: Thing 'thermos; steel; flask'
    "A steel thermos, still warm. "
    initSpecialDesc = "A thermos stands on the desk. "
    smellDesc = "Coffee, and not good coffee. "
;
```

The rota is what the guard's rounds will follow. It goes after the thermos. EXAMINE says what it is, and READ what it says:

```hexicon
+ rota: Fixture 'rota; duty; schedule sheet'
    "A sheet of paper, pinned to the wall, with something typed on it. "
    readDesc = "NIGHT SHIFT. Rounds on the hour: the yard, the admin
        building, the hangar, below. The day shift relieves at 0600. "
;
```

```transcript
>read rota
NIGHT SHIFT. Rounds on the hour: the yard, the admin building, the hangar,
below. The day shift relieves at 0600.
```

After the rota comes the coat hook, from earlier in this chapter, and after that the window and the chair, which are scenery:

```hexicon
+ scenery
    'window': "Through the window, the dark yard and the flatbed. "
    'chair': "A desk chair, pushed back. "
;
```

## The first test

The game can now be got into, and it is worth making sure it always can be. A change to the culvert, or to the exits around it, could leave the player stuck on the road, and nothing would say so until someone played that far. A **scenario** says so every time. It is a list of commands, as the player would type them, with what has to be true after each, and why each is there.

Scenarios are in an extension of Hexad's, which the manifest's `libraries` line now names, with a source of their own among the game's `tests`:

```toml
libraries = ["system", { name = "hexad", include = ["extensions/scenarios"] }]
sources = ["start"]
tests = ["tests"]
```

A build for players leaves the tests out. The scenario, in `tests.hxn`, which imports Hexad as every source does:

```hexicon
// Calder Ridge's scenarios: the tests its manifest names, which
// hexicon test plays.

import hexad;

// Into the yard: the fence is in the way, and the culvert goes under it.
reachYard: Scenario 'reaching the yard'
    'The gate is chained, and the culvert runs under the fence.'
;
+ Step 'north' 'The gate is in the way.'
    expect = (me.isIn(serviceRoad))
;
+ Step 'east' 'The culvert is along the fence.'
    expect = (me.isIn(fenceLine))
;
+ Step 'enter culvert' 'It comes out inside the fence.'
    expect = (me.isIn(motorPool))
;
```

A `Scenario` has a name, and what it shows. Each `Step` in it is a command, and why it is there, and its `expect` is what has to be true afterward. `me.isIn(fenceLine)` is true when the player is at the fence line. It is code, so a misspelled room is an error when the game is built, not a test that quietly passes.

`hexicon test`, in the game's folder, builds the game with its tests and plays every scenario:

```report
passed   reaching the yard (3 steps)

1 passed, 0 failed, 0 not run
```

If a step fails, the report says which, why the step is there, and what the game said. Every chapter from here on ends with a scenario for what it added. [Testing a Story](../guide/testing.md) has all of what a scenario can do.

## Playing it

```transcript
>take flatbed
The flatbed truck is too heavy to move.

>x chains
Heavy chains, slack now, hooked to the bed of the flatbed.

>take chains
The chains are not important.
```

The guard post has a desk, and so do the offices beyond it. The next chapter opens them up: drawers, cabinets, and lockers, and what is hidden in them.
