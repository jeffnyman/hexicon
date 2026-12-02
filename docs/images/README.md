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

Both are in the page's dark colors, which it takes from a system set to dark, as this one was; on one set to light, they come out light.
