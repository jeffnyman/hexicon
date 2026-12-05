# 11. The Terminal

Two pieces of evidence are on computers. The craft's log is on the lab's terminal, copied from a drive the engineers pulled from the craft. An email is on the director's computer. So is the combination of his safe, which holds the deepest layer of all. Hexad has no command for using a computer, so this chapter makes one, LOG IN, and has the computers' files looked up as a book's pages are. The game at the end of it is in [steps/11](steps/11).

## A command of the game's own

The computers and the command go in a fifth source file. Create `terminal.hxn`, next to the other four, and start it as every source starts:

```hexicon
// Calder Ridge: LOG IN, a command of the game's own, and the two computers
// it logs in to.

import hexad;
```

Then add it to the sources in `hexicon.toml`:

```toml
sources = ["start", "guard", "phone", "evidence", "terminal"]
```

A new action is declared with the objects it takes, and its class:

```hexicon
// A new action, LOG IN, which takes one object: what is logged in to.
action LogIn(dobj): TAction;
```

A `TAction` takes a direct object: LOG IN TO TERMINAL. Then its **grammar**, the words that mean it:

```hexicon
// The words that mean it: LOG IN, LOG IN TO, LOG ON TO, LOG INTO, LOGIN.
verb LogIn ('log' ('in' | 'on') | 'log' ('in' | 'on') ('to' | 'onto') | 'log' 'into'
    | 'login' | 'login' 'to') singleDobj:
    verbPhrase = 'log/logging in (to what)'
    missingQ = 'what do you want to log in to'
;
```

- **The words** come before the colon, with alternatives between `|`, in parentheses where they are one of several in a place. `singleDobj` is where the direct object goes.
- **Every way a player might say it** is worth a rule. The first version of this one wanted TO after LOG IN, and plain LOG IN got "I don't understand that command". Now the form without TO is there too, and Hexad asks what is meant.
- **`verbPhrase`** is how Hexad speaks of the action, and **`missingQ`** what it asks when the object is left out:

```transcript
>log in
What do you want to log in to?
```

Last, what LOG IN does to everything else, which is everything in the game but two computers. `modify Thing` gives every thing a handler that says no:

```hexicon
// What LOG IN does to anything that is not a computer.
modify Thing
    dobj LogIn
    {
        verify() { illogical(cannotLogInMsg); }
    }
    cannotLogInMsg = '{The subj dobj} {is} not something you can log in to. '
;
```

`{The subj dobj}` and `{is}` are **message parameters**: Hexad puts in the direct object's name, and the verb in the right form for it. "The car is not", "the bodies are not".

## A class of the game's own

The game has two computers, which log in differently but are otherwise alike. What they share goes in a **class**:

```hexicon
// A computer: logged in to, and then consulted, as a book is, with LOOK UP
// ... ON. Each computer says what logging in needs.
class Computer: Consultable, Fixture
    loggedIn = nil

    dobj LogIn
    {
        verify()
        {
            if (loggedIn)
                illogicalAlready('You’re logged in already. ');
        }
        action()
        {
            loggedIn = true;
            logInMsg();
        }
        report() { }
    }
;
```

`class Computer: Consultable, Fixture` is a kind of thing, as `Fixture` is, built on two of Hexad's. Every computer has a `loggedIn` state, and handles LOG IN by setting it and calling `logInMsg()`. That is a method the class calls and each computer defines, for what it says.

Each computer is then an object of the class, with what makes it different:

```hexicon
labTerminal: Computer 'terminal; lab computer; screen reader'
    "A computer terminal, with a badge reader beside its keyboard. <<if
        loggedIn>>Its screen says ENGINEERING, and lists one file: KESTREL
        DRIVE, CRAFT LOG.<<else>>Its screen is dark.<<end>> "
    location = lab

    dobj LogIn
    {
        check()
        {
            if (!badge.isIn(me))
                "The terminal wants a badge to log in. ";
        }
    }
    logInMsg()
    {
        "You hold the engineer’s badge to the reader. The screen wakes:
        ENGINEERING, and one file, KESTREL DRIVE, CRAFT LOG. ";
    }
;
```

