"""Capture the REAL LANDED app (demo mode, Nourish Bar) at each checkpoint for the brag video.
Saves shots/<name>.png at 2x and shots.json with element boxes (CSS px in a 1440x810 viewport)."""
import json, sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
W, H = 1440, 810
boxes = {}

def box(page, name, sel):
    el = page.locator(sel).first
    el.scroll_into_view_if_needed()
    b = el.bounding_box()
    boxes.setdefault(name, {})
    return b

def shot(page, name, targets):
    page.wait_for_timeout(900)  # let pop/draw animations settle
    rects = {}
    for k, sel in targets.items():
        b = page.locator(sel).first.bounding_box()
        rects[k] = b
    page.screenshot(path=f"shots/{name}.png")
    boxes[name] = rects

with sync_playwright() as p:
    br = p.chromium.launch()
    pg = br.new_page(viewport={"width": W, "height": H}, device_scale_factor=2)
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.goto(BASE)
    pg.get_by_test_id("load-nourish-bar-in").click()
    pg.get_by_test_id("parse-brief").click()
    pg.get_by_test_id("blind-form").wait_for()
    pg.get_by_test_id("fill-sample-guess").click()
    pg.evaluate("window.scrollTo(0,0)")
    shot(pg, "blind", {"form": "[data-testid=blind-form]", "save": "[data-testid=save-blind-call]", "h1": "main h1"})
    pg.get_by_test_id("save-blind-call").click()
    pg.get_by_test_id("draft-assumptions").click()
    pg.get_by_test_id("citation-rejected").wait_for()
    pg.evaluate("window.scrollTo(0,0)")
    shot(pg, "assumptions", {"rejected": "[data-testid=citation-rejected]", "verdicts": "[data-testid=citation-verdicts]", "h1": "main h1"})
    pg.get_by_test_id("to-ledger").click()
    for b in pg.locator('[data-testid^="confirm-"]').all(): b.click()
    pg.evaluate("window.scrollTo(0,0)")
    shot(pg, "ledger", {"locks": "[data-testid=locked-drivers]", "cont": "[data-testid=ledger-continue]"})
    pg.get_by_test_id("ledger-continue").click()
    pg.get_by_test_id("reveal").wait_for()
    pg.evaluate("window.scrollTo(0,0)")
    shot(pg, "reveal", {"h1": "main h1"})
    pg.locator("[data-testid=calibration-score]").evaluate("e => { e.scrollIntoView(); window.scrollBy(0,-120); }")
    shot(pg, "calibration", {"score": "[data-testid=calibration-score]", "dumbbell": "[data-testid=calibration-dumbbell]"})
    pg.get_by_test_id("to-redteam").click()
    pg.get_by_test_id("redteam-dropped").wait_for()
    pg.evaluate("window.scrollTo(0,150)")
    shot(pg, "redteam", {"dropped": "[data-testid=redteam-dropped]", "kept": "[data-testid=redteam-kept]"})
    pg.get_by_test_id("to-decision").click()
    chans = pg.evaluate("[...document.querySelectorAll('[data-testid^=rationale-]')].map(e => e.dataset.testid.slice(10))")
    pg.evaluate("window.scrollTo(0,0)")
    shot(pg, "decision-empty", {"form": "[data-testid=decision-form]", "first": f"[data-testid=verdict-{chans[0]}-modify]"})
    # Nourish demo numbers: Blinkit ~break-even CM2, Amazon keeps ~26% of MRP, D2C loses money per order
    verdict = {0: "modify", 1: "no_go", 2: "no_go"}
    notes = ["Break-even at best. Launch only after I get the MOQ down.", "Only a quarter of the MRP reaches me. Not in the first run.", "Shipping one bar costs more than the bar earns. Bundles first."]
    for i, ch in enumerate(chans):
        r = pg.get_by_test_id(f"verdict-{ch}-{verdict.get(i, 'go')}")
        pg.locator("label", has=r).click()
        pg.get_by_test_id(f"rationale-{ch}").fill(notes[i % 3])
    pg.get_by_test_id("change-my-mind").fill("A co-packer quote with a 5,000-unit MOQ")
    pg.evaluate("window.scrollTo(0,0)")
    shot(pg, "decision", {"form": "[data-testid=decision-form]", "first": f"[data-testid=verdict-{chans[0]}-modify]", "why": f"[data-testid=rationale-{chans[0]}]"})
    pg.get_by_test_id("record-decision").click()
    pg.get_by_test_id("memo").wait_for()
    pg.locator("[data-testid=memo]").evaluate("e => { e.scrollIntoView(); window.scrollBy(0,-90); }")
    shot(pg, "memo", {"memo": "[data-testid=memo]"})
    json.dump({"viewport": [W, H], "channels": chans, "boxes": boxes}, open("shots.json", "w"), indent=1)
    br.close()
print("captured", list(boxes))
