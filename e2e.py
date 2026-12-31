import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path="/usr/bin/chromium", args=["--no-sandbox"]
    )
    for width in [1280, 375]:
        p = browser.new_page(
            viewport=dict(width=width, height=850),
            permissions=["clipboard-read", "clipboard-write"],
        )
        p.set_default_timeout(20000)
        p.on("pageerror", lambda e: print(e))
        p.goto(os.getenv("SHIPREADY_TEST_URL", "http://127.0.0.1:8000/"))
        p.click("#tryDemo")
        p.get_by_text("A photo needs a description", exact=True).wait_for()
        assert "fixture" not in p.inner_text("main").lower()
        p.click("[data-id=ALT]")
        p.click("#copy")
        p.get_by_text("Copied", exact=True).wait_for()
        assert "ALT" in p.evaluate("navigator.clipboard.readText()")
        p.keyboard.press("Escape")
        p.get_by_text("Choose an AI tool or combine several items").click()
        p.select_option("#category", "All findings")
        p.click("#batch")
        p.wait_for_selector("dialog[open]")
        assert "Stage 10" in p.input_value("textarea")
        p.keyboard.press("Escape")
        p.click("#yes")
        p.get_by_text("Saved locally").wait_for()
        p.click("#rescan")
        p.get_by_text("Changes since the previous audit").wait_for()
        assert "Resolved" in p.inner_text("main")
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.get_by_text("Past versions and downloads").click()
        p.click("#short")
        p.get_by_text("PARTIAL", exact=False).first.wait_for()
        p.on("dialog", lambda d: d.accept())
        p.get_by_text("Past versions and downloads").click()
        p.click("#delete")
        p.wait_for_selector("#tryDemo")
        print(width, "passed")
        p.close()
