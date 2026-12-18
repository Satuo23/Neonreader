"""Check the public Neon Reader PWA with a local, disposable HTTP origin.

Run with python3 .github/ventraip/test_episode_live.py
Requires Playwright and Chromium. CHROMIUM_PATH may point to a system browser.
"""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import hashlib
import os
from pathlib import Path
import sys
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


EPISODE = "/originals-1.html"
THUMB = "/originals-1.webp"
DRAFT = "neon-reader-draft-v1:tr:test-draft"
MARKER = '{"title":"Draft","body":"Kept on the device","url":"","at":1234567}'


class Site(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        path = urlsplit(self.path).path
        if self.server.disconnected:
            self.close_connection = True
            return
        self.server.requests.append(path)
        # Never serve a PHP file as source or connect to a real account.
        if path in ("/account.php", "/collision.php", "/private-probe"):
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"probe":"test-only"}')
            return
        target = Path(self.translate_path(self.path)).resolve()
        if (target.suffix == ".php" or target.name.startswith(".") or
                not target.is_relative_to(Path(self.directory))):
            return self.send_error(404)
        return super().do_GET()


@contextmanager
def server(root):
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Site, directory=str(root))) as srv:
        srv.origin = f"http://127.0.0.1:{srv.server_port}"
        srv.disconnected = False
        srv.requests = []
        loop = Thread(target=srv.serve_forever, daemon=True)
        loop.start()
        try:
            yield srv
        finally:
            srv.shutdown()
            loop.join()


@contextmanager
def isolated(browser, srv, mobile):
    ctx = browser.new_context(service_workers="allow", is_mobile=mobile, has_touch=mobile,
        viewport={"width": 360, "height": 800} if mobile else {"width": 1366, "height": 768},
        reduced_motion="reduce")
    errors = []
    srv.requests.clear()
    srv.disconnected = False

    def guard(route):
        url = route.request.url
        if url.startswith((srv.origin + "/", "data:", "blob:")):
            route.continue_()
        else:
            errors.append(f"Unexpected network request: {url[:100]}")
            route.abort()

    ctx.route("**/*", guard)
    ctx.on("page", lambda p: p.on("pageerror", lambda err: errors.append(str(err))))
    ctx.set_default_timeout(8000)
    try:
        yield ctx
        assert not errors, errors
    finally:
        ctx.close()
        srv.disconnected = False


def offline(ctx, srv, value):
    # Enforce disconnection at the server as well as in the browser context.
    srv.disconnected = value
    ctx.set_offline(value)


def caches(page, installed):
    page.wait_for_function("() => !!navigator.serviceWorker.controller")
    if installed:
        page.evaluate("""async path => {
            const limit = performance.now() + 10000;
            while (!(await caches.match(path))) {
                if (performance.now() > limit) throw Error('Optional episode cache was not populated');
                await new Promise(requestAnimationFrame);
            }
        }""", EPISODE)
    entries = page.evaluate("""async () => {
        const all = [];
        for (const name of await caches.keys()) {
            for (const req of await (await caches.open(name)).keys()) all.push(req.url);
        }
        return all;
    }""")
    paths = [urlsplit(url).path for url in entries]
    assert "/index.html" in paths and THUMB in paths
    assert "/collision.js" in paths and "/collision.css" in paths
    assert paths.count(EPISODE) == int(installed), paths
    origin = urlsplit(page.url).netloc
    for url in entries:
        uri = urlsplit(url)
        assert uri.netloc == origin and not uri.query, url
        assert ".php" not in uri.path and "private" not in uri.path.lower(), url
    if installed:
        assert page.evaluate("""async path => {
            const response = await caches.match(path);
            return response.status === 200 && response.headers.get('content-type').includes('text/html')
                && (await response.text()).includes('Neon Originals');
        }""", EPISODE), "Missing, unsuccessful, or placeholder episode response"


def today(page, lang):
    expect(page.locator("#language")).to_have_value(lang)
    item = page.locator("#neon-original")
    expect(item).to_be_visible()
    href = urlsplit(item.evaluate("a => a.href"))
    assert (href.path, href.query) == (EPISODE, f"lang={lang}"), href
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    return item


def cover(page, lang):
    assert urlsplit(page.url).path == EPISODE
    expect(page.locator("html")).to_have_attribute("lang", lang)
    expect(page.locator('[data-act="begin"]')).to_be_visible()
    link = page.locator("a.reader-return")
    expect(link).to_be_visible()
    assert urlsplit(link.evaluate("a => a.href")).path == "/index.html"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    page.wait_for_function("() => [...document.images].every(img => img.complete && img.naturalWidth)")
    return link


