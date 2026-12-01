// The reference `hexicon doc` writes, shown in a VS Code panel.
//
// Its pages are shown as they are, one at a time: the extension follows
// their links, so that Back and Forward know where the reader has been,
// and a link to a line of a source opens the source. This runs before a
// page's own scripts, and:
//
//   - gives the page its address's query, as a browser would (the
//     search reads the words to find from ?q=);
//   - goes to the place on the page asked for (a member, or a line);
//   - hands each link followed, and each search asked for, to the
//     extension, and the mouse's back and forward buttons and Alt+Left
//     and Alt+Right.
(function () {
  "use strict";

  const vscode = acquireVsCodeApi();
  const config = document.currentScript.dataset;

  if (config.query) {
    try {
      const url = new URL(location.href);
      url.search = `?${config.query}`;
      history.replaceState(null, "", url.href);
    } catch {
      // The search starts empty.
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (config.fragment) {
      const target = document.getElementById(config.fragment);
      if (target) {
        target.scrollIntoView({ block: "center" });
        target.classList.add("reference-target");
      }
    }
  });

  document.addEventListener(
    "click",
    (event) => {
      const link = event.target.closest?.("a[href]");
      if (!link) {
        return;
      }
      event.preventDefault();
      vscode.postMessage({ type: "link", href: link.getAttribute("href") });
    },
    true,
  );

  document.addEventListener(
    "submit",
    (event) => {
      const form = event.target;
      const input = form.querySelector("input[name=q]");
      if (!input) {
        return;
      }
      event.preventDefault();
      const action = form.getAttribute("action") || "search.html";
      vscode.postMessage({
        type: "link",
        href: `${action}?q=${encodeURIComponent(input.value)}`,
      });
    },
    true,
  );

  document.addEventListener("mouseup", (event) => {
    if (event.button === 3) {
      vscode.postMessage({ type: "back" });
    } else if (event.button === 4) {
      vscode.postMessage({ type: "forward" });
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.altKey && event.key === "ArrowLeft") {
      vscode.postMessage({ type: "back" });
    } else if (event.altKey && event.key === "ArrowRight") {
      vscode.postMessage({ type: "forward" });
    }
  });
})();
