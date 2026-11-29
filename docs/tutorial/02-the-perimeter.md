# 2. The Perimeter

The road ends at a chained gate. This chapter gives the game its first ways around: along the fence, under it through a drainage culvert, and into the annex's yard. The game at the end of it is in [steps/02](steps/02).

## The map

Three rooms, by the end of this chapter:

```
                 Motor Pool
                     |
                 (culvert)
                     |
Service Road --- Fence Line
```

The fence runs along the top of the two outside rooms. The gate is in it at the road, and the culvert at the fence line. Drawing the map first, even this roughly, settles which way each exit goes before any of it is written. Each new chapter adds to this map, and [the plan for the game](../tutorial-plan.md#the-map) has all of it.

## Exits

The road now has two ways to go:

```hexicon
serviceRoad: Room 'Service Road'
    "A dirt road ends here, at a turning place in the pines. Your car is
    pulled off under the trees, its lights off. To the north a chain-link
    fence crosses the road, with a gate in it, and beyond it the annex is a
    few low roofs against the ridge. A track follows the fence east. "

    north = "The gate is chained, and the fence is three meters high, with
        razor wire along the top. "
    east = fenceLine
;
```

An exit is a property named for its direction: `north`, `south`, `east`, `west`, the four between them (`northeast` and the rest), `up`, `down`, `in`, and `out`. Its value says what going that way does:

- **A room** goes there. `east = fenceLine` takes the player east to the fence line.
- **A double-quoted string** shows its text, and the player stays put. It is for a way that looks possible and isn't, which deserves a better answer than Hexad's own.
- **A connector**, such as a door or a passage, goes through it to the room on its other side. The culvert, below, is one.

Going a way with no exit gets Hexad's answer, with the ways the player can go:

```transcript
>north
The gate is chained, and the fence is three meters high, with razor wire along
the top.

>west
You can’t go that way. From here you could go east.
```

An exit goes one way only. Going east from the road reaches the fence line, but to come back, the fence line needs a `west` of its own:

```hexicon
fenceLine: Room 'Fence Line'
    "A strip of trodden grass runs east along the fence, between the chain
    link and the trees. Here a ditch passes under the fence through a
    concrete culvert, wide enough to crawl through. The road is back to the
    west. "

    west = serviceRoad
    north = culvert
;
```

Each room's description says where its exits go, as the fence line's says the road is to the west. Nothing makes a description do that, but the player has no other way to know.

## Under the fence

The culvert is a **passage**: something in a room that the player can go through, and also an exit. It is the fence line's `north`, and it is also something the player can see and refer to, so ENTER CULVERT and GO THROUGH CULVERT take the player north as well:

```hexicon
+ culvert: Passage 'culvert; concrete drainage; pipe ditch'
    "A concrete pipe, a little more than half a meter across, under the
    fence. A trickle of water runs through it. "
    destination = motorPool
    travelDesc = "You get down into the ditch and crawl through the culvert,
        on your elbows in the cold water, and come up inside the fence. "
;
```

The `+` puts the culvert in the fence line, as it put the player on the road.

- The first string is its **vocabulary**, the words the player can call it by: the culvert, the concrete culvert, the drainage pipe. [Chapter 3](03-what-you-see.md) says how it is written.
- `destination` is where going through it leads.
- `travelDesc` is shown as the player goes through, before the room they arrive in.

```transcript
>north
You get down into the ditch and crawl through the culvert, on your elbows in
the cold water, and come up inside the fence.

Motor Pool
A gravel yard inside the fence, under floodlights that are off. The annex keeps
its vehicles here, though only one is left: a flatbed truck, backed up to the
hangar to the north. The culvert comes out in a ditch to the south.
```

## The yard

The motor pool is inside the fence, with the hangar on one side and the culvert on the other:

```hexicon
motorPool: Room 'Motor Pool'
    "A gravel yard inside the fence, under floodlights that are off. The
    annex keeps its vehicles here, though only one is left: a flatbed truck,
    backed up to the hangar to the north. The culvert comes out in a ditch
    to the south. "

    north = "The hangar’s great door is shut. "
    south = yardCulvert
;
```

The way back is a passage of its own. A passage, like an exit, goes one way: the culvert seen from the yard is another object, with its own description and its own words for the crawl back:

```hexicon
+ yardCulvert: Passage 'culvert; concrete drainage; pipe ditch'
    "The culvert, under the fence. "
    destination = fenceLine
    travelDesc = "You crawl back out through the culvert. "
;
```

A door is different, since opening or locking one side opens or locks the other. Its two sides are still two objects, one in each room, and each names the other. [Chapter 5](../tutorial-plan.md#the-chapters) has the first doors.

## Writing the text

Most of what a game shows the player is its own text, and these first rooms are a good place to set some habits.

**A description is written for the player arriving.** The motor pool's opens on what you see first, the gravel and the dark floodlights, then names what is there, and ends with the ways out. Hexad shows it on arrival and on LOOK. Keep it to what does not change. What changes, such as an open door or a tarp that has been moved, comes in later chapters.

**Every piece of text ends with a space** before its closing quote: `"The culvert, under the fence. "` Hexad puts its own text after a game's, and the space keeps them apart.

**One space after a sentence.** Hexad shows the text as it is written, joining its lines, and one space is what it expects between sentences.

**Type the real characters.** `’` for an apostrophe, `—` for a dash: a source is UTF-8, and whatever is typed is shown. Hexad also makes them from what a keyboard has: a plain `'` in the text is shown as `’`, `--` as an en dash (–), and `---` as an em dash. This tutorial types them, so that the source reads as the game does.

**Exits that only say something stay true.** The motor pool's `north` says the hangar's door is shut, and as the game grows, that will need to change when the door is open. [Chapter 11](../tutorial-plan.md#the-chapters) replaces it with the door itself.

## Playing it

```transcript
>x flatbed
You see no flatbed here.
```

The game has a yard now, and the yard has a flatbed truck in its description, but not in the game. The next chapter fills the rooms with things.
