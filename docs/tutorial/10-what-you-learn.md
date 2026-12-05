# 10. What You Learn

The player can now get everywhere in the annex. This chapter gives them something to find there: the evidence, and what each piece tells them. It is the chapter the story turns on, twice. First the alien evidence turns out to be a hoax, planted to be found and laughed at. Then what the hoax hides looks like nothing much, an aircraft people could have built. Then, below, comes what fits neither. The game at the end of it is in [steps/10](steps/10).

## How the evidence is laid out

The pieces are laid out so that the player meets them in that order, without being made to. The map does it:

- **The hoax is in the admin building,** which the player reaches first: the photographs and the effects company's invoice in the records office; the drive photographs, the alloy, and the Bureau's own memo in the director's office.
- **The craft is in the hangar,** reached from the director's office, with its crank: the craft itself, the engineers' notes, and a maker's plate on the hull.
- **What came in it is below,** in the dark, behind the badge from the hangar: the two travelers in the cold room, the autopsy, their effects, and the radar log in the comms room.

A player who looks everywhere in the order the locks allow sees the story turn as it should. One who doesn't still finds what they find, and the ending, in chapter 12, will grade what they made of it.

## A file of evidence

The evidence goes in a fourth source file. Create `evidence.hxn`, next to the other three, and start it as they start:

```hexicon
// Calder Ridge: the evidence, what the player learns from it, and what Sam
// makes of it.

import hexad;
```

The manifest, `hexicon.toml`, names it in its sources, so that the build reads it:

```toml
sources = ["start", "guard", "phone", "evidence"]
```

Nothing in `evidence.hxn` uses a `+`, so its objects can go in any order. This chapter shows them in the order the finished file has them: the facts first, then the evidence, room by room, then Sam's reactions.

Each thing in it says where it is with `location`, as the phone does. It can be in a room, or in or on something defined in another file:

```hexicon
alienPhotos: Thing 'photographs; alien glossy; photos pictures; them'
    "Glossy photographs of an <q>alien being</q> on a gurney: gray, rubbery,
    with enormous black eyes. In the third one you can see the zipper at the
    back of its neck. They are almost funny.<.reveal leakedPhotos> "
    location = cabinets
;
```

The photographs are in the records office's filing cabinets, from chapter 5, and opening them now shows more than weather reports:

```transcript
>open cabinets
Opening the filing cabinets reveals some folders, some photographs, and an
invoice.

>x photographs
Glossy photographs of an “alien being” on a gurney: gray, rubbery, with
enormous black eyes. In the third one you can see the zipper at the back of its
neck. They are almost funny.
```

## Facts

What the player learns from the photographs is that they are of costumes. That is a **fact**: something learned, which the game can ask about later. Each is a `Fact`, with a description of what it says:

```hexicon
// First: the alien evidence is fake, and meant to be found fake.
leakedPhotos: Fact 'the photographs of aliens are of people in costumes';
effectsInvoice: Fact 'a film effects company made them, to be leaked';
fakeTech: Fact 'the photographs of alien technology are of a prop';
pressAlloy: Fact 'the alien alloy was made for a press kit';
lanternMemo: Fact 'the Bureau means the hoax to be found, and laughed at';
```

```hexicon
// Then: what the hoax hides looks ordinary.
humanCraft: Fact 'the craft looks like something people built';
deadCraft: Fact 'nobody can power the craft, or knows how it is flown';
made2049: Fact 'the craft was made by a company founded in 2049';

// Then it dawns: what fits neither a hoax nor a secret aircraft.
humanBodies: Fact 'the two who came in the craft were human';
autopsyFindings: Fact 'their fillings and implants are of no known kind';
futureEffects: Fact 'they carried a coin dated 2063';
radarAppeared: Fact 'the craft did not fly in: it appeared';
```

A fact is not a thing: it is in no room, and can't be seen or carried. It is what the photographs mean, apart from the photographs. Kept apart, it can be asked about in the same way whichever piece of evidence showed it, and a later chapter can count them.

## Revealing

The player learns a fact by seeing what shows it. `<.reveal leakedPhotos>`, at the end of the photographs' description, reveals it when the description is shown. The tag shows nothing itself. Afterward, `now.revealed(leakedPhotos)` is true, for the rest of the game.

A tag can go in anything the game shows. The invoice reveals its fact when it is read, not looked at, since its words are what matter:

