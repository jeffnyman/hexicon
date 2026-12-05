# 9. The Phone

Sam has been on the call since the first chapter's introduction, and hasn't said a word since. This chapter gives him his say: the player can talk to him while the call is up, he remarks on where the player gets to, and the call drops below ground, where there is no signal, and comes back where there is. The phone becomes a thing with states of its own: the call, the signal, and a battery that the flashlight runs down. The game at the end of it is in [steps/09](steps/09).

## The phone's own file

The phone and Sam go in a third source file, `phone.hxn`. The manifest's `sources` line changes to name it:

```toml
sources = ["start", "guard", "phone"]
```

The new file begins as the guard's did:

```hexicon
// Calder Ridge: the phone, and Sam on the other end of it.

import hexad;
```

The phone was in `start.hxn`, inside the player, written `++ phone`, with its flashlight after it as `+++ phoneLight`. Both move to `phone.hxn`, so remove them from `start.hxn`, with the comments above them: the player, `+ me`, is followed straight away by the car. Left in both files, each would be defined twice, and the game wouldn't build.

In a file of its own the phone says where it starts with `location`:

```hexicon
// The phone in the player's pocket: the call to Sam, the signal, the
// battery, and a flashlight. It is a thing with states, worked out each
// minute by tick().
phone: Thing 'phone; smart your; cellphone mobile'
    "Your phone. <<if battery == 0>>Its screen is black: the battery is
        dead.<<else>><<if onCall>>The call to Sam is on its screen<<else>>Its
        screen says CALL ENDED<<end>>, with <<if hasSignal()>>a bar of
        signal<<else>>no signal<<end>>. It is <<clock.shown()>>, and the
        battery is at <<battery>> percent.<<end>> It has a flashlight on the
        back. "
    location = me
    // Its screen is lit, so it can be seen in the dark.
    visibleInDark = (battery > 0)
```

The description says each of its states, with an `<<if>>` inside an `<<if>>`: a dead phone has nothing else to say. `visibleInDark` is a rule now, in parentheses: a dead phone's screen doesn't glow.

```transcript
>x phone
Your phone. The call to Sam is on its screen, with a bar of signal. It is 1:10,
and the battery is at 80 percent. It has a flashlight on the back.
```

## Its states

```hexicon
    // On the call to Sam: from the start, until the signal goes.
    onCall = true

    // The battery, in percent, and the minutes it has been running.
    battery = 80
    minutes = 0

    // There is no signal below ground, but in the comms room.
    hasSignal() { return !me.isIn(corridor) && !me.isIn(lab) && !me.isIn(coldRoom); }
```

Two of the states are properties the game changes, `onCall` and `battery`. The third, the signal, is a method: worked out from where the player is, each time it is asked, so it can never be wrong. A state that follows from others is better worked out than kept, since a kept one can fall out of step with what it follows from.

Every minute, as the guard's round does, the phone's `tick()` brings the states up to date:

```hexicon
    // Every minute: the battery runs down, the call drops where there is no
    // signal and comes back where there is, and Sam says what he says.
    tick()
    {
        if (battery == 0)
            return;
        minutes++;
        if (phoneLight.isOn || minutes % 4 == 0)
            battery--;
        if (battery == 0)
        {
            onCall = nil;
            if (phoneLight.isOn)
                phoneLight.makeOn(nil);
            "<.p>Your phone gives a last buzz, and its screen goes black. The
            battery is dead. ";
            return;
        }
        if (battery == 10)
            "<.p>Your phone buzzes: ten percent battery left. ";
        if (onCall && !hasSignal())
        {
            onCall = nil;
            "<.p>Your phone gives two short beeps. The call has dropped: there
            is no signal down here. ";
        }
        else if (!onCall && hasSignal())
        {
            onCall = true;
            "<.p>Your phone buzzes. It’s Sam, calling back. <q>What happened?
            You went dead on me.</q> ";
        }
```

- **The battery** loses a percent every four minutes, and every minute the flashlight is on. At nothing, the call ends and the light goes out. At ten percent, the phone warns, as phones do.
- **The call** drops when there is no signal, and Sam calls back when there is one again. A dropped call that the player had to remake would need a new command, CALL SAM; Sam calling back needs none.

```transcript
>down
(first opening the steel door)

In the dark
It is pitch black. Above you, a thin line of light shows under the door at the
top of the stairs, and far off to the north another.

Your phone gives two short beeps. The call has dropped: there is no signal down
here.
```

```transcript
>north
Comms Room
A small room of radio sets and screens, lit green by a radar display that
sweeps and sweeps. The corridor is south.

Your phone buzzes. It’s Sam, calling back. “What happened? You went dead on
me.”
```

It runs on a daemon of its own, which goes at the end of `phone.hxn`:

```hexicon
// The phone's minute runs from the start, as the guard's does.
phoneStart: InitObject
    execute() { new Daemon(phone, &tick, 1); }
;
```

## The flashlight needs the battery

