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
        p.click('[data-start="localTab"]')
        calls = []
        p.on("request", lambda r: calls.append(r.url))

        def check(files):
            p.set_input_files("#local input[type=file]", files)
            p.click("#runLocal")
            p.wait_for_selector("#runLocal:enabled")
            return p.text_content("#local")

        def fixture(ref):
            return [
                "fixtures/" + ref + "/" + name
                for name in ["index.html", "package.json", "tsconfig.json", "README.md"]
            ]

        first = check(fixture("original"))
        assert "17 of 20" in first and "ALT · Review" in first
        second = check(fixture("revised"))
        assert "Now present" in second and "0 to review" in second, second

        def file(name, data):
            return dict(name=name, mimeType="text/plain", buffer=data)

        broken = b'<button></button><input><a href="/"></a><iframe></iframe><video></video><table></table>'
        result = check([file("index.html", broken)])
        for rule in ("BUTTON", "FIELD", "LINK", "FRAME", "CAPTION", "TABLE", "DESC"):
            assert rule + " · Review" in result
        fixed = b'<meta name="description" content="Notes"><button>Save</button><label>Title<input></label><a href="/">Home</a><iframe title="Map"></iframe><video><track kind="captions" src="example.vtt"></video><table><tr><th>Price</th></tr></table>'
        result = check([file("index.html", fixed)])
        for rule in ("BUTTON", "FIELD", "LINK", "FRAME", "CAPTION", "TABLE", "DESC"):
            assert rule + " · Present" in result
        with p.expect_download() as plain:
            p.click("#summaryLocal")
        assert "Now present" in plain.value.path().read_text()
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
        p.click("[data-review=ALT]")
        assert "ALT" in p.input_value("textarea") and "SIZE ·" not in p.input_value(
            "textarea"
        )
        p.keyboard.press("Escape")
        p.click("#reviewLocal")
        assert marker not in p.input_value("textarea")
        p.keyboard.press("Escape")
        with p.expect_download() as d:
            p.get_by_text("All checks and technical details").click()
            p.click("#exportLocal")
        report = d.value.path().read_text()
        assert marker not in report and len(json.loads(report)["rows"]) == 20
        assert "valid JSON" in check([file("package.json", b"bad")])
        p.click("#localOptions summary")
        assert "256 KB" in p.inner_text("#localOptions details")
        assert "nonempty" in check([file("README.md", b"x" * 262145)])
        assert "nonempty" in check([file("other.md", b"test")])
        assert not p.evaluate("window.ran") and not calls, calls
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        print(width, "local review passed")
        p.close()