```hexicon
invoice: Thing 'invoice; greyline effects; bill'
    "An invoice on thick cream paper. "
    readDesc = "GREYLINE PRACTICAL EFFECTS, Burbank. <q>Creature fabrication,
        two (2). Photography, eighteen plates, to be leaked. Total due:
        $48,000.</q><.reveal effectsInvoice> "
    location = cabinets
;
```

The tag names its fact by its name in the source, and the build checks the name: `<.reveal efectsInvoice>` is an error, which asks whether `effectsInvoice` was meant.

The craft, from chapter 6, reveals its fact the same way. Its description in `start.hxn` gains a last sentence, about a plate by the hatch, and the tag after it, so that looking at the craft reveals `humanCraft`:

```hexicon
    seats. There are rivets. There are fasteners. To all appearances,
    someone built it. A small plate is riveted by the hatch.<.reveal
    humanCraft> "
```

## The director's office

The director's office has the rest of the hoax: photographs of a drive on his desk, a fragment of "alloy" in a glass case, and, in his drawer, the memo that explains it all. The office's description in `start.hxn` changes to name the case, and a safe:

```hexicon
directorsOffice: Room 'Director’s Office'
    "A corner office, carpeted and quiet, with a broad desk, a glass case on
    a stand, a squat safe in the corner, and a window over the yard. The door
    to the lobby is south. "

    south = officeDoor
;
```

His desk was scenery in `start.hxn`. It is a real desk now, with a top and a drawer like the guard's, so remove its line from the office's scenery, which keeps only the window:

```hexicon
+ scenery
    'window': "Below, the yard and the flatbed, and the hangar beyond. "
;
```

The desk moves to `evidence.hxn`, with what is on and in it:

```hexicon
// The desk, with a top and a drawer, as the guard's has.
directorsDesk: Fixture 'desk; broad director’s director\'s; drawer'
    "A broad desk, tidy, with a drawer. "
    location = directorsOffice
    remapOn: SubComponent { }
    remapIn: SubComponent { isOpenable = true }
;
```

The photographs are on the desk's top, as the thermos is on the guard's, in chapter 4. A thing in another file can't use `++`, so `location` names the desk and `subLocation` names the part:

```hexicon
techPhotos: Thing 'photographs; technology glossy; photos pictures; them'
    "Photographs of <q>alien technology</q>: a glowing blue <q>antigravity
    drive</q> on a workbench. The paint on it looks wet, and there is a
    thumb in the corner of one.<.reveal fakeTech> "
    location = directorsDesk
    subLocation = &remapOn
;
```

The memo is in the drawer:

```hexicon
memo: Thing 'memo; lantern typed; memorandum paper'
    "A typed memo, stamped LANTERN. "
    readDesc = "<q>OPERATION LANTERN. The town has its lights; let it have
        its aliens. The materials are to be found, photographed, and passed
        about. Let these leak, and let them laugh. Nobody laughed at goes
        looking for the truth.</q><.reveal lanternMemo> "
    location = directorsDesk
    subLocation = &remapIn
;
```

The memo is the cover, in the Bureau's own words. It is the one piece a player who stops at the hoax must have found to know that it *is* a cover, and not only fakes.

The glass case is an `OpenableContainer` that can be seen into:

```hexicon
// A glass case: what is in it can be seen, and it opens.
evidenceCase: OpenableContainer, Fixture 'case; glass evidence; stand'
    "A glass case on a stand, of the kind museums have. "
    location = directorsOffice
    isTransparent = true
;
```

The fragment is in the case. Its label, like the invoice, reveals its fact when it is read:

```hexicon
alloy: Thing 'fragment; alien alloy metal; alloy label'
    "A fragment of silvery metal, etched with glyphs, on a card label. "
    readDesc = "The label reads: PRESS KIT, SAMPLE C.<.reveal pressAlloy> "
    location = evidenceCase
;
```

And a safe stands in the corner, which won't open yet. Its combination is chapter 11's, with what is in it:

```hexicon
// The safe, whose combination is a later chapter's.
safe: LockableContainer, Fixture 'safe; squat steel; dial combination'
    "A squat steel safe in the corner, with a combination dial. "
    location = directorsOffice
    lockability = indirectLockable
    indirectLockableMsg = 'It needs its combination, and you don’t know it. '
;
```

`indirectLockableMsg` is what LOCK and UNLOCK say to a thing locked some other way:

```transcript
>unlock safe
It needs its combination, and you don’t know it.
```

