(() => {
  if (document.getElementById("desktop-find")) return;

  const bar = document.createElement("div");
  bar.id = "desktop-find";
  bar.setAttribute("role", "search");
  bar.setAttribute("aria-label", "Find in page");
  bar.hidden = true;
  bar.style.cssText = "position:fixed;top:3.75rem;right:1rem;z-index:2147483647;" +
    "padding:.5rem;background:Canvas;color:CanvasText;border:1px solid GrayText;border-radius:.5rem";
  bar.innerHTML = `
    <input type="search" aria-label="Find in page" placeholder="Find in page" autocomplete="off">
    <button type="button" aria-label="Previous match">↑</button>
    <button type="button" aria-label="Next match">↓</button>
    <button type="button" aria-label="Close find">×</button>
    <span role="status"></span>
  `;
  const style = document.createElement("style");
  style.textContent = "::highlight(desktop-find-match) { background: Mark; color: MarkText; }";
  document.body.append(style, bar);

  const input = bar.querySelector("input");
  const status = bar.querySelector('[role="status"]');
  let previousFocus;
  let matchIndex = -1;

  function find(step) {
    CSS.highlights?.delete("desktop-find-match");
    const query = input.value;
    const matches = [];
    if (query) {
      const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        if (bar.contains(node) || !parent.getClientRects().length ||
            /^(SCRIPT|STYLE|NOSCRIPT)$/.test(parent.tagName) ||
            getComputedStyle(parent).visibility !== "visible") continue;
        for (const match of node.data.matchAll(pattern)) {
          const range = document.createRange();
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          matches.push(range);
        }
      }
    }
    if (!matches.length) {
      matchIndex = -1;
      status.textContent = query ? "No matches" : "";
      return;
    }
    if (step === 0 || matchIndex < 0) {
      matchIndex = step < 0 ? matches.length - 1 : 0;
    } else {
      matchIndex = (matchIndex + step + matches.length) % matches.length;
    }
    const match = matches[matchIndex];
    match.startContainer.parentElement.scrollIntoView({ block: "nearest" });
    if (CSS.highlights) {
      CSS.highlights.set("desktop-find-match", new Highlight(match));
    } else {
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(match);
    }
    status.textContent = `${matchIndex + 1} of ${matches.length}`;
  }

  function close() {
    bar.hidden = true;
    matchIndex = -1;
    if (!CSS.highlights) window.getSelection().removeAllRanges();
    CSS.highlights?.delete("desktop-find-match");
    previousFocus?.focus({ preventScroll: true });
  }

  input.addEventListener("input", () => find(0));
  const [previous, next, dismiss] = bar.querySelectorAll("button");
  previous.addEventListener("click", () => find(-1));
  next.addEventListener("click", () => find(1));
  dismiss.addEventListener("click", close);

  window.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey &&
        event.key.toLowerCase() === "f") {
      event.preventDefault();
      event.stopPropagation();
      if (bar.hidden) previousFocus = document.activeElement;
      bar.hidden = false;
      input.focus();
      input.select();
      if (matchIndex < 0 && input.value) find(0);
    } else if (!bar.hidden && event.key === "Escape" && bar.contains(event.target)) {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "Enter" && event.target === input) {
      event.preventDefault();
      event.stopPropagation();
      find(event.shiftKey ? -1 : 1);
    }
  }, true);
})();
