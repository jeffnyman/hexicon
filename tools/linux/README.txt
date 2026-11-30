Hexicon for Linux

Hexicon plays games of interactive fiction made with it, in a window, with
their pictures and sounds, and builds them from their sources.

  bin/hexicon-player   the player: opens a game (a .hxg file)
  bin/hexicon          the compiler: builds, runs, and tests a game

On Debian, Ubuntu, and the distributions made from them, the .deb package
is the easier way: it installs these and what they need with apt. This
archive is for any other distribution.

What the player needs, from your distribution's packages:

  - WebKitGTK 4.1 and GTK 3, which show its window and the game's page.
  - GStreamer, with its "good", "bad", and libav plugins, which play the
    games' sounds, and its PulseAudio plugin, without which nothing is
    heard where sound goes through PulseAudio or PipeWire.

To install it for yourself alone, with the player in your desktop's menus
and opening .hxg files:

  cp -r bin share ~/.local/
  update-mime-database ~/.local/share/mime
  update-desktop-database ~/.local/share/applications

and make sure ~/.local/bin is on your PATH, for the compiler.

Hexicon is free software, under the GNU General Public License, version 3
or later (LICENSE), with an exception for its libraries, so that a game
built on them is its author's to license (LIBRARY-EXCEPTION).
