function pilotDashboard(list, items, labels, used, limit) {
  const panel = document.createElement("section");
  panel.className = "pilot";
  const ready = items.filter((i) => i.phase === "ready");
  panel.innerHTML = `<small>FREE BETA · ₹0</small><h3>${items.length} saved · ${ready.length} ready · ${limit - used} saves left today</h3><progress aria-label="Daily saves used" max="${limit}" value="${used}"></progress>`;
  list.append(panel);
  if (!items.length) return;
  const filter = document.createElement("select");
  filter.setAttribute("aria-label", "Filter reports");
  for (const [v, t] of Object.entries({
    all: "All reports",
    github: "GitHub",
    local: "Local files",
    sample: "Samples",
  }))
    filter.add(new Option(t, v));
  filter.onchange = () => {
    let shown = 0;
    list.querySelectorAll("details").forEach((d, i) => {
      d.hidden = filter.value !== "all" && items[i].kind !== filter.value;
      if (!d.hidden) shown++;
    });
    count.textContent = shown + " shown";
  };
  const count = document.createElement("span");
  panel.append(filter, " ", count);
  if (ready.length < 2) {
    const hint = document.createElement("p");
    hint.textContent = "Save two reviews to compare changes.";
    panel.append(hint);
    return;
  }
  const group = document.createElement("div");
  group.innerHTML =
    '<h3>Compare two reviews</h3><p>Choose two versions of the same project. We don’t store project names, so please check the dates.</p><div class="row"><label>Earlier<select id="earlier"></select></label><label>Later<select id="later"></select></label></div><button id="diff">Compare checks</button><div aria-live="polite"></div>';
  panel.append(group);
  const [a, b] = group.querySelectorAll("select");
  for (const select of [a, b])
    ready.forEach((r, i) =>
      select.add(
        new Option(
          "#" +
            (ready.length - i) +
            " · " +
            r.kind +
            " · " +
            new Date(r.created * 1000).toLocaleString(),
          i,
        ),
      ),
    );
  a.selectedIndex = 1;
  const result = group.lastElementChild;
  a.onchange = b.onchange = () => result.replaceChildren();
  group.querySelector("button").onclick = () => {
    result.replaceChildren();
    if (+a.value <= +b.value) {
      result.textContent =
        "Choose an older report first and a newer report second.";
      return;
    }
    const old = ready[a.value],
      next = ready[b.value];
    const lines = [];
    for (const [id, title] of Object.entries(labels)) {
      const x = old.results[id],
        y = next.results[id];
      if (x === "Review")
        lines.push(
          title +
            " — " +
            (y === "Present"
              ? "Now present"
              : y === "Review"
                ? "Still needs review"
                : "Not checked again"),
        );
      else if (y === "Review")
        lines.push(
          title +
            " — " +
            (x === "Present" ? "New concern" : "First assessed here"),
        );
    }
    const note = document.createElement("p");
    note.textContent = lines.length
      ? "Changes in file checks only. Confirm each change in the app."
      : "No review items in either report.";
    result.append(note);
    for (const line of lines) {
      const p = document.createElement("p");
      p.textContent = line;
      result.append(p);
    }
    const download = document.createElement("button");
    download.textContent = "Save comparison";
    download.onclick = () =>
      save(
        "comparison.txt",
        [
          a.selectedOptions[0].text,
          b.selectedOptions[0].text,
          note.textContent,
          ...lines,
        ].join("\n"),
      );
    result.append(download);
  };
}
function navigateCheck(route, push = true) {
  const by = (id) => document.getElementById(id);
  const start = route === "home",
    file = route === "localTab" || route === "gitTab" || route === "sample";
  if (push)
    history.pushState({ route }, "", start ? location.pathname : "#" + route);
  by("welcome").hidden = !start;
  by("view").hidden = !start && route !== "demo";
  by("backStart").hidden = start;
  by("visual").hidden = route !== "visual";
  by("visual").open = route === "visual";
  by("local").hidden = !file;
  by("historyPanel").hidden = true;
  if (start) home();
  if (file) {
    const target = by(route === "gitTab" ? "gitTab" : "localTab");
    if (target.getAttribute("aria-pressed") !== "true") target.click();
    by("reviewTitle").textContent =
      route === "gitTab"
        ? "Check a public GitHub project"
        : route === "sample"
          ? "Try the booking example"
          : "Check files from your computer";
    if (route === "sample") by("tryCoach").click();
  }
  window.scrollTo(0, 0);
  by(start ? "home" : "backStart").focus({ preventScroll: true });
}
document
  .querySelectorAll("[data-start]")
  .forEach((btn) => (btn.onclick = () => navigateCheck(btn.dataset.start)));
document.querySelector("#backStart").onclick = () => navigateCheck("home");
document.querySelector("#aiExample").onclick = () => navigateCheck("sample");
window.addEventListener("popstate", (e) => {
  const route = e.state?.route || "home";
  if (route === "demo") {
    navigateCheck("home", false);
    return;
  }
  navigateCheck(route, false);
});
document.querySelector("#feedbackSave").onclick = () => {
  const choices = [...document.querySelectorAll("#pilotFeedback select")].map(
    (el) => el.value,
  );
  const msg = document.querySelector("#feedbackStatus");
  if (choices.includes("")) {
    msg.textContent = "Please answer all three questions.";
    return;
  }
  save(
    "shipready-feedback.txt",
    [
      "ShipReady beta",
      "Tried: " + choices[0],
      "Next step clear: " + choices[1],
      "Improve: " + choices[2],
    ].join("\n"),
  );
  msg.textContent =
    "Your feedback file is ready. Share it with the person who invited you. Nothing was sent automatically.";
};

document.querySelector("#quickReview").onsubmit = (event) => {
  event.preventDefault();
  const link = document.querySelector("#quickLink").value.trim();
  if (document.querySelector("#runGit").disabled) return;
  navigateCheck("gitTab");
  document.querySelector("#clearLocal").click();
  document.querySelector("#repository").value = link;
  document.querySelector("#approved").checked = document.querySelector("#quickPermission").checked;
  document.querySelector("#runGit").click();
};
