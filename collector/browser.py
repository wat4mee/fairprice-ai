"""Сбор данных с Uzum через headless-браузер (Playwright).

Почему браузер, а не прямые запросы: цены приходят из GraphQL с токеном гостевой сессии,
который выдаёт сам сайт. Браузер получает свою сессию сам, а мы только читаем ответы.
Нагрузка щадящая: пауза между действиями, только публичные данные, без логина.
"""
from __future__ import annotations

import asyncio
import json
import logging
from urllib.parse import quote

from playwright.async_api import async_playwright

from .parsers import clean_title, parse_product_text, parse_search_response, parse_seller_link, parse_shop_text

log = logging.getLogger("collector")
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
PAUSE_S = 2.0


async def collect_search(query: str, loads: int = 3, headless: bool = True) -> list[dict]:
    """Открывает поиск Uzum, жмёт «Yana ko'rsatish» `loads` раз, собирает карточки из GraphQL-ответов."""
    cards: dict[str, dict] = {}

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=headless)
        page = await browser.new_page(user_agent=UA, locale="uz-UZ")

        async def on_response(resp):
            try:
                if "graphql" not in resp.url or resp.request.method != "POST":
                    return
                body = resp.request.post_data or ""
                if "MakeSearch_ItemsAndFilters" not in body:
                    return
                for c in parse_search_response(await resp.json()):
                    cards[c["id"]] = c
            except Exception as e:  # noqa: BLE001 — сбор не должен падать из-за одного ответа
                log.warning("response parse failed: %s", e)

        page.on("response", on_response)
        await page.goto(f"https://uzum.uz/uz/search?query={quote(query)}", wait_until="networkidle")
        await asyncio.sleep(PAUSE_S)
        for _ in range(loads):
            btn = page.get_by_role("button", name="Yana koʻrsatish").first
            if not await btn.count():
                btn = page.get_by_text("Yana ko", exact=False).first
            if not await btn.count():
                break
            await btn.scroll_into_view_if_needed()
            await btn.click()
            await page.wait_for_load_state("networkidle")
            await asyncio.sleep(PAUSE_S)
        await browser.close()

    log.info("query=%r cards=%d", query, len(cards))
    return list(cards.values())


async def collect_product(url: str, headless: bool = True) -> dict:
    """Открывает страницу товара и возвращает поля снимка + сырой текст как доказательство."""
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=headless)
        page = await browser.new_page(user_agent=UA, locale="uz-UZ")
        await page.goto(url, wait_until="networkidle")
        await page.wait_for_function("document.title.includes(\"so'm\") || document.body.innerText.includes(\"so'm\")",
                                     timeout=15000)
        title = await page.title()
        text = await page.evaluate("document.body.innerText")
        final_url = page.url
        # Ссылка на магазин есть прямо на карточке товара: <a href="/uz/shop/max007">MAXPOWER | 4.8 | ...</a>
        link = await page.evaluate(
            """() => { const a = document.querySelector('a[href*="/shop/"]');
                       return a ? {href: a.getAttribute('href'), text: a.innerText} : null; }""")
        seller = parse_seller_link(link["href"], link["text"]) if link else None
        if seller:
            # Дата регистрации — только на странице магазина. Одна короткая загрузка, с паузой.
            await asyncio.sleep(PAUSE_S)
            try:
                await page.goto(f"https://uzum.uz/uz/shop/{seller['slug']}", wait_until="networkidle")
                await page.wait_for_function("document.body.innerText.includes('Sotuvchi Uzumda')", timeout=10000)
                shop_text = await page.evaluate("document.body.innerText")
                seller.update(parse_shop_text(shop_text))
            except Exception as e:  # noqa: BLE001 — продавец не должен ломать проверку товара
                log.warning("shop page failed for %s: %s", seller["slug"], e)
        await browser.close()

    fields = parse_product_text(text, title)
    return {"url": final_url, "title": clean_title(title), "page_title": title, "seller": seller,
            **fields, "raw": {"page_title": title, "text": text[:20000]}}


if __name__ == "__main__":
    import sys
    logging.basicConfig(level=logging.INFO)
    target = sys.argv[1] if len(sys.argv) > 1 else "iphone 15"
    if target.startswith("http"):
        print(json.dumps(asyncio.run(collect_product(target)), ensure_ascii=False, indent=1)[:3000])
    else:
        res = asyncio.run(collect_search(target, loads=1))
        print(len(res), json.dumps([{k: v for k, v in c.items() if k != "raw"} for c in res[:3]], ensure_ascii=False, indent=1))
