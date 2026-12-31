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
