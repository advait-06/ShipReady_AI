// Shared by the offline demo and the isolated extension world. Return counts only.
function measurePage(doc = document) {
  const win = doc.defaultView,
    root = doc.documentElement;
  const counts = {};
  const nodes = doc.querySelectorAll("body *");
  const add = (id) => (counts[id] = (counts[id] || 0) + 1);
  const rgb = (s) =>
    /^rgb\(\d+, \d+, \d+\)$/.test(s) ? s.match(/\d+/g).map(Number) : null;
  const lum = (c) =>
    c
      .map((n) => n / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
      .reduce((a, n, i) => a + n * [0.2126, 0.7152, 0.0722][i], 0);
  let checked = 0,
    contrast = 0;
  for (let i = 0; i < Math.min(nodes.length, 1500); i++) {
    const el = nodes[i],
      rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    const cs = win.getComputedStyle(el);
    if (cs.visibility !== "visible" || +cs.opacity === 0) continue;
    checked++;
    if (
      el.matches("button,input,select,textarea,[role=button],a[href]") &&
      !el.disabled
    ) {
      if ((rect.width < 24 || rect.height < 24) && cs.display !== "inline")
        add("tap");
      if (
        !el.textContent.trim() &&
        !el.getAttribute("aria-label")?.trim() &&
        !el.getAttribute("aria-labelledby") &&
        !el.labels?.length &&
        !el.querySelector("img[alt]") &&
        !el.title &&
        !el.matches("input[type=submit],input[type=reset],input[type=button]")
      )
        add("name");
    }
    if (el.matches("img:not([alt])")) add("image");
    if (el.matches("[tabindex]") && el.tabIndex > 0) add("order");
    if (
      el.scrollWidth > el.clientWidth + 2 &&
      cs.overflowX === "hidden" &&
      el.clientWidth
    )
      add("clip");
    if (
      !Array.from(el.childNodes).some(
        (n) => n.nodeType === 3 && n.textContent.trim(),
      )
    )
      continue;
    const size = parseFloat(cs.fontSize);
    if (size < 14) add("small");
    const fg = rgb(cs.color);
    let bg = null,
      parent = el;
    for (
      let depth = 0;
      parent && depth < 12;
      depth++, parent = parent.parentElement
    ) {
      const s = win.getComputedStyle(parent);
      if (s.backgroundImage !== "none" || +s.opacity !== 1) break;
      bg = rgb(s.backgroundColor);
      if (bg || s.backgroundColor !== "rgba(0, 0, 0, 0)") break;
    }
    if (fg && bg) {
      contrast++;
      const a = lum(fg),
        b = lum(bg);
      if (
        (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) <
        (size >= 24 || (size >= 18.67 && parseInt(cs.fontWeight) >= 700)
          ? 3
          : 4.5)
      )
        add("contrast");
    }
  }
  if (!doc.querySelector("meta[name=viewport]")) add("viewport");
  if (doc.querySelectorAll("h1").length !== 1) add("heading");
  if (!doc.querySelector("main,[role=main]")) add("main");
  if (!root.lang) add("language");
  const overflow = Math.max(0, root.scrollWidth - root.clientWidth);
  if (overflow) add("overflow");
  return {
    version: 1,
    time: Date.now(),
    width: root.clientWidth,
    height: root.clientHeight,
    overflow,
    checked,
    contrast,
    limited: nodes.length > 1500,
    counts,
  };
}
