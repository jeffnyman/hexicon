# The Hexicon Tutorial

One game, *Calder Ridge*, written a chapter at a time, from an empty folder to a finished game. Your friend Sam is sure that something came down over the Calder Ridge Annex a week ago, and tonight, with Sam on the phone, you are going in to find out what. The [guide](../guide/README.md) is where to look things up. This tutorial is where to see them used together, in a game that grows from one chapter to the next.

1. [The Call](01-the-call.md): starting a game, the story, the first room, and building and playing it.
2. [The Perimeter](02-the-perimeter.md): rooms and exits, a passage, the map, and writing the game's text.
3. [What You See](03-what-you-see.md): things, their words, what can be taken, scenery, one thing in several rooms, and the first test.
4. [Searching](04-searching.md): a thing with a top and a drawer, what starts where, things hidden under others, a locker, and a scenario that goes on from another.
5. [Getting In](05-getting-in.md): a door's two sides, a lock that is a rule, keys and a keyring, several doors in one room, things that won't open, and a scenario that starts where it is put.
6. [Machinery](06-machinery.md): a thing's own handler for an action, a door that won't open, a state of the game's own, a socket that takes one thing, a cover over something hidden, and a thing with parts that the player can get into.
7. [Lights Out](07-lights-out.md): a stand-in replaced by the real thing, dark rooms and what can be done in them, ways that can be found without a light, and a flashlight the player carries.
8. [The Guard](08-the-guard.md): a second source file, the time of night, a character who walks a round on a daemon, an ending of the game's own, a place to hide, and scenarios that wait for what happens.
9. [The Phone](09-the-phone.md): a thing with states, worked out each minute; a character in the phone, who can be talked to only while the call is up; topic entries and topics; remarks kept in a table; and scenarios that set up what they need.
10. [What You Learn](10-what-you-learn.md): evidence laid out so that the story turns, facts and revealing them, things placed from another file, a hidden surprise, a weak word, telling a character what was found, and a scenario for each layer.
11. [The Terminal](11-the-terminal.md): a new command and its grammar, a class of the game's own, a password that is a fact, consulting, a lock opened by what the player knows, and the deepest layer.
12. [Connecting the Dots](12-connecting-the-dots.md): an agenda item that starts a conversation, conversation nodes, YES and NO, SAY, endings of the game's own, and an answer graded, and told, by the facts the player found.
13. [Points and Help](13-points-and-help.md): achievements, one that scores many times, the best score worked out, scoring a fact the moment it is revealed, and hints: goals that open when their problem is met and close when it is solved.
14. [Finishing](14-finishing.md): a look of its own, a class for paper, ABOUT and CREDITS, the walkthrough for the author and for players, and the whole game checked.

[The plan](../tutorial-plan.md) records how the game was designed, and what writing it found.

## For the tutorial's writers

The game as it stands at the end of each chapter is in [steps](steps), one folder for each, named by the chapter's number. `python tools/doc-check.py` builds and plays each one, as it does the guide's examples, from its `walk.txt`, against the transcript in its `walk.out`, and plays its scenarios. A chapter's code blocks and transcripts have to be part of its own chapter's game, word for word: those in `03-what-you-see.md`, of `steps/03`.
