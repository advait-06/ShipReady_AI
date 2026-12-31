const $ = (q) => document.querySelector(q),
  view = $("#view"),
  dialog = $("dialog");
let generation = 0;
const platforms = [
  "Codex",
  "Cursor",
  "Claude Code",
  "Replit",
  "Lovable",
  "Bolt",
  "Generic",
];
const options = (arr) => arr.map((x) => "<option>" + x + "</option>").join("");
const showError = (e) => ($("#error").textContent = e.message);
window.onunhandledrejection = (e) => showError(e.reason);
async function api(path, data, method = data ? "POST" : "GET") {
  $("#error").textContent = "";
  const res = await fetch("/projects" + path, {
    method,
    headers: { "Content-Type": "application/json", "X-local": "1" },
    body: JSON.stringify(data),
  });
  const value = await res.json();
  if (!res.ok) throw Error(value.detail || "Request failed");
  return value;
}
function save(name, body) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type: "text/plain" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function myProject() {
  $("#local").focus();
  $("#local").scrollIntoView({ block: "start" });
}
async function launch(p, ref = "original", budget = 20) {
  const history = await api("/" + p.id + "/jobs");
  const existing = history.find(
    (h) => h.ref === ref && h.status === "complete",
  );
  const j =
    budget === 20 && existing
      ? existing.id
      : await api("/" + p.id + "/jobs", {
          ref,
          budget,
          key: crypto.randomUUID(),
          consent: true,
        });
  await openJob(p, j);
}
const simple = {
  ALT: [
    "A photo needs a description",
    "Someone who listens to the page could miss what the photo shows.",
    "Ask your AI to describe the photo. Turn off images and check that the description makes sense.",
  ],
  BUTTON: [
    "A button looks empty",
    "People may not know how to save a note.",
    "Check the button on the page. If it saves a note, make sure it says “Save note”.",
  ],
  SEARCH: [
    "The search box may need a name",
    "Someone using a screen reader may hear a blank field.",
    "Check that the search box is announced as “Find notes”.",
  ],
  SIZE: [
    "The page may jump as photos load",
    "People could tap the wrong thing if a photo moves the page.",
    "Reserve space for photos. Open the page on a slow connection and watch for movement.",
  ],
  LANG: [
    "Tell reading tools which language to use",
    "A screen reader may pronounce words incorrectly.",
    "Set the page language and listen to a note using a screen reader.",
  ],
  VIEW: [
    "The page may look tiny on a phone",
    "Readers may need to zoom in to read a note.",
    "Ask your AI to fit the page to the phone. Try reading it on a small screen.",
  ],
  DESC: [
    "Add a short description for search results",
    "People browsing search results may not know what the app does.",
    "Ask your AI to add a one-sentence summary and show you the updated page description.",
  ],
  STRICT: [
    "Catch mistakes earlier",
    "A feature expecting a number might get words instead.",
    "Ask your AI to turn on stricter checks gradually and show which features need attention.",
  ],
  RETURN: [
    "Check for actions that give no answer",
    "A feature could leave someone waiting without a result.",
    "Ask your AI to test each possible outcome, including when nothing is found.",
  ],
  SETUP: [
    "Explain how to start the app",
    "A teammate could get stuck before opening the app.",
    "Add setup instructions and ask someone new to follow them.",
  ],
};

