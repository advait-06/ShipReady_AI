"""Build an allowlisted static Amplify Hosting artifact."""

import json
from pathlib import Path
import shutil

import audit
import prompts
import model_assets


def build():
    model_assets.prepare()
    dest = Path("dist")
    (dest / "web").mkdir(parents=True, exist_ok=True)
    html = (
        Path("web/index.html")
        .read_text()
        .replace("Local workspace", "Browser preview")
        .replace("Offline workspace", "Browser preview")
    )
    html = html.replace(
        "<head>",
        """<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'self' https://api.github.com; worker-src 'self'; frame-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; base-uri 'none'; form-action 'none'">""",
    )
    cloud = json.loads(Path("cloud/config.json").read_text())
    html = html.replace(
        "https://api.github.com;",
        "https://api.github.com " + cloud["LoginUrl"] + " " + cloud["ApiUrl"] + ";",
    )
    html = html.replace(
        '<script defer src="/web/local.js">',
        '<script defer src="/web/account.js"></script><script defer src="/web/local.js">',
    )
    (dest / "web/account.js").write_text(
        Path("web/account.js").read_text()
        + "\nwindow.offerSave=reportsAccount("
        + json.dumps(cloud)
        + ");"
    )
    (dest / "index.html").write_text(html)
    extras = [
        "web/pilot.js",
        "web/measure.js",
        "web/visual.js",
        "web/inference.js",
        "web/coach.js",
        *["web/model/" + name for name in model_assets.ASSETS],
    ]
    (dest / "web/model").mkdir(exist_ok=True)
    for path in extras:
        shutil.copy(path, dest / path)
    shutil.copy("web/github.js", dest / "web")
    shutil.copy("web/local.js", dest / "web")
    shutil.copy("web/style.css", dest / "web")
    app = Path("web/app.js").read_text()
    app = (
        app[: app.index("async function api(")]
        + Path("preview.js").read_text()
        + "\n"
        + app[app.index("function save(") :]
    )
    reports = {}
    for ref in ("original", "revised"):
        for context in ("Web", "Internal"):
            for budget in (4, 20):
                state = audit.run(ref, context, budget, lambda s: True)
                if state["status"] not in ("complete", "partial"):
                    raise ValueError()
                reports[f"{ref}-{context}-{budget}"] = state
    config = dict(reports=reports, adapters=prompts.PLATFORMS)
    (dest / "web/app.js").write_text(
        "const preview=" + json.dumps(config) + ";\n" + app
    )
    import zipfile

    with zipfile.ZipFile(
        dest / "shipready-check.zip", "w", zipfile.ZIP_DEFLATED
    ) as package:
        for name in ["manifest.json", "popup.html", "popup.js"]:
            package.write(Path("extension") / name, name)
        package.write("web/measure.js", "measure.js")
    with zipfile.ZipFile("amplify-preview.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for name in (
            *extras,
            "shipready-check.zip",
            "web/account.js",
            "index.html",
            "web/style.css",
            "web/app.js",
            "web/local.js",
            "web/github.js",
        ):
            z.write(dest / name, name)


if __name__ == "__main__":
    build()
