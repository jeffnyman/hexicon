Hexicon for the web

This is Hexicon's player as a web page: it plays a game made with Hexicon
(a .hxg file) in a browser, with its pictures, sounds, and styled text,
and nothing to install. Put it on a website, with your game beside it,
and anyone can play your game there.

  index.html   the page
  main.js      what runs it
  style.css    how it looks
  pkg/         the game's machine, built for the browser (WebAssembly)


Your game

Put your game in this folder, beside index.html, then name it in
index.html, in this line near the top:

  <meta name="hexicon-game" content="" />

  becomes

  <meta name="hexicon-game" content="my-game.hxg" />

The page then plays your game as soon as it opens. With no game named,
it asks for one to be chosen, or dropped on the page.

An address can also name a game, whatever the page names, such as:

  index.html?game=my-game.hxg

The page has to come from a web server. Opened straight from a file on
your computer, the browser won't let it load the game's machine. To try it
first on your own computer, any small server will do, such as Python's,
run in this folder:

  python3 -m http.server

and then open http://localhost:8000 in a browser.


Putting it on the web

The folder goes up as it is, with your game in it, to any web server:

  - itch.io: put the folder's files (not the folder itself) in a .zip, and
    upload it as a game of the kind "HTML". Mark the file "This file will
    be played in the browser".
  - GitHub Pages, Netlify, or your own site: copy the folder's files to
    where the page is to be.

The server should send the .wasm file as application/wasm, as nearly all
of them do.


Saved games

In a browser, saved games are not files. The page keeps them in the
browser's own storage for that site, one set for each game, by its IFID,
the identifier every game has. So two games on one site keep theirs
apart, even with the same file name, and players keep their saved games
from one version of your game to the next, even if its file is renamed.
Clearing the site's data deletes them, so the page's "Saved games" button
lists them, for players to download the ones to keep, and to load them
again, in that browser or another, to play on.


Hexicon is free software, under the GNU General Public License, version 3
or later (LICENSE), with an exception for its libraries, so that a game
built on them is its author's to license (LIBRARY-EXCEPTION). Its source
is at https://github.com/jeffnyman/hexicon.
