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
        p.set_default_timeout(5000)
        p.on("pageerror", lambda e: print(e))
        p.goto(os.getenv("SHIPREADY_TEST_URL", "http://127.0.0.1:8000/"))
        p.check("form input[type=checkbox]")
        p.click(".primary")
        p.click("[data-id=ALT]")
        p.click("#copy")
        p.get_by_text("Copied", exact=True).wait_for()
        assert "ALT" in p.evaluate("navigator.clipboard.readText()")
        p.keyboard.press("Escape")
        p.select_option("#category", "All findings")
        p.click("#batch")
        p.wait_for_selector("dialog[open]")
        assert "Stage 10" in p.input_value("textarea")
        p.keyboard.press("Escape")
        p.click("#yes")
        p.get_by_text("Saved locally").wait_for()
        p.click("#rescan")
        p.check("form input[type=checkbox]")
        p.click("form .primary")
        p.get_by_text("Changes since the previous audit").wait_for()
        assert "Resolved" in p.inner_text("main")
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.click("#rescan")
        p.select_option("#budget", "4")
        p.check("form input[type=checkbox]")
        p.click("form .primary")
        p.get_by_text("PARTIAL", exact=False).first.wait_for()
        p.on("dialog", lambda d: d.accept())
        p.click("#delete")
        p.wait_for_selector("#name")
        print(width, "passed")
        p.close()
