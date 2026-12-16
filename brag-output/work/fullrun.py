"""Record a complete LANDED run on the LIVE site (demo mode) as a Devpost demo video.
Real app, real clicks and typing; a caption bar and a visible cursor are injected for muted viewers."""
import sys, time
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "https://landed-omega-six.vercel.app"
W, H = 1280, 720

OVERLAY = """
(() => {
  if (document.getElementById('__cap')) return;
  const cap = document.createElement('div'); cap.id = '__cap';
  Object.assign(cap.style, {position:'fixed', left:'50%', bottom:'22px', transform:'translateX(-50%)', zIndex:2147483647,
    background:'#0a0a0a', color:'#f0ede8', font:'600 22px/1.3 Archivo, Helvetica, sans-serif', padding:'10px 18px',
    borderRadius:'4px', maxWidth:'1100px', textAlign:'center', boxShadow:'0 0 0 3px #c8ff00', pointerEvents:'none', transition:'opacity .25s'});
  document.body.appendChild(cap);
  const cur = document.createElement('div'); cur.id = '__cur';
  cur.innerHTML = '<svg width="28" height="34" viewBox="0 0 54 64"><path d="M6 4 L6 50 L18 39 L27 59 L36 55 L27 35 L44 35 Z" fill="#fff" stroke="#0a0a0a" stroke-width="4" stroke-linejoin="round"/></svg>';
  Object.assign(cur.style, {position:'fixed', left:'0', top:'0', zIndex:2147483647, pointerEvents:'none', transition:'transform .05s'});
  document.body.appendChild(cur);
  document.addEventListener('mousemove', e => { cur.style.left = (e.clientX - 3) + 'px'; cur.style.top = (e.clientY - 2) + 'px'; }, true);
  document.addEventListener('mousedown', () => { cur.style.transform = 'scale(.85)'; }, true);
  document.addEventListener('mouseup', () => { cur.style.transform = ''; }, true);
})();
"""

def caption(page, text, hold=0):
    page.evaluate(OVERLAY)
    page.evaluate("t => { const c = document.getElementById('__cap'); c.style.opacity = t ? 1 : 0; c.textContent = t; }", text)
    if hold: page.wait_for_timeout(int(hold * 1000))

def glide(page, locator, steps=25):
    locator.scroll_into_view_if_needed()
    b = locator.bounding_box()
    page.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2, steps=steps)
    page.wait_for_timeout(250)

def click(page, locator, pause=0.6):
    glide(page, locator)
    locator.click()
    page.wait_for_timeout(int(pause * 1000))

def typein(page, locator, text, delay=45):
    glide(page, locator)
    locator.click()
    locator.press("Meta+a"); locator.press("Backspace")
    locator.type(text, delay=delay)

def smooth_scroll(page, to_y, ms=1400):
    page.evaluate("([y, ms]) => new Promise(r => { const y0 = scrollY, t0 = performance.now(); const f = t => { const p = Math.min(1, (t - t0) / ms); const e = p < .5 ? 2*p*p : 1 - Math.pow(-2*p + 2, 2) / 2; scrollTo(0, y0 + (y - y0) * e); p < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); })", [to_y, ms])

def scroll_to_el(page, sel, offset=90, ms=1400):
    y = page.evaluate("([s, o]) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY - o : scrollY; }", [sel, offset])
    smooth_scroll(page, y, ms)

