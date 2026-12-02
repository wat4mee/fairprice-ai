"""Запись резервного демо-видео (Playwright): сайт → проверка ссылки → панель → PDF.

Запуск (API должен работать на 127.0.0.1:8000):  python pitch/record_demo.py
Результат: demo/backup_demo.webm (в git не кладём — см. .gitignore).
"""
from __future__ import annotations

import asyncio
import shutil
from pathlib import Path

from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:8000"
LINK = "https://uzum.uz/uz/product/apple-iphone-15-128gb-6-1-super-retina-xdr-oled-a16-bionic-4-3564027?skuId=13335685"
OUT = Path(__file__).resolve().parents[1] / "demo"
W, H = 1440, 900


async def slow_scroll(page, dy: int, steps: int = 12, pause: float = 0.06) -> None:
    for _ in range(steps):
        await page.mouse.wheel(0, dy / steps)
        await asyncio.sleep(pause)


async def main() -> None:
    OUT.mkdir(exist_ok=True)
    tmp = OUT / "_raw"
    shutil.rmtree(tmp, ignore_errors=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        ctx = await browser.new_context(viewport={"width": W, "height": H}, record_video_dir=str(tmp),
                                        record_video_size={"width": W, "height": H}, locale="uz-UZ")
        page = await ctx.new_page()

        # 1. Публичный сайт
        await page.goto(BASE + "/")
        await page.wait_for_timeout(3500)
        await page.click("#url")
        await page.keyboard.type(LINK, delay=12)
        await page.wait_for_timeout(800)
        await page.click("#go")
        await page.wait_for_selector(".rcard.show .rhead", timeout=150_000)
        await page.wait_for_timeout(1200)
        await page.locator("#result").scroll_into_view_if_needed()
        await page.wait_for_timeout(7000)
        await slow_scroll(page, 700)
        await page.wait_for_timeout(2500)

        # 2. Панель инспектора: SIGNAL-кейс с лестницей цен
        await page.goto(BASE + "/panel/")
        await page.wait_for_selector(".row", timeout=30_000)
        await page.wait_for_timeout(2500)
        await page.click('.seg button[data-s="SIGNAL"]')
        await page.wait_for_timeout(1500)
        row = page.locator(".row", has_text="iPhone 15").first
        if not await row.count():
            row = page.locator(".row").first
        await row.click()
        await page.wait_for_selector("#side .hero", timeout=30_000)
        await page.wait_for_timeout(5000)
        body = page.locator("#side .body")
        for dy in (180, 320, 320):  # медленно: цены → лестница официальных магазинов → причины и график
            await body.evaluate(f"el => el.scrollBy({{top: {dy}, behavior: 'smooth'}})")
            await page.wait_for_timeout(3500)

        # 3. PDF-протокол этого кейса
        pdf = await page.evaluate("() => [...document.querySelectorAll('#side .hero .meta span')].map(s => s.textContent).find(t => t.startsWith('Holat'))")
        case_id = pdf.split(" ")[1] if pdf else "c_1"
        await page.goto(f"{BASE}/cases/{case_id}/protocol.pdf#view=FitH")
        await page.wait_for_timeout(6000)

        await ctx.close()
        await browser.close()
    videos = sorted(tmp.glob("*.webm"))
    if videos:
        final = OUT / "backup_demo.webm"
        shutil.move(str(videos[-1]), final)
        shutil.rmtree(tmp, ignore_errors=True)
        print("saved", final, round(final.stat().st_size / 1e6, 1), "MB")


if __name__ == "__main__":
    asyncio.run(main())
