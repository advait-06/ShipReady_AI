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
        p.add_init_script(
            "Object.defineProperty(window, 'LanguageModel', {value: undefined, configurable:true})"
        )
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
                    "export function App(){\nreturn <button>Export a telescope observation as a PDF</button>\n}",
                ),
            ],
        )
        p.click("#runLocal")
        p.click("#think")
        assert "Type a question" in p.inner_text("#thinking")
        question = "How do I export a telescope observation as a PDF?"
        p.fill("#goal", question)
        p.press("#goal", "Enter")
        p.wait_for_selector("#think:enabled", timeout=125000)
        assert "File search only" in p.inner_text("#thinking")
        assert "App.tsx · line 2" in p.inner_text("#advice")
        assert not p.locator("#journey").count()
        p.click("#coachPrompt")
        body = p.input_value("textarea")
        assert question in body and "PRIVATE_SAMPLE_007" not in body
        p.keyboard.press("Escape")
        with p.expect_download() as d:
            p.click("#coachSave")
        assert question in d.value.path().read_text()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.fill("#goal", "Does a duplicate export replace the original?")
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
        # Simulate the browser Prompt API, while keeping real MiniLM retrieval.
        p.unroute("**/model_quantized.onnx")
        p.click("#clearLocal")
        p.evaluate("""() => Object.defineProperty(window, "LanguageModel", {value: {
            availability: async () => "available",
            create: async () => ({
              prompt: async text => {
                window.requestData = JSON.parse(text);
                return "Test answer <img src=x>";
              },
              destroy: () => window.released = true
            })
        }})""")
        p.click("#tryCoach")
        p.click("#think")
        p.wait_for_selector("#think:enabled", timeout=125000)
        assert "Test answer <img" in p.inner_text("#advice")
        assert not p.locator("#advice img").count()
        assert p.evaluate("window.released && window.requestData.evidence.length")
        p.fill("#goal", "What about cancellations?")
        p.click("#think")
        p.wait_for_selector("#think:enabled", timeout=125000)
        assert "booking" in p.evaluate("window.requestData.previousQuestion")
        p.close()
        print(width, "AI passed")
