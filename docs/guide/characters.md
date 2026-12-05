# Characters and Conversation

The people in a game, and what they say. Its example, *The Ferry*, is in [examples/ferry](examples/ferry); each piece of code here is part of it.

## Characters

A character is an `Actor`: a thing, with a vocabulary and a description, that can be talked to.

```hexicon
// The ferryman, and the two states he can be in.
+ ferryman: Actor 'ferryman; old; man; him'
    "A lean old man in a patched coat. "
;
```

The fourth part of the vocabulary, after the third semicolon, gives the pronouns he is called by: here `him`, so that ASK HIM ABOUT works and Hexad says "him", not "it". A pronoun among the nouns, as in `'ferryman; old; man him'`, is only a word for him: Hexad would still call him "it". A character with a name of his own is given it with a capital, `'Ada; old; woman; her'`: a name whose every word starts with a capital is a **proper name**, which Hexad uses without "the" ("Ada won't let you pick her up").

### States

A character is often in one of several **states**: waiting, asleep, following the player. Each is an `ActorState` inside the actor, and the one with `isInitState = true` is the one he starts in:

```hexicon
++ waitingState: ActorState
    isInitState = true
    specialDesc = "The ferryman leans on his pole by the water. "
    stateDesc = "He is waiting for a fare. "
;

++ paidState: ActorState, ShuffledEventList
    specialDesc = "The ferryman stands in his boat, ready to push off. "
    stateDesc = "He has been paid. "
```

The state says how he looks. Its `specialDesc` is his paragraph in the room's description, and its `stateDesc` is added to his own description when he is examined:

```transcript
>x ferryman
A lean old man in a patched coat. He is waiting for a fare.
```

`setState()` moves him from one state to another; below, paying him does.

### What a character does on his own

A state can also be an event list (`ActorState, ShuffledEventList`, with an `eventList`): it shows the next of its messages, the small things he does while he waits. It would every turn; `eventPercent` makes it the given part of the turns:

```hexicon
    eventList = [
        'The ferryman spits into the river. ',
        'The ferryman looks at the sky. ',
        'The ferryman shifts his pole from one hand to the other. '
    ]
    eventPercent = 50
;
```

```transcript
>wait
Time passes.

The ferryman spits into the river.
```

Hexad runs it only on a turn the player is not talking to him, and only while the player can see him, so that he does not fidget through a conversation, or out of sight. Nor does it run on a turn he carries out an agenda item (below): that is what he does that turn. So a state's list is for what he is seen doing. What must happen whether or not anyone is watching, such as finishing a meal or walking off after a while, belongs elsewhere:
- in an `AgendaItem`, which he carries out whether the player can see him or not, though, like the list, not on a turn he is talked to;
- or in a `Daemon` or a `Fuse`, which runs every turn, or after so many, whatever else is going on.

### Doing something when its time comes

An `AgendaItem` inside a character is something he will do. Each turn he does the first of his that is ready (`isReady`), by its `invokeItem()` method, until it says it is done (`isDone = true`); `initiallyActive = true` puts it on his agenda from the start. Here, once he is paid, the ferryman calls the player aboard. He speaks first, with `initiateConversation(state, text)`, which starts a conversation, so that what the player says next is not met with a greeting; the state, if not `nil`, is the one he goes into.

```hexicon
// Something he does himself, when its time comes: once he is paid, he
// calls the player aboard, and that starts a conversation.
++ callAboard: AgendaItem
    initiallyActive = true
    isReady = (ferryman.curState == paidState)
    invokeItem()
    {
        ferryman.initiateConversation(nil, '<q>In you get, then,</q> the
            ferryman says, and holds the boat steady. ');
        isDone = true;
    }
;
```

```transcript
>x ferryman
A lean old man in a patched coat. He has been paid.

“In you get, then,” the ferryman says, and holds the boat steady.
```

A character can also be given an item later, with `addToAgenda(item)`. Some kinds of agenda item are ready by a rule of their own:

