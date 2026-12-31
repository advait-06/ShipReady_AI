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
    "App.tsx",
    "App.jsx",
    "page.tsx",
    "page.jsx",
    "main.tsx",
    "main.jsx",
    "index.tsx",
    "index.jsx",
  ];
  let previous = [],
    dispose = () => {};
  function every(selector, test) {
    return (d) => {
      const items = d.querySelectorAll(selector);
      return items.length ? [...items].every(test) : null;
    };
  }
  function named(el) {
    return !!(
      el.textContent.trim() ||
      el.getAttribute("aria-label")?.trim() ||
      el
        .getAttribute("aria-labelledby")
        ?.split(/\s+/)
        .some((id) =>
          el.ownerDocument.getElementById(id)?.textContent.trim(),
        ) ||
      el.querySelector("img[alt]")?.alt.trim()
    );
  }
  const rules = [
    [
      "BUTTON",
      0,
      "Make every button easy to understand",
      "People may not know what to click. Give each button a clear action name like “Save note”.",
      every("button", named),
    ],
    [
      "FIELD",
      0,
      "Explain what each box is for",
      "People using a screen reader may hear an empty box. Add a label such as “Email address” and try listening to the form.",
      every(
        "input:not([type=hidden],[type=submit],[type=button],[type=reset],[type=image]),select,textarea",
        (e) =>
          !!(
            e.getAttribute("aria-label")?.trim() ||
            e
              .getAttribute("aria-labelledby")
              ?.split(/\s+/)
              .some((id) =>
                e.ownerDocument.getElementById(id)?.textContent.trim(),
              ) ||
            Array.from(e.labels || []).some((label) => label.textContent.trim())
          ),
      ),
    ],
    [
      "LINK",
      0,
      "Tell people where links go",
      "Give each link a name that makes sense on its own. Check it with images turned off.",
      every("a[href]", named),
    ],
    [
      "FRAME",
      0,
      "Name embedded content",
      "A video or map can be hard to identify. Give each embedded frame a short title.",
      every("iframe", (e) => !!e.title.trim()),
    ],
    [
      "CAPTION",
      0,
      "Check videos for captions",
      "People watching without sound may miss spoken words. Check for captions and try the video on mute.",
      every("video", (e) => !!e.querySelector('track[kind="captions"][src]')),
    ],
    [
      "TABLE",
      0,
      "Explain the columns in tables",
      "Give data tables clear header cells so readers can follow each row.",
      every("table", (e) => !!e.querySelector("th")?.textContent.trim()),
    ],
    [
      "DESC",
      0,
      "Describe the page for search results",
      "Visitors may have to guess what your page offers. Add a short summary of what people can do here.",
      (d) => !!d.querySelector('meta[name="description"]')?.content.trim(),
    ],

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
      "Text may look tiny on a phone. Ask your AI to fit the page to the screen, then try reading it without zooming.",
      (d) =>
        Array.from(d.querySelectorAll('meta[name="viewport"]')).some((m) =>
          /\bwidth\s*=\s*device-width\b/i.test(m.content),
        ),
    ],
    [
      "MAIN",
      0,
      "Identify the main content",
      "Mark the main part of the page so people can skip repeated menus.",
      (d) => d.querySelectorAll('main,[role="main"]').length === 1,
    ],
    [
      "HEADING",
      0,
      "Introduce the page",
      "Add a clear heading that tells visitors where they are.",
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
      "Reserve space for photos so nearby buttons stay put while images load.",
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
      "Ask your AI whether the app checks for the wrong kind of data, such as words where a number belongs.",
      (d) => d.compilerOptions?.strict === true,
    ],
    [
      "RETURN",
      2,
      "Check missing return values",
      "Ask your AI to check what happens when an action has no result. The app should tell people what to do next.",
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
    dispose();
    dispose = () => {};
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
  $("#tryCoach").onclick = () => review(false, true);
  async function review(remote, example = false) {
    if (remote && !$("#approved").checked) {
      message.textContent = "Confirm permission before reading GitHub.";
      return;
    }
    dispose();
    dispose = () => {};
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort("timeout"), 30000);
    stop.onclick = () => controller.abort("cancel");
    stop.hidden = !remote;
    const controls = panel.querySelectorAll(
      "input,#gitTab,#localTab,#runGit,#tryCoach",
    );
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
        : {
            files: example
              ? [
                  new File(
                    [
                      "# Salon appointments\nChoose a time, book a haircut and reschedule a booking.",
                    ],
                    "README.md",
                  ),
                  new File(
                    [
                      "export function App(){\n return <button>Book now</button>\n}",
                    ],
                    "App.tsx",
                  ),
                ]
              : Array.from(picker.files),
            source: null,
          };
      const key = source
        ? source.project.toLowerCase() + "/" + source.folder
        : example
          ? "sample"
          : "local";
      const compare = key === lastKey ? lastRevision : "";

      if (!files.length || files.length > 12)
        throw Error("Choose one to twelve supported files.");
      const texts = new Map();
      const docs = new Map(),
        hashes = {};
      for (const file of files) {
        const idx = supported.indexOf(
          remote ? file.name.split("/").pop() : file.name,
        );
        if (idx < 0 || docs.has(idx) || !file.size || file.size > 262144)
          throw Error(
            "Use each listed filename once. Each file must be nonempty and at most 256 KB.",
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
        texts.set(file.name, raw);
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
      const preview = remote ? await previewRepository(docs.get(0)) : null;
      controller.signal.throwIfAborted();
      lastKey = key;
      lastRevision = source?.revision || "";
      previous = rows;
      const issues = [...(preview?.findings || []), ...rows.filter((r) => r.status === "Review")];
      const assessed = rows.filter((r) =>
        ["Review", "Present"].includes(r.status),
      );
      message.textContent =
        assessed.length +
        " of " +
        rows.length +
        " file checks applied · " +
        issues.length +
        " to review";
      output.innerHTML = `<h3>${!assessed.length && !issues.length ? "No basic checks apply to these files" : issues.length ? "What to check first" : "No concerns in the checks that ran"}</h3>
      <p>${preview?.note || "We checked your files. Try the running app to confirm these suggestions."}</p>
      <div class="row"><button class="primary" id="reviewLocal">Get a prompt for all improvements</button><button id="summaryLocal">Save a simple report</button></div>
      ${issues.map((r, i) => `<hr><small>${i + 1} · ${r.change || "Check this"}</small><h3>${r.title}</h3><p>${r.why}</p><button data-review="${r.id}">Get a prompt for this</button>`).join("")}
      ${remote ? "<h3>Before you launch</h3><p>Security needs a separate review. Confirm that private keys stay on the server, each person can only access their own data, and backups work. We didn’t test these protections.</p>" : ""}
      <details><summary>All checks and technical details</summary><button id="exportLocal">Download data</button>${rows.map((r) => "<hr><small>" + r.file + " · " + r.id + " · " + r.status + (r.change ? " · " + r.change : "") + "</small><p>" + r.title + "</p>").join("")}</details>
      <p>Choose updated files and run again to compare the same project. Clear before switching projects.</p>`;
      const details = output.querySelector("details");
      output.querySelector("#summaryLocal").onclick = () =>
        save(
          "my-review.txt",
          [
            "ShipReady review",
            message.textContent,
            preview?.note || "Files only. Test the running app before release.",
            ...issues.map((r, i) => i + 1 + ". " + r.title + "\n" + r.why),
            ...rows
              .filter((r) => r.change)
              .map((r) => r.title + " — " + r.change),
          ].join("\n\n"),
        );
      if (source) {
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
        details.prepend(info);
        output.querySelector("p:last-child").textContent =
          "Choose another revision of the same repository and folder to compare.";
      }
      output.querySelector("#exportLocal").onclick = () =>
        save(
          "local-report.json",
          JSON.stringify(
            { version: 1, source, compare, hashes, rows, preview },
            null,
            2,
          ),
        );
      if (example)
        message.textContent =
          "Sample salon app · No personal files used. Select Run AI review below.";
      window.offerSave?.(
        output,
        example ? "sample" : remote ? "github" : "local",
        rows,
      );
      dispose = reviewCoach(output, texts, hashes, source, issues, example);
      output.scrollIntoView({ block: "start" });
      const promptButton = output.querySelector("#reviewLocal");
      promptButton.hidden = !issues.length;
      promptButton.onclick = () => ask(issues);
      output
        .querySelectorAll("[data-review]")
        .forEach(
          (b) =>
            (b.onclick = () =>
              ask(issues.filter((r) => r.id === b.dataset.review))),
        );
      function ask(selected) {
        const body = [
          "Investigate only. No edits. ShipReady local review v1. These source signals need confirmation. Read the repository instructions and check the current branch against these file hashes in an isolated local worktree. Consider inherited settings and existing alternatives.",
          ...(source
            ? [
                "Public GitHub commit " +
                  source.revision +
                  ". Verify the selected folder and filenames independently.",
              ]
            : []),
          ...selected.map(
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
        $("#copy").textContent = "Copy message";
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
      }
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
