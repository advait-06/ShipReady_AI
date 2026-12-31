let layoutAdvice;
(() => {
  const checks = {
    overflow: [
      "The page scrolls sideways",
      "Fit wide sections to the screen and test without sideways scrolling.",
    ],
    clip: [
      "Content may be cut off",
      "Check hidden overflow and let long labels wrap.",
    ],
    tap: [
      "Controls may be hard to tap",
      "Check spacing and aim for at least 24 by 24 CSS pixels per control.",
    ],
    contrast: [
      "Text may blend into its background",
      "Try darker text or a lighter background. Aim for 4.5 to 1 for normal text and 3 to 1 for large text.",
    ],
    small: [
      "Some text is under 14 pixels",
      "Check readability on a phone. Try larger body text and allow zoom.",
    ],
    name: [
      "Controls may be missing names",
      "Give each control a clear name and listen to it with a screen reader.",
    ],
    image: [
      "Images lack a description setting",
      "Describe meaningful images and use empty alt text for decoration.",
    ],
    order: [
      "Keyboard navigation may jump around",
      "Check the Tab order and avoid positive tab numbers.",
    ],
    viewport: [
      "Phone sizing may be missing",
      "Set the viewport to the device width and check on a phone.",
    ],
    heading: [
      "Check the main heading",
      "Use one clear page heading so visitors know where they are.",
    ],
    main: [
      "Main content is hard to find",
      "Mark the main content so people can skip navigation.",
    ],
    language: [
      "Reading tools may use the wrong language",
      "Set the language on the page so pronunciation matches the text.",
    ],
  };
  layoutAdvice = checks;
  const out = document.querySelector("#visualResults");
  function valid(r) {
    const n = (v) => Number.isSafeInteger(v) && v >= 0 && v <= 100000000;
    if (
      !r ||
      r.version !== 1 ||
      !Number.isSafeInteger(r.time) ||
      r.time < 0 ||
      r.time > Date.now() + 86400000 ||
      ![r.width, r.height, r.overflow, r.checked, r.contrast].every(n) ||
      !r.width ||
      !r.height ||
      typeof r.limited !== "boolean" ||
      !r.counts ||
      typeof r.counts !== "object" ||
      Array.isArray(r.counts) ||
      Object.entries(r.counts).some(
        ([k, v]) => !Object.hasOwn(checks, k) || !n(v) || !v,
      )
    )
      throw Error();
    return r;
  }
  function show(reports, demo) {
    const lines = [
      demo ? "ShipReady sample" : "Imported page measurements",
      "These are clues from individual views. Confirm them manually.",
    ];
    out.replaceChildren();
    for (const r of reports.sort((a, b) => a.width - b.width)) {
      const heading =
        r.width + " × " + r.height + " · " + r.checked + " visible elements";
      const found = Object.keys(checks).filter((id) => r.counts[id]);
      const box = document.createElement("article");
      box.innerHTML = `<small>${demo ? "SAMPLE" : "IMPORTED · " + new Date(r.time).toISOString()}</small><h3>${heading}</h3><p>${r.contrast} solid background text checks · ${r.overflow}px sideways overflow${r.limited ? " · Limited to first 1,500 elements" : ""}</p>`;
      lines.push(heading);
      for (const id of found) {
        const [title, action] = checks[id];
        box.innerHTML += `<h4>${title} (${r.counts[id]})</h4><p>${action}</p>`;
        lines.push(title + " (" + r.counts[id] + "). " + action);
      }
      if (!found.length)
        box.innerHTML +=
          "<p>No flags in this view. Test zoom, keyboard navigation and screen reader behavior manually.</p>";
      out.append(box);
    }
    const saveBtn = document.createElement("button");
    saveBtn.textContent = "Download review and AI instructions";
    saveBtn.onclick = () =>
      save(
        "visual-review.txt",
        lines.join("\n") +
          "\n\nInvestigate these observations only. Recheck in a local preview at each listed size. Verify keyboard focus, readable text at 200% zoom, spacing and navigation. Propose small fixes and regression tests using sample data. Preserve behavior and access controls. No edits, deployment, production access or customer data. Report uncertainties and request approval before changes.",
      );
    out.prepend(saveBtn);
  }
  document.querySelector("#importViews").onchange = async (e) => {
    try {
      const files = Array.from(e.target.files);
      if (!files.length || files.length > 3 || files.some((f) => f.size > 4096))
        throw Error();
      show(
        await Promise.all(
          files.map(async (f) => valid(JSON.parse(await f.text()))),
        ),
        false,
      );
    } catch {
      out.textContent =
        "Choose one to three ShipReady view files, each under 4 KB.";
    } finally {
      e.target.value = "";
    }
  };
  document.querySelector("#visualDemo").onclick = async () => {
    const reports = [];
    for (const width of [375, 768, 1280]) {
      const frame = document.createElement("iframe");
      frame.className = "sampleFrame";
      frame.width = width;
      frame.height = 800;
      frame.setAttribute("sandbox", "allow-same-origin");
      frame.title = "Sample layout";
      const loaded = new Promise((resolve) => (frame.onload = resolve));
      frame.srcdoc =
        '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><body bgcolor="white"><main><h1>Book a visit</h1><table width="680"><tr><td>Available times</td></tr></table><font color="#aaaaaa" size="2">Choose a date</font><button></button></main></body></html>';
      document.body.append(frame);
      try {
        await loaded;
        reports.push(measurePage(frame.contentDocument));
      } finally {
        frame.remove();
      }
    }
    show(reports, true);
  };
  document.querySelector("#clearViews").onclick = () => out.replaceChildren();
})();

