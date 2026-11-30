// VS Code as the host of Hexicon's page, which plays a game in a tab.
//
// The page (web/main.js, unchanged) knows two hosts: a browser, and
// Hexicon's player, which gives it window.ipc to send messages to and
// calls window.hexiconPlayer with answers. This is the player's half, in
// a webview: the messages go to the extension, which keeps the game's
// files where the player keeps them, so each can restore the other's
// saved games. It runs before the page, and also:
//
//   - names the game to play in the page's address (?game=...), as the
//     player does, so the page loads it as it loads any;
//   - keeps the page's settings with the extension, since a webview
//     forgets them when its tab is closed;
//   - tells the extension each command played and when the game waits,
//     for recording a session and replaying commands; and enters the
//     commands it is given.
(function () {
  "use strict";

  const vscode = acquireVsCodeApi();
  const config = document.currentScript.dataset;

  // ---- the game, named in the address ----
  try {
    const url = new URL(location.href);
    url.search = `?game=${encodeURIComponent(config.game)}`;
    history.replaceState(null, "", url.href);
  } catch (error) {
    vscode.postMessage({ type: "failed", message: `The game could not be named: ${error.message}` });
  }

  // ---- the settings, kept by the extension ----
  const SETTINGS = "hexicon:settings";
  try {
    if (config.settings) {
      localStorage.setItem(SETTINGS, config.settings);
    }
  } catch {
    // A webview that keeps nothing still plays.
  }
  const setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    setItem.call(this, key, value);
    if (this === window.localStorage && key === SETTINGS) {
      vscode.postMessage({ type: "settings", value: String(value) });
    }
  };

  // ---- the player's messages ----
  window.ipc = {
    postMessage(text) {
      vscode.postMessage({ type: "ipc", text: String(text) });
    },
  };

  // ---- turns: what is played, and when the game waits ----
  const pending = [];
  let transcriptSeen = 0;
  let waitingBefore = false;
  let scheduled = false;

  const element = (id) => document.getElementById(id);

  // The newest choices of a game of choices only, while they wait.
  function waitingChoices() {
    const lists = document.querySelectorAll("#screen .choices.only:not([data-used])");
    return lists.length > 0 ? lists[lists.length - 1] : null;
  }

  function waiting() {
    const entry = element("entry");
    return (entry !== null && !entry.hidden && entry.isConnected) || waitingChoices() !== null;
  }

  // Enter a command as the player would: on the command line, or, while
  // a game of choices only waits, by the choice of that number or words.
  function enter(line) {
    const choices = waitingChoices();
    if (choices !== null) {
      const links = [...choices.querySelectorAll(":scope > a")];
      const link = /^[1-9]$/.test(line)
        ? links[Number(line) - 1]
        : links.find((a) => a.textContent.trim().toLowerCase() === line.trim().toLowerCase());
      if (link) {
        link.click();
      }
      return;
    }
    const entry = element("entry");
    element("command").value = line;
    entry.requestSubmit();
  }

  function check() {
    scheduled = false;
    const transcript = element("transcript");
    if (!transcript) {
      return;
    }
    const now = waiting();
    if (now && !waitingBefore) {
      const text = transcript.innerText;
      const shown = text.slice(transcriptSeen);
      transcriptSeen = text.length;
      vscode.postMessage({ type: "waiting", text: shown });
      if (pending.length > 0) {
        setTimeout(() => enter(pending.shift()), 0);
      }
    }
    waitingBefore = now;
  }

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) {
          continue;
        }
        const typed = node.matches(".typed") ? [node] : node.querySelectorAll(".typed");
        for (const each of typed) {
          vscode.postMessage({ type: "played", command: each.textContent.replace(/\n$/, "") });
        }
      }
    }
    if (!scheduled) {
      scheduled = true;
      setTimeout(check, 0);
    }
  });

  window.addEventListener("message", (event) => {
    const message = event.data;
    switch (message?.type) {
      case "fileChosen":
        window.hexiconPlayer?.fileChosen(message.name ?? null, message.contents);
        break;
      case "failed":
        window.hexiconPlayer?.failed(message.name ?? "", message.message);
        break;
      case "enter":
        if (waiting() && pending.length === 0) {
          waitingBefore = false;
          enter(message.line);
        } else {
          pending.push(message.line);
        }
        break;
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["hidden", "data-used"],
    });
  });
})();
