# 12. Connecting the Dots

The player has seen what there is to see. This chapter is the end of the night: back out on the road, Sam asks the question the game has been about since his first call, *so what is it?* The player answers it, and the game ends, graded by the answer together with what they found. The game at the end of it is in [steps/12](steps/12).

## The endings

| The player says | Graded |
|---|---|
| it's nothing | missed it: there is a cover-up, and they didn't see it |
| it's aliens | fooled: they took the planted evidence at its word |
| it's a cover-up, of something earthly | half of it: the hoax seen through, the truth not reached |
| it's a time machine, without the facts for it | a lucky guess: Sam doesn't believe it |
| it's a time machine, with them | the truth |

The cover-up is the trap. It is where the middle of the game leads: a careful player who saw through the hoax, and found the craft looking human-made, will think it the answer, and be half right. The truth needs what is below, and on the computers.

The endings go in a sixth source file, `ending.hxn`. Create it, and add it to the end of `sources` in `hexicon.toml`:

```toml
sources = ["start", "guard", "phone", "evidence", "terminal", "ending"]
```

## What the player has made out

`ending.hxn` starts, as every source file does, with `import hexad;`. The grading needs to know what the player has learned. That is a question about facts, and an object of the game's own answers it. It comes first in the file:

```hexicon
// Calder Ridge: Sam's question, and the endings, graded by what the player
// has learned.

import hexad;

// What the player has made out: which facts point to time, and which of
// them the player has learned.
theCase: object
    // The facts that only time travel explains.
    timeFacts = [made2049, futureEffects, craftLog, staffEmail]

    // Every fact the player can learn.
    allFacts = [leakedPhotos, effectsInvoice, fakeTech, pressAlloy, lanternMemo,
        humanCraft, deadCraft, made2049, humanBodies, autopsyFindings,
        futureEffects, radarAppeared, craftLog, staffEmail, roswell]

    // Those of a list the player has learned.
    learned(facts) { return facts.subset({fact: now.revealed(fact)}); }
;
```

`timeFacts` are the four facts that point to time. `allFacts` is every fact in the game, all fifteen, for Sam to tell whether the player has found anything at all.

`subset()` keeps the elements of a list for which a function says true. `{fact: now.revealed(fact)}` is a function written in place, which takes a fact and says whether it has been revealed. So `theCase.learned(theCase.timeFacts)` is the time facts the player has found.

This is where keeping facts apart from things pays. Four pieces of evidence, in three rooms and two computers, come down to one list, and the grade to its length.

## Sam asks

Sam asks when the player is out on the road again, having found something. That is an **agenda item**, something he does when its time comes:

```hexicon
// Sam's question, when the player is out on the road again, having found
// something. He asks once each time the player comes out.
askSam: ConvAgendaItem
    location = sam
    initiallyActive = true
    askedHere = nil

    isReady()
    {
        if (!me.isIn(serviceRoad))
            askedHere = nil;
        return inherited() && me.isIn(serviceRoad) && !askedHere
            && theCase.learned(theCase.allFacts).length() > 0;
    }

    invokeItem()
    {
        askedHere = true;
        getActor.initiateConversation(nil, '<q>You’re out? You’re out.</q> Sam
            lets out a long breath. <q>Okay. Is that everything? Are you
            done?</q><.convnode doneNode> ');
    }
;
```

- **An `AgendaItem`** in a character is done, by its `invokeItem()`, on a turn its `isReady` is true. `initiallyActive = true` puts it on his agenda from the start. A **`ConvAgendaItem`** is one that starts a conversation, and is ready only when the character can talk to the player: `inherited()` asks that, so Sam waits for the call to be up.
- **`isReady()`** is a method here, not an expression, so that it can do something besides answer. It notes that the player has left the road, so that he asks again when they come back. And it asks that the player has learned at least one of `allFacts`, so that a player who has found nothing isn't asked.
- **`initiateConversation(nil, ...)`** has Sam speak first, so that what the player says next is taken as an answer.

## Done, or not yet

Sam's first question is whether the player is done. A player who comes out early, with only the hoax, isn't made to answer for it. The node and its topics go after `askSam`:

```hexicon
// Done, or not yet.
doneNode: ConvNode @sam;

+ YesTopic
    "<q>I’m done,</q> you say.<.p>
    <q>Then tell me,</q> Sam says. <q>All of it. So what is it?</q><.convnode
    whatNode><.topics> "
;

+ NoTopic
    "<q>Not yet,</q> you say.<.p>
    <q>Then go back in,</q> Sam says. <q>Carefully.</q> "
;

+ DefaultAnyTopic
    "<q>Yes or no,</q> Sam says. <q>Are you done?</q><.convstay> "
;
```

A **conversation node**, `ConvNode`, is a point in a conversation, with the topics that make sense only there. `<.convnode doneNode>`, in what Sam says, puts the conversation at that node, and for the player's next words, its topics come first. `@sam` puts the node in Sam, as `location = sam` would.

- **`YesTopic` and `NoTopic`** answer YES and NO.
- **The node's `DefaultAnyTopic`** answers anything else, and **`<.convstay>`** keeps the conversation at the node, so Sam is still waiting for a yes or a no.
- A node's topics last only for the reply that comes straight after it: having answered, the player is out of the node again.

