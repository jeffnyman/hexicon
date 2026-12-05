# The Language

Hexicon's language: what a program is made of. Its example, [examples/language](examples/language), is a program that tries each part of the language and prints what comes of it; each piece of code here is part of it, and each piece of output part of what it prints. It is built on the system library alone, without Hexad, to keep to the language itself.

## Programs and files

A program is a set of source files (`.hxn`) named in its manifest, `hexicon.toml`:

```toml
[game]
name = "A Tour of the Language"
libraries = ["system"]
sources = ["start"]
image = "language.hxg"
```

`name` is the project's name, which `hexicon doc` gives its pages as their title; the title a player sees is the story's `name`, in a game's source. `libraries` are what the program is built on: `system` always, and for a game `hexad` too. `sources` are its own files, named without `.hxn`, in the order they are read. `image` is the file `hexicon build` writes. The rest of what a manifest can say is in [The hexicon program](program.md#the-manifest).

A file starts by bringing in what it uses. A game says `import hexad;`, which brings in Hexad and, through it, everything else. A program without Hexad includes the system's header:

```hexicon
#include <hexicon.hxh>
```

A header is a `.hxh` file, as the system's and Hexad's are, and a program's own headers are named the same way.

A program on the system library alone starts at its `main()` function. (A game on Hexad has no `main()`: Hexad starts it, from `story`.)

```hexicon
main(args)
{
    values();
    strings();
```

`//` starts a comment that runs to the end of the line, and `/*` one that runs to `*/`.

## Values

