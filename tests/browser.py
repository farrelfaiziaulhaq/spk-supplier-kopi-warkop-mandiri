"""Smoke test on the isolated demo, without adding supplier data."""

import csv
import re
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
            viewport={"width": 1366 if role == "admin" else 390, "height": 850},
            reduced_motion="reduce" if role == "pimpinan" else "no-preference",
        )
        page.set_default_timeout(15000)
        errors = []
        page.on("pageerror", errors.append)
        page.goto(url)
        expect(page.locator("h1")).to_have_text("Seleksi Supplier")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        dialog = page.get_by_role("dialog")
        if role == "admin":
            bean = page.locator(".bean-space img").first
            expect(bean).to_be_visible(timeout=15000)
            page.get_by_role("button", name="Jeda animasi").click()
            frozen = bean.evaluate("img=>img.style.transform")
            page.mouse.move(640, 340, steps=8)
            assert bean.evaluate("img=>img.style.transform") == frozen
            page.get_by_role("button", name="Putar animasi").click()
            page.wait_for_function(
                "before=>document.querySelector('.bean-space img').style.transform !== before",
                arg=frozen,
            )
            page.get_by_role("button", name="Slide berikutnya").click()
            expect(page.locator("h1")).to_have_text("Prediksi Kelayakan")
            page.get_by_role("link", name="Cek penawaran").click()
            expect(dialog).to_have_accessible_name("Prediksi kelayakan")
            expect(dialog.locator("input[name=weight]")).to_have_count(0)
            expect(dialog.locator("section")).to_be_visible()
            page.keyboard.press("Escape")
            expect(page).to_have_url(url)
            page.keyboard.press("ArrowLeft")
            page.get_by_role("button", name="Buka panduan").click()
            expect(dialog).to_have_accessible_name("Panduan penilaian")
            page.keyboard.press("Escape")
            page.keyboard.press("ArrowRight")
        if role == "pimpinan":
            expect(page.locator(".still-beans")).to_be_visible()
            expect(page.get_by_role("button", name="Jeda animasi")).to_be_hidden()
            page.get_by_role("button", name="Buka menu").click()
            expect(dialog).to_have_accessible_name("Menu")
        entry = dialog if role == "pimpinan" else page.locator(".stage")
        entry.get_by_role(
            "button", name=re.compile("^Masuk tim$", re.IGNORECASE)
        ).click()
        expect(dialog).to_have_accessible_name("Masuk tim")
        expect(page.locator("input[name=username]")).to_be_focused()
        page.fill("input[name=username]", role)
        page.fill("input[name=password]", accounts[role])
        dialog.get_by_role("button", name="Masuk", exact=True).click()
        expect(page.locator("h1")).to_have_text("Ringkasan pengadaan", timeout=25000)
        page.get_by_role("button", name="Robusta", exact=True).click()
        expect(page.get_by_role("button", name="Robusta")).to_have_attribute(
            "aria-pressed", "true"
        )
        page.get_by_role("button", name="Penilaian lengkap").click()
        expect(page.locator("#summary-detail")).to_contain_text("60 hasil WP")
        template = page.get_by_role("button", name="Templat CSV")
        if role == "admin":
            page.get_by_role("button", name="Ringkas menu").click()
            expect(page.get_by_role("link", name="Beranda")).to_be_visible()
            page.get_by_role("button", name="Perluas menu").click()
            with page.expect_download() as download:
                template.click()
            with download.value.path().open(encoding="utf-8-sig") as file:
                header = next(csv.reader(file))
            page.get_by_role("link", name="Impor CSV").click()
            expect(page.locator("#impor input[type=file]")).to_be_visible()
            with page.expect_download() as download:
                template.click()
            with download.value.path().open(encoding="utf-8-sig") as file:
                assert header == next(csv.reader(file))
            page.get_by_label("Pilih berkas CSV").set_input_files(
                {
                    "name": "templat.csv",
                    "mimeType": "text/csv",
                    "buffer": download.value.path().read_bytes(),
                }
            )
            expect(page.locator("#impor [role=alert]")).to_contain_text(
                "Templat masih kosong"
            )
        else:
            expect(template).to_have_count(0)

        # Follow Next.js links like a presenter instead of reloading the dev server
        # and reconnecting the hot-reload socket on every tab.
        def visit(tab, current=page):
            link = current.locator(f'nav a[href="/?tab={tab}"]')
            link.click()
            expect(link).to_have_attribute("aria-current", "page", timeout=20000)

        links = page.locator("nav a").evaluate_all(
            "(links)=>links.map(link=>new URL(link.href).searchParams.get('tab'))"
        )
        assert ("riset" in links) == (role != "penilai")
        research_count = 0
        for link in links:
            visit(link)
            expect(page.locator("main section").first).to_be_visible()
            if link == "riset" and page.locator(".market").count():
                research_count = int(page.locator(".market h2").inner_text().split()[0])
                page.locator(".market .coffee-tabs button").nth(1).click()
                expect(page.locator(".market section")).to_contain_text("· Robusta")
                expect(page.locator(".market").get_by_text("Impor CSV")).to_have_count(
                    int(role == "admin")
                )
            if (
                link == "wp"
                and research_count
                and not page.locator(".official-wp").count()
            ):
                expect(page.locator(".research-wp tbody tr")).to_have_count(
                    research_count
                )
                expect(page.locator("main")).not_to_contain_text(
                    "Belum ada data untuk ditampilkan."
                )
                expect(
                    page.get_by_role("button", name="Hitung peringkat")
                ).to_have_count(0)
                with page.expect_download() as download:
                    page.locator(".research-wp").get_by_role(
                        "button", name="CSV", exact=True
                    ).click()
                with download.value.path().open(encoding="utf-8-sig") as f:
                    ranked = list(csv.DictReader(f))
                assert len(ranked) == research_count
                search = page.get_by_role("searchbox", name="Cari peringkat")
                search.fill(ranked[-1]["Kode"])
                expect(page.locator(".research-wp tbody")).to_contain_text(
                    ranked[-1]["Supplier"]
                )
                page.get_by_role("button", name="Reset", exact=True).click()
                expect(page.locator(".research-wp tbody tr")).to_have_count(
                    research_count
                )
                if role == "pimpinan":
                    assert page.locator(".research-wp .scroll").evaluate_all(
                        "(els)=>els.every(el=>el.scrollWidth<=el.clientWidth+1)"
                    )
                for kind in {row["Jenis"] for row in ranked}:
                    group = [row for row in ranked if row["Jenis"] == kind]
                    assert [int(row["Peringkat"]) for row in group] == list(
                        range(1, len(group) + 1)
                    )
                    assert abs(sum(float(row["Vektor V"]) for row in group) - 1) < 1e-9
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
            expect(
                page.get_by_text("Model kelayakan supplier", exact=True)
            ).to_be_visible()
            expect(page.locator(".learners")).to_contain_text("DecisionTreeClassifier")
            expect(page.locator(".learners")).to_contain_text(
                "StandardScaler → MLPClassifier"
            )
            page.get_by_role("button", name="80:20").click()
            expect(page.locator(".split-plan")).not_to_contain_text("70:30")
            page.get_by_role("button", name="Keduanya").click()
            expect(page.locator(".split-plan>div")).to_have_count(2)
            if page.locator(".intake").count():
                with page.expect_download() as download:
                    page.locator(".intake button").click()
                with download.value.path().open(encoding="utf-8-sig") as file:
                    work = list(csv.reader(file))
                assert work[0] == header + [
                    "narasumber_name",
                    "manual_label",
                    "rationale",
                ]
                assert all(not any(row[-3:]) for row in work[1:])
        else:
            expect(page.locator('nav a[href="/?tab=individu"]')).to_have_count(0)
        page.get_by_role("button", name="Keluar").click()
        expect(page.locator("h1")).to_have_text("Seleksi Supplier")
        assert not errors, errors
        print(role, len(links), "halaman OK")
        page.close()
    browser.close()