```transcript
>no
“Not yet,” you say.

“Then go back in,” Sam says. “Carefully.”
```

## The question

YES puts the conversation at the second node, where the answers are. `<.topics>` lists them, so the player knows what is wanted:

```transcript
>yes
“I’m done,” you say.

“Then tell me,” Sam says. “All of it. So what is it?”

(You could say it’s aliens, say it’s nothing, say it’s a cover-up, or say it’s
a time machine.)
```

That second node goes after `doneNode`'s topics. Each answer in it is a **`SayTopic`**: SAY and the words, or the words alone. The first two are aliens and nothing:

```hexicon
// The question, and the four answers to it.
whatNode: ConvNode @sam;

+ SayTopic 'it’s aliens; it\'s it is alien aliens extraterrestrial ufo'
    topicResponse()
    {
        "<q>It’s aliens,</q> you say. <q>It’s really aliens.</q><.p>
        Sam whoops, and then catches himself. <q>I knew it. I knew it.</q> ";
        if (now.revealed(lanternMemo))
            "Then, slower: <q>But that memo. <i>Let them laugh.</i> Why would
            they want people laughing at real aliens?</q> ";
        "<.p>You walk back to the car together, on the phone, and Sam talks
        the whole way about what he’ll put on the website. ";
        endStory(endFooled, [endOptionUndo]);
    }
;

+ SayTopic 'it’s nothing; it\'s it is there\'s there is nothing'
    topicResponse()
    {
        "<q>It’s nothing,</q> you say. <q>A weather station.</q><.p>
        <q>Nothing,</q> Sam says. He sounds tired. <q>Okay. Okay. Come
        home.</q><.p>
        Behind you, the annex goes on being dark, and keeps what it keeps. ";
        endStory(endMissed, [endOptionUndo]);
    }
;
```

A `SayTopic`'s string is its name, how Hexad suggests it, then after a semicolon more words the player might use. Any of them match: SAY IT'S ALIENS, ALIENS, UFO. Its response is a method, which says what it says and ends the game. The aliens answer has a line more for a player who read the memo: Sam has his doubts too.

The cover-up comes next:

```hexicon
+ SayTopic 'it’s a cover-up; it\'s it is cover up something earthly secret
    aircraft project'
    topicResponse()
    {
        "<q>It’s a cover-up,</q> you say. <q>The aliens are fake. They’re
        hiding something of ours. Some secret aircraft.</q><.p>
        <q>Yeah,</q> Sam says. <q>Yeah. I think so too.</q> But neither of you
        sounds sure, and the plate on the hull says what it says. ";
        endStory(endHalf, [endOptionUndo]);
    }
;
```

Its words match the same way: SAY IT'S A COVER-UP, COVER-UP, SECRET AIRCRAFT.

The node ends with a `DefaultAnyTopic` of its own, after all four answers, the time machine below included. As in `doneNode`, `<.convstay>` keeps the conversation there until the player gives an answer:

```hexicon
+ DefaultAnyTopic
    "<q>No, come on,</q> Sam says. <q>Aliens? Nothing? A cover-up? What?</q><.convstay> "
;
```

The endings are the game's own, one for each grade. They go at the end of the file, after the node's topics:

```hexicon
// The endings.
endMissed: StoryEnding endMsg = 'YOU MISSED IT';
endFooled: StoryEnding endMsg = 'YOU WERE FOOLED';
endHalf: StoryEnding endMsg = 'YOU FOUND HALF OF IT';
endLucky: StoryEnding endMsg = 'A LUCKY GUESS';
endTruth: StoryEnding endMsg = 'YOU FOUND THE TRUTH';
```

Every ending offers UNDO. A player who answered too soon can take it back and go on looking, and knowing they can makes the question less of an exam.

## A time machine, and how you know

The time machine is the fourth answer, after the cover-up. It is graded on what the player found. Sam asks how they know, and the player's answer is built from their facts:

```hexicon
+ SayTopic 'it’s a time machine; it\'s it is time machine travel travelers
    future'
    topicResponse()
    {
        local found = theCase.learned(theCase.timeFacts);
        "<q>It’s a time machine,</q> you say.<.p>";
        if (found.length() < 2)
        {
            "<q>A time machine,</q> Sam says. <q>Based on what? A hunch?</q> He
            laughs, not kindly. <q>Come home. You’re tired.</q> ";
            endStory(endLucky, [endOptionUndo]);
            return;
        }
        "<q>How do you know?</q> Sam asks, and he doesn’t sound as if he is
        arguing.<.p>
        You tell him <<andList(found.mapAll({fact: 'that ' + fact.desc}))>>.
        <.p>";
        if (now.revealed(roswell))
            "And you tell him about the file in the safe, and Roswell, and the
            weather balloon.<.p>";
```

`mapAll()` makes a list of what a function makes of each element: here, "that" and the fact's description. `andList()` joins a list in English, with commas and an "and". Each fact's description was written in chapter 10 to fit after "that", and this is where it is used:

