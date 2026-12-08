// The pages' few behaviors: the contents, opened and closed; the heading
// being read, marked in them; a button to copy each block of code; one
// back to the top; and "/" to search. Every page reads in full without
// this.

(() => {
  const root = document.documentElement;
  const toc = document.getElementById("toc");
  const togglers = [...document.querySelectorAll("[aria-controls='toc']")];
  const backdrop = document.querySelector(".backdrop");
  const main = document.getElementById("content");
  const wide = window.matchMedia("(min-width: 64rem)");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const remember = (value) => {
    try {
      localStorage.setItem("hexicon-docs-contents", value);
    } catch {
      // Without storage, the choice lasts for this page only.
    }
  };

  // The contents. On a wide window they are a column, which can be
  // closed to a tab at the left, and stay as they were left; on a narrow
  // one, a panel over the page, which closes when a link in it is
  // followed, on Escape, or on a click beside it.
  let opener = null;
  const isOpen = () =>
    wide.matches ? !root.classList.contains("toc-collapsed") : root.classList.contains("toc-open");

  function show() {
    const open = isOpen();
    for (const button of togglers) {
      button.setAttribute("aria-expanded", String(open));
    }
    const covering = open && !wide.matches;
    if (backdrop) {
      backdrop.hidden = !covering;
    }
    // While the panel covers the page, the page behind it is out of reach.
    for (const element of [main, document.querySelector(".site-footer")]) {
      if (element) {
        element.inert = covering;
      }
    }
    document.body.style.overflow = covering ? "hidden" : "";
  }

  function setOpen(open, { focus = false } = {}) {
    if (wide.matches) {
      root.classList.toggle("toc-collapsed", !open);
      remember(open ? "open" : "closed");
    } else {
      root.classList.toggle("toc-open", open);
    }
    show();
    if (open && focus && toc) {
      const target = toc.querySelector("[aria-current='location']") ??
        toc.querySelector("[aria-current='page']") ?? toc.querySelector("a");
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "nearest" });
    } else if (!open && opener && toc?.contains(document.activeElement)) {
      opener.focus();
    }
  }

  if (toc) {
    for (const button of togglers) {
      button.addEventListener("click", () => {
        opener = button.classList.contains("toc-tab") ? togglers[0] : button;
        const open = !isOpen();
        // On a wide window, the column opens where the tab was; on a
        // narrow one, the panel takes the focus.
        setOpen(open, { focus: open && !wide.matches });
      });
    }
    backdrop?.addEventListener("click", () => setOpen(false));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !wide.matches && isOpen()) {
        setOpen(false);
        opener?.focus();
      }
    });
    toc.addEventListener("click", (event) => {
      if (event.target.closest("a") && !wide.matches) {
        setOpen(false);
      }
    });
    wide.addEventListener("change", () => {
      root.classList.remove("toc-open");
      show();
    });
    show();
  }

  // The heading being read, marked in the contents: the last one above
  // the top of the window, under the header.
  const headingLinks = toc ? [...toc.querySelectorAll(".toc-headings a")] : [];
  const headings = headingLinks
    .map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))))
    .filter(Boolean);
  let marked = null;
  function mark() {
    const top = parseFloat(getComputedStyle(root).scrollPaddingTop) || 80;
    let current = null;
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top - top <= 8) {
        current = heading;
      } else {
        break;
      }
    }
    // At the very end of the page, the last heading is the one being read.
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 2 && headings.length) {
      current = headings[headings.length - 1];
    }
    const link = current ? headingLinks[headings.indexOf(current)] : null;
    if (link === marked) {
      return;
    }
    marked?.removeAttribute("aria-current");
    link?.setAttribute("aria-current", "location");
    marked = link;
    // Keep it in sight in the column, without moving the page.
    if (link && wide.matches && toc) {
      const box = toc.getBoundingClientRect();
      const at = link.getBoundingClientRect();
      if (at.top < box.top || at.bottom > box.bottom) {
        toc.scrollTop += at.top - box.top - box.height / 3;
      }
    }
  }

  // Back to the top, once the page has scrolled a window's height.
  const up = document.querySelector(".to-top");
  function place() {
    up?.setAttribute("data-shown", String(window.scrollY > window.innerHeight * 0.75));
  }
  up?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
    // The focus goes back to the start of the content, for the keyboard.
    main?.focus({ preventScroll: true });
  });

  let queued = false;
  window.addEventListener(
    "scroll",
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          mark();
          place();
        });
      }
    },
    { passive: true },
  );
  mark();
  place();

  // "/" goes to the search, from anywhere but a place to type.
  document.addEventListener("keydown", (event) => {
    const typing = event.target.closest?.("input, textarea, select, [contenteditable]");
    if (event.key !== "/" || typing || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const box = document.getElementById("q");
    const link = document.querySelector(".search-link");
    if (box) {
      event.preventDefault();
      box.focus();
      box.select();
    } else if (link) {
      event.preventDefault();
      location.href = link.href;
    }
  });

  // A button to copy each block of code.
  if (navigator.clipboard) {
    const status = document.createElement("p");
    status.className = "visually-hidden";
    status.setAttribute("role", "status");
    document.body.append(status);
    for (const block of document.querySelectorAll(".code")) {
      const pre = block.querySelector("pre");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "copy";
      button.textContent = "Copy";
      const label = block.querySelector(".code-label")?.textContent;
      button.setAttribute("aria-label", label ? `Copy the ${label.toLowerCase()}` : "Copy the code");
      button.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(pre.innerText.replace(/\n$/, ""));
          button.textContent = "Copied";
          status.textContent = "Copied.";
        } catch {
          button.textContent = "Not copied";
          status.textContent = "It could not be copied.";
        }
        setTimeout(() => {
          button.textContent = "Copy";
          status.textContent = "";
        }, 2000);
      });
      (block.querySelector(".code-head") ?? block).append(button);
    }
  }
})();
