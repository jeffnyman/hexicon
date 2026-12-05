# 14. Finishing

*Calder Ridge* is complete: it can be played from the road to the truth, lost in five ways, scored, and hinted. This last chapter finishes it for its players. It gets a look of its own on a display that shows one, words for ABOUT and CREDITS, and a walkthrough, printed for players from the scenarios that check it. And the whole game is checked, from beginning to end, with one command. The game at the end of it is in [steps/14](steps/14).

## A look of its own

On a rich display, Hexicon's player or a web browser, a game can have a look: colors, type, how each part of its text is set. The look is a **style sheet**, in CSS, in a file of its own. Create `calder-ridge.css` in the game's folder, beside the manifest:

```css
/* Calder Ridge's look, on a display that shows it: a night. */
```

The manifest names it, after `image`:

```toml
# Its look, on a display that shows it.
stylesheets = ["calder-ridge.css"]
```

The game takes place at night, so its look is a night:

```css
/* The whole game: a dark page, and type that reads well on it. */
body {
  background: #11161c;
  color: #d8dee5;
  font-family: Georgia, "Times New Roman", serif;
}
```

`body` is the game's page. Hexad marks its own text with classes, so the room's name and the asides, such as the score's, can be set apart:

```css
/* Hexad's own text, by its classes: the room's name, and its asides. */
.roomname {
  font-variant: small-caps;
  letter-spacing: 0.06em;
  color: #a9c8e2;
}

.notification,
.parser {
  color: #98a3b0;
  font-size: 0.9em;
}
```

A player can ask their display for light colors, and a game's look can answer with `@media`. The rules inside it apply only when the player has asked for light, and give the page, the room's name, and the asides colors for a light page. It goes at the end of the file:

```css
/* A player who asks for light gets the same night, at dawn. */
@media (prefers-color-scheme: light) {
  body {
    background: #f4f1ea;
    color: #22262b;
  }

  .roomname {
    color: #2b4a66;
  }

  .notification,
  .parser {
    color: #5d6670;
  }
}
```

The player's own settings come first, if they say so: colors, type, size. A look is the start of how a game is read, and should never be the only way to read it. Light type on a dark page, as here, needs enough contrast between them.

## Paper

What the player reads in the game is of two kinds: what the game tells them, and what they find written down. The memo, the invoice, and the radar's printout are typed or printed, and on a rich display they look it. That is a **class of the game's own**, in a `<span>`, in a paragraph of its own. In `evidence.hxn`, the memo's `readDesc` changes from words in `<q>` to this:

```hexicon
    readDesc = "It reads:
        <p><span class=\"paper\">OPERATION LANTERN. The town has its lights;
        let it have its aliens. The materials are to be found, photographed,
        and passed about. Let these leak, and let them laugh. Nobody laughed
        at goes looking for the truth.</span><.reveal lanternMemo> "
```

The invoice and the printout change the same way. Their old `readDesc`s, with the words in `<q>` and `</q>`, are replaced:

```hexicon
invoice: Thing 'invoice; greyline effects; bill'
    "An invoice on thick cream paper. "
    readDesc = "It reads:
        <p><span class=\"paper\">GREYLINE PRACTICAL EFFECTS, Burbank.
        Creature fabrication, two (2). Photography, eighteen plates, to be
        leaked. Total due: $48,000.</span><.reveal effectsInvoice> "
    location = cabinets
;
```

```hexicon
printout: Thing 'printout; radar; log paper'
    "A strip of printout from the radar, torn off and marked in red. "
    readDesc = "It reads:
        <p><span class=\"paper\">02:14:07. No return. 02:14:08. RETURN,
        1,200 FT, STATIONARY.</span>
        <p>Someone has circled it and written: <q>No track before. It didn’t
        come from anywhere.</q><.reveal radarAppeared> "
    location = commsRoom
;
```

The printout's note in red is not printed, so it goes in a paragraph of its own after the paper, in `<q>` as before.

The class itself is in the style sheet, after `.parser`:

```css
/* The game's own class: what is typed or printed, on paper. */
.paper {
  display: block;
  margin: 0.6em 1.5em;
  padding: 0.6em 0.9em;
  border-left: 3px solid #b23a2e;
  background: #ece6d6;
  color: #1f1d18;
  font-family: "Courier New", Courier, monospace;
  font-size: 0.9em;
}
```

In a double-quoted string, a `"` is written `\"`. The `<p>` before the span makes the paper a paragraph of its own on both kinds of display: on a display of text, it is the memo's words, set apart by a blank line:

```transcript
>read memo
It reads:

OPERATION LANTERN. The town has its lights; let it have its aliens. The
materials are to be found, photographed, and passed about. Let these leak, and
let them laugh. Nobody laughed at goes looking for the truth.
```

On a rich display, the markup, which the style sheet sets as a sheet of paper:

```document
</span></span>It reads: <p><span class="paper">OPERATION LANTERN. The town has its lights; let it have its aliens. The materials are to be found, photographed, and passed about. Let these leak, and let them laugh. Nobody laughed at goes looking for the truth.</span> <br>
```

`hexicon run --rich` plays a game as a rich display would, and writes what that display is given. This chapter's game has its rich play recorded too, as `walk.doc`, so that what a rich display is given is checked as the words are. [Pictures, Sounds, and Style](../guide/styling.md) has the rest: pictures, sounds, links, and what a game may write.

## About, and credits

A player who wants to know how to play the game types ABOUT, and CREDITS says who made it. The story says both, in two methods that go in `story`, after `protagonist` and before `showIntro()`:

```hexicon
    // What ABOUT says: how the game is played.
    showAbout()
    {
        "<i>Calder Ridge</i> is a game of finding things out. Look at
        everything, read what can be read, and tell Sam what you find: TALK
        TO SAM, ASK SAM ABOUT, TELL SAM ABOUT. Computers are logged in to, and
        their files looked up: LOOK UP EMAIL ON COMPUTER.<.p>
        You can be caught, and the night ends at six, but UNDO is always
        offered. HINT helps when you are stuck. ";
    }
```

```hexicon
    // What CREDITS says.
    showCredit()
    {
        "<i>Calder Ridge</i> was written for the Hexicon tutorial, as an
        example of a game made with Hexicon and Hexad. ";
    }
```

ABOUT is where a game says what is not usual about it: here, the ways to talk to Sam, LOG IN and LOOK UP, and how cruel it is, which a player wants to know before they start. *Calder Ridge* can be lost, but never without UNDO.

## The walkthrough

The scenarios have played the way through the game since chapter 3, a part at a time, each going on from the one before. A **walkthrough** puts them in order, from the start. It goes at the end of `tests.hxn`:

```hexicon
// The way through: the scenarios in order, from the road to the truth,
// each going on from the last. Printed for players, it is the game's
// walkthrough.
wayThrough: Walkthrough 'the way through'
    'From the road to the truth, with every fact found.'
    [reachYard, findCard, getIn, seeThrough, intoHangar, lookAtCraft, goBelow,
        pastGuard, callBack, whatCame, readLog, directorsFiles, theTruth]
    playerTitle = 'A walkthrough'
    tellPlayer = 'Open a part only when you are stuck in it.'
;
```

`hexicon test --walkthroughs` plays it, after the scenarios: fifty steps from the road to the truth. It is played straight through, each scenario where the last left off, so it checks what the separate scenarios can't: that the parts fit together, and that the whole way through beats the guard's clock.

### For the author

`hexicon test --print "the way through"` plays it, and if it passes, writes it out, each scenario a section and each command with why it is there:

```walkthrough
## Reaching the yard

The gate is chained, and the culvert runs under the fence.

- **NORTH**: The gate is in the way.
- **EAST**: The culvert is along the fence.
- **ENTER CULVERT**: It comes out inside the fence.
```

That is a walkthrough for the author, and for anyone who tests the game.

### For players

Players get a walkthrough of their own, in words written for them. A scenario's `playerTitle` and `tellPlayer` are what a player reads of it, and a step's `tellPlayer` a hint for its command:

```hexicon
reachYard: Scenario 'reaching the yard'
    'The gate is chained, and the culvert runs under the fence.'
    playerTitle = 'Into the yard'
    tellPlayer = 'The gate is chained, but the fence doesn’t go all the way down everywhere.'
;
```

```hexicon
+ Step 'enter culvert' 'It comes out inside the fence.'
    expect = (me.isIn(motorPool))
    tellPlayer = 'Crawl under the fence.'
;
```

Each scenario in the way through gets a `playerTitle` and a `tellPlayer`, and so do the steps whose command a player might not think of. They are listed after this section, in *The rest of the players' words*.

`--for-players` prints it with each part closed until it is opened, so that a player reads only as far as they are stuck:

```walkthrough
<details>
<summary>Into the yard</summary>

The gate is chained, but the fence doesn’t go all the way down everywhere.

- **NORTH**
- **EAST**
- **ENTER CULVERT**: Crawl under the fence.

</details>
```

The guard's round is a wait, and prints as one:

```walkthrough
<details>
<summary>The guard’s round</summary>

He comes down on the hour. Be somewhere he doesn’t go.

- **WAIT**, 20 times: Wait in the lab while he goes by.

</details>
```

It is printed only if it passes, so the walkthrough a player is given is one that works, today, with the game as it is. Change the guard's round, and the walkthrough either still works or isn't printed.

## The rest of the players' words

The scenarios after `reachYard` get their words for players the same way. Each scenario gains a `playerTitle` and a `tellPlayer`, and a step a `tellPlayer` where its command needs a hint. Nothing else in them changes:

```hexicon
// The spare keycard: the logbook says where it is.
findCard: Scenario 'finding the keycard'
    'The guard keeps a spare card under his desk, as his logbook says.'
    after = reachYard
    playerTitle = 'The guard post'
    tellPlayer = 'The guard keeps a spare keycard, and his logbook says where.'
;
+ Step 'east' 'The guard post is east of the yard.'
    expect = (me.isIn(guardPost))
;
+ Step 'open drawer. read logbook' 'The logbook says where the spare card is.'
    mentions = 'under the desk'
;
+ Step 'look under desk' 'It is taped there.'
    expect = (keycard.isIn(me))
    tellPlayer = 'Under the guard’s desk.'
;
```

```hexicon
// cleaner’s key.
getIn: Scenario 'into the director’s office'
    'The card opens the glass door, and the cleaner’s key the director’s.'
    after = findCard
    playerTitle = 'The admin building'
    tellPlayer = 'Somebody has to clean the director’s office.'
;
+ Step 'north' 'The card is in hand, so the reader lets the player in.'
    expect = (me.isIn(lobby))
;
+ Step 'north' 'The director’s door is locked.'
    expect = (me.isIn(lobby) && directorsDoor.isLocked)
;
+ Step 'east. take keyring' 'The cleaner’s keys are in the locker room.'
    expect = (officeKey.isIn(me))
    tellPlayer = 'The cleaner’s cart, in the locker room.'
;
```

```hexicon
    expect = (me.isIn(guardPost) && adminDoor.isLocked)
;

// Into the hangar: the director’s crank, turned twice in the door’s socket.
intoHangar: Scenario 'into the hangar'
    'The crank handle raises the great door, two turns for enough to duck
    under, and the cover hides the craft.'
    after = seeThrough
    playerTitle = 'The hangar'
    tellPlayer = 'The motor is off at night, but there is another way.'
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
    tellPlayer = 'The crank, from the director’s office.'
;
+ Step 'turn handle' 'Two turns, and the door is high enough.'
    expect = (hangarDoor.isOpen)
;
+ Step 'north' 'Under the door, and in.'
    expect = (me.isIn(hangar))
;
+ Step 'pull cover' 'The cover hides the craft.'
    expect = (!craft.isHidden)
    tellPlayer = 'Under the cover.'
;
```

```hexicon

// Below, in the dark: the badge opens the steel door, and the phone's
// flashlight lights the corridor.
goBelow: Scenario 'finding the way below'
    'The badge opens the steel door, and below it is dark until the phone’s
    flashlight is on.'
    after = lookAtCraft
    playerTitle = 'Level B'
    tellPlayer = 'You will need a badge, and a light.'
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
    tellPlayer = 'Your phone has a flashlight.'
;
```