## The hangar

The craft gets its plate, a `Component`, and the engineers leave their notes on the workbench:

```hexicon
hullPlate: Component 'plate; maker’s maker\'s hull metal; mark'
    "A small metal plate riveted to the hull, by the hatch. "
    readDesc = "KESTREL AEROSPACE, HOLLIS FALLS. EST. 2049.<.reveal
        made2049> "
    location = craft
;
```

The notes are on the workbench, from chapter 6:

```hexicon
notes: Thing 'clipboard; engineers’ engineers\'; notes note'
    "A clipboard of notes in several hands. "
    readDesc = "<q>Power: none. No input we can find, and nothing that looks
        like a fuel. The controls answer nothing.</q> And underlined, at the
        bottom: <q>Nobody here knows how you would fly it.</q><.reveal
        deadCraft> "
    location = workbench
;
```

The plate is the first crack in "a secret aircraft". It is easy to miss on purpose: the craft's description mentions it, once, at the end.

## The cold room

The cold room's tables have shapes on them under sheets, and what is under the sheets is hidden, as the craft was under its cover:

```hexicon
travelers: Fixture 'bodies; two dead; body man woman people travelers; them'
    "A man and a woman, perhaps thirty, in gray coveralls. They are very
    still. They are plainly, ordinarily human, and that is somehow worse than
    anything in the photographs.<.reveal humanBodies> "
    location = coldRoom
    isHidden = true
;
```

The sheets have a PULL handler, as the cover in the hangar has, and it discovers them, as the cover's did the craft:

```hexicon
sheets: Fixture 'sheets; white; sheet shapes shape'
    "Two white sheets, over two shapes, one on each table. "
    location = coldRoom
    pulled = nil
    dobj Pull
    {
        verify()
        {
            if (pulled)
                illogicalAlready('They’re back already. ');
        }
        action()
        {
            pulled = true;
            travelers.discover();
            "You fold the first sheet back, and then the second. ";
        }
        report() { }
    }
    dobj LookUnder as Pull
    dobj Take as Pull
;
```

The room's description in `start.hxn` changes with it:

```hexicon
    "A cold white room, with a refrigeration unit humming in one wall and
    two steel tables in the middle<<if travelers.isHidden>>, each with a shape
    on it under a white sheet<<else>>, and on them the two bodies<<end>>. A
    clipboard hangs on the wall, and a steel tray stands by the door. The
    corridor is west. "
```

The tables aren't empty any more, so their scenery, after the room, drops the word:

```hexicon
+ scenery
    'tables; steel; table; them': "Two steel tables, with drains in
        them. "
;
```

```transcript
>pull sheet
You fold the first sheet back, and then the second.

>x bodies
A man and a woman, perhaps thirty, in gray coveralls. They are very still. They
are plainly, ordinarily human, and that is somehow worse than anything in the
photographs.
```

After the gurney and the zipper, two plain human bodies are the surprise the photographs set up. A twist works when what came before made the player expect something else.

The room's description names a clipboard and a tray, so there are both. The clipboard is the autopsy, which reveals its fact when read. The tray is a `Surface`, as the cleaner's cart is, and a `Fixture` as well:

```hexicon
autopsy: Fixture 'clipboard; autopsy; notes report'
    "A clipboard hung on the wall, headed AUTOPSY. "
    readDesc = "<q>Subjects A and B, adult, human. Dental fillings of a
        composite in use nowhere. Each has a subdermal implant at the left
        wrist, of no known make or purpose.</q><.reveal autopsyFindings> "
    location = coldRoom
;

tray: Surface, Fixture 'tray; steel effects; dish'
    "A steel tray, labeled EFFECTS. "
    location = coldRoom
;
```

Their effects are on it. One is a coin:

```hexicon
coin: Thing 'coin; silver; quarter'
    "A quarter, like any other, but for its date: 2063.<.reveal
        futureEffects> "
    location = tray
;
```

Another is a phone, of a kind, and the player has a phone of their own. So PHONE is a weak word for theirs, `(phone)`, which gives way to the player's: X PHONE is still the player's phone, and X DEVICE is theirs.

```hexicon
device: Thing 'device; thin dark glass; slab (phone)'
    "A slab of dark glass as thin as a card, with no seams at all. It must be
    a phone. It doesn’t wake. "
    location = tray
;
```

## The comms room

The radar's printout is in the comms room, and shows how the craft came:

