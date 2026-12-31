"""Build an allowlisted static Amplify Hosting artifact."""

import json
from pathlib import Path
import shutil

import audit
import prompts


def build():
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
        """<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src https://api.github.com; script-src 'self'; style-src 'self'; base-uri 'none'; form-action 'none'">""",
    )
    (dest / "index.html").write_text(html)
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
    for old, new in {
        "LOCAL DEMO": "HOSTED PREVIEW",
        "Try a release review": "Explore precomputed release reports",
        "Local records expire after 24 hours.": "History stays in this browser tab for this session.",
        "I approve local checks on this fixture only.": "I understand these reports were generated at build time.",
        "Start audit": "Open report",
        "New fixture audit": "Explore a fixture",
        "Re-audit": "Compare another version",
        "Run the revised fixture": "Open the revised fixture",
        "Inspection budget": "Report scope",
        "Saved locally": "Saved locally",
    }.items():
        app = app.replace(old, new)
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

    with zipfile.ZipFile("amplify-preview.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for name in (
            "index.html",
            "web/style.css",
            "web/app.js",
            "web/local.js",
            "web/github.js",
        ):
            z.write(dest / name, name)


if __name__ == "__main__":
    build()
