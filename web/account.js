// Hosted login (authorization code + PKCE). Access token is kept in memory only.
function reportsAccount(config) {
  const { ApiUrl, ClientId, LoginUrl } = config;
  const redirect = location.origin + "/";
  const auth = document.querySelector("#account");
  const panel = document.querySelector("#historyPanel");
  const msg = panel.querySelector("[role=status]");
  const list = panel.querySelector("#savedReviews");
  const signout = panel.querySelector("#signout");
  const reload = panel.querySelector("#reloadHistory");
  const callback = new URLSearchParams(location.search);
  const storage = "shipready-login-v1";
  const labels = {
    BUTTON: "Button names",
    FIELD: "Form labels",
    LINK: "Link names",
    FRAME: "Embedded content",
    CAPTION: "Video captions",
    TABLE: "Table headings",
    DESC: "Search description",
    LANG: "Page language",
    TITLE: "Tab title",
    VIEW: "Phone layout",
    MAIN: "Main content",
    HEADING: "Page heading",
    ALT: "Photo descriptions",
    SIZE: "Image size",
    TEST: "Test command",
    BUILD: "Build command",
    NODE: "Supported Node versions",
    STRICT: "Data types",
    RETURN: "Missing results",
    SETUP: "Setup instructions",
  };
  let access = "",
    poll,
    epoch = 0;
  function encode(bytes) {
    return btoa(String.fromCharCode(...bytes))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "");
  }
  function random() {
    return encode(crypto.getRandomValues(new Uint8Array(32)));
  }
  function saveNotice(text) {
    msg.textContent = text;
    panel.hidden = false;
  }
  function reset() {
    access = "";
    epoch++;
    clearTimeout(poll);
    list.replaceChildren();
    signout.hidden = reload.hidden = true;
    auth.textContent = "Sign in";
  }
  async function login(pending) {
    const state = random(),
      verifier = random();
    const challenge = encode(
      new Uint8Array(
        await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(verifier),
        ),
      ),
    );
    sessionStorage.setItem(
      storage,
      JSON.stringify({ state, verifier, at: Date.now(), pending }),
    );
    const params = new URLSearchParams({
      response_type: "code",
      scope: "openid email",
      client_id: ClientId,
      redirect_uri: redirect,
      state,
      code_challenge_method: "S256",
      code_challenge: challenge,
    });
    location.assign(LoginUrl + "/oauth2/authorize?" + params);
  }
  async function request(path = "", method = "GET", body) {
    if (!access) throw Error("Please sign in first.");
    const response = await fetch(ApiUrl + "/reports" + path, {
      method,
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      headers: {
        Authorization: "Bearer " + access,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (response.status === 401 || response.status === 403) {
      reset();
      throw Error("Your session ended. Please sign in again.");
    }
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw Error(
        data.error ||
          (response.status === 429
            ? "Please wait a few seconds before retrying."
            : "Couldn’t reach saved reports. Try again."),
      );
    }
    return response.json();
  }
  function failure(e) {
    saveNotice(
      e instanceof TypeError
        ? "Can’t connect right now. Try again later."
        : e.message,
    );
  }
  function node(tag, text, parent) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  async function refresh(attempt = 0) {
    clearTimeout(poll);
    const stamp = ++epoch;
    const { items, used, limit, reset: until } = await request();
    if (stamp !== epoch) return;
    list.replaceChildren();
    saveNotice(
      used +
        " of " +
        limit +
        " daily saves used. Resets " +
        new Date(until * 1000).toLocaleString() +
        ". Reports expire after 30 days.",
    );
    pilotDashboard(list, items, labels, used, limit);
    if (!items.length)
      node(
        "p",
        "No saved reviews yet. Run a file check and choose Save to my account.",
        list,
      );
    for (const item of items) {
      const d = node("details", "", list);
      const title =
        { sample: "Sample", github: "GitHub", local: "Local files" }[
          item.kind
        ] +
        " · " +
        new Date(item.created * 1000).toLocaleString();
      const summary = item.summary;
      node(
        "summary",
        title +
          " · " +
          (summary
            ? summary.review + " to review"
            : item.phase === "queued"
              ? "Preparing summary…"
              : "Summary delayed"),
        d,
      );
      if (summary)
        node(
          "p",
          summary.checked +
            " checks applied. " +
            (summary.first.length
              ? "Start with " +
                summary.first.map((k) => labels[k]).join(", ") +
                "."
              : "No concerns in the checks that ran."),
          d,
        );
      const ul = node("ul", "", d);
      for (const [code, value] of Object.entries(item.results))
        if (value === "Review" || value === "Present")
          node("li", labels[code] + " — " + value, ul);
      node("button", "Download", d).onclick = () =>
        save("saved-review.json", JSON.stringify(item, null, 2));
      node("button", "Delete", d).onclick = async () => {
        if (!confirm("Delete this saved report?")) return;
        try {
          await request("/" + item.id, "DELETE");
          await refresh();
        } catch (e) {
          failure(e);
        }
      };
    }
    if (attempt < 5 && items.some((i) => i.phase === "queued"))
      poll = setTimeout(() => refresh(attempt + 1).catch(failure), 3000);
  }
  async function storeReport({ id, body }) {
    saveNotice("Saving your check results…");
    await request("/" + id, "PUT", body);
    saveNotice("Saved. Preparing your summary…");
    await refresh();
  }
  auth.hidden = false;
  auth.onclick = () =>
    access ? refresh().catch(failure) : login(null).catch(failure);
  reload.onclick = () => refresh().catch(failure);
  panel.querySelector("#closeHistory").onclick = () => {
    panel.hidden = true;
    clearTimeout(poll);
    epoch++;
  };
  signout.onclick = () => {
    reset();
    sessionStorage.removeItem(storage);
    location.assign(
      LoginUrl +
        "/logout?" +
        new URLSearchParams({ client_id: ClientId, logout_uri: redirect }),
    );
  };
  async function finish() {
    if (!callback.has("code") && !callback.has("error")) return;
    history.replaceState(null, "", "/");
    const saved = JSON.parse(sessionStorage.getItem(storage) || "null");
    sessionStorage.removeItem(storage);
    if (
      !saved ||
      saved.state !== callback.get("state") ||
      !callback.get("code") ||
      Date.now() - saved.at > 900000
    )
      throw Error("Sign-in was interrupted. Try signing in again.");
    saveNotice("Completing sign-in…");
    const response = await fetch(LoginUrl + "/oauth2/token", {
      method: "POST",
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: ClientId,
        redirect_uri: redirect,
        code: callback.get("code"),
        code_verifier: saved.verifier,
      }),
    });
    if (!response.ok) throw Error("Sign-in couldn’t finish. Please try again.");
    const data = await response.json();
    if (!data.access_token) throw Error("No account session. Try again.");
    access = data.access_token;
    auth.textContent = "My reports";
    signout.hidden = reload.hidden = false;
    setTimeout(
      () => {
        reset();
        saveNotice("Sign in again to view reports.");
      },
      Math.min(data.expires_in || 3600, 3600) * 1000,
    );
    if (saved.pending) await storeReport(saved.pending);
    else await refresh();
  }
  finish().catch(failure);
  return function offer(parent, kind, rows) {
    const box = node("div", "", parent);
    const button = node("button", "Save to my account", box);
    node(
      "p",
      "Saves the check results and review type for 30 days. Files, links and AI text stay out of your account. Signing in reloads the page.",
      box,
    );
    const pending = {
      id: crypto.randomUUID(),
      body: {
        kind,
        results: Object.fromEntries(rows.map((r) => [r.id, r.status])),
      },
    };
    button.onclick = async () => {
      button.disabled = true;
      try {
        if (!access) {
          await login(pending);
          return;
        }
        await storeReport(pending);
        button.textContent = "Saved to my account";
      } catch (e) {
        button.disabled = false;
        failure(e);
      }
      panel.scrollIntoView();
    };
  };
}