```hexicon
printout: Thing 'printout; radar; log paper'
    "A strip of printout from the radar, torn off and marked in red. "
    readDesc = "<q>02:14:07. No return. 02:14:08. RETURN, 1,200 FT,
        STATIONARY.</q> Someone has circled it and written: <q>No track
        before. It didn’t come from anywhere.</q><.reveal radarAppeared> "
    location = commsRoom
;
```

## Telling Sam

The player can tell Sam what they find, and he reacts. Each reaction is a topic entry in Sam, put there with `location = sam`, since it is in another file:

```hexicon
// The hoax: Sam won't have it, at first.
AskTellTopic @[alienPhotos, invoice]
    "You tell Sam about the photographs, and the zipper, and the
    invoice.<.inform leakedPhotos><.inform effectsInvoice><.p>
    There is a long silence. <q>Fakes,</q> he says at last. <q>Okay. Okay.
    Or that’s what they want you to think.</q> "
    location = sam
    isActive = (now.revealed(leakedPhotos) || now.revealed(effectsInvoice))
;
```

- **An `AskTellTopic`** answers both ASK SAM ABOUT and TELL SAM ABOUT. The `@` can name a list of things, any of which it answers.
- **`isActive`** says when it is in use: once the player has found either piece. Before that, there is nothing to tell, and Sam's `DefaultAnyTopic` answers.
- **`<.inform leakedPhotos>`** is the other side of revealing: it tells the character the player is talking to. Afterward `sam.informedAbout(leakedPhotos)` is true. What the player knows, and what they have told Sam, are kept apart.

Sam's reactions follow the story's turns. The hoax first, and he won't have it. The drive and the alloy, and then the memo, each have a reaction of their own:

```hexicon
AskTellTopic @[techPhotos, alloy]
    "You tell Sam about the drive with wet paint, and the alloy labeled for a
    press kit.<.inform fakeTech><.inform pressAlloy><.p>
    <q>So they’re faking aliens,</q> Sam says slowly. <q>Why would anyone
    fake aliens?</q> "
    location = sam
    isActive = (now.revealed(fakeTech) || now.revealed(pressAlloy))
;

AskTellTopic @memo
    "You read Sam the memo.<.inform lanternMemo><.p>
    <q>Let them laugh,</q> he repeats. <q>That’s me. I’m the one they’re
    laughing at.</q> And then, quieter: <q>So what’s it covering?</q> "
    location = sam
    isActive = (now.revealed(lanternMemo))
;
```

Then the craft, and he settles on a secret aircraft:

```hexicon
// The craft: Sam is disappointed, and then not.
AskTellTopic @[craft, notes]
    "You tell Sam about the craft: two seats, rivets, panels, and the
    engineers’ notes that say it doesn’t work.<.inform humanCraft><.inform
    deadCraft><.p>
    <q>Two seats and rivets,</q> Sam says. <q>So it’s ours. Some secret
    aircraft, and the aliens are to keep people from looking at it.</q> "
    location = sam
    isActive = (now.revealed(humanCraft) || now.revealed(deadCraft))
;
```

Then the plate:

```hexicon
AskTellTopic @hullPlate
    "You read Sam the plate.<.inform made2049><.p>
    <q>Hollis Falls?</q> Sam says. <q>That’s the next town over. There’s no
    Kestrel Aerospace in Hollis Falls. And twenty forty-nine is—</q> He
    stops. <q>That’s a typo. It has to be a typo.</q> "
    location = sam
    isActive = (now.revealed(made2049))
;
```

Then what came in the craft, below. The second of these names the device as well as the autopsy and the coin, so asking about any of the three answers, once the player has found the fillings or the coin:

```hexicon
// What came in it: Sam has nothing to say, and then a great deal.
AskTellTopic @travelers
    "You tell Sam about the two on the tables.<.inform humanBodies><.p>
    For a while he says nothing at all. <q>People,</q> he says. <q>Just
    people.</q> "
    location = sam
    isActive = (now.revealed(humanBodies))
;

AskTellTopic @[autopsy, coin, device]
    "You tell Sam about the fillings, and the implants, and the coin dated
    2063.<.inform autopsyFindings><.inform futureEffects><.p>
    <q>Say the date again,</q> Sam says. You say it again. <q>Okay,</q> he
    says, and you can hear him breathing. <q>Okay.</q> "
    location = sam
    isActive = (now.revealed(autopsyFindings) || now.revealed(futureEffects))
;

AskTellTopic @printout
    "You read Sam the radar log.<.inform radarAppeared><.p>
    <q>It didn’t come from anywhere,</q> he says. <q>That’s what I saw. It
    wasn’t there, and then it was.</q> "
    location = sam
    isActive = (now.revealed(radarAppeared))
;
```