| Kind | Written | |
|---|---|---|
| integer | `42`, `-7`, `0x1F` | whole numbers, 32 bits |
| number | `3.14159`, `1e6` | with a decimal point or an exponent: decimals, kept exactly to many digits, of the class `Decimal` (its methods are in the system's `decimal.hxh`) |
| string | `'text'` | text, kept as a value |
| true and false | `true`, `nil` | `nil` is false, and also "nothing": the value of what has none |
| list | `[1, 'two', nil]` | values in order |
| object | `rex`, `new Animal()` | see [Objects](#objects-and-classes) |
| property reference | `&sound` | a property itself, rather than its value |
| function | `{x: x * 2}` | see [Functions](#functions) |

```hexicon
    local n = 42;               // an integer
    local big = 3.14159;        // a number with a decimal point
    local s = 'text';           // a string
    local yes = true, no = nil; // true and false; nil is also "nothing"
```

`local` makes a variable, which lasts until the end of the block it is in.

### Operators

| | |
|---|---|
| arithmetic | `+ - * / %` |
| comparison | `== != < <= > >=` |
| logic | `&& || !` |
| bits | `& | ^ ~ << >> >>>` |
| choice | `a ? b : c`; `a ?? b`, which is `a` unless `a` is `nil`, and then `b` |
| membership | `x is in (a, b, c)`, `x not in (a, b, c)` |
| assignment | `= += -= *= /= %=` and the rest; `++` and `--` |

`+` also joins strings, and adds to lists. Division of integers gives an integer; a number with a decimal point gives one too:

```hexicon
    "<<7 / 2>> <<7 % 2>> <<7.0 / 2>>\n";
```

```transcript
3 1 3.5
```

An integer is 32 bits, from -2147483648 to 2147483647. Arithmetic that goes past that gives a number instead. Adding 1 is the exception: `most + 1`, and `++` on a property or an element of a list, wrap around from the largest integer to the smallest.

```hexicon
    local most = 2147483647;
    "<<most + 2>> <<most * 2>> <<most + 1>>\n";
```

```transcript
2147483649 4294967294 -2147483648
```

A whole number written in the source that is too big for an integer is a number too, and the build warns of it.

`>>` ends code shown in a string (see [Strings](#strings)), so a shift there goes in parentheses: `"<<-16 >> 2>>"` shows `-16 2>>`.

```hexicon
    "<<(-16 >> 2)>> <<(-16 >>> 28)>> <<(1 << 4)>>\n";
```

```transcript
-4 15 16
```

## Strings

A string in single quotes is a value. A string in double quotes is *shown*: written as a statement on its own, it displays its text.

```hexicon
    local name = 'Ada';
    // Single quotes make a string; double quotes show one.
    local greeting = 'Hello, ' + name + '!';
    "<<greeting>>\n";
    // Code between << and >> in a shown string is worked out and shown.
    "<<name>> has <<name.length()>> letters.\n";
```

```transcript
Hello, Ada!
Ada has 3 letters.
```

What is shown between `<<` and `>>` should be a string or a number. `nil` shows nothing, and a list shows its elements, separated by commas. Anything else is made text with `toString()` first, and `toString(nil)` is `'nil'`:

```hexicon
    "[<<nil>>] [<<toString(nil)>>] [<<toString(true)>>]\n";
```

```transcript
[] [nil] [true]
```

`true` itself is not text. In a program on the system library alone, `"<<true>>"` stops it with "Runtime error: invalid type for built-in function argument"; in a game on Hexad it shows nothing. An object shows as `object#` and a number, which says nothing of it: show its `name`, or another of its properties, instead.

In a string, `\n` starts a new line, `\b` leaves a blank one, `\t` is a tab, and `\'`, `\"`, and `\\` are the characters themselves. In a game, what is shown can also have tags in angle brackets, as HTML does: `<q>` and `</q>`, for instance, are quotation marks.

### Choices in a string

`<<if>>` shows what follows only if its condition holds, with `<<else>>` for otherwise and `<<end>>` to close it:

```hexicon
    "<<if name == 'Ada'>>It is Ada.<<else>>It is not.<<end>>\n";
```

`<<one of>>` gives alternatives, separated by `<<or>>`, one of which is shown each time; how it is chosen is the phrase it ends with:

```hexicon
    for (local i in 1..3)
        "<<one of>>first<<or>>second<<or>>third<<cycling>> ";
```

```transcript
first second third
```

| Ending | Chooses |
|---|---|
| `<<cycling>>` | each in turn, and then from the first again |
| `<<stopping>>` | each in turn, and then the last for ever |
| `<<at random>>` | at random, never the same twice running |
| `<<purely at random>>` | at random, repeats and all |
| `<<shuffled>>` | each once, in a random order, and then again in another |
| `<<half shuffled>>` | as shuffled, but shuffled again after only half of them |
| `<<sticky random>>` | one at random, the first time, and that one ever after |
| `<<as decreasingly likely outcomes>>` | at random, the first most often |
| `<<then at random>>`, `<<then purely at random>>`, `<<then shuffled>>`, `<<then half shuffled>>` | each in turn once, and after that as the rest of the phrase says |

### What strings can do

A string has methods of its own:

```hexicon
    "<<name.toUpper()>> <<name.substr(2)>> <<name.find('d')>>\n";
    "<<'a,b,c'.split(',').length()>> <<toString(12) + '!'>> <<toInteger('7') + 1>>\n";
    // Patterns: a match, a search, and a replacement.
    local code = 'tap 6 times';
    "<<regexMatch(R'tap', code)>> <<regexSearch(R'<digit>+', code)[3]>> \
    <<regexReplace(R'<digit>+', code, 'six', ReplaceAll)>>\n";
```

```transcript
ADA da 2
3 12! 8
3 6 tap six times
```

Positions in a string, like those in a list, count from 1.

A string written `R'...'` is a **pattern**, a regular expression, in which `<digit>`, `<alpha>`, `<space>`, and the like stand for a kind of character, `+` for one or more, and `*` for any number. `regexMatch(pattern, str)` says how much of the start of the string matches, or `nil`; `regexSearch(pattern, str)` finds the first match anywhere, as a list of where it starts, how long it is, and what it is; and `regexReplace(pattern, str, with, ReplaceAll)` replaces every match (`ReplaceOnce`, only the first). The methods of strings, and the system's other functions, are in its headers (`general.hxh` among them), and Hexad adds some of its own for games, such as `spellNumber(5)`, which is `'five'`.

## Lists

```hexicon
    local lst = [3, 1, 2];
    "<<lst.length()>> <<lst[1]>> <<lst.sort()>>\n";
    lst += 4;                                   // a new list, with 4 added
    "<<lst>> <<lst.indexOf(2)>> <<lst.subset({x: x > 1})>>\n";
    "<<lst.mapAll({x: x * 2})>> <<lst.sublist(2)>> <<lst.sublist(2, 2)>>\n";
```

```transcript
3 3 1,2,3
3,1,2,4 3 3,2,4
6,2,4,8 1,2,4 1,2
```

A list never changes. `sort()` gives a new list, sorted, and leaves `lst` as it was; `+=` makes a new list and puts it in the variable. `subset()` keeps the elements a function says yes to, and `mapAll()` gives a list of what a function makes of each. `sublist(2)` is the list from its second element on, and `sublist(2, 2)` the two elements from the second.

## Tables

A `Map` keeps values by keys:

```hexicon
    local ages = new Map();
    ages['Ada'] = 36;
    ages['Alan'] = 41;
    "<<ages['Ada']>> <<toString(ages.isKeyPresent('Alan'))>> <<toString(ages['Grace'])>>\n";
```

```transcript
36 true nil
```

A key with no value gives `nil`.

## Statements

```hexicon
    local total = 0;
    for (local i = 1; i <= 4; i++)
        total += i;
    "for: <<total>>\n";

    local n = 0;
    while (n < 3)
        n++;
    "while: <<n>>\n";

    foreach (local word in ['one', 'two'])
        "foreach: <<word>>\n";
```

`for (local i in 1..10)` counts through a range, and `foreach` goes through a list (or any collection). `do ... while (cond);` tests at the end. `break` leaves a loop and `continue` goes on to its next round:

```hexicon
    for (local i in 1..10)
    {
        if (i % 2 == 0)
            continue;
        if (i > 5)
            break;
        "<<i>> ";
    }
```

```transcript
1 3 5
```

`switch` chooses by value; each `case` runs on into the next unless it ends with `break`:

```hexicon
    switch (n)
    {
    case 1:
        "switch: one\n";
        break;
    case 3:
        "switch: three\n";
        break;
    default:
        "switch: something else\n";
    }
```

Braces group statements into one, and every statement but a block ends with `;`.

## Functions

A function is defined at the top of a file, with its parameters, and `return` gives its value:

```hexicon
// A parameter with ? may be left out; then it is nil.
greet(name, title?)
{
    return 'Hello, ' + (title ?? '') + name;
}

// A parameter with = has a value when it is left out.
repeat(text, times = 2)
{
```

```hexicon
// [rest] collects any more arguments, as a list.
sum([rest])
{
```

```transcript
Hello, Ada; Hello, Lady Lovelace
abab ababab 10
```

A function can also be a value, written where it is used: `{x: x * 2}` for one that works out a value from its parameters, or `function(a, b) { ... }` for one with statements:

```hexicon
    // A function as a value, written in place.
    local double = {x: x * 2};
    local add = function(a, b) { return a + b; };
    "<<double(5)>> <<add(2, 3)>>\n";
```

Either can use the local variables of the code it is written in.

## Objects and classes

A **class** describes a kind of object; an object is defined as one of a class, with what makes it different:

```hexicon
class Animal: object
    name = 'an animal'
    sound = 'nothing'

    // A method: a property whose value is code.
    speak() { return name + ' says ' + sound + '.'; }
;

class Dog: Animal
    sound = 'woof'
;

// An object of a class, with its own value for a property.
rex: Dog
    name = 'Rex'
;
```

An object has everything its class has, and its class everything *its* class has, up to `object`: `rex` has Dog's `sound`, and Animal's `speak()`. In a method, `name` is the object's own `name` (its `self.name`), so `speak()` speaks for whichever object it is called on. A class can have several classes it builds on, listed with commas, the first coming first.

```transcript
Rex says woof.
Fido says woof. And wags.
```

### Building on a method

A method of an object or a class can add to the one it replaces, by calling it with `inherited`:

```hexicon
// A method can add to the one its class has, with inherited.
fido: Dog
    name = 'Fido'
    speak() { return inherited() + ' And wags.'; }
;
```

### Templates

A **template** says what values written without names stand for, for a class. It is how `Room 'Rocky Shore' "..."` sets a room's title and description:

```hexicon
// A template says what values without names stand for, for a class.
class Bird: Animal;
Bird template 'name' 'sound';

tweety: Bird 'Tweety' 'tweet';
```

```transcript
Tweety says tweet.
```

### Changing what is defined elsewhere

`modify` adds to an object or a class defined elsewhere, or changes it, as if it had been written that way. A game changes Hexad's classes so:

```hexicon
// modify changes an object, or a class, defined elsewhere.
modify Dog
    legs = 4
;
```

### Two ways to write an object

An object, or a class, can be written in either of two ways. The one this guide uses ends it with a semicolon:

```hexicon
// An object of a class, with its own value for a property.
rex: Dog
    name = 'Rex'
;
```

The other puts its properties in braces, and needs no semicolon:

```hexicon
// The same, in braces: an object, or a class, can be written either way.
class Cat: Animal { sound = 'miaow' }

felix: Cat { name = 'Felix' }

// Values without names come before the braces.
polly: Bird 'Polly' 'squawk' { legs = 2 }
```

They mean the same: `felix` is a `Cat` as `rex` is a `Dog`. Values a template gives meaning to (`'Polly' 'squawk'`) come after the class, before the braces, as they come before the properties without them. Either way suits any object. A file reads more easily with one way throughout, and the guide and the tutorial use the semicolon. The braces come into their own for an object inside another, below.

```transcript
Felix says miaow. Polly says squawk. 2
```

### Where an object is

Most objects in a game are somewhere: a room in a house, a thing in a room, a key in a box. Where an object starts is its `location`, which can be written out:

```hexicon
// The same, with the location written out.
shed: Place 'the shed';
spade: Place 'the spade'
    location = shed
;
```

Or a `+` before the object's name puts it in the object defined before it, `++` in the one before that with a single `+`, and so on:

```hexicon
house: Place 'the house';
+ kitchen: Place 'the kitchen';
++ larder: Place 'the larder';
```

The kitchen is in the house, and the larder in the kitchen. The `+`s show the shape of a place as it is read: a room, then what is in it, then what is in that. `location` written out suits an object that is far in the source from where it is, or that is defined in another file, as most of the tutorial's evidence is.

Each `+` refers to the last object written with one fewer. So a single `+` goes in the last object written with none, whatever that object says of its own location:

```hexicon
// A single + goes in the last object written without one, whatever that
// object says of its own location: the rake is in the spade.
+ rake: Place 'the rake';
```

```transcript
the kitchen is in the house; the larder is in the kitchen
the spade is in the shed; the rake is in the spade
```

The rake was meant for the shed, and is in the spade, the last object without a `+`. Among a room's things, an object written without a `+` takes the room's place for every `+` after it. That is why the tutorial defines a hidden thing, which has no location, at the end of its file, after the objects with a `+`.

`+` is the language's, not Hexad's. What it sets is declared once, for the whole program:

```hexicon
// + before an object puts it in the object defined before it with one
// fewer +. The property it sets is declared once, for the whole program;
// Hexad's header declares it for every game.
+ property location;
```

A game on Hexad has it already. A program without Hexad, like this page's, declares it before its first `+`, or the build says "too many '+' signs in object definition - location not defined".

### An object as a property's value

An object can be written as the value of a property of another, in braces:

```hexicon
// An object as a property's value, written in braces, in the object it
// belongs to.
garden: Place 'the garden'
    gate: Place { name = 'the gate' }
;
```

`garden.gate` is an object of its own, with no name in the program but that property, and its `lexicalParent` is the object it is written in:

```transcript
the gate, written in the garden; the gate is in nothing
```

Written so, it is in no location of its own unless its class says it is. Hexad's `Passage` does, with `location = lexicalParent`, and so does a desk's `remapOn: SubComponent { }`. That is the way to write a part that belongs to one object only, such as a desk's drawer or a room's exit.

### Objects made while the program runs

`new` makes an object of a class while the program runs. The class's `construct()` method, if it has one, is given what `new` is given:

```hexicon
    // An object made while the program runs.
    local cat = new Animal();
    cat.name = 'Tom';
    cat.sound = 'miaow';
    "<<cat.speak()>>\n";
```

### Properties as values

`&sound` is the property `sound` itself. `rex.(prop)` reads whichever property `prop` points to, and `hasProp()` asks whether an object has one:

```hexicon
    // A property named by a pointer to it, &prop, and read with .(...).
    local prop = &sound;
    "<<rex.(prop)>>\n";
```

Hexicon warns of a property given a value that nothing reads, when another of nearly the same name is read: a misspelling (see [Getting Started](getting-started.md#when-something-goes-wrong)).

### An object and a property of one name

A name is one thing's in the whole program, Hexad's names included: a function, a class, and an enum can't share one. An object and a property can. A game can have a `match`, a `location`, or a `name` among its objects, though Hexad has properties called those, and lists have a `length()`:

- **On its own, the name is the object**: `match.isLit`, `[match, candle]`, `location = match`.
- **After a dot, after `&`, and where an object gives it a value, it is the property**: `rex.name`, `&name`, `name = 'Rex'`.
- **In a method, `self.name` is the object's own property.** `name` alone is the object there too, so a game that has an object called `name` writes `self.name` for the property. Giving the object a value (`match = true`) is an error that says so.
- **In a library's code it is the property**, as it was before the game had the object, since a library is written without a game's objects in mind. Hexad's methods that read `location` read their own `location`, whatever the game has called its objects.

## Exceptions

`throw` stops what is running and goes to the nearest `catch` for that kind of exception. `finally` runs however the `try` ends:

```hexicon
// An exception of the program's own, made with new: its construct()
// method is given what new is.
class TooHeavy: Exception
    construct(weight) { self.weight = weight; }
    weight = 0
;
```

```hexicon
    try
    {
        "<<lift(50)>>\n";
        "<<lift(500)>>\n";
        "not reached\n";
    }
    catch (TooHeavy e)
    {
        "caught: <<e.weight>> is too heavy\n";
    }
    finally
    {
        "finally, always\n";
    }
```

```transcript
lifted 50
caught: 500 is too heavy
finally, always
```

## The preprocessor

Before a file is compiled, lines that start with `#` are worked out. `#define` makes a **macro**, a name that stands for text, which may take arguments. `#ifdef` keeps what follows only if a macro is defined, up to `#endif`. `#include` brings in a file's text.

```hexicon
#define GREETING 'hello'
#define TWICE(x) ((x) * 2)
```

```hexicon
#ifdef __HEXICON
    "This is Hexicon.\n";
#endif
```

`__HEXICON` is defined in every Hexicon source. A manifest's `[defines]` defines macros for the whole program: a game's `LANGUAGE = "english"` is one.

## Hexicon's own forms

The pages on Hexad describe the forms that are Hexicon's own:

- `import hexad;`, which brings a library into a file: [Getting Started](getting-started.md);
- `action Toll(dobj): TAction;`, which declares an action, and `dobj Toll { ... }` and `dobj Toll as Pull`, which handle one, and `verb Toll 'toll' singleDobj: ...;`, the words for it: [Actions and Their Handlers](actions.md);
- `+ scenery 'dust; thick': "..." ... ;`, a decoration for each line: [Things and Rooms](things-and-rooms.md#scenery).

The built-in functions (`print()`, `rand()`, `toString()`, and the rest) are declared in the system library's headers: `general.hxh`, `vm.hxh`, and `io.hxh`, which `hexicon.hxh` brings in.
