DOMAINS = {
    "Security & identity": (20, [4, 5, 6, 25]),
    "Data & privacy": (15, [7, 8, 23, 24]),
    "Code & architecture": (15, [1, 2, 3, 26, 9]),
    "Reliability & operations": (15, [17, 20, 19, 21, 22]),
    "Test quality": (10, [18]),
    "UX & accessibility": (10, [12, 13, 14, 15]),
    "Performance & cost": (8, [10, 11, 30]),
    "Product & business": (7, [27, 28, 29, 16]),
}


def score(rows):
    domains = {}
    earned = covered = assessed = total = 0
    blockers = []
    for name, (weight, cats) in DOMAINS.items():
        group = {
            r["id"]: r
            for r in rows
            if r["category"] in cats and r["status"] != "not_applicable"
        }
        pool = sum(r["weight"] for r in group.values())
        if not pool:
            continue
        done = [r for r in group.values() if r["status"] in ("pass", "fail")]
        blockers.extend(
            r["id"] for r in done if r["status"] == "fail" and r.get("essential")
        )
        n = sum(r["weight"] for r in done)
        value = (
            100 * sum(r["weight"] for r in done if r["status"] == "pass") / n
            if n
            else None
        )
        domains[name] = dict(weight=weight, score=value, coverage=100 * n / pool)
        total += weight
        covered += weight * n / pool
        if n:
            earned += weight * value
            assessed += weight
    coverage = 100 * covered / total if total else 0
    unknown = coverage < 70 or any(
        not domains.get(k, {}).get("coverage") for k in list(DOMAINS)[:2]
    )
    return dict(
        version=1,
        domains=domains,
        coverage=coverage,
        score=earned / assessed if assessed else None,
        blockers=blockers,
        verdict="Release blocked"
        if blockers
        else "Readiness unknown"
        if unknown
        else "Review results",
    )
