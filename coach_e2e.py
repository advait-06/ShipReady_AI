"""Real model test with only synthetic files. Use the packaged static build."""

import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

base = os.getenv("SHIPREADY_TEST_URL", "http://127.0.0.1:8097/")
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path="/usr/bin/chromium", args=["--no-sandbox"]
    )
    for width in [1280, 375]:
        p = browser.new_page(viewport={"width": width, "height": 820})
        p.set_default_timeout(30000)
        calls = []
        p.context.on("request", lambda req: calls.append((req.method, req.url)))
        p.on("pageerror", lambda e: print("page error", e))
        p.goto(base, wait_until="networkidle")
        p.click('[data-start="localTab"]')
        assert not any("model_quantized" in url for _, url in calls)

        def file(name, text):
            return dict(name=name, mimeType="text/plain", buffer=text.encode())

        p.set_input_files(
            "#local input[type=file]",
            [
                file(
                    "README.md",
                    "# Book appointments at a salon. Choose a time, book a haircut and reschedule a booking. PRIVATE_SAMPLE_007",
                ),
                file(
                    "App.tsx",
                    "export function App(){\nreturn <button>Book now</button>\n}",
                ),
            ],
        )
        p.click("#runLocal")
        p.click("#think")
        p.wait_for_selector("#think:enabled", timeout=125000)
        print(width, p.inner_text("#thinking"))
        assert "Bookings" in p.inner_text("#thinking")
        assert "App.tsx · line 2" in p.inner_text("#advice")
        assert "project description" in p.inner_text("#advice")
        p.click("#coachPrompt")
        body = p.input_value("textarea")
        assert (
            "PRIVATE_SAMPLE_007" not in body
            and "Investigate only" in body
            and "README.md" in body
        )
        p.keyboard.press("Escape")
        p.select_option("#journey", label="Shopping")
        assert "checkout" in p.inner_text("#advice")
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        with p.expect_download() as d:
            p.click("#coachSave")
        assert "Shopping" in d.value.path().read_text()
        p.fill(
            "#goal",
            "People buy handmade shoes from an online store and pay for their order",
        )
        p.click("#think")
        p.wait_for_selector("#think:enabled", timeout=125000)
        print(p.inner_text("#thinking"))
        assert "Shopping" in p.inner_text("#thinking")
        assert all(
            m == "GET"
            and urlparse(url).netloc == urlparse(base).netloc
            and not urlparse(url).query
            for m, url in calls
        )
        p.click("#think")
        p.click("#stopThink")
        p.get_by_text("AI review stopped.").wait_for()
        p.click("#clearLocal")
        assert not p.locator("#advice").count()
        p.route("**/model_quantized.onnx", lambda route: route.abort())
        p.click("#tryCoach")
        p.click("#think")
        p.wait_for_selector("#think:enabled")
        assert "couldn’t run" in p.inner_text("#thinking")
        assert p.is_visible("#summaryLocal")
        p.close()
        print(width, "AI passed")