The lab has had a terminal since chapter 7, as a line of its scenery. That one only had a description, and two things called TERMINAL in one room would make the player say which. In `start.hxn`, remove the terminal's line from the lab's scenery, so that only the benches are left:

```hexicon
+ scenery
    'benches; lab; bench; them': "Lab benches, cleared of everything but
        their sinks. "
;
```

The terminal's `dobj LogIn` gives only a `check()`, for the badge. Its `verify()` and `action()` are the class's. A handler's stages come from wherever they are last given: the object, then its class, then that class's.

The class was written once the second computer was. One computer would have needed no class; two that differ in a line each, with a dozen lines the same, make one worth having.

## The password is a fact

The director's computer wants a password. Asking the player to type it would need a way to take their words, and a password is one more thing to get wrong when the player knows it already. So knowing the password is a fact, learned from the note under the director's keyboard:

```hexicon
// The keyboard, with what is under it.
keyboard: Fixture 'keyboard; director’s director\'s; keys'
    "The director’s keyboard. "
    location = directorsOffice
    hiddenUnder = [passwordNote]
;

passwordNote: Thing 'note; sticky yellow; paper'
    "A yellow sticky note. "
    readDesc = "In the director’s hand: LANTERN.<.reveal directorsPassword> "
;
```

The keyboard and the note go after the director's computer and its topics, which come below. The computer itself goes after the lab terminal's topics. Its `check()` asks whether the password is known:

```hexicon
directorsComputer: Computer 'computer; director’s director\'s; screen monitor'
    "A computer on the director’s desk. <<if loggedIn>>Its screen shows his
        mail and his files.<<else>>It asks for a password.<<end>> "
    location = directorsOffice

    dobj LogIn
    {
        check()
        {
            if (!now.revealed(directorsPassword))
                "It asks for a password, and you don’t know it. ";
        }
    }
    logInMsg()
    {
        "You type the password from the note, LANTERN, and the director’s
        screen opens: his mail, and his files. ";
    }
;
```

The password, and what the computers' files tell the player, are facts, as the evidence's were in chapter 10. They go at the end of `terminal.hxn`:

```hexicon
// What the player learns from them.
craftLog: Fact 'the craft’s log runs from 2066 to last Thursday';
staffEmail: Fact 'the engineers believe it came from the future';
safeCombination: Fact 'the director’s safe opens to 7 8 47';
directorsPassword: Fact 'the director’s password is LANTERN';
```

The office's description in `start.hxn` changes, to say the computer is on the desk:

```hexicon
directorsOffice: Room 'Director’s Office'
    "A corner office, carpeted and quiet, with a broad desk and a computer on
    it, a glass case on a stand, a squat safe in the corner, and a window over
    the yard. The door to the lobby is south. "

    south = officeDoor
;
```

```transcript
>log in to computer
It asks for a password, and you don’t know it.

>look up email on computer
The screen asks you to log in first.

>look under keyboard
Under the keyboard you find a note, which you take.

>read note
In the director’s hand: LANTERN.

>login computer
You type the password from the note, LANTERN, and the director’s screen opens:
his mail, and his files.
```

A fact is more than something to tell a character: what the player knows can unlock things, as a key does.

## Consulting

A `Consultable` is something looked things up in: LOOK UP EMAIL ON COMPUTER, CONSULT COMPUTER ABOUT EMAIL, SEARCH COMPUTER FOR EMAIL. What it has on each topic is a `ConsultTopic` inside it:

```hexicon
+ ConsultTopic @tEmail
    "His mail is mostly about budgets. One message is not. It is from R.
    Mendel, Engineering, to the director: <q>Harold. Stop calling it the
    visitor. It isn’t from out there. It’s from out then.</q><.reveal
    staffEmail> "
    isActive = (location.loggedIn)
;
```

The `+` puts it in the director's computer, the object before it. Its `isActive` is a rule: it answers only while its computer, its `location`, is logged in to. The computer's topics follow it directly. If the keyboard came between, the topics would go in the keyboard. What a computer is consulted about is a `Topic`, so the player can look up what isn't a thing in the game:

```hexicon
// What the computers' files are about: topics, which can be looked up.
tCraftLog: Topic 'craft log; craft’s craft\'s kestrel; log drive file';
tEmail: Topic 'email; staff; mail message messages';
tSafe: Topic 'safe combination; safe; combination personal file';
```

