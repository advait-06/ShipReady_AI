"""Exercise the local review with synthetic files only."""

import json
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    for width in [1280, 375]:
        p = b.new_page(viewport=dict(width=width, height=850))
        p.set_default_timeout(8000)
        p.goto(
            os.getenv("SHIPREADY_TEST_URL", "http://127.0.0.1:8091/"),
            wait_until="networkidle",
        )
        calls = []
        p.on("request", lambda r: calls.append(r.url))

        def check(files):
            p.set_input_files("#local input[type=file]", files)
            p.click("#runLocal")
            p.wait_for_selector("#runLocal:enabled")
            return p.inner_text("#local")

        def fixture(ref):
            return [
                "fixtures/" + ref + "/" + name
                for name in ["index.html", "package.json", "tsconfig.json", "README.md"]
            ]

        first = check(fixture("original"))
        assert "13 of 13" in first and "ALT · Review" in first
        second = check(fixture("revised"))
        assert "Now present" in second and "0 to review" in second, second

        def file(name, data):
            return dict(name=name, mimeType="text/plain", buffer=data)

        marker = "PRIVATE_SAMPLE_007"
        check(
            [
                file(
                    "index.html",
                    b'<script>window.ran=true</script><img src="/unexpected"><iframe src="/frame"></iframe>'
                    + marker.encode(),
                )
            ]
        )
        p.click("#reviewLocal")
        assert marker not in p.input_value("textarea")
        p.keyboard.press("Escape")
        with p.expect_download() as d:
            p.click("#exportLocal")
        report = d.value.path().read_text()
        assert marker not in report and len(json.loads(report)["rows"]) == 13
        assert "valid JSON" in check([file("package.json", b"bad")])
        assert "256 KiB" in p.inner_text("#localOptions label")
        assert "nonempty" in check([file("README.md", b"x" * 262145)])
        assert "nonempty" in check([file("other.md", b"test")])
        assert not p.evaluate("window.ran") and not calls, calls
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        print(width, "local review passed")
        p.close()
