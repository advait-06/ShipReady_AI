from pathlib import Path
from audit import run
import json

if __name__ == "__main__":
    s = run("original", "Web", 20, lambda state: True)
    Path("docs/sample.json").write_text(json.dumps(s, indent=2) + "\n")
    lines = [
        "# Field Notes · fictional fixture",
        f"**{s['verdict']}** · {s['coverage']:.1f}% coverage · {s['score']:.1f}/100 on assessed checks only.",
        "The first three items deserve attention before release. Only the local source was inspected. Safety, data handling and live behavior remain unknown.",
        f"Snapshot `{s['revision']}`",
    ]
    for r in sorted([r for r in s["rows"] if "kind" in r], key=lambda x: x["priority"]):
        lines.extend(
            [
                f"## {r['priority']} · {r['title']}",
                f"{r['kind']} · {r['confidence']} confidence · {r['effort']} effort · {r['risk']} change risk",
                r["reason"] + " " + r["impact"],
                r["action"],
                f"Static v1 · {r['id']} · {r['path']} line {r['line']}",
            ]
        )
    Path("docs/sample.md").write_text("\n\n".join(lines) + "\n")