The flashlight moves into `phone.hxn` with the phone, straight after it. It is `+` now, in the phone, and it won't switch on when the battery is dead:

```hexicon
// The phone's flashlight, a part of it that switches on and off and is a
// light while it is on, and that needs the battery.
+ phoneLight: Flashlight, Component 'flashlight; phone phone’s phone\'s;
    light torch'
    "The little flashlight on the back of your phone, <<if isOn>>on<<else
        >>off<<end>>. "

    dobj SwitchOn
    {
        check()
        {
            if (phone.battery == 0)
                "The phone is dead, and so is its flashlight. ";
        }
    }
;
```

The handler gives only a `check()`. Its other stages are the `Flashlight`'s, so switching it on still works as before, when the check lets it.

## Sam

Sam is a character, and he is in the phone, so he goes after the flashlight with a `+` of his own:

```hexicon
// Sam, on the other end of the call. He is in the phone, so that he goes
// where it goes, and he can be talked to while the call is up.
+ sam: Actor 'Sam; ; friend voice; him'
    "Sam, or his voice: talking fast, and too close to his phone. "
    isListed = nil
    specialDesc = nil

    // The other end of the call: he can talk to the player only while it
    // is up.
    canTalkTo(other) { return phone.onCall && inherited(other); }
;
```

A character the player talks to has to be where the player can refer to him. Sam is forty miles away, but his voice is in the phone, and the phone is in the player's pocket. So he is put there, and goes where it goes. `isListed = nil` and `specialDesc = nil` keep Hexad from mentioning him among what the player can see.

His name, `Sam`, has a capital, which makes it a **proper name**: Hexad says "Sam", not "the Sam".

## Talking to someone who isn't there

Being in the pocket, Sam could be heard whenever the player can hear the pocket. That is all the time, call or no call. What decides whether two characters can talk is a method, `canTalkTo(other)`, and Sam's says no while the call is down. `inherited(other)` is what it would have said otherwise.

Talking goes both ways, so the player's end says the same. `modify` changes an object defined in another file, here the player, defined in `start.hxn`:

```hexicon
// The player: Sam's end of the call goes for theirs too.
modify me
    canTalkTo(other) { return (other == sam ? phone.onCall : inherited(other)); }
;
```

```transcript
>ask sam about lights
You can’t talk to Sam just now.
```

## What Sam says

What a character says is in **topic entries** inside him, each an answer to one kind of command about one thing ([Characters and Conversation](../guide/characters.md) has them all). They are `++`, so they go straight after Sam, before `modify me`:

```hexicon
++ HelloTopic
    "<q>I’m here,</q> you say quietly.<.p>
    <q>Good. Good.</q> Sam is whispering too, though he’s forty miles away.
    <q>Keep talking to me. What do you see?</q> "
;

++ AskTopic @tLights
    "<q>Three lights, in a triangle, over the ridge,</q> Sam says. <q>Then
    one of them dropped, straight down, behind the annex. I’ve got video.
    It’s blurry. But I’ve got it.</q> "
;
```

He has answers about the flatbed, the guard, and the Bureau too:

```hexicon
++ AskTopic @flatbed
    "<q>It went in at two in the morning, under a tarp,</q> Sam says. <q>A
    shape that big doesn’t go in anywhere at two in the morning for no
    reason.</q> "
;

++ AskTopic @guard
    "<q>There’s one guard at night,</q> Sam says. <q>I watched for a week.
    He goes round on the hour, and the rest of the time he’s out at the
    gate, smoking.</q> "
;

++ AskTopic @tBureau
    "<q>The Bureau of Atmospheric Survey,</q> Sam says, as if the name were
    a joke. <q>Weather balloons. That’s the story.</q> "
;
```

Last comes the answer to everything else, and then the two topics, which are objects of their own and not in Sam:

```hexicon
++ DefaultAnyTopic
    "<q>I don’t know,</q> Sam says. <q>You’re the one who’s there.</q> "
;

tLights: Topic 'lights; three; triangle';
tBureau: Topic 'bureau; atmospheric survey; annex';
```

- **A `HelloTopic`** answers TALK TO SAM, and starts a conversation.
- **An `AskTopic`** answers ASK SAM ABOUT what its `@` names: a thing in the game, like the flatbed or the guard, or a `Topic`, something that can be talked about and is not a thing, like the lights over the ridge or the Bureau.
- **A `DefaultAnyTopic`** answers anything else.

The player can ask only about what they know of. The flatbed is seen before it can be asked about. The guard isn't seen until it is too late, but Sam has told the player about him, so he is known from the start:

```hexicon
// Sam has told the player about the guard, so he can be asked about before
// he is seen.
modify guard
    familiar = true
;
```

```transcript
>ask him about guard
“There’s one guard at night,” Sam says. “I watched for a week. He goes round on
the hour, and the rest of the time he’s out at the gate, smoking.”
```

## Sam's remarks

Sam says something the first time the player reaches each of the places he cares about. That is how the game says what to do next, in the story's own words: the lobby's remark is the director's office.