Sam is the player's audience, and a sounding board. What he says aloud is what the player is starting to think.

## The scenarios

Three scenarios, one for each layer, at the end of `tests.hxn`. The first goes between getting into the director's office and the hangar, so *into the hangar* now goes on from it instead:

```hexicon
// Into the hangar: the director’s crank, turned twice in the door’s socket.
intoHangar: Scenario 'into the hangar'
    'The crank handle raises the great door, two turns for enough to duck
    under, and the cover hides the craft.'
    after = seeThrough
;
```

The second goes between the hangar and going below, so *finding the way below* goes on from it:

```hexicon
goBelow: Scenario 'finding the way below'
    'The badge opens the steel door, and below it is dark until the phone’s
    flashlight is on.'
    after = lookAtCraft
;
```

The third goes on from *a call dropped and resumed*, once the player has the comms room's signal. Here are the three:

```hexicon
// The first layer: the alien evidence is fake, and the Bureau's memo says
// why. The director's office has the rest of the hoax, and the records
// office its photographs.
seeThrough: Scenario 'the planted pieces seen through'
    'The photographs are of costumes and props, the alloy is a press kit’s,
    and the memo says the hoax is meant to be laughed at.'
    after = getIn
;
+ Step 'x photographs. read fragment' 'The photographs are on the desk, and
    the fragment is in the glass case.'
    expect = (now.revealed(fakeTech) && now.revealed(pressAlloy))
;
+ Step 'open drawer. read memo' 'The memo is in the director’s drawer.'
    expect = (now.revealed(lanternMemo))
;
+ Step 'tell sam about memo' 'Telling Sam informs him.'
    expect = (sam.informedAbout(lanternMemo))
;
+ Step 'south. west. open cabinets' 'The records office has the rest.'
    mentions = 'photographs'
;
+ Step 'x photographs. read invoice' 'The photographs, and who made them.'
    expect = (now.revealed(leakedPhotos) && now.revealed(effectsInvoice))
;
+ Step 'east. north' 'Back to the director’s office, for the crank.'
    expect = (me.isIn(directorsOffice))
;
```

```hexicon
// The second layer: the craft, which looks like something people built,
// and the plate that is the first crack.
lookAtCraft: Scenario 'the craft looked at'
    'Under the cover, a craft that looks built by people, that nobody can
    power, made by a company founded in 2049.'
    after = intoHangar
;
+ Step 'x craft. read notes' 'The craft itself, and the engineers’ notes.'
    expect = (now.revealed(humanCraft) && now.revealed(deadCraft))
;
+ Step 'read plate' 'The plate by the hatch.'
    expect = (now.revealed(made2049))
;
```

```hexicon
// The third layer: what fits neither a hoax nor a secret aircraft.
whatCame: Scenario 'what came in the craft'
    'Under the sheets, two people; their fillings and their coin; and a
    radar log that shows the craft appearing.'
    after = callBack
;
+ Step 'read printout' 'The radar log is in the comms room.'
    expect = (now.revealed(radarAppeared))
;
+ Step 'south. east. pull sheet. x bodies' 'Under the sheets, the travelers.'
    expect = (now.revealed(humanBodies))
;
+ Step 'read clipboard. x coin' 'The autopsy, and their effects.'
    expect = (now.revealed(autopsyFindings) && now.revealed(futureEffects))
;
```

The steps check what is revealed, not what is said. A piece of evidence can be reworded freely, and the scenario still says whether the player can learn it.

The way through is longer now, by the minutes the evidence takes. It still reaches the lab before the guard's first round reaches the corridor, and *getting past the guard* still passes. Had the evidence made it late, that scenario would have said so.

```report
passed   the planted pieces seen through (6 steps)
passed   the craft looked at (2 steps)
passed   what came in the craft (3 steps)

17 passed, 0 failed, 0 not run
```

Two pieces are still missing: the craft's own log, which is on a drive the engineers plugged into the lab's terminal, and an email on the director's computer. Both need a computer the player can use, which needs a command Hexad doesn't have. The next chapter makes one.