What a computer says to anything else is its default, a class of the game's own too, used in both:

```hexicon
// What a computer says when it is consulted about what it has no file on,
// or before anyone is logged in.
class ComputerDefault: DefaultConsultTopic
    topicResponse()
    {
        if (location.loggedIn)
            "Nothing comes up for that. ";
        else
            "The screen asks you to log in first. ";
    }
;
```

The class goes after `class Computer`. Each computer then gets one, as the last of its topics: in the lab terminal after its topic for the craft's log, below, and in the director's computer after its topic for the safe:

```hexicon
+ ComputerDefault;
```

A `DefaultConsultTopic` answers whatever no other topic does, so before logging in it answers everything. Its `topicResponse()` is a method, which says the right thing for each case.

## The craft's log

The lab terminal's one topic goes straight after the terminal:

```hexicon
+ ConsultTopic @tCraftLog
    "The craft’s log, copied from its drive. The entries are dated, and the
    dates run on from one to the next: 14 MARCH 2066, CROSSING
    APPROVED. 2 AUGUST 2066, CALIBRATION TO FORTY-ONE YEARS. 30 SEPTEMBER
    2066, ALL CHECKS NOMINAL. And the last entry is not in 2066 at all. It
    is dated last Thursday, at 02:14, and says only: ARRIVED.<.reveal
    craftLog> "
    isActive = (location.loggedIn)
;
```

```transcript
>log on to terminal
You hold the engineer’s badge to the reader. The screen wakes: ENGINEERING, and
one file, KESTREL DRIVE, CRAFT LOG.
```

The log is the plainest statement in the game of what the craft is. The time of its last entry is the radar log's, from the comms room, to the minute. A player who has read both has two pieces that agree without either saying why.

## The safe

The director's files have the safe's combination. Its topic goes in the director's computer, after the email's:

```hexicon
+ ConsultTopic @tSafe
    "A file called PERSONAL holds a few lines: his doctor’s number, his
    daughter’s birthday, and <q>SAFE 7 8 47. The date the Bureau began, and
    why.</q><.reveal safeCombination> "
    isActive = (location.loggedIn)
;
```

The safe in `evidence.hxn` now opens to the combination. Its `dobj Unlock` replaces what an `indirectLockable` thing does, which is to refuse:

```hexicon
    // UNLOCK SAFE, and TURN DIAL, once the combination is known.
    dobj Unlock
    {
        verify()
        {
            if (!isLocked)
                illogicalAlready('It’s unlocked already. ');
        }
        check()
        {
            if (!now.revealed(safeCombination))
                say(indirectLockableMsg);
        }
        action()
        {
            makeLocked(nil);
            "You turn the dial: seven, eight, forty-seven. Something inside the
            door gives with a clunk. ";
        }
        report() { }
    }
    dobj Turn as Unlock
```

`say()` shows a single-quoted string, as a double-quoted one shows itself. TURN DIAL does the same as UNLOCK SAFE, since the dial is one of the safe's words, and turning it is what a player would try.

## The deepest layer

In the safe is the Bureau's oldest file. It goes in `evidence.hxn` after the safe, with the fact it reveals:

```hexicon
// The deepest layer: it has happened before.
roswellFile: Thing 'file; bureau old buff; folder 1947'
    "A buff folder, its edges soft with age, stamped BUREAU OF ATMOSPHERIC
    SURVEY, 1947-R. "
    readDesc = "Typed, on onionskin: <q>Roswell, New Mexico. A craft
        observed where no track had been. Its occupant, one, deceased, of
        ordinary human appearance. The craft could not be made to operate.
        The account given to the press: a weather balloon.</q> And clipped to
        it, in a newer hand: <q>The Bureau exists for this. If it ever
        happens again, give them their aliens.</q><.reveal roswell> "
    location = safe
;

roswell: Fact 'it happened before, at Roswell, in 1947'
;
```

It is the one piece of evidence not needed for the game's best ending. It is there for the player who opens everything. Sam's answer to it is the game's nod to the history it borrows from:

```transcript
>read file
Typed, on onionskin: “Roswell, New Mexico. A craft observed where no track had
been. Its occupant, one, deceased, of ordinary human appearance. The craft
could not be made to operate. The account given to the press: a weather
balloon.” And clipped to it, in a newer hand: “The Bureau exists for this. If
it ever happens again, give them their aliens.”
```

## Telling Sam

Sam has an answer for each of the new facts, as he has for chapter 10's. They go at the end of `evidence.hxn`, after his topic for the radar log:

```hexicon
// What the computers say, and the safe.
AskTellTopic @tCraftLog
    "You read Sam the craft’s log, from 2066 to last Thursday.<.inform
    craftLog><.p>
    <q>Forty-one years,</q> Sam says. <q>Calibration to forty-one years.</q>
    He laughs, and it isn’t a laugh. <q>It’s not a typo, is it.</q> "
    location = sam
    isActive = (now.revealed(craftLog))
;

AskTellTopic @tEmail
    "You read Sam the email.<.inform staffEmail><.p>
    <q>From out then,</q> Sam says, very quietly. "
    location = sam
    isActive = (now.revealed(staffEmail))
;

AskTellTopic @roswellFile
    "You read Sam the file from the safe.<.inform roswell><.p>
    Sam is silent so long that you think the call has dropped. Then:
    <q>Roswell. Roswell was a weather balloon. That was the whole joke. That
    was always the whole joke.</q> "
    location = sam
    isActive = (now.revealed(roswell))
;
```

The log and the email are topics, not things, so the player asks Sam about them by the topics' words: TELL SAM ABOUT LOG, TELL SAM ABOUT EMAIL.

## The scenarios

```hexicon
// The lab's terminal: the badge logs in, and the craft's log is on it.
readLog: Scenario 'reading the craft’s log'
    'The engineer’s badge logs in to the lab’s terminal, which has the log
    from the craft’s drive.'
    after = whatCame
;
+ Step 'west. west' 'The lab is across the corridor.'
    expect = (me.isIn(lab))
;
+ Step 'look up log on terminal' 'Not before logging in.'
    expect = (!now.revealed(craftLog))
    mentions = 'log in first'
;
+ Step 'log in to terminal' 'The badge logs in.'
    expect = (labTerminal.loggedIn)
;
+ Step 'look up log on terminal' 'The log, from 2066 to last Thursday.'
    expect = (now.revealed(craftLog))
;
```

The director's files come after it, at the end of the way through so far, once the guard's round is over and the way back up is clear:

```hexicon
// The director's computer: the password under his keyboard, the email, and
// the safe's combination; and in the safe, Roswell.
directorsFiles: Scenario 'the director’s files'
    'His password is under his keyboard; his files have the email, and the
    combination of the safe, which holds the Bureau’s file on Roswell.'
    after = readLog
;
+ Step 'east. up. north' 'Back up, once the guard has gone.'
    expect = (me.isIn(directorsOffice))
;
+ Step 'look under keyboard. read note' 'The password.'
    expect = (now.revealed(directorsPassword))
;
+ Step 'log in to computer' 'The password logs in.'
    expect = (directorsComputer.loggedIn)
;
+ Step 'look up email on computer. look up safe on computer'
    'The email, and the combination.'
    expect = (now.revealed(staffEmail) && now.revealed(safeCombination))
;
+ Step 'unlock safe. open safe. read file' 'The safe, and the file in it.'
    expect = (now.revealed(roswell))
;
```

The last scenario checks the other way: without the note, the director's computer stays shut, and so does the safe. Its `startAt` puts the player straight in the office, so it needs no `after`:

```hexicon
// Without the password, the director's computer stays shut.
noPassword: Scenario 'the computer without the password'
    'Logging in takes the password from under the keyboard.'
    startAt = directorsOffice
;
+ Step 'log in to computer' 'The password isn’t known.'
    expect = (!directorsComputer.loggedIn)
;
+ Step 'unlock safe' 'Nor is the combination.'
    expect = (safe.isLocked)
;
```

```report
passed   reading the craft’s log (4 steps)
passed   the director’s files (5 steps)
passed   the computer without the password (2 steps)

20 passed, 0 failed, 0 not run
```

The player has everything now, from the zipper on the "alien" to the weather balloon of 1947. The next chapter asks them what they make of it.
