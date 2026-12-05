# Tests that need only Hexicon

What's here checks Hexicon with nothing else installed.

## Programs

`programs/` holds the compiler's test programs:

- `gen/`: small programs, each testing one case of the compiler.
- `hand/`: longer programs, and, as folders, programs built from several files.

Beside each program is an `.expect` file: a fingerprint of the image it builds, what building it says, and what it prints when it runs.

```
python tools/program-check.py            # check them all
python tools/program-check.py hello      # or some
python tools/program-check.py --accept   # record what Hexicon does now
```

The programs started as TADS 3 programs, written to compare Hexicon's compiler with the reference compiler, and were later converted to Hexicon. A program was kept only if the reference compiler, given the original, did what Hexicon did with it: both built an image or neither did, and both printed the same. Four programs were kept even though Hexicon deliberately differs from the reference in them: in what the VM says about itself, in how `hexicon` reports an image it cannot run, and in adding 1 to the largest integer, which the reference wraps to the smallest and Hexicon makes a `Decimal`, as it does every other sum too large for an integer (`hand/numbers`).

A program that never finishes is built but not run.

A difference means Hexicon now does something else. If that is intended, `--accept` records it, but look at what changed first: the new results are in `build/program-check`.

## Games

`tools/game-check.py` builds and plays whole games on Hexad, and compares their transcripts with those recorded before. The games are Airport and the exercises from adv3Lite's manual, rewritten in Hexicon.

The games are not mine, so they are kept outside this repository, by default in `../hexicon-playground/game-tests`. Without them, the check says so and passes.

A game with scenarios also has them played by `hexicon test`, and they must all pass (see the guide's [Testing a Story](../docs/guide/testing.md)).

The guide's own example games are played by `tools/doc-check.py`.