```hexicon
// room, but not the lab.
pastGuard: Scenario 'getting past the guard'
    'The lab is off his round, so waiting there lets him go by.'
    after = goBelow
    playerTitle = 'The guard’s round'
    tellPlayer = 'He comes down on the hour. Be somewhere he doesn’t go.'
;
+ Await 'He comes down, walks the corridor and the comms room, and goes.'
    until = (guardRound.leg == 0 && clock.minutes() > 120)
    within = 40
    tellPlayer = 'Wait in the lab while he goes by.'
;
```

```hexicon

// The call: below ground it drops, and in the comms room Sam calls back.
callBack: Scenario 'a call dropped and resumed'
    'Below ground the call drops, and the comms room has a signal.'
    after = pastGuard
    playerTitle = 'The signal'
    tellPlayer = 'Below ground, Sam can hear you in only one room.'
;
```

```hexicon

// The first layer: the alien evidence is fake, and the Bureau's memo says
// why. The director's office has the rest of the hoax, and the records
// office its photographs.
seeThrough: Scenario 'the planted pieces seen through'
    'The photographs are of costumes and props, the alloy is a press kit’s,
    and the memo says the hoax is meant to be laughed at.'
    after = getIn
    playerTitle = 'The aliens'
    tellPlayer = 'Look closely at the evidence, and at who made it.'
;
+ Step 'x photographs. read fragment' 'The photographs are on the desk, and
    the fragment is in the glass case.'
    expect = (now.revealed(fakeTech) && now.revealed(pressAlloy))
;
+ Step 'open drawer. read memo' 'The memo is in the director’s drawer.'
    expect = (now.revealed(lanternMemo))
    tellPlayer = 'The Bureau’s own words.'
;
```

```hexicon

// The second layer: the craft, which looks like something people built,
// and the plate that is the first crack.
lookAtCraft: Scenario 'the craft looked at'
    'Under the cover, a craft that looks built by people, that nobody can
    power, made by a company founded in 2049.'
    after = intoHangar
    playerTitle = 'The craft'
    tellPlayer = 'Read everything there is on it.'
;
+ Step 'x craft. read notes' 'The craft itself, and the engineers’ notes.'
    expect = (now.revealed(humanCraft) && now.revealed(deadCraft))
;
+ Step 'read plate' 'The plate by the hatch.'
    expect = (now.revealed(made2049))
    tellPlayer = 'When was its maker founded?'
;
```

```hexicon
// The third layer: what fits neither a hoax nor a secret aircraft.
whatCame: Scenario 'what came in the craft'
    'Under the sheets, two people; their fillings and their coin; and a
    radar log that shows the craft appearing.'
    after = callBack
    playerTitle = 'What came in it'
    tellPlayer = 'Look under the sheets.'
;
+ Step 'read printout' 'The radar log is in the comms room.'
    expect = (now.revealed(radarAppeared))
;
+ Step 'south. east. pull sheet. x bodies' 'Under the sheets, the travelers.'
    expect = (now.revealed(humanBodies))
    tellPlayer = 'Under the sheets in the cold room.'
;
```

```hexicon
    expect = (now.revealed(autopsyFindings) && now.revealed(futureEffects))
;

// The lab's terminal: the badge logs in, and the craft's log is on it.
readLog: Scenario 'reading the craft’s log'
    'The engineer’s badge logs in to the lab’s terminal, which has the log
    from the craft’s drive.'
    after = whatCame
    playerTitle = 'The craft’s log'
    tellPlayer = 'The lab’s terminal takes the engineer’s badge.'
;
```

