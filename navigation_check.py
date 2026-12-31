from playwright.sync_api import sync_playwright
import os

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    for width in [375, 1280]:
        p = b.new_page(viewport=dict(width=width, height=900))
        p.set_default_timeout(15000)
        p.goto(os.getenv("SHIPREADY_TEST_URL", "http://127.0.0.1:8091/"))
        p.wait_for_selector("#tryDemo")
        assert not p.is_visible("#local") and not p.is_visible("#visual")
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.click("#aiExample")
        p.wait_for_selector("#think")
        assert not p.is_visible("#welcome")
        p.go_back()
        p.wait_for_selector("#welcome")
        p.click("[data-start=gitTab]")
        p.wait_for_selector("#repository")
        assert not p.is_visible("#revision")
        p.click("#home")
        p.wait_for_selector("#welcome")
        print(width, "passed")
        p.close()
