# Pictures

The pictures in Hexicon's README, made by `tools/web-check.js` from the guide's games, so that they can be made again when the player or the page changes. Build `hexicon`, the player (`tools/build-app.sh`), and the web page first, and build each game in its folder with `hexicon build`.

`player-lighthouse.png`: *The Lighthouse* ([examples/lighthouse](../guide/examples/lighthouse)) in the player, on Windows, after `x box`, `open box`, `take key`, `unlock door with key`, `open door`, and `north`, one to a line in `light.txt`. The player's window follows the screen's scaling; this one is at twice it.

```
node tools/web-check.js --player target/release/hexicon-player.exe docs/guide/examples/lighthouse/lighthouse.hxg light.txt
```

with `HEXICON_CHECK_PICTURE=docs/images/player-lighthouse.png`.

`web-locked-house.png`: *The Locked House* played by choosing alone ([examples/house-only](../guide/examples/house-only)), in the web page in Chrome, after choosing `Talk to the keeper`, the one line of `house.txt`. With `node tools/web-serve.js` running:

```
node tools/web-check.js <chrome.exe> "http://127.0.0.1:8765/web/index.html?game=/docs/guide/examples/house-only/house-only.hxg" house.txt
```

with `HEXICON_CHECK_SCALE=2`, `HEXICON_CHECK_SIZE=900x1080`, and `HEXICON_CHECK_PICTURE=docs/images/web-locked-house.png`.

`web-gallery.png`: *The Gallery* ([examples/gallery](../guide/examples/gallery)), the guide's example of pictures, sounds, and a game's look, in the web page in Chrome, after `x painting`, `read plaque`, and `x bell`, one to a line in `gallery.txt`, as `web-locked-house.png` is made, with the game's address in place of the Locked House's (`?game=/docs/guide/examples/gallery/gallery.hxg`).

The first two are in the page's dark colors, which it takes from a system set to dark, as this one was; on one set to light, they come out light. The Gallery's are its own, from its style sheet, either way.

`hexicon-logo.png` and `hexicon-emblem.png`: Hexicon's logo, at the top of the README, and its emblem, beside what Hexicon owes to TADS 3, each at twice the width the README shows it. `hexicon-logo-dark.png` is the logo for a dark theme, which the README shows there instead: its lettering is in the cream of its hexagon (252, 240, 214) in place of navy, and nothing else changes.
