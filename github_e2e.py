"""Browser contract tests with synthetic GitHub responses."""

import os
import base64
import json
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    for width in (1280, 375):
        page = b.new_page(viewport={"width": width, "height": 850})
        page.set_default_timeout(10000)
        page.goto(os.getenv("SHIPREADY_TEST_URL", "http://127.0.0.1:8094"))
        page.click('[data-start="gitTab"]')
        page.get_by_text("Choose a specific version or folder").click()
        requests = []
        pending = []
        state = "original"

        def mock(route):
            req = route.request
            requests.append(req.url)
            assert req.url.startswith("https://api.github.com/repos/test/demo/")
            assert req.method == "GET" and "authorization" not in req.headers
            path = req.url.split("/demo/")[1]
            data = (
                b"<style>main{width:750px}</style><main>PRIVATE_EXAMPLE</main>"
                b"<img src='/not-requested'><script>parent.didRun=true</script>"
                if state == "original"
                else b"<img alt='text'>"
            )
            sha = "a" * 40 if state == "original" else "b" * 40
            header = {"Access-Control-Allow-Origin": "*"}
            if state == "limit":
                return route.fulfill(status=429, headers=header)
            if state == "cancel":
                pending.append(route)
                return
            if path.startswith("commits/"):
                result = dict(sha=sha, commit=dict(tree=dict(sha="1" * 40)))
            elif path == "git/trees/" + "1" * 40 and not quick:
                result = dict(
                    sha="1" * 40,
                    tree=[dict(path="web", mode="040000", type="tree", sha="2" * 40)],
                )
            elif path == "git/trees/" + "2" * 40 or (
                quick and path == "git/trees/" + "1" * 40
            ):
                result = dict(
                    sha=("1" if quick else "2") * 40,
                    truncated=state == "truncated",
                    tree=[
                        dict(
                            path="index.html",
                            type="blob",
                            mode="100644",
                            sha=sha,
                            size=len(data),
                        ),
                        dict(path="src", type="tree", mode="040000", sha="3" * 40),
                        dict(path="README.md", type="blob", mode="120000", size=4),
                        dict(
                            path="package.json", type="blob", mode="100644", size=300000
                        ),
                    ],
                )
            elif path == "git/trees/" + "3" * 40:
                result = dict(
                    sha="3" * 40,
                    tree=[
                        dict(
                            path="App.tsx",
                            type="blob",
                            mode="100644",
                            size=len(data),
                            sha=sha,
                        )
                    ],
                )
            else:
                assert path == "git/blobs/" + sha
                result = dict(
                    sha=sha,
                    encoding="base64",
                    content=base64.b64encode(data).decode(),
                    size=len(data),
                )
            route.fulfill(json=result, headers=header)

        page.route("https://api.github.com/**", mock)

        def run():
            page.click("#runGit")
            page.wait_for_selector("#runGit:enabled")
            return page.text_content("#local")

        quick = True
        page.click("#home")
        page.fill("#quickLink", "https://github.com/test/demo")
        page.check("#quickPermission")
        page.click("#quickReview .primary")
        page.wait_for_selector("#runGit:enabled")
        assert page.is_visible("[data-review=LAYOUT_overflow]")
        quick = False
        requests.clear()
        page.uncheck("#approved")
        assert "Confirm permission" in run()
        page.check("#approved")
        page.fill("#repository", "test/demo")
        page.fill("#folder", "../web")
        assert "three folder" in run() and not requests
        page.fill("#folder", "web")
        first = run()
        assert (
            "ALT · Review" in first
            and "unsupported type" in first
            and len(requests) == 6
        ), first
        assert "Phone · The page scrolls sideways" in first, first
        assert not page.evaluate("window.didRun")
        page.click("#reviewLocal")
        assert "LAYOUT_overflow" in page.input_value("textarea")
        assert "PRIVATE_EXAMPLE" not in page.input_value("textarea")
        page.keyboard.press("Escape")
        state = "new"
        page.fill("#revision", "new")
        assert "Now present" in run()
        with page.expect_download() as d:
            page.get_by_text("All checks and technical details").click()
            page.click("#exportLocal")
        report = json.loads(d.value.path().read_text())
        assert (
            report["source"]["revision"] == "b" * 40 and report["compare"] == "a" * 40
        )
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        state = "limit"
        assert "rate limit" in run()
        state = "truncated"
        assert "incomplete" in run()
        state = "cancel"
        page.click("#runGit")
        page.click("#stopGit")
        page.get_by_text("Review canceled.").wait_for()
        for route in pending:
            route.abort()
        page.close()
        print(width, "GitHub checks passed")