def press(page, name):
    page.locator(f'[data-act="{name}"]').click()


def reader_path(browser, srv):
    with isolated(browser, srv, mobile=True) as ctx:
        p = ctx.new_page()
        p.goto(srv.origin + "/index.html")
        today(p, "en")
        p.locator("#language").select_option("tr")
        today(p, "tr")
        p.evaluate("([k,v])=>localStorage.setItem(k,v)", [DRAFT, MARKER])
        caches(p, False)
        assert EPISODE not in srv.requests, "Episode downloaded during reader install"
        for target in ("account.php", "collision.php", "private-probe"):
            assert p.evaluate("""async path => (await (await fetch(path+'?marker=secret')).json()).probe""",
                              target) == "test-only"
        caches(p, False)
        offline(ctx, srv, True)
        today(p, "tr").click()
        p.wait_for_url("**/originals-1.html*")
        expect(p.locator('[data-act="begin"]')).to_have_count(0)
        expect(p.locator("html")).to_have_attribute("lang", "tr")
        expect(p.locator("body")).to_contain_text("internete bağlan")
        back = p.locator('a[href$="index.html"]')
        expect(back).to_be_visible()
        back.click()
        p.wait_for_url("**/index.html*")
        today(p, "tr")
        caches(p, False)
        print("PASS  Today, EN/TR, optional download, offline fallback, API cache exclusion")

        offline(ctx, srv, False)
        today(p, "tr").click()
        p.wait_for_url("**/originals-1.html*")
        cover(p, "tr")
        caches(p, True)
        assert srv.requests.count(EPISODE) == 1, "Duplicate download from Today"
        press(p, "begin")
        expect(p.locator("article h1")).to_have_text("Zarf")
        press(p, "clue0")
        expect(p.locator("#modal-title")).to_have_text("Mühür")
        p.keyboard.press("Escape")
        press(p, "next")
        expect(p.locator("article h1")).to_have_text("Üç satır")
        press(p, "lang0")
        expect(p.locator("article h1")).to_have_text("Three lines")
        expect(p.locator('header [data-act="clues"]')).to_have_text("1/3")
        p.close()

        offline(ctx, srv, True)
        p = ctx.new_page()
        response = p.goto(srv.origin + "/index.html")
        assert response.from_service_worker
        today(p, "tr")
        p.locator("#language").select_option("en")
        today(p, "en").click()
        p.wait_for_url("**/originals-1.html*")
        cover(p, "en")
        press(p, "begin")
        expect(p.locator("article h1")).to_have_text("Three lines")
        expect(p.locator('header [data-act="clues"]')).to_have_text("1/3")
        press(p, "pick-train")
        expect(p.locator("article h1")).to_have_text("A one-way ticket")
        p.reload()
        cover(p, "en").click()
        p.wait_for_url("**/index.html*")
        today(p, "en")
        assert p.evaluate("k => localStorage.getItem(k)", DRAFT) == MARKER
        caches(p, True)
        print("PASS  Online visit, new tab offline, saved scene and clue, language, return, draft")


def direct_path(browser, srv):
    with isolated(browser, srv, mobile=False) as ctx:
        p = ctx.new_page()
        p.goto(srv.origin + EPISODE)
        cover(p, "en")
        caches(p, True)
        requests = srv.requests.count(EPISODE)
        p.close()
        offline(ctx, srv, True)
        p = ctx.new_page()
        response = p.goto(srv.origin + EPISODE + "?lang=tr")
        assert response.from_service_worker
        cover(p, "tr").click()
        p.wait_for_url("**/index.html*")
        expect(p.locator("#neon-original")).to_be_visible()
        caches(p, True)
        assert requests == srv.requests.count(EPISODE)
        print(f"PASS  Direct launch, offline language variant, cached return ({requests} episode GETs)")


def main():
    root = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[2]).resolve()
    for path in ("index.html", "sw.js", EPISODE[1:], THUMB[1:]):
        assert (root / path).is_file(), root / path
    digest = hashlib.sha256((root / EPISODE[1:]).read_bytes()).hexdigest()
    assert digest in (root / "sw.js").read_text(), "Worker hash does not match episode"
    with server(root) as srv, sync_playwright() as pw:
        # Worker traffic can bypass Playwright routing. Limit Chromium to loopback too.
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
            args=["--proxy-server=http://127.0.0.1:9", "--proxy-bypass-list=127.0.0.1",
                  "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"])
        try:
            reader_path(browser, srv)
            direct_path(browser, srv)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
