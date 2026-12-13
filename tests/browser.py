"""Smoke test on the isolated demo, without adding supplier data."""

from pathlib import Path

from dotenv import dotenv_values
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
accounts = dotenv_values(root / ".demo/akun.env")
url = "http://127.0.0.1:3000/"
with sync_playwright() as p:
    browser = p.chromium.launch(args=["--disable-gpu"])
    for role in ["admin", "penilai", "pimpinan"]:
        page = browser.new_page(
            viewport={"width": 1366 if role == "admin" else 390, "height": 850}
        )
        page.set_default_timeout(15000)
        errors = []
        page.on("pageerror", errors.append)
        page.goto(url)
        if role == "admin":
            expect(page.locator("canvas[data-ready=true]")).to_be_visible()
            page.get_by_role("button", name="Jeda galeri").click()
            page.get_by_role("button", name="Foto berikutnya").click()
            expect(page.locator('img[src="/roaster.webp"]')).to_be_visible()
            page.get_by_role("button", name="Panduan").click()
            expect(page.get_by_role("dialog")).to_be_visible()
            page.keyboard.press("Escape")
        page.fill("input[name=username]", role)
        page.fill("input[name=password]", accounts[role])
        page.get_by_role("button", name="Masuk").click()
        expect(page.locator("h1")).to_have_text("Ringkasan pengadaan", timeout=25000)

        # Follow Next.js links like a presenter instead of reloading the dev server
        # and reconnecting the hot-reload socket on every tab.
        def visit(tab, current=page):
            link = current.locator(f'nav a[href="/?tab={tab}"]')
            link.click()
            expect(link).to_have_attribute("aria-current", "page", timeout=20000)

        links = page.locator("nav a").evaluate_all(
            "(links)=>links.map(link=>new URL(link.href).searchParams.get('tab'))"
        )
        for link in links:
            visit(link)
            expect(page.locator("main section").first).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (
                link
            )
        if role == "admin":
            visit("individu")
            page.get_by_label("NIM", exact=True).fill("0048")
            expect(page.locator(".stats")).to_contain_text("(1, 1, 5, 9, 4)")
            visit("bobot")
            page.get_by_role("button", name="Usulan tim").click()
            expect(page.locator("input[name=C2]")).to_have_value("35")
            page.get_by_role("button", name="Bandingkan").click()
            expect(page.locator(".legend").nth(1)).to_contain_text("35%")
            visit("ml")
            if page.get_by_text("Belum ada data untuk ditampilkan.").count():
                page.get_by_role("button", name="Latih Decision Tree dan BPNN").click()
                expect(page.get_by_role("status")).to_contain_text("60 hasil WP")
        else:
            expect(page.locator('nav a[href="/?tab=individu"]')).to_have_count(0)
        page.get_by_role("button", name="Keluar").click()
        expect(page.locator("h1")).to_have_text("Selamat datang.")
        assert not errors, errors
        print(role, len(links), "halaman OK")
        page.close()
    browser.close()