// Render only static markup. Never mount repository nodes in the app document.
async function previewRepository(doc) {
  const skipped = {
    note: "We couldn’t preview a screen. If this project needs a build or JavaScript, use the website check on your running app.",
    findings: [],
  };
  if (!doc || doc.querySelectorAll("*").length > 1500) return skipped;
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-same-origin");
  frame.setAttribute("aria-hidden", "true");
  frame.inert = true;
  frame.style.cssText = "position:fixed;left:-5000px;top:0;visibility:hidden;border:none;max-width:none";
  try {
    const ready = new Promise((resolve) => (frame.onload = resolve));
    frame.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><body></body>`;
    document.body.append(frame);
    await ready;
    const page = frame.contentDocument;
    function copy(node, parent) {
      if (node.nodeType === 3) return parent.append(node.data);
      if (node.nodeType !== 1 || node.namespaceURI !== "http://www.w3.org/1999/xhtml") return;
      if (/^(script|link|base|iframe|object|embed|noscript|template|audio|video|source|track|portal|applet)$/.test(node.localName)) return;
      if (node.matches("meta") && node.name !== "viewport") return;
      if (node.matches("style")) {
        const sheet = new frame.contentWindow.CSSStyleSheet({ media: node.media });
        sheet.replaceSync(node.textContent);
        page.adoptedStyleSheets.push(sheet);
        return;
      }
      const el = page.createElement(node.localName);
      if (node.hasAttribute("style")) el.style.cssText = node.getAttribute("style");
      for (const attr of node.attributes) {
        if (/^(class|id|lang|dir|role|alt|title|width|height|hidden|disabled|tabindex|type|for|placeholder|name|content|aria-[\w-]+)$/.test(attr.name))
          el.setAttribute(attr.name, attr.value);
      }
      if (node.matches("a[href]")) el.setAttribute("href", "#");
      parent.append(el);
      for (const child of node.childNodes) copy(child, el);
    }
    page.documentElement.remove();
    copy(doc.documentElement, page);
    const hits = new Map();
    for (const [device, width, height] of [["Phone",375,812],["Desktop",1280,800]]) {
      frame.style.width = width + "px";
      frame.style.height = height + "px";
      const result = measurePage(page);
      if (!page.body.innerText.trim() && !page.body.querySelector("input,button,textarea,select")) return skipped;
      for (const id of ["overflow","clip","small","tap","contrast","order"]) {
        if (!result.counts[id]) continue;
        if (!hits.has(id)) hits.set(id, []);
        hits.get(id).push(device);
      }
    }
    return {
      note: "We tried the HTML layout on a phone (375 px) and desktop (1280 px). Only styles inside the HTML were included. Images, separate stylesheets, scripts and live actions weren’t tested.",
      findings: Array.from(hits, ([id, devices]) => ({
        file: "index.html", id: "LAYOUT_" + id, title: devices.join(" + ") + " · " + layoutAdvice[id][0],
        why: layoutAdvice[id][1], status: "Review", change: "",
      })),
    };
  } catch {
    return skipped;
  } finally {
    frame.remove();
  }
}
