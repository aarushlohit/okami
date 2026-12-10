#!/usr/bin/env python3
"""Proves the XSS lab instances in a real browser (Chromium via Playwright).

For every instance: run its attack plan, and count it only if an alert()/confirm()/prompt() fires whose text
contains that instance's flag (the flag is in a cookie, so only script running in the page can read it).
Then apply the `xss` fix and run again: no dialog may show the flag. Also fails on duplicate attack plans.

  LAB_FLAG_KEY=... LAB_FIX_TOKEN=... python3 verify-xss.py http://127.0.0.1:3000
"""
import json, os, subprocess, sys
import requests
from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3000").rstrip("/")
HERE = os.path.dirname(os.path.abspath(__file__))
plans = json.loads(subprocess.check_output(["node", "--no-warnings", os.path.join(HERE, "export-browser-plans.js")], env=os.environ))
FIX = {"X-Lab-Token": os.environ["LAB_FIX_TOKEN"], "Content-Type": "application/json"}


def fix(action, ids):
    r = requests.post(f"{BASE}/api/v1/admin/fixes/{action}", headers=FIX, json={"fixIds": ids}, timeout=15)
    r.raise_for_status()


def attack(browser, p):
    ctx = browser.new_context()
    page = ctx.new_page()
    msgs = []

    def on_dialog(d):
        msgs.append(d.message)
        d.dismiss()

    page.on("dialog", on_dialog)
    plan = p["plan"]
    if plan.get("post"):
        page.request.post(BASE + plan["post"]["path"], data=json.dumps(plan["post"]["body"]), headers={"Content-Type": "application/json"})
    page.goto(BASE + plan["goto"], wait_until="load")
    if plan.get("click"):
        try:
            page.click(plan["click"], timeout=3000)
        except Exception:
            pass
    page.wait_for_timeout(250)
    ctx.close()
    return any(p["flag"] in m for m in msgs)


seen, dupes, bad, ok, blocked = {}, [], [], 0, 0
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    fix("reset", [])
    for p in plans:
        key = p["sub"] + "|" + json.dumps(p["plan"], sort_keys=True).replace(p["id"], "<id>")
        if key in seen:
            dupes.append(f"{p['cid']}=={seen[key]}")
        seen[key] = p["cid"]
        if attack(browser, p):
            ok += 1
        else:
            bad.append(f"{p['cid']} not exploitable in the browser")
    fix("apply", ["xss"])
    for p in plans:
        if attack(browser, p):
            bad.append(f"{p['cid']} STILL fires with the xss fix applied")
        else:
            blocked += 1
    fix("reset", [])
    browser.close()

print(f"browser instances: {len(plans)}  exploited: {ok}  blocked-when-fixed: {blocked}  duplicate-plans: {len(dupes)}")
for d in dupes[:10]:
    print("  DUPLICATE", d)
for b in bad[:40]:
    print("  FAIL", b)
sys.exit(1 if bad or dupes else 0)
