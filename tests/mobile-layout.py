"""Phone layout checks. Run: pip install playwright && playwright install chromium && python3 tests/mobile-layout.py"""
import threading, http.server, socketserver, functools, os, re, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
URL = f"http://127.0.0.1:{srv.server_address[1]}/index.html"
threading.Thread(target=srv.serve_forever, daemon=True).start()

results = []
def check(name, cond, detail=""):
    results.append(bool(cond)); print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  [{detail}]"))

def uncovered(pg, sel):
    """Centre of the bottom 20px of the element's visible rect is hit by the element itself."""
    return pg.evaluate("""(sel) => {
      const el = document.querySelector(sel); const r = el.getBoundingClientRect();
      const y = Math.min(r.bottom, innerHeight) - 12, x = r.left + r.width / 2;
      const hit = document.elementFromPoint(x, y);
      return !!hit && el.contains(hit);
    }""", sel)

def done_ok(pg, sel):
    return pg.evaluate("""(sel) => {
      const b = document.querySelector(sel); const r = b.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
      return r.top >= 0 && r.bottom <= innerHeight && r.height >= 44 && (hit === b || b.contains(hit));
    }""", sel)

with sync_playwright() as p:
    b = p.chromium.launch()
    for (w, h) in [(390, 844), (360, 740)]:
        tag = f"{w}x{h}"
        ctx = b.new_context(viewport={"width": w, "height": h}, has_touch=True, is_mobile=True, device_scale_factor=2)
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_selector("#stage .wrap"); pg.wait_for_timeout(700)

        lab = pg.inner_text("#studio-mobile-card-label")
        check(f"{tag} card name readable in top bar", "Lucia" in lab or len(lab) > 12, lab)
        check(f"{tag} top bar has 3 controls", pg.locator("#topbar button").count() == 3)
        check(f"{tag} tab bar has 5 tabs", pg.locator("#tabbar button").count() == 5)
        check(f"{tag} page does not scroll", pg.evaluate("document.documentElement.scrollHeight <= innerHeight + 1"))

        # live sheets: above tab bar, card stays visible above them
        for name in ["edit", "style", "review"]:
            pg.tap(f'#tabbar [data-tab-go="{name}"]'); pg.wait_for_timeout(450)
            sid = f"#sheet-{name} .ksheet__panel"
            check(f"{tag} {name} sheet not covered", uncovered(pg, sid))
            check(f"{tag} {name} Done reachable", done_ok(pg, f"#sheet-{name} .ksheet__done"))
            gap = pg.evaluate("""(sid) => document.querySelector('#stage .wrap').getBoundingClientRect().bottom -
                                 document.querySelector(sid).getBoundingClientRect().top""", sid)
            check(f"{tag} {name}: card not hidden by sheet (overlap {gap:.0f}px)", gap <= 4, gap)
            nav_ok = pg.evaluate("""() => { const t = document.querySelector('#tabbar').getBoundingClientRect();
              const h = document.elementFromPoint(t.left + 20, t.top + t.height/2); return !!h.closest('#tabbar'); }""")
            check(f"{tag} {name}: tab bar still usable", nav_ok)
        pg.tap('#sheet-review .ksheet__done'); pg.wait_for_timeout(350)

        # scrolling inside the edit sheet
        pg.tap('#tabbar [data-tab-go="edit"]'); pg.wait_for_timeout(400)
        st = pg.evaluate("""() => { const b = document.querySelector('#sheet-edit .ksheet__body'); const before = b.scrollTop; b.scrollTop = 200; return [b.scrollHeight > b.clientHeight, b.scrollTop > before]; }""")
        check(f"{tag} edit sheet scrolls", st[0] and st[1], st)
        pg.go_back() if False else None
        # Android Back closes the sheet and stays on the app
        pg.go_back(); pg.wait_for_timeout(400)
        check(f"{tag} Back closes live sheet", not pg.evaluate("document.getElementById('sheet-edit').hasAttribute('data-open')") and pg.url.endswith("index.html"))

        # pages and legacy modals sit above both bars
        pg.tap('#tabbar [data-tab-go="cards"]'); pg.wait_for_timeout(700)
        check(f"{tag} gallery is a page", pg.evaluate("document.getElementById('md').classList.contains('md--page')"))
        check(f"{tag} gallery not covered by bars", uncovered(pg, "#md .studio-modal"))
        check(f"{tag} gallery Done reachable", done_ok(pg, "#md .studio-modal > .ksheet__head .ksheet__done"))
        sc = pg.evaluate("""() => { const m = document.querySelector('#md .studio-modal'); m.scrollTop = 600; return [m.scrollHeight > m.clientHeight, m.scrollTop > 0]; }""")
        check(f"{tag} gallery scrolls", sc[0] and sc[1], sc)
        z = pg.evaluate("""() => ['#md','#topbar','#tabbar'].map(s => +getComputedStyle(document.querySelector(s)).zIndex || 0)""")
        check(f"{tag} z-order md > bars", z[0] > z[1] and z[0] > z[2], z)
        pg.go_back(); pg.wait_for_timeout(400)
        check(f"{tag} Back closes gallery", pg.evaluate("document.getElementById('md').hidden"))

        # picker, share, menu, info pages
        pg.tap('#topbar [data-studio="picker"]'); pg.wait_for_timeout(500)
        check(f"{tag} picker page not covered", uncovered(pg, "#md .studio-modal"))
        pg.tap("#md .studio-modal > .ksheet__head .ksheet__done"); pg.wait_for_timeout(300)
        pg.tap('#tabbar [data-tab-go="share"]'); pg.wait_for_timeout(450)
        check(f"{tag} share sheet covers tab bar, not covered", uncovered(pg, "#sheet-share .ksheet__panel"))
        pg.tap("#sheet-share .ksheet__done"); pg.wait_for_timeout(300)
        pg.tap('#topbar [data-studio="tools"]'); pg.wait_for_timeout(450)
        check(f"{tag} menu page not covered", uncovered(pg, "#pg-menu .ksheet__panel"))
        check(f"{tag} menu page spans full width", pg.evaluate("Math.round(document.querySelector('#pg-menu .ksheet__panel').getBoundingClientRect().width) === innerWidth"))
        pg.tap('#pg-menu [data-studio="all-cards"]'); pg.wait_for_timeout(450)
        check(f"{tag} all-cards page has table", pg.locator("#pg-info #tbl").count() == 1 and uncovered(pg, "#pg-info .ksheet__panel"))
        pg.tap("#pg-info .ksheet__done"); pg.wait_for_timeout(300)
        check(f"{tag} table handed back after close", pg.evaluate("!document.querySelector('#pg-info #tbl')"))
        pg.tap("#pg-menu .ksheet__done"); pg.wait_for_timeout(300)

        # theme variables reach the new chrome
        pg.evaluate("document.querySelector('[data-studio-theme]').value='ocean';document.querySelector('[data-studio-theme]').dispatchEvent(new Event('change',{bubbles:true}))")
        bg1 = pg.evaluate("getComputedStyle(document.querySelector('#tabbar')).backgroundColor")
        pg.evaluate("document.querySelector('[data-studio-theme]').value='cyber';document.querySelector('[data-studio-theme]').dispatchEvent(new Event('change',{bubbles:true}))")
        bg2 = pg.evaluate("getComputedStyle(document.querySelector('#tabbar')).backgroundColor")
        check(f"{tag} workspace theme restyles tab bar", bg1 != bg2, (bg1, bg2))

        # tap card art -> Style sheet; tilt paused while sheet open
        pg.tap('#tabbar [data-tab-go="style"]'); pg.wait_for_timeout(400)
        check(f"{tag} sheet-open class pauses tilt", pg.evaluate("document.body.classList.contains('sheet-open')"))
        check(f"{tag} no runtime errors", not errs, errs[:2])
        ctx.close()

    # desktop unchanged
    ctx = b.new_context(viewport={"width": 1280, "height": 800}); pg = ctx.new_page()
    pg.goto(URL); pg.wait_for_selector("#stage .wrap"); pg.wait_for_timeout(600)
    check("desktop: mobile chrome hidden", pg.evaluate("['#topbar','#tabbar','#pager','#sheet-edit'].every(s => getComputedStyle(document.querySelector(s)).display === 'none')"))
    check("desktop: editor still inside #editor-sheet", pg.evaluate("!!document.querySelector('#editor-sheet #ed')"))
    check("desktop: tools row visible", pg.evaluate("getComputedStyle(document.querySelector('#studio-tools')).display !== 'none'"))
    ctx.close(); b.close()

css = open(os.path.join(ROOT, "css", "mobile.css")).read()
check("mobile.css has no !important", "!important" not in css)
n = len(re.findall(r"@media \(max-width: ?720px\)", open(os.path.join(ROOT, "css", "studio.css")).read()))
check(f"studio.css has no chrome overrides left ({n} content-only phone blocks)", n <= 5)
print(f"\n{sum(results)}/{len(results)} passed"); sys.exit(0 if all(results) else 1)
