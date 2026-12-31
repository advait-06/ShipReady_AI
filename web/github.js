// Public, read-only GitHub REST transport. Do not follow URLs in API responses.
async function githubSnapshot(input, ref, folder, names, signal, update) {
  const match = input
    .trim()
    .match(
      /^(?:https:\/\/github\.com\/)?([a-z0-9][a-z0-9-]{0,38})\/([a-z0-9_.-]{1,104})\/?$/i,
    );
  const validPart = (p) =>
    /^[a-z0-9_.-]{1,100}$/i.test(p) && p !== "." && p !== "..";
  const repo = match?.[2].replace(/\.git$/i, "");
  if (!match || !repo || !validPart(repo))
    throw Error(
      "Enter owner/repository or a public https://github.com repository URL.",
    );
  const project = match[1] + "/" + repo;
  const dirs = folder ? folder.split("/") : [];
  if (dirs.length > 3 || !dirs.every(validPart))
    throw Error("Use up to three folder names, such as apps/web.");
  if (ref && (ref.length > 100 || !ref.split("/").every(validPart)))
    throw Error("Use a branch name, tag or commit SHA.");
  const sha = (value) => {
    if (!/^[a-f0-9]{40}$/.test(value))
      throw Error("GitHub returned an invalid revision.");
    return value;
  };
  let remaining = 4194304;
  async function read(path) {
    let response;
    try {
      response = await fetch("https://api.github.com/repos/" + project + path, {
        credentials: "omit",
        redirect: "error",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        signal,
        headers: { Accept: "application/vnd.github+json" },
      });
    } catch {
      throw Error(
        "GitHub could not be reached. Check the repository address or try local files.",
      );
    }
    if ([403, 429].includes(response.status))
      throw Error(
        "GitHub declined the request or reached its public rate limit. Try later or choose local files.",
      );
    if (!response.ok)
      throw Error(
        "Public repository or revision unavailable. Check its spelling and make sure it has a commit.",
      );
    const reader = response.body.getReader(),
      chunks = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      remaining -= value.length;
      if (total > 1048576 || remaining < 0) {
        await reader.cancel();
        throw Error(
          "GitHub response exceeds the review limit. Try local files.",
        );
      }
      chunks.push(value);
    }
    try {
      return JSON.parse(await new Blob(chunks).text());
    } catch {
      throw Error("GitHub returned unreadable metadata.");
    }
  }
  update("Resolving the selected revision…");
  const commit = await read("/commits/" + encodeURIComponent(ref || "HEAD"));
  const revision = sha(commit.sha);
  let tree = sha(commit.commit?.tree?.sha),
    entries;
  for (let i = 0; i <= dirs.length; i++) {
    update("Checking the selected folder…");
    const data = await read("/git/trees/" + tree);
    if (data.sha !== tree || data.truncated || !Array.isArray(data.tree))
      throw Error("The folder listing is incomplete. Choose local files.");
    entries = data.tree;
    if (i < dirs.length) {
      const dir = entries.find(
        (e) => e.path === dirs[i] && e.type === "tree" && e.mode === "040000",
      );
      if (!dir) throw Error("Folder unavailable at this revision.");
      tree = sha(dir.sha);
    }
  }
  // Only follow standard project folders. Never recurse into arbitrary paths.
  const locations = new Map(
    entries.map((e) => [e.path, { entry: e, prefix: "" }]),
  );
  async function child(list, name, prefix) {
    const dir = list.find(
      (e) => e.path === name && e.mode === "040000" && e.type === "tree",
    );
    if (!dir) return [];
    const data = await read("/git/trees/" + sha(dir.sha));
    if (data.sha !== dir.sha || data.truncated || !Array.isArray(data.tree))
      throw Error("Incomplete project folder. Try local files.");
    for (const entry of data.tree) {
      if (names.slice(4).includes(entry.path) && !locations.has(entry.path))
        locations.set(entry.path, { entry, prefix: prefix + name + "/" });
    }
    return data.tree;
  }
  const src = await child(entries, "src", "");
  await child(entries, "app", "");
  await child(src, "app", "src/");
  const files = [],
    skipped = [];
  for (const name of names) {
    const { entry, prefix } = locations.get(name) || {};
    if (!entry) {
      if (names.indexOf(name) < 4) skipped.push(name + " missing");
      continue;
    }
    if (
      entry.type !== "blob" ||
      !["100644", "100755"].includes(entry.mode) ||
      !Number.isInteger(entry.size) ||
      entry.size <= 0 ||
      entry.size > 262144
    ) {
      skipped.push(name + " unsupported type or size");
      continue;
    }
    update("Reading " + name + " at " + revision.slice(0, 8) + "…");
    const blob = await read("/git/blobs/" + sha(entry.sha));
    if (
      blob.sha !== entry.sha ||
      blob.encoding !== "base64" ||
      blob.size !== entry.size
    )
      throw Error("File metadata changed. Try again.");
    const bytes = Uint8Array.from(atob(blob.content), (c) => c.charCodeAt(0));
    if (bytes.length !== entry.size) throw Error("Incomplete file response.");
    files.push(new File([bytes], prefix + name));
  }
  if (!files.length)
    throw Error("No supported files in this folder. " + skipped.join(" · "));
  return { files, source: { project, folder, revision, skipped } };
}
