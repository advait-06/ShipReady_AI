// Local review never sends source to the API or stores the selected files.
function localReview() {
  const panel = document.querySelector("#local");
  const output = panel.querySelector("section");
  const picker = panel.querySelector("input[type=file]");
  const message = panel.querySelector("[role=status]");
  const run = panel.querySelector("#runLocal");
  const supported = [
    "index.html",
    "package.json",
    "tsconfig.json",
    "README.md",
  ];
  let previous = [];
  const rules = [
    [
      "LANG",
      0,
      "Declare the page language",
      "Help screen readers pronounce words correctly.",
      (d) => !!d.querySelector("html")?.lang.trim(),
    ],
    [
      "TITLE",
      0,
      "Name the browser tab",
      "Make the tab easy to find.",
      (d) => !!d.querySelector("title")?.textContent.trim(),
    ],
    [
      "VIEW",
      0,
      "Fit the page to a phone",
      "Check for a viewport setting with width=device-width.",
      (d) =>
        Array.from(d.querySelectorAll('meta[name="viewport"]')).some((m) =>
          /\bwidth\s*=\s*device-width\b/i.test(m.content),
        ),
    ],
    [
      "MAIN",
      0,
      "Identify the main content",
      "Provide a single main landmark for navigation.",
      (d) => d.querySelectorAll('main,[role="main"]').length === 1,
    ],
    [
      "HEADING",
      0,
      "Introduce the page",
      "Provide one clear top-level heading.",
      (d) =>
        d.querySelectorAll("h1").length === 1 &&
        !!d.querySelector("h1").textContent.trim(),
    ],
    [
      "ALT",
      0,
      "Describe images",
      "Check each image for alternative text. Use empty alt text for decorative images.",
      (d) =>
        d.querySelector("img") ? !d.querySelector("img:not([alt])") : null,
    ],
    [
      "SIZE",
      0,
      "Keep images from shifting the page",
      "Check image dimensions or equivalent CSS sizing.",
      (d) =>
        d.querySelector("img")
          ? [...d.querySelectorAll("img")].every(
              (i) =>
                Number(i.getAttribute("width")) > 0 &&
                Number(i.getAttribute("height")) > 0,
            )
          : null,
    ],
    [
      "TEST",
      1,
      "Specify a test command",
      "Make it easy for teammates to run tests.",
      (d) => textValue(d.scripts?.test),
    ],
    [
      "BUILD",
      1,
      "Specify a build command",
      "Check how contributors prepare a release.",
      (d) => textValue(d.scripts?.build),
    ],
    [
      "NODE",
      1,
      "Declare supported Node versions",
      "Help teammates choose a compatible runtime.",
      (d) => textValue(d.engines?.node),
    ],
    [
      "STRICT",
      2,
      "Check types consistently",
      "Review strict compiler settings and inherited defaults.",
      (d) => d.compilerOptions?.strict === true,
    ],
    [
      "RETURN",
      2,
      "Check missing return values",
      "Review noImplicitReturns for functions that can return nothing.",
      (d) => d.compilerOptions?.noImplicitReturns === true,
    ],
    [
      "SETUP",
      3,
      "Explain setup",
      "Include a setup or installation heading for new contributors.",
      (d) => /^#{1,6}\s+(setup|installation|getting started)\s*$/im.test(d),
    ],
  ];
  function textValue(v) {
    return typeof v === "string" && !!v.trim();
  }
  let lastKey = "",
    lastRevision = "";
  const git = $("#runGit"),
    stop = $("#stopGit");
  function mode(remote) {
    $("#gitOptions").hidden = !remote;
    $("#localOptions").hidden = remote;
    $("#gitTab").setAttribute("aria-pressed", String(remote));
    $("#localTab").setAttribute("aria-pressed", String(!remote));
    clear();
  }
  $("#gitTab").onclick = () => mode(true);
  $("#localTab").onclick = () => mode(false);
  function clear() {
    lastKey = lastRevision = "";
    $("#approved").checked = false;
    for (const field of ["#repository", "#revision", "#folder"])
      $(field).value = "";

    previous = [];
    output.replaceChildren();
    picker.value = "";
    message.textContent = "";
  }
  panel.querySelector("#clearLocal").onclick = clear;
  git.onclick = () => review(true);
  run.onclick = () => review(false);
  async function review(remote) {
    if (remote && !$("#approved").checked) {
      message.textContent = "Confirm permission before reading GitHub.";
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort("timeout"), 30000);
    stop.onclick = () => controller.abort("cancel");
    stop.hidden = !remote;
    const controls = panel.querySelectorAll("input,#gitTab,#localTab,#runGit");
    controls.forEach((el) => (el.disabled = true));

    run.disabled = true;
    panel.querySelector("#clearLocal").disabled = true;
    message.textContent = "Reading selected files…";
    output.replaceChildren();
    try {
      const { files, source } = remote
        ? await githubSnapshot(
            $("#repository").value,
            $("#revision").value.trim(),
            $("#folder").value.trim(),
            supported,
            controller.signal,
            (text) => (message.textContent = text),
          )
        : { files: Array.from(picker.files), source: null };
      const key = source
        ? source.project.toLowerCase() + "/" + source.folder
        : "local";
      const compare = key === lastKey ? lastRevision : "";

      if (!files.length || files.length > 4)
        throw Error("Choose one to four supported files.");
      const docs = new Map(),
        hashes = {};
      for (const file of files) {
        const idx = supported.indexOf(file.name);
        if (idx < 0 || docs.has(idx) || !file.size || file.size > 262144)
          throw Error(
            "Use each listed filename once. Each file must be nonempty and at most 256 KiB.",
          );
        const bytes = await file.arrayBuffer();
        let raw;
        try {
          raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        } catch {
          throw Error("Choose UTF-8 text files.");
        }
        if (!raw.trim() || raw.includes("\0"))
          throw Error("Choose nonempty text files.");
        hashes[file.name] = Array.from(
          new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
          (b) => b.toString(16).padStart(2, "0"),
        ).join("");
        let doc = raw;
        if (idx === 0) {
          // An inert document keeps scripts, custom elements and resource requests inactive.
          const inert = document.implementation.createHTMLDocument("");
          inert.open();
          inert.write(raw);
          inert.close();
          doc = inert;
        } else if (idx === 1 || idx === 2) {
          try {
            doc = JSON.parse(raw);
            if (!doc || typeof doc !== "object" || Array.isArray(doc))
              throw Error();
          } catch {
            throw Error(
              "Use a valid JSON object without comments in " + file.name + ".",
            );
          }
        }
        docs.set(idx, doc);
      }
      const rows = rules.map(([id, index, title, why, test]) => {
        const result = docs.has(index) ? test(docs.get(index)) : undefined;
        const status =
          result === undefined
            ? "Not selected"
            : result === null
              ? "Not applicable"
              : result
                ? "Present"
                : "Review";
        const old = key === lastKey && previous.find((r) => r.id === id);
        const change =
          old?.status === "Review"
            ? result == null
              ? "Not reassessed"
              : result
                ? "Now present"
                : "Still needs review"
            : old?.status === "Present" && result === false
              ? "New review item"
              : "";
        return { id, file: supported[index], title, why, status, change };
      });
      controller.signal.throwIfAborted();
      lastKey = key;
      lastRevision = source?.revision || "";
      previous = rows;
      const issues = rows.filter((r) => r.status === "Review");
      const assessed = rows.filter((r) =>
        ["Review", "Present"].includes(r.status),
      );
      message.textContent =
        assessed.length +
        " of " +
        rows.length +
        " signals checked · " +
        issues.length +
        " to review";
      output.innerHTML =
        '<h3>Local results · readiness unknown</h3><p>These checks look for declarations only. Inherited settings, CSS, JavaScript-rendered content and actual behavior require manual review.</p><div class="row"><button id="exportLocal">Download report</button><button id="reviewLocal">Review investigation prompt</button></div><details open><summary>Results by file</summary>' +
        [...issues, ...rows.filter((r) => r.status !== "Review")]
          .map(
            (r) =>
              "<hr><small>" +
              r.file +
              " · " +
              r.id +
              " · " +
              r.status +
              (r.change ? " · " + r.change : "") +
              "</small><h3>" +
              r.title +
              "</h3>" +
              (r.status === "Review" ? "<p>" + r.why + "</p>" : ""),
          )
          .join("") +
        "</details><p>Choose updated files and run again to compare the same project. Clear before switching projects.</p>";
      if (source) {
        output.querySelector("h3").textContent =
          "GitHub results · readiness unknown";
        const info = document.createElement("p");
        info.textContent =
          source.project +
          (source.folder ? "/" + source.folder : "") +
          " · " +
          source.revision +
          (compare ? " · Compared with " + compare : "") +
          (source.skipped.length
            ? " · Skipped: " + source.skipped.join(" · ")
            : "");
        output.prepend(info);
        output.querySelector("p:last-child").textContent =
          "Choose another revision of the same repository and folder to compare.";
      }
      output.querySelector("#exportLocal").onclick = () =>
        save(
          "local-report.json",
          JSON.stringify(
            { version: 1, source, compare, hashes, rows },
            null,
            2,
          ),
        );
      const promptButton = output.querySelector("#reviewLocal");
      promptButton.disabled = !issues.length;
      promptButton.onclick = () => {
        const body = [
          "Investigate only. No edits. ShipReady local review v1. These source signals need confirmation. Read the repository instructions and check the current branch against these file hashes in an isolated local worktree. Consider inherited settings and existing alternatives.",
          ...(source
            ? [
                "Public GitHub commit " +
                  source.revision +
                  ". Verify the selected folder and filenames independently.",
              ]
            : []),
          ...issues.map(
            (r) =>
              r.id +
              " · " +
              r.file +
              " · " +
              hashes[r.file] +
              " · " +
              r.title +
              ". " +
              r.why,
          ),
          "Preserve UX, records, IDs, APIs, workflows and access controls. Never deploy, expose secrets, touch production or customer data, upgrade or migrate. Report evidence and unknowns in plain language, propose minimal changes, positive, negative and edge tests with synthetic data and rollback. Request approval before changes. Report only checks actually run.",
        ].join("\n\n");
        $("textarea").value = body;
        $("#copy").textContent = "Copy prompt";
        dialog.showModal();
        $("#copy").onclick = async () => {
          try {
            await navigator.clipboard.writeText(body);
            $("#copy").textContent = "Copied";
          } catch {
            $("textarea").select();
          }
        };
        $("#download").onclick = () => save("investigate.txt", body);
      };
    } catch (e) {
      message.textContent = controller.signal.aborted
        ? controller.signal.reason === "cancel"
          ? "Review canceled."
          : "Review timed out. Try local files."
        : e.message;
    } finally {
      clearTimeout(timeout);
      stop.hidden = true;
      controls.forEach((el) => (el.disabled = false));
      run.disabled = false;
      panel.querySelector("#clearLocal").disabled = false;
      picker.value = "";
    }
  }
}
localReview();