t0 = time.time()
with sync_playwright() as p:
    br = p.chromium.launch()
    ctx = br.new_context(viewport={"width": W, "height": H}, record_video_dir="fullrun-video", record_video_size={"width": W, "height": H}, accept_downloads=True)
    page = ctx.new_page()
    page.goto(URL); page.evaluate("localStorage.clear()"); page.goto(URL); page.wait_for_load_state("networkidle")
    page.mouse.move(640, 360)

    caption(page, "LANDED: see where your cash lands before you sign the co-packer's MOQ. Then you decide.", 4.5)
    caption(page, "Live demo mode: no API key, no quota. Sample brand: Nourish Bar, a fictional ₹60 protein bar.", 3.5)
    click(page, page.get_by_test_id("load-nourish-bar-in"), .8)
    scroll_to_el(page, "[data-testid=brief-input]", 160)
    caption(page, "1 · The brief: product, price, the co-packer's quote (10,000-bar MOQ), costs and channels.", 4.0)
    caption(page, "The agent reads it into a spec. It copies only numbers the founder actually wrote.", 1.0)
    click(page, page.get_by_test_id("parse-brief"), 1.6)

    caption(page, "★ Checkpoint 1 · Blind call: the founder commits a guess BEFORE seeing any number.", 3.0)
    smooth_scroll(page, 0, 500)
    typein(page, page.get_by_test_id("blind-cm2-blinkit"), "35")
    typein(page, page.get_by_test_id("blind-cm2-amazon"), "30")
    typein(page, page.get_by_test_id("blind-cm2-d2c"), "45")
    typein(page, page.get_by_test_id("blind-cash"), "150000", 70)
    click(page, page.get_by_test_id("blind-first-blinkit"), .4)
    caption(page, "Guess: Blinkit 35% margin after all costs, ₹1.5 lakh of cash, launch on Blinkit first. Timestamped.", 3.5)
    click(page, page.get_by_test_id("save-blind-call"), 1.0)

    caption(page, "2 · Assumptions: Gemini (free tier, recorded) drafts every input and labels it: founder, cited, or estimate.", 2.5)
    click(page, page.get_by_test_id("draft-assumptions"), 1.8)
    glide(page, page.get_by_test_id("citation-rejected"))
    caption(page, "Every citation is checked word for word against a stored copy of its source. This fake one is REJECTED.", 5.0)
    glide(page, page.locator("[data-testid=citation-verdicts] >> text=open source").first)
    caption(page, "Real sources pass: Blinkit's listing fee (Storyboard18) and Razorpay's 2% gateway fee, verified.", 4.5)
    click(page, page.get_by_test_id("to-ledger"), 1.2)

    caption(page, "★ Checkpoint 2 · The ledger: the 5 inputs that move the result most are locked until the founder owns them.", 4.5)
    edit_btn = page.locator('[data-testid^="edit-cogs.conversionPerUnit"]')
    if edit_btn.count():
        caption(page, "Edits need a reason. Here the founder enters the co-packer's written quote.", 1.0)
        click(page, edit_btn.first, .6)
        card = page.get_by_test_id("lock-cogs.conversionPerUnit")
        typein(page, card.locator("input[aria-label^='new value']").first, "4.5", 90)
        typein(page, page.get_by_test_id("reason-cogs.conversionPerUnit"), "Co-packer quoted ₹4.50 in writing", 35)
        click(page, card.get_by_role("button", name="Save edit"), 1.2)
    confirms = page.locator('[data-testid^="confirm-"]')
    for i in range(confirms.count()):
        b = confirms.nth(i)
        if "Confirmed" not in (b.inner_text() or ""):
            click(page, b, .45)
    caption(page, "No 'accept all'. Continue only unlocks once every locked driver is confirmed or edited.", 2.5)
    click(page, page.get_by_test_id("ledger-continue"), 1.6)

    smooth_scroll(page, 0, 300)
    caption(page, "3 · The reveal: deterministic code, no AI arithmetic. Every number shows its formula on hover.", 5.0)
    caption(page, "Cash needed is far above the founder's guess, and the MOQ is more stock than can be sold before it expires.", 4.5)
    scroll_to_el(page, "[data-testid=calibration-score]", 120)
    caption(page, "Calibration: the founder's gut vs the model, per channel. This is what trains judgment.", 5.0)
    scroll_to_el(page, "[data-testid=waterfall]", 170)
    caption(page, "Where the ₹60 goes: tax, platform margin, freight, returns, cost of goods, ads, listing fees.", 4.0)
    click(page, page.get_by_role("button", name="Amazon.in"), 1.0)
    caption(page, "On Amazon.in only about a quarter of the MRP reaches the brand.", 3.5)
    scroll_to_el(page, "[data-testid=cash-curve]", 150)
    caption(page, "Weekly cash curve: the low point is the cash the founder must have in the bank.", 4.0)
    scroll_to_el(page, "[data-testid=tornado]", 200, 900)
    caption(page, "Sensitivity: which assumptions move the result most. What-if sliders re-run the engine live.", 4.0)
    click(page, page.get_by_test_id("to-redteam"), 2.0)

    smooth_scroll(page, 0, 300)
    caption(page, "4 · Red team: a sceptical-CFO pre-mortem. Every number must match a cell in the model.", 4.5)
    glide(page, page.get_by_test_id("redteam-dropped"))
    caption(page, "A claim with a number no engine cell backs is deleted before the founder sees it.", 4.5)
    glide(page, page.get_by_test_id("redteam-kept").locator("h3").first)
    caption(page, "Each surviving claim ends with a question, not a recommendation.", 3.5)
    click(page, page.get_by_test_id("to-decision"), 1.2)

    caption(page, "★ Checkpoint 3 · The decision: nothing pre-selected, nothing written by AI.", 3.5)
    plan = [("blinkit", "modify", "Break-even at best. Launch only after I get the MOQ down."),
            ("amazon", "no_go", "Only a quarter of the MRP reaches me. Not in the first run."),
            ("d2c", "no_go", "Shipping one bar costs more than the bar earns. Bundles first.")]
    for ch, v, why in plan:
        radio = page.get_by_test_id(f"verdict-{ch}-{v}")
        click(page, page.locator("label", has=radio), .3)
        typein(page, page.get_by_test_id(f"rationale-{ch}"), why, 28)
    typein(page, page.get_by_test_id("change-my-mind"), "A co-packer quote with a 5,000-bar MOQ", 30)
    caption(page, "The founder's own words, per channel, plus what would change their mind.", 2.0)
    click(page, page.get_by_test_id("record-decision"), 1.4)

    smooth_scroll(page, 0, 300)
    caption(page, "5 · The First PO Memo: the decision verbatim, key numbers, calibration, grounded risks.", 3.5)
    scroll_to_el(page, "[data-testid=memo]", 80, 1600)
    page.wait_for_timeout(2500)
    smooth_scroll(page, 0, 600)
    caption(page, "Exports: memo, model CSV, audit log (proves the guess came first), run trace.", 1.0)
    with page.expect_download():
        click(page, page.get_by_test_id("export-md"), 1.0)
    caption(page, "Judges can test it all for free: landed-omega-six.vercel.app · /judge · github.com/Bhavya-Dhoot/landed", 6.0)
    caption(page, "LANDED does the arithmetic and the sourcing. You make every call.", 4.0)
    ctx.close(); br.close()
print(f"recorded in {time.time() - t0:.0f}s")