```transcript
You tell him that the craft was made by a company founded in 2049, that they
carried a coin dated 2063, that the craft’s log runs from 2066 to last
Thursday, and that the engineers believe it came from the future.
```

Two of the four are enough. Any two point to time from different directions: a plate, a coin, a log, a colleague's email. One alone could be a mistake, a typo, a joke.

The Roswell file adds a paragraph, for the player who opened the safe. It doesn't change the grade, and the next chapter's score counts it.

## The closing beat

The truth ends quietly. This is the rest of the time machine's response:

```hexicon
        // The closing beat: a draft, for the author to settle.
        "Sam doesn’t say anything for a long time. Behind you, the annex is
        dark. In the hangar the craft waits for a morning when someone will
        know how to fly it, and on its drive, after ARRIVED, there is nothing
        at all.<.p>
        <q>Come home,</q> Sam says at last. <q>We have a lot to write.</q> ";
        endStory(endTruth, [endOptionUndo]);
    }
;
```

```transcript
*** YOU FOUND THE TRUTH ***
```

The travelers came, and died, and nobody can use what they came in. The ending leaves it there. It says nothing of why they came, since the game knows nothing of it either.

## Typed apostrophes

The answers have apostrophes in them, IT'S, and a player on a phone, or on a computer with smart quotes on, types a curly one: IT’S. Writing this chapter's scenarios with the curly one found that Hexad didn't understand it. The dictionary has "it's" with a straight apostrophe. Hexad now reads curly quotes in what the player types as straight ones, so both work, and so does UNLOCK DIRECTOR’S DOOR.

## The scenarios

One scenario plays the way through to the truth, after the director's files. The others start on the road, with what they need given, one for each ending:

```hexicon
// Out, and Sam's question: with all of it found, the truth.
theTruth: Scenario 'the truth'
    'Back on the road with everything, the player tells Sam it is a time
    machine, and why.'
    after = directorsFiles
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
;
```

The four after it in the file are the endings short of the truth, and a player who isn't done:

```hexicon
// The other answers, each from the road with only the first layer found:
// what the player would know who stopped at the hoax.
notDone: Scenario 'not done yet'
    'Sam asks each time the player comes out, and NO sends them back in.'
    startAt = serviceRoad
    given() { now.reveal(leakedPhotos); }
;
+ Step 'wait' 'Out, with something found: Sam asks.'
    mentions = 'Are you done'
;
+ Step 'no' 'Not yet.'
    expect = (scenarioMemory.ending == nil)
;
+ Step 'east. west' 'Out again, he asks again.'
    mentions = 'Are you done'
;

fooled: Scenario 'fooled'
    'Taking the planted evidence at its word.'
    startAt = serviceRoad
    given() { now.reveal(leakedPhotos); }
;
+ Step 'wait. yes' 'Done.'
    mentions = 'So what is it'
;
+ Step 'aliens' 'The words alone are an answer.'
    expect = (scenarioMemory.ending == endFooled)
;

missed: Scenario 'missed it'
    'Seeing nothing in it.'
    startAt = serviceRoad
    given() { now.reveal(leakedPhotos); }
;
+ Step 'wait. yes' 'Done.'
    mentions = 'So what is it'
;
+ Step 'it’s nothing' 'Nothing.'
    expect = (scenarioMemory.ending == endMissed)
;

halfOfIt: Scenario 'half of it'
    'A cover-up of something earthly: the hoax seen through, the truth not
    reached.'
    startAt = serviceRoad
    given() { now.reveal(leakedPhotos); now.reveal(lanternMemo); }
;
+ Step 'wait. yes' 'Done.'
    mentions = 'So what is it'
;
+ Step 'say it’s a cover-up' 'Half right.'
    expect = (scenarioMemory.ending == endHalf)
;
```

Each starts on the road with the leaked photos found, so that Sam has something to ask about. WAIT passes a turn for him to ask. `notDone` checks that NO doesn't end the game, and that he asks again when the player goes in and comes back out. `fooled` answers with the words alone, ALIENS, with no SAY. `halfOfIt` gives the memo too, the hoax seen through.

The last is the lucky guess:

```hexicon
luckyGuess: Scenario 'a lucky guess'
    'A time machine, without the facts for it: Sam doesn’t believe it.'
    startAt = serviceRoad
    given() { now.reveal(leakedPhotos); now.reveal(made2049); }
;
+ Step 'wait. yes' 'Done.'
    mentions = 'So what is it'
;
+ Step 'say time machine' 'One fact that points to time is not enough.'
    expect = (scenarioMemory.ending == endLucky)
;
```

`now.reveal(fact)` reveals a fact from code, as the tag does from text. A scenario's `given()` can set up what the player knows without playing to it: here, one fact that points to time, which is not enough.

```report
passed   the truth (3 steps)
passed   not done yet (3 steps)
passed   fooled (2 steps)
passed   missed it (2 steps)
passed   half of it (2 steps)
passed   a lucky guess (2 steps)

26 passed, 0 failed, 0 not run
```

The game can be won now, and lost in five ways. What it doesn't have yet is a score, or help for a player who is stuck. The next chapter gives it both.
