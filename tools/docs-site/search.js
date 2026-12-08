// The search page: the sections of the guide and the tutorial that have
// every word typed, the best first, each with the words where they are
// found. What is searched for is kept in the page's address, so that a
// search can be linked to, and is there again on coming back.

(() => {
  const input = document.getElementById("q");
  const list = document.getElementById("search-results");
  const status = document.getElementById("search-status");
  const most = 50;
  const entries = (window.hexiconSearch ?? []).map((entry) => ({
    ...entry,
    headingLow: entry.heading.toLowerCase(),
    pageLow: entry.page.toLowerCase(),
    textLow: entry.text.toLowerCase(),
  }));

  const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // The small words of a question, "how do I make a door", are in nearly
  // every section, or say nothing of what it is about, and are left out,
  // unless they are all there is.
  const small = new Set(
    (
      "a an the of to in on at is it its and or how do does i can my me you your what which with for " +
      "from by be are was this that there so as want should could would will make create write add get"
    ).split(" "),
  );
  function wordsOf(query) {
    const words = [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))];
    const telling = words.filter((word) => !small.has(word));
    return telling.length ? telling : words;
  }

  function count(text, word) {
    let n = 0;
    for (let at = text.indexOf(word); at !== -1 && n < 5; at = text.indexOf(word, at + word.length)) {
      n++;
    }
    return n;
  }

  // A section scores by where each word is: most in its heading, then in
  // its page's title, then by how often in its text; and more for a whole
  // word than for part of one. A section without one of the words is left
  // out.
  function score(entry, words) {
    let total = 0;
    for (const word of words) {
      const whole = new RegExp(`(^|[^\\p{L}\\p{N}_])${escapeRegex(word)}($|[^\\p{L}\\p{N}_])`, "u");
      const inHeading = entry.headingLow.includes(word);
      const inPage = entry.pageLow.includes(word);
      const times = count(entry.textLow, word);
      if (!inHeading && !inPage && !times) {
        return 0;
      }
      total +=
        (inHeading ? 12 + (whole.test(entry.headingLow) ? 8 : 0) : 0) +
        (inPage ? 4 : 0) +
        times +
        (times && whole.test(entry.textLow) ? 3 : 0);
    }
    return total;
  }

  // The words around the first place one of them is found, each marked.
  function snippet(entry, words) {
    let first = -1;
    for (const word of words) {
      const at = entry.textLow.indexOf(word);
      if (at !== -1 && (first === -1 || at < first)) {
        first = at;
      }
    }
    const text = entry.text;
    let start = Math.max(0, first - 70);
    let end = Math.min(text.length, Math.max(first, 0) + 170);
    if (start > 0) {
      start = text.indexOf(" ", start) + 1 || start;
    }
    if (end < text.length) {
      end = text.lastIndexOf(" ", end) > start ? text.lastIndexOf(" ", end) : end;
    }
    const piece = (start > 0 ? "… " : "") + text.slice(start, end) + (end < text.length ? " …" : "");
    return marked(piece, words);
  }

  function marked(text, words) {
    const fragment = document.createDocumentFragment();
    const pattern = new RegExp(`(${words.map(escapeRegex).join("|")})`, "gi");
    text.split(pattern).forEach((part, k) => {
      if (k % 2) {
        const mark = document.createElement("mark");
        mark.textContent = part;
        fragment.append(mark);
      } else if (part) {
        fragment.append(part);
      }
    });
    return fragment;
  }

  function show(query) {
    const words = wordsOf(query);
    list.replaceChildren();
    if (!words.length) {
      status.textContent = "";
      return;
    }
    const found = entries
      .map((entry) => ({ entry, score: score(entry, words) }))
      .filter((f) => f.score)
      .sort((a, b) => b.score - a.score);
    status.textContent = found.length
      ? found.length === 1
        ? "One section has it."
        : found.length > most
          ? `${found.length} sections have it; here are the ${most} that have it most.`
          : `${found.length} sections have it.`
      : `No section has “${query.trim()}”.`;
    for (const { entry } of found.slice(0, most)) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = entry.url;
      const where = document.createElement("span");
      where.className = "where";
      where.textContent = entry.heading === entry.page ? entry.in : `${entry.in} › ${entry.page}`;
      const heading = document.createElement("span");
      heading.className = "found-heading";
      heading.append(marked(entry.heading, words));
      link.append(where, heading);
      if (entry.text) {
        const text = document.createElement("span");
        text.className = "snippet";
        text.append(snippet(entry, words));
        link.append(text);
      }
      item.append(link);
      list.append(item);
    }
  }

  function remember(query) {
    const url = new URL(location.href);
    if (query.trim()) {
      url.searchParams.set("q", query);
    } else {
      url.searchParams.delete("q");
    }
    history.replaceState(null, "", url);
  }

  input.value = new URLSearchParams(location.search).get("q") ?? "";
  input.addEventListener("input", () => {
    show(input.value);
    remember(input.value);
  });
  input.form.addEventListener("submit", (event) => {
    event.preventDefault();
    list.querySelector("a")?.focus();
  });
  show(input.value);
  input.focus();
})();