| Agenda item | Is ready |
|---|---|
| `ConvAgendaItem` | on a turn the player has not talked to him, when he can talk to the player and is not waiting for an answer (see [Questions he asks](#questions-he-asks)): for something he says of his own accord |
| `DelayedAgendaItem` | once the turn count reaches its `readyTime`. `setDelay(turns)` sets that so many turns from now, and returns the item, so that `ferryman.addToAgenda(item.setDelay(2))` has him do it two turns later |
| `FollowAgendaItem` | every turn, to lead the player through the connectors in its `connectorList`, one at a time. Until the player FOLLOWs him, he is described as waiting to be followed, and fidgets as his state does. When he has gone through the last, its `noteArrival()` is called |

An item of one of these kinds that is given an `isReady` of its own keeps the rule only if it calls `inherited()` in it. Moving him is `moveInto(room)`, as for any thing, or `travelVia(connector)` to have him seen to leave and arrive.

## What characters say

What a character says is in **topic entries** inside him. Each answers one kind of command, about one thing:

```hexicon
// Greetings, and goodbyes. Every conversation starts with a greeting, so
// the first is said once, and the next one after.
++ HelloTopic, StopEventList
    [
        '<q>Crossing to the island?</q> he asks.<.reveal island> ',
        '<q>You again,</q> he says. '
    ]
;

++ ByeTopic
    "<q>Mind the mud,</q> he says. "
;
```

| Topic entry | Answers |
|---|---|
| `HelloTopic` | the start of a conversation: TALK TO, HELLO, or a first question |
| `ImpHelloTopic` | only a start not asked for: a first question before any greeting. A `HelloTopic` then answers only TALK TO and HELLO |
| `ByeTopic` | its end: BYE, or walking away |
| `ImpByeTopic` | only an end not asked for: walking away, or his ending it. A `ByeTopic` then answers only BYE |
| `AskTopic`, `TellTopic`, `AskTellTopic` | ASK ABOUT, TELL ABOUT, or either |
| `AskForTopic` | ASK FOR |
| `GiveTopic`, `ShowTopic`, `GiveShowTopic` | GIVE TO, SHOW TO, or either |
| `QueryTopic` | questions: ASK WHO, WHAT, WHY, WHERE, WHEN, HOW, WHETHER, and IF, as its `qtype` says |
| `SayTopic` | SAY |
| `YesTopic`, `NoTopic` | YES and NO |
| `CommandTopic` | an order given to him: FERRYMAN, ROW |
| `KissTopic`, `HitTopic`, `TouchTopic` | KISS, HIT or ATTACK, and TOUCH or FEEL him. These are not conversation, and start none |
| `DefaultAnyTopic` | anything no other entry answers |

There are defaults for each kind too (`DefaultAskTopic`, `DefaultGiveTopic`, and so on), for anything of that kind no other entry answers. THINK ABOUT is answered by a `Thought`, which is a topic entry too, but the player's own: the game's thoughts are inside a `ThoughtManager` object, not in a character.

### What a topic is about

An entry's `@` names what it is about. That can be a thing in the game, such as the map, or a **topic**: something that can be talked about but is not a thing in the game.

```hexicon
tRiver: Topic 'river';
tIsland: Topic 'island';
```

```hexicon
++ ShowTopic @map
    "He squints at it. <q>Old,</q> he says, <q>but right.</q> "
;
```

The player can only talk about what they know of: a thing they have seen, or a topic that is `familiar`. A `Topic` is, unless it says `familiar = nil`, and a thing can be made so before it is seen, as the lamp is in [Getting Started](getting-started.md). A thing a character mentions is not known just because he mentions it: what he says can make it so with `<.known name>`, `name` being the thing's name in the source. The ferryman's chapel is on the island, and is not in the game at all, but once he has spoken of it the player can ask about it:

```hexicon
    "<q>Nobody lives there now,</q> he says, <q>but for the old chapel.
    It's a penny to cross.</q><.known chapel> "
    isActive = now.revealed(island)
;

// Something he mentions, which the player has not seen.
++ AskTopic @chapel
    "<q>Roof's gone,</q> he says. <q>Bell's still there.</q> "
;
```

```transcript
>ask ferryman about chapel
“Roof’s gone,” he says. “Bell’s still there.”
```

### Starting a conversation

A conversation starts with a greeting, every time: after BYE, or walking away, the next question starts another. That is why the ferryman's `HelloTopic` is a `StopEventList` (see [Several responses](#several-responses)): his first words would be wrong the second time. If the player asks or tells something before saying hello, the character's `HelloTopic` comes first, and then the answer:

```transcript
>ask ferryman about island
“Crossing to the island?” he asks.

He only grunts.
```

### Topics that come later

Here the answer is the `DefaultAnyTopic`'s, because the entry about the island is not yet active:

```hexicon
// Only once the island has been mentioned.
++ AskTellTopic @tIsland
```

An entry is only used while its `isActive` is true. `<.reveal island>` in what the ferryman says on being greeted makes `now.revealed(island)` true, from then on, so the question works the second time it is asked:

```transcript
>ask ferryman about island
“Nobody lives there now,” he says, “but for the old chapel. It’s a penny to
cross.”
```

What is revealed is `island`, a **fact**: something the player can learn, declared once by its name:

```hexicon
// What the ferryman lets slip: something the player can learn.
island: Fact;
```

A tag names what it reveals by its name in the source, as `<.known chapel>` names the chapel, and the build checks the name: `<.reveal islnd>` is an error that asks whether `island` was meant. Anything named can be revealed (a fact, a thing, a topic), and `<.reveal name>` can be in anything the game prints; `now.reveal(island)` does the same from code. The first time a fact is revealed, its `whenRevealed()` method is called, which does nothing unless the game gives it something to do: award a point, say, for one fact, or, by `modify Fact`, for all of them. Anything else revealed that has a `whenRevealed()` has it called the same way.

### Several responses

An entry can say something different each time. It is then an event list as well as a topic entry, and its responses are a list:

```hexicon
// One response after another, and then the last again.
++ AskTopic, StopEventList @tRiver
    [
        '<q>Deep and cold,</q> he says. ',
        '<q>Deep, I said. And cold.</q> ',
        '<q>Ask me about something else.</q> '
    ]
;
```

A `StopEventList` goes through its list and stays on the last. A `CyclicEventList` starts again from the top, and a `ShuffledEventList` picks in a random order.

```transcript
>ask him about river
“Deep and cold,” he says.

>ask him about river
“Deep, I said. And cold.”

>ask him about river
“Ask me about something else.”

>ask him about river
“Ask me about something else.”
```

### Responses that do things

A response can be a method, to do more than talk. Paying the ferryman takes the penny and changes his state:

```hexicon
++ GiveTopic @penny
    topicResponse()
    {
        "He bites the penny, and nods. ";
        penny.moveInto(nil);
        ferryman.setState(paidState);
    }
;
```

`moveInto(nil)` takes the penny out of the game.

### Topics in a state

Topic entries inside a state are used before the actor's own, while he is in that state. Once paid, the ferryman answers about the island differently:

```hexicon
// A topic in a state is used before those in the actor, while he is in it.
+++ AskTellTopic @tIsland
    "<q>Sit down, and we'll be off,</q> he says. "
;
```

```transcript
>give penny to ferryman
He bites the penny, and nods.

>x ferryman
A lean old man in a patched coat. He has been paid.
```

```transcript
>ask him about island
“Sit down, and we’ll be off,” he says.
```

### Suggesting topics

TOPICS lists what the player could talk about, and so does a greeting, after what the character says. An entry is suggested only if it has a `name`, for an `AskTopic` the words that follow "you could ask him about": `name = 'the boat'`, or `autoName = true` to have the name made from what the entry is about. `YesTopic` and `NoTopic` have theirs already. Once paid, the ferryman has something to say about his boat:

```hexicon
// A topic suggested by name, which leads to a question.
+++ AskTopic @tBoat
    "<q>She leaks a bit,</q> he says. <q>Can you swim?</q><.convnodet swimNode> "
    autoName = true
;
```

```hexicon
tBoat: Topic 'boat';
```

The entry is in his paid state, so it is not suggested before then:

```transcript
>talk to ferryman
“You again,” he says.

(You could ask him about the boat.)

>topics
You could ask him about the boat.
```

Only an entry that is active, and that would answer if the player took the suggestion, is listed. It is suggested until it has been used `timesToSuggest` times: once, or, for an event list, as many times as it has responses. `timesToSuggest = nil` has it suggested for good. Asked about once, the boat is not suggested again:

```transcript
>topics
You have nothing in mind to discuss with the ferryman just now.
```

`<.topics>` in what is printed lists the suggestions at the end of the turn.

### Questions he asks

When the ferryman asks whether the player can swim, the player's next words should be taken as the answer. The point in the conversation where he waits for it is a **conversation node**, a `ConvNode`, with the topic entries that make sense only there. A node is an object of its own, named, put in the character by `@ferryman`, as `location = ferryman` would; its entries follow it, with one `+`:

```hexicon
// A question the ferryman asks: what the player says next is the answer.
swimNode: ConvNode @ferryman
    nodeContinuationMsg = "<q>Well?</q> the ferryman says. <q>Can you swim?</q> "
;

+ YesTopic
    "<q>Yes,</q> you say.<.p><q>Good,</q> he says. <q>Then you can bail.</q> "
;

+ NoTopic
    "<q>No,</q> you say.<.p><q>Then sit in the middle,</q> he says, <q>and
    keep still.</q> "
;

+ DefaultAnyTopic
    "<q>Can you swim or not?</q> he says.<.convstay> "
;
```

`<.convnode swimNode>`, in what he says about the boat, puts the conversation at the node, `swimNode` being its name in the source. `<.convnodet swimNode>`, as above, does the same and lists the node's suggestions:

```transcript
>ask him about boat
“She leaks a bit,” he says. “Can you swim?”

(You could say yes or no.)
```

While the conversation is at the node, its entries come before any others, and they are used nowhere else. Here the node's `DefaultAnyTopic` answers even a question about the chapel, which he would otherwise answer. Its `<.convstay>` keeps the conversation at the node: without it, the node lasts only for the player's next words.

On a turn the player says nothing to him, the node's `nodeContinuationMsg`, if it has one, is what he does that turn: a reminder that he is waiting.

```transcript
>ask him about chapel
“Can you swim or not?” he says.

>wait
Time passes.

“Well?” the ferryman says. “Can you swim?”
```

An answer without `<.convstay>` ends the node, and its entries go with it: a second NO is met with the `DefaultAnyTopic` of the ferryman himself.

```transcript
>no
“No,” you say.

“Then sit in the middle,” he says, “and keep still.”

>no
He only grunts.
```

BYE, or walking away, ends the node too, with the conversation.