```hexicon
    // What Sam says when the player first reaches a place, if the call is up.
    remarks = [
        motorPool -> '<q>Is that the flatbed?</q> Sam says. <q>That’s it. That’s
            the truck I saw.</q> ',
        guardPost -> '<q>If that’s the guard’s hut, he’ll be back,</q> Sam
            says. <q>Don’t hang around.</q> ',
        lobby -> '<q>You’re in? You’re actually in.</q> Sam laughs, too loud.
            <q>Find the director’s office. If there’s anything, it’s there.</q> ',
        hangar -> '<q>The hangar,</q> Sam breathes. <q>Tell me what’s in
            there. Tell me everything.</q> ',
        commsRoom -> '<q>Screens? A radar room?</q> Sam says. <q>If something
            came down, they saw it come.</q> '
    ]

    // The places Sam has remarked on.
    remarked = []
```

`[motorPool -> '...', ...]` is a **table**: a value for each key, looked up with `remarks[room]`, which is nil for a room that isn't in it. `remarked` is the list of rooms he has spoken of, and `+=` adds one to it. Both go in the phone, after `hasSignal()` and before `tick()`. The end of `tick()` looks the player's room up:

```hexicon
        local room = me.getOutermostRoom();
        if (onCall && remarks[room] != nil && remarked.indexOf(room) == nil)
        {
            remarked += room;
            "<.p><<remarks[room]>>";
        }
    }
;
```

`getOutermostRoom()` is the room, even when the player is in the locker. `indexOf()` finds where a value is in a list, and is nil if it isn't there.

```transcript
>north
(first opening the glass door)

Lobby
A low lobby, carpeted in brown, lit only by the exit sign over the glass door
to the south. A board on the wall lists the offices. The records office is to
the west, and the staff locker room to the east. A door to the north has the
director’s name on it, and a steel door in the corner leads down.

“You’re in? You’re actually in.” Sam laughs, too loud. “Find the director’s
office. If there’s anything, it’s there.”
```

## A conversation that travels

Hexad ends a conversation when the player walks away from the character. Sam goes along, in the phone, so his shouldn't end. Writing this chapter found that Hexad ended it anyway, and the next question was met with a greeting, as if the player had just picked up. Hexad now keeps the conversation when the character is carried by the player: Sam on the phone, or a parrot on a shoulder. A scenario keeps it so.

## The scenarios

The scenarios go at the end of `tests.hxn`.

```hexicon
// The call: below ground it drops, and in the comms room Sam calls back.
callBack: Scenario 'a call dropped and resumed'
    'Below ground the call drops, and the comms room has a signal.'
    after = pastGuard
;
+ Step 'east' 'The corridor has no signal either.'
    expect = (me.isIn(corridor) && !phone.onCall)
;
+ Step 'north' 'The comms room has a signal, and Sam calls back.'
    expect = (phone.onCall)
    mentions = 'calling back'
;
+ Step 'ask sam about lights' 'On the call, Sam can be talked to.'
    mentions = 'three lights'
;
```

```hexicon
// Sam goes where the phone goes, so walking on does not end the conversation.
talkingOnTheMove: Scenario 'talking on the move'
    'A conversation with Sam lasts from room to room.'
    startAt = motorPool
;
+ Step 'talk to sam' 'He answers.'
    expect = (me.currentInterlocutor == sam)
;
+ Step 'east' 'He comes along, in the phone.'
    expect = (me.currentInterlocutor == sam)
;
+ Step 'ask sam about guard' 'Still talking: no greeting again.'
    mentions = 'one guard at night'
    avoids = 'Keep talking to me'
;
```

`currentInterlocutor` is who the player is talking to. `avoids` is text the output must not contain: here, the greeting, which would mean the conversation had ended.

The battery would take hours to run out, so the scenario for it starts with it nearly gone. `given()` sets up what a scenario needs before its first step:

```hexicon
// The battery runs down, faster with the flashlight on, and then the phone
// is dead.
deadPhone: Scenario 'the battery dying'
    'At no battery, the call and the flashlight go.'
    startAt = motorPool
    given() { phone.battery = 3; }
;
+ Step 'turn on flashlight' 'The flashlight runs the battery down.'
    expect = (phoneLight.isOn)
;
+ Await 'A minute a percent, with the light on.'
    until = (phone.battery == 0)
    within = 4
;
++ Check 'the light is out'
    test = (!phoneLight.isOn)
;
++ Check 'and the call is over'
    test = (!phone.onCall)
;
+ Step 'turn on flashlight' 'A dead phone has no light.'
    expect = (!phoneLight.isOn)
    mentions = 'phone is dead'
;
```

```report
passed   a call dropped and resumed (3 steps)
passed   talking on the move (3 steps)
passed   the battery dying (3 steps)

14 passed, 0 failed, 0 not run
```

The player can now get everywhere, past the guard, with Sam in their ear. What they haven't done yet is find anything. The next chapter fills the annex with the evidence: what the player sees, reads, and learns, and tells Sam.
