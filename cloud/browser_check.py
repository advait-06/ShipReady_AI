"""Offline OAuth handoff and report UI contract with fake responses."""

import json
import os
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright

cfg = json.load(open("cloud/config.json"))
site = os.getenv("SHIPREADY_TEST_URL", "http://127.0.0.1:8098/")
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    for width in (1280, 375):
        p = b.new_page(viewport=dict(width=width, height=840))
        p.set_default_timeout(18000)
        items = []
        calls = []

        def auth(route):
            params = parse_qs(urlsplit(route.request.url).query)
            assert params["code_challenge_method"] == ["S256"]
            route.fulfill(
                status=302,
                headers={"Location": site + "?code=test&state=" + params["state"][0]},
            )

        def token(route):
            assert len(parse_qs(route.request.post_data)["code_verifier"][0]) >= 43
            route.fulfill(
                json={"access_token": "synthetic", "expires_in": 3600},
                headers={"access-control-allow-origin": "*"},
            )

        def api(route):
            req = route.request
            assert req.headers["authorization"] == "Bearer synthetic"
            calls.append(req.method)
            if req.method == "PUT":
                data = req.post_data_json
                assert set(data) == {"results", "kind"} and len(data["results"]) == 20
                items.append(
                    dict(
                        **data,
                        created=1,
                        phase="ready",
                        id=req.url.split("/")[-1],
                        summary=dict(first=["ALT"], checked=7, review=1),
                    )
                )
            if req.method == "DELETE":
                items.clear()
            route.fulfill(
                json=dict(items=items, used=1, limit=10, reset=2000000000),
                headers={"access-control-allow-origin": "*"},
            )

        p.route(cfg["LoginUrl"] + "/oauth2/authorize*", auth)
        p.route(cfg["LoginUrl"] + "/oauth2/token", token)
        p.route(cfg["ApiUrl"] + "/reports**", api)
        p.goto(site)
        p.click('[data-start="gitTab"]')
        assert p.is_visible("#repository")
        p.click("#backStart")
        p.click('[data-start="visual"]')
        assert p.is_visible("#visualDemo")
        p.click("#backStart")
        p.click('[data-start="localTab"]')
        p.click("#pilotFeedback summary")
        for field in p.locator("#pilotFeedback select").all():
            field.select_option(index=1)
        with p.expect_download() as feedback:
            p.click("#feedbackSave")
        assert "Next step clear: Yes" in feedback.value.path().read_text()
        p.set_input_files("#local input[type=file]", "fixtures/original/index.html")
        p.click("#runLocal")
        p.get_by_text("Save to my account", exact=True).click()
        p.wait_for_selector("#savedReviews summary")
        p.click("#savedReviews summary")
        assert "Photo descriptions" in p.inner_text("#savedReviews")
        assert "synthetic" not in p.evaluate(
            "JSON.stringify(sessionStorage)+JSON.stringify(localStorage)"
        )
        old = dict(
            items[0],
            id="old",
            created=0,
            kind="github",
            results=dict(items[0]["results"], ALT="Present", TITLE="Review"),
        )
        items.append(old)
        p.click("#reloadHistory")
        p.click("#diff")
        assert "New concern" in p.inner_text("#savedReviews")
        assert "Now present" in p.inner_text("#savedReviews")
        with p.expect_download() as comparison:
            p.get_by_text("Save comparison", exact=True).click()
        assert "Photo descriptions" in comparison.value.path().read_text()
        p.get_by_label("Filter reports").select_option("local")
        assert p.locator("#savedReviews details:visible").count() == 1
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.locator("#savedReviews summary:visible").click()
        p.on("dialog", lambda d: d.accept())
        p.locator("#savedReviews details:visible").get_by_text(
            "Delete", exact=True
        ).click()
        p.get_by_text("No saved reviews yet.", exact=False).wait_for()
        assert calls == ["PUT", "GET", "GET", "DELETE", "GET"]
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.close()
        print(width, "save, sign-in handoff, history, delete passed")
