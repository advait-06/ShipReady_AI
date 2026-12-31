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
function scope() {
  return `<label>Source snapshot<select id="ref"><option value="original">Field Notes · Original</option><option value="revised">Field Notes · Revised</option></select></label><label>Inspection budget<select id="budget"><option value="20">20 calls · Full fixture</option><option value="4">4 calls · Limited sample</option></select></label><label><input required type="checkbox"> I approve local checks on this fixture only.</label><button class="primary">Start audit →</button>`;
}
async function launch(p) {
  const j = await api("/" + p.id + "/jobs", {
    ref: $("#ref").value,
    budget: Number($("#budget").value),
    key: crypto.randomUUID(),
    consent: true,
  });
  await openJob(p, j);
}
async function home() {
  const g = ++generation;
  view.innerHTML = "Loading workspace…";
  const projects = await api("");
  if (g != generation) return;
  view.innerHTML = `<div class="grid"><aside><small>LOCAL DEMO &nbsp; / &nbsp; SOURCE ONLY</small><h1>What should you fix first?</h1><p>Try a release review on Field Notes, a fictional journal app. See the evidence, copy a focused prompt and compare two versions.</p><hr><h3>01 &nbsp; Inspect the source</h3><p>18 checks across markup, project settings, Python and setup notes.</p><h3>02 &nbsp; Review the findings</h3><p>Separate confirmed gaps from questions that need a closer look.</p><h3>03 &nbsp; Compare revisions</h3><p>Run the revised fixture to see what changed.</p><hr>Free · No model calls or uploads<p>GitHub and live browsing are disabled. Use fictional labels only. Local records expire after 24 hours.</p></aside><article><h2>New fixture audit</h2><form><label>Project label<input maxlength="50" id="name" required value="Field Notes"></label><label>Product context<select id="product">${options(["Web", "Internal", "Portfolio", "SaaS"])}</select></label><details><summary>Audience and preservation goals</summary><label>Audience<select id="audience">${options(["Visitors", "Members", "Team"])}</select></label><label>Data context<select id="maturity">${options(["Prototype", "Simulate existing users"])}</select></label><label>Keep intact<select id="preserve">${options(["Note history", "Search behavior", "Page layout"])}</select></label></details><label>Coding assistant<select id="platform">${options(platforms)}</select></label>${scope()}</form></article></div><article><h2>Recent projects</h2><div class="row" id="recent">${projects.length ? "" : "Your first report will appear here."}</div></article>`;
  for (const p of projects) {
    const btn = document.createElement("button");
    btn.textContent = p.name;
    btn.onclick = () => openJob(p);
    $("#recent").append(btn);
  }
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    const p = {
      name: $("#name").value,
      audience: $("#audience").value,
      maturity: $("#maturity").value,
      preserve: $("#preserve").value,
      product: $("#product").value,
      platform: $("#platform").value,
    };
    p.id = await api("", p);
    await launch(p);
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
  if (!id) {
    view.innerHTML = "<form>" + scope() + "</form>";
    $("form").onsubmit = (e) => {
      e.preventDefault();
      launch(p);
    };
    return;
  }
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
  const title = p.name + " · " + history[index].ref;
  view.innerHTML = `<aside><small>FIXTURE REPORT / ${s.status.toUpperCase()} / ${s.used} CALLS</small><h1 id="title"></h1><h2>${s.verdict}</h2><div class="row metrics"><span>${pct(s.coverage)} coverage</span><span>${pct(s.score)} on assessed checks</span></div><p>Source only. Safety, data handling and live journeys remain unverified. Before release, review these with a qualified person and try slow, empty and error states on a phone.</p></aside>
 <article><div class="row"><button id="rescan" class="primary">Re-audit</button><select aria-label="History" id="history">${options(history.map((h, i) => "#" + (history.length - i) + " · " + h.ref))}</select><button id="json">JSON</button><button id="md">Markdown</button><button id="delete">Delete project</button></div><form hidden>${scope()}</form></article>
 ${
   s.comparison
     ? `<article><h2>Changes since the previous audit</h2>${
         Object.entries(s.comparison)
           .map(([k, v]) => s.rows.find((r) => r.id == k)?.title + " — " + v)
           .join("<br>") || "No comparable findings"
       }</article>`
     : ""
 }
 <article><h2>Start here</h2>${
   findings
     .slice(0, 3)
     .map((r, i) => "<p>" + (i + 1) + ". " + r.title + " · " + r.kind + "</p>")
     .join("") || "No findings in the assessed checks."
 }
 <details><summary>Coverage and technical details</summary>Snapshot ${s.revision || "unavailable"} · v1<p>Scores show weighted passes among assessed checks. Coverage includes unchecked areas. Reviews do not count as passes.</p>${Object.entries(
   s.domains,
 )
   .map(
     ([d, v]) =>
       d + " — " + pct(v.score) + " score · " + pct(v.coverage) + " covered",
   )
   .join(
     "<br>",
   )}<hr>${s.rows.map((r) => r.area + " / " + r.title + " — " + r.status + " · " + r.reason).join("<br>")}<hr>${s.events.join("<br>")}</details></article>
 ${findings.length ? `<h2>Improvement plan · ${findings.length}</h2><div class="row"><select aria-label="Assistant" id="platform">${options(platforms)}</select><select aria-label="Prompt mode" id="mode">${options(["plan", "verify", "investigate"])}</select><select id="category" aria-label="Select group"><option value="">Select group</option>${options(["All findings", ...new Set(findings.map((r) => r.area))])}</select><button id="batch">Generate for selection</button></div>` : ""}
 ${findings.map((r) => `<article><small>${r.priority == "P1" ? "P1 · Before release" : "P2 · Improvement"} / ${r.kind} / ${r.confidence} confidence</small><h2>${r.title}</h2><p>${r.reason} ${r.impact}</p><h3>How to check</h3><p>${r.action}</p>${r.effort} effort · ${r.risk} change risk<details><summary>Source evidence</summary>${r.id} · Static v1 · ${r.path} line ${r.line} · ${r.status}</details><div class="row"><button class="primary" data-id="${r.id}">${r.status == "fail" ? "Fix" : "Investigation"} prompt</button><label><input type="checkbox" value="${r.id}"> Add to plan</label></div></article>`).join("")}`;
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
  $("#rescan").onclick = () => {
    $("form").hidden = false;
    $("#ref").value = "revised";
    $("#ref").focus();
  };
  $("form").onsubmit = (e) => {
    e.preventDefault();
    launch(p);
  };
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
      "# Fixture · " +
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
