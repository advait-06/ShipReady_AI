import os
import json
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    for width in [375, 1280]:
        p = b.new_page(viewport={"width": width, "height": 900})
        p.set_default_timeout(15000)
        p.on("pageerror", lambda e: print(e))
        p.goto(os.getenv("SHIPREADY_TEST_URL", "http://127.0.0.1:8099"))
        p.click('[data-start="visual"]')
        p.click("#visualDemo")
        p.wait_for_selector("#visualResults article")
        t = p.inner_text("#visualResults")
        print(t[:300])
        assert (
            t.count("scrolls sideways") == 1
            and t.count("blend into") == 3
            and t.count("missing names") == 3
        )
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        result = p.evaluate("measurePage()")

        def select(data):
            p.set_input_files(
                "#importViews",
                dict(
                    name="view.json",
                    mimeType="application/json",
                    buffer=json.dumps(data).encode(),
                ),
            )

        select(result)
        p.get_by_text("IMPORTED", exact=False).first.wait_for()
        with p.expect_download() as d:
            p.click("#visualResults button")
        assert "Investigate" in d.value.path().read_text()
        select(dict(result, counts={"unknown": 1}))
        p.get_by_text("Choose one to three", exact=False).wait_for()
        p.close()
        print(width, "passed")
    # Use the actual packaged popup and an isolated stand-in for Chrome's tab API.
    import zipfile
    from tempfile import TemporaryDirectory
    from pathlib import Path

    with TemporaryDirectory() as tmp:
        with zipfile.ZipFile("dist/shipready-check.zip") as package:
            package.extractall(tmp)
        popup = b.new_page()
        popup.add_init_script(
            """window.chrome.tabs={query:async()=>[{url:'https://example.invalid/',id:12}]};window.chrome.scripting={executeScript:async options=>[{result:options.func()}]}"""
        )
        popup.route(
            "https://example.invalid/*",
            lambda route: route.fulfill(
                path=Path(tmp) / route.request.url.split("/")[-1]
            ),
        )
        popup.goto("https://example.invalid/popup.html")
        popup.click("#go")
        with popup.expect_download() as d:
            popup.click("a[download]")
        result = json.loads(d.value.path().read_text())
        assert set(result) == set(
            "version time width height overflow checked contrast limited counts".split()
        )
        assert "example.invalid" not in str(result)
        print("Popup export passed")