async function home() {
  const g = ++generation;
  view.innerHTML = "Loading workspace…";
  const projects = await api("");
  if (g != generation) return;
  view.innerHTML = `<aside><small>NEW TO SHIPREADY?</small><h1>See what to fix first.</h1><p>Try a demo with Field Notes, a made-up journal app. See a problem, get a message for your AI coding tool, then see what changed in the improved version.</p><div class="row"><button id="tryDemo">Try a demo audit →</button><button class="quiet" id="own">Check my own app</button></div><p class="hint">No sign-up or files needed for the demo. Your app stays unchanged.</p></aside>
 ${projects.length ? '<details><summary>Past demos</summary><div class="row" id="recent"></div></details>' : ""}`;
  $("#own").onclick = myProject;
  for (const [i, p] of projects.entries()) {
    const btn = document.createElement("button");
    btn.textContent = p.name + " · " + (projects.length - i);
    btn.onclick = () => openJob(p);
    $("#recent").append(btn);
  }
  $("#tryDemo").onclick = async (e) => {
    const button = e.currentTarget;
    button.disabled = true;
    button.textContent = "Opening the example…";
    try {
      const p = projects.find(
        (x) => x.name === "Field Notes" && x.product === "Web",
      ) || {
        name: "Field Notes",
        platform: "Generic",
        product: "Web",
        audience: "Visitors",
        maturity: "Prototype",
        preserve: "Note history",
      };
      if (!p.id) p.id = await api("", p);
      await launch(p);
    } finally {
      button.disabled = false;
      button.textContent = "Try a demo audit →";
    }
  };
}
$("#home").onclick = home;
const pct = (n) => (n == null ? "Unassessed" : Math.round(n) + "%");
async function openJob(p, id) {
  const g = ++generation,
    base = "/" + p.id + "/jobs";
  view.innerHTML = "Loading audit…";
  const history = await api(base);
  if (g != generation) return;
  id ??= history[0]?.id;
  if (!id) return launch(p);

  const index = history.findIndex((x) => x.id == id),
    prev = history[index + 1],
    path = base + "/" + id;
  let s;
  while (g == generation) {
    s = await api(path + (prev ? "?previous=" + prev.id : ""));
    if (g != generation) return;
    if ("score" in s) break;
    view.innerHTML = `<article><h2>${s.status} · ${s.used} calls</h2><p>${s.events.join("<br>")}</p><button id="cancel">Cancel audit</button></article>`;
    $("#cancel").onclick = () => api(path + "/cancel", {});
    await new Promise((r) => setTimeout(r, 250));
  }
  if (g != generation) return;
  const findings = s.rows
    .filter((r) => r.kind)
    .sort((a, b) => a.priority.localeCompare(b.priority));
  const before = history[index].ref === "original";
  const title = p.name + (before ? " · Before changes" : " · After changes");
  const missing = findings.filter((r) => r.status === "fail").length;
  const improved = Object.values(s.comparison || {}).filter(
    (x) => x === "Resolved",
  ).length;
  view.innerHTML = `<aside><small>SAMPLE APP · ${s.status === "complete" ? "DEMO" : s.status.toUpperCase()}</small><h1 id="title"></h1>
 <h2>${findings.length ? missing + " missing items · " + (findings.length - missing) + " things to check" : s.used ? "No issues found in the checks that ran" : "No checks completed"}</h2>
 <p>${before ? "Start with the first item below. You can copy a message to see what you would ask your AI to do." : "This is a second example we prepared. ShipReady didn’t change any files."} ${improved ? improved + " earlier items now pass." : ""}</p>
 <div class="row"><button id="rescan">${before ? "See the improved version →" : "See the original version"}</button><button class="quiet" id="own">Check my own app</button></div>
 <p class="hint">We checked files only. We haven’t tested the running app or confirmed it’s safe to launch.</p></aside>
 <details><summary>Past versions and downloads</summary><div class="row"><select aria-label="History" id="history">${options(history.map((h, i) => "#" + (history.length - i) + " · " + (h.ref === "original" ? "Before" : "After")))}</select><button id="json">Download data</button><button id="md">Download report</button><button id="short">Try fewer checks</button><button id="delete">Delete demo</button></div></details>


 ${
   s.comparison
     ? `<article><h2>Changes since the previous audit</h2>${
         Object.entries(s.comparison)
           .map(([k, v]) => (simple[k]?.[0] || k) + " — " + v)
           .join("<br>") || "No comparable findings"
       }</article>`
     : ""
 }
 <article><h2>${findings.length ? "Start here" : "What to try next"}</h2>${
   findings
     .slice(0, 3)
     .map(
       (r, i) =>
         "<p>" + (i + 1) + ". " + (simple[r.id]?.[0] || r.title) + "</p>",
     )
     .join("") ||
   "Try the same checks on your own files. Then open your app on a phone and try completing its main task."
 }
 <details><summary>Scores and technical details</summary>${pct(s.coverage)} coverage · ${pct(s.score)} on assessed checks · ${s.verdict}<br>Snapshot ${s.revision || "unavailable"} · v1<p>Scores show weighted passes among assessed checks. Coverage includes unchecked areas. Reviews do not count as passes.</p>${Object.entries(
   s.domains,
 )
   .map(
     ([d, v]) =>
       d + " — " + pct(v.score) + " score · " + pct(v.coverage) + " covered",
   )
   .join(
     "<br>",
   )}<hr>${s.rows.map((r) => r.area + " / " + r.title + " — " + r.status + " · " + r.reason).join("<br>")}<hr>${s.events.join("<br>")}</details></article>
 ${findings.length ? `<details><summary>Choose an AI tool or combine several items</summary><div class="row"><select aria-label="Assistant" id="platform">${options(platforms)}</select><select aria-label="Prompt mode" id="mode"><option value="plan">Plan changes</option><option value="verify">Check a fix</option><option value="investigate">Ask questions only</option></select><select id="category" aria-label="Select group"><option value="">Select group</option>${options(["All findings", ...new Set(findings.map((r) => r.area))])}</select><button id="batch">Write a message for selected items</button></div></details>` : ""}
 ${findings
   .map((r, i) => {
     const [name, why, how] = simple[r.id] || [r.title, r.impact, r.action];
     return `<article><small>${i + 1} · ${r.status === "fail" ? "Missing in the example" : "Needs a closer look"}</small><h2>${name}</h2><p>${why}</p><h3>What to do</h3><p>${how}</p><div class="row"><button class="primary" data-id="${r.id}">Show a message for my AI</button><label><input type="checkbox" value="${r.id}"> Include in a group</label></div><details><summary>Technical details</summary>${r.id} · ${r.path} line ${r.line} · ${r.kind} · ${r.confidence} confidence · ${r.effort} effort · ${r.risk} change risk<p>${r.reason}</p></details></article>`;
   })
   .join("")}`;
  view.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  $("#own").onclick = myProject;
  view.insertAdjacentHTML(
    "beforeend",
    '<article><h3>Was the next step clear?</h3><button id="yes">Yes</button> <button id="no">No</button> <span id="thanks"></span><details><summary>Recent prompts</summary><div id="saved"></div></details></article>',
  );
  for (const id of ["yes", "no"])
    $("#" + id).onclick = async () => {
      await api(path + "/feedback", { helpful: id == "yes" });
      $("#thanks").textContent = "Saved locally";
    };
  $("#saved").parentElement.ontoggle = async () => {
    const el = $("#saved");
    if (el?.parentElement.open)
      el.textContent =
        (await api(path + "/prompts")).join("\n\n") || "No prompts yet.";
  };
  $("#title").textContent = title;
  $("#history").selectedIndex = index;
  $("#history").onchange = (e) =>
    openJob(p, history[e.target.selectedIndex].id);
  $("#rescan").onclick = async (e) => {
    const button = e.currentTarget;
    button.disabled = true;
    try {
      await launch(p, before ? "revised" : "original");
    } finally {
      button.disabled = false;
    }
  };
  $("#short").onclick = () => launch(p, "original", 4);

  $("#delete").onclick = async () => {
    if (confirm("Delete all local reports and prompts for this project?")) {
      await api("/" + p.id, undefined, "DELETE");
      home();
    }
  };
  $("#json").onclick = () => save("report.json", JSON.stringify(s, null, 2));
  $("#md").onclick = () =>
    save(
      "report.md",
      "# Sample app · " +
        title +
        "\n\n" +
        s.status +
        " · " +
        s.verdict +
        " · " +
        pct(s.coverage) +
        " coverage · " +
        pct(s.score) +
        " assessed score\n\nSource only. Safety and live behavior unknown. " +
        s.revision +
        "\n" +
        findings
          .map(
            (r) =>
              "\n## " +
              r.priority +
              " " +
              r.title +
              "\n" +
              r.kind +
              " · " +
              r.path +
              ":" +
              r.line +
              "\n\n" +
              r.impact +
              " " +
              r.action,
          )
          .join("\n"),
    );
  if (!findings.length) return;
  $("#platform").value = p.platform;
  async function generate(ids) {
    if (!ids.length) {
      $("#error").textContent = "Select findings first.";
      return;
    }
    const body = await api(path + "/prompt", {
      ids,
      platform: $("#platform").value,
      mode: $("#mode").value,
    });
    $("textarea").value = body;
    $("#copy").textContent = "Copy prompt";
    dialog.showModal();
    $("#copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(body);
        $("#copy").textContent = "Copied";
      } catch {
        $("textarea").select();
        $("#copy").textContent = "Use Ctrl/Cmd + C";
      }
    };
    $("#download").onclick = () => save("prompt.txt", body);
  }
  $("#category").onchange = (e) => {
    for (const r of findings)
      $(`input[value="${r.id}"]`).checked =
        e.target.value == "All findings" || r.area == e.target.value;
  };
  $("#batch").onclick = () =>
    generate(
      [...document.querySelectorAll("article input:checked")]
        .map((x) => x.value)
        .filter((x) => x != "on"),
    );
  document
    .querySelectorAll("[data-id]")
    .forEach((b) => (b.onclick = () => generate([b.dataset.id])));
}
home();