```hexicon
;

// The director's computer: the password under his keyboard, the email, and
// the safe's combination; and in the safe, Roswell.
directorsFiles: Scenario 'the director’s files'
    'His password is under his keyboard; his files have the email, and the
    combination of the safe, which holds the Bureau’s file on Roswell.'
    after = readLog
    playerTitle = 'The director’s files'
    tellPlayer = 'His password isn’t far from his keyboard.'
;
+ Step 'east. up. north' 'Back up, once the guard has gone.'
    expect = (me.isIn(directorsOffice))
;
+ Step 'look under keyboard. read note' 'The password.'
    expect = (now.revealed(directorsPassword))
    tellPlayer = 'Under his keyboard.'
;
```

```hexicon
;
+ Step 'log in to computer' 'The password isn’t known.'
    expect = (!directorsComputer.loggedIn)
;
+ Step 'unlock safe' 'Nor is the combination.'
    expect = (safe.isLocked)
;

// Out, and Sam's question: with all of it found, the truth.
theTruth: Scenario 'the truth'
    'Back on the road with everything, the player tells Sam it is a time
    machine, and why.'
    after = directorsFiles
    playerTitle = 'So what is it?'
    tellPlayer = 'Tell Sam what you think, and he will ask how you know.'
;
+ Step 'south. south. west. south. west' 'The way out is the way in.'
    expect = (me.isIn(serviceRoad))
    mentions = 'Are you done'
;
+ Step 'yes' 'Done: Sam asks what it is.'
    mentions = 'So what is it'
;
+ Step 'say it’s a time machine' 'The answer, with the facts for it.'
    expect = (scenarioMemory.ending == endTruth)
    mentions = 'coin dated 2063'
    tellPlayer = 'It isn’t from out there. It’s from out then.'
;
```

## The whole game, checked

`hexicon test --walkthroughs`, in the game's folder, plays everything: every scenario, and the walkthrough.

```report
passed   reaching the yard (3 steps)
passed   finding the keycard (3 steps)
passed   into the director’s office (4 steps)
passed   the glass door without the card (1 step)
passed   into the hangar (8 steps)
passed   finding the way below (5 steps)
passed   the steel door without the badge (1 step)
passed   getting past the guard (1 step)
passed   hiding from the guard (2 steps)
passed   caught by the guard (1 step)
passed   caught by the day shift (1 step)
passed   a call dropped and resumed (3 steps)
passed   talking on the move (3 steps)
passed   the battery dying (3 steps)
passed   the planted pieces seen through (6 steps)
passed   the craft looked at (2 steps)
passed   what came in the craft (3 steps)
passed   reading the craft’s log (4 steps)
passed   the director’s files (5 steps)
passed   the computer without the password (2 steps)
passed   the truth (3 steps)
passed   not done yet (3 steps)
passed   fooled (2 steps)
passed   missed it (2 steps)
passed   half of it (2 steps)
passed   a lucky guess (2 steps)
passed   points for what is learned (2 steps)
passed   walkthrough: the way through (50 steps)

28 passed, 0 failed, 0 not run
```

Twenty-eight things, each a reason the game works: the way through, each lock without its key, each ending, the guard, the phone. Run it before every change is kept. A change that breaks one says which, and why the step was there.

`hexicon build`, without `test`, builds the game for players: the tests are left out, and the game's file is the one to give away.

## What the tutorial built

Fourteen chapters, and one game, in seven files:

| File | What is in it |
|---|---|
| `start.hxn` | the story, the rooms, the doors, and the things in them |
| `guard.hxn` | the clock, the guard, and his round |
| `phone.hxn` | the phone, the call, and Sam |
| `evidence.hxn` | the evidence, the facts it shows, and what Sam makes of them |
| `terminal.hxn` | LOG IN, and the computers |
| `ending.hxn` | Sam's question, and the endings |
| `hints.hxn` | the score, and the hints |

with its tests in `tests.hxn`, and its look in `calder-ridge.css`.

Along the way, writing it found things in Hexad that weren't right, and they were mended in Hexad, not worked around in the game:
- an implied action's failure that went unsaid;
- a conversation that ended when the character went along;
- curly apostrophes that weren't understood;
- no way for a game to know when a fact is revealed.

That is what writing a real game in a library is for, as much as the game.

From here, [the guide](../guide/README.md) is the place to look things up: everything the tutorial used, and much it didn't.
