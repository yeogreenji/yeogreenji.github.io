#!/usr/bin/env python3
"""Build the Brie Lab shop (/shop/) from the public Gumroad storefront.

Runs unattended in GitHub Actions (.github/workflows/shop-sync.yml):
  1. reads every published product from https://studioyeodan.gumroad.com
  2. writes shop/products.json, shop/index.html and shop/<permalink>/index.html
  3. refreshes the shop block in sitemap.xml

Checkout happens on Gumroad (overlay via gumroad.js), so payment, file delivery,
receipts and tax are handled there. Adding, editing, repricing or unpublishing a
product on Gumroad is picked up on the next run; nothing here needs editing.

Usage:
  python3 scripts/build_shop.py            # fetch from Gumroad, then build
  python3 scripts/build_shop.py --offline  # rebuild from shop/products.json
Standard library only.
"""
from __future__ import annotations

import argparse
import datetime as dt
import html
import json
import re
import shutil
import sys
import time
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SHOP = ROOT / "shop"
SITE = "https://yeogreenji.github.io"
STORE = "https://studioyeodan.gumroad.com"
SELLER_ID = "5613116385640"
UA = "Mozilla/5.0 (compatible; BrieLabShopSync/1.0; +https://yeogreenji.github.io/shop/)"
MIN_PRODUCTS = 3          # below this the fetch is treated as broken
MAX_DROP = 0.5            # refuse to publish if more than half the catalog vanished

# Shelf order and matching rules (first match wins, lower-cased name + permalink).
SHELVES = [
    ("planners", "Planners & spreadsheets", "플래너·스프레드시트",
     ["planner", "budget", "tracker", "spreadsheet", "habit", "reading"]),
    ("localization", "Korean localization", "한국어 현지화",
     ["localization", "ui strings", "hangul lint", "subtitle"]),
    ("korean", "Learn Korean", "한국어 학습",
     ["hangul", "topik", "coreano", "ハングル", "korean alphabet"]),
    ("compliance", "Korea compliance", "한국 규제",
     ["cosmetic", "k-beauty", "mfds"]),
    ("work", "Work & developer tools", "업무·개발 도구",
     ["notion", "freelance", "claude", "csv", "kpi", "report", "decision"]),
]
OTHER = ("more", "More", "기타")


# --------------------------------------------------------------------------- fetch
def _get(url: str, accept: str = "application/json") -> bytes:
    last = None
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except Exception as e:  # network hiccup or 429: back off and retry
            last = e
            wait = 2 * (attempt + 1)
            if getattr(e, "code", None) == 429:
                try:
                    wait = max(int(e.headers.get("Retry-After") or 0), 20 * (attempt + 1))
                except Exception:
                    wait = 20 * (attempt + 1)
            time.sleep(min(wait, 90))
    raise RuntimeError(f"GET {url} failed: {last}")


def _section_id() -> str:
    """Gumroad stopped accepting section_id=default-products (12/24): read the storefront's real section id."""
    try:
        page = _get(f"{STORE}/", accept="text/html").decode("utf-8", "replace")
        m = re.search(r'data-page="([^"]*)"', page)
        props = json.loads(html.unescape(m.group(1)))["props"]
        for sec in props.get("sections") or []:
            if sec.get("type") == "SellerProfileProductsSection" and sec.get("id"):
                return sec["id"]
    except Exception as e:
        print(f"section id lookup failed: {e}")
    return "default-products"


def fetch_catalog() -> list[dict]:
    items, seen, start = [], set(), 1
    section = _section_id()
    while True:
        q = urllib.parse.urlencode({"sort": "page_layout", "user_id": SELLER_ID,
                                    "section_id": section, "from": start})
        data = json.loads(_get(f"{STORE}/products/search?{q}"))
        batch = data.get("products") or []
        new = [p for p in batch if p.get("id") not in seen]
        for p in new:
            seen.add(p.get("id"))
            items.append(p)
        total = int(data.get("total") or 0)
        if not new or len(items) >= total:
            break
        start += len(batch)
    products = []
    for i, p in enumerate(items):
        slug = urllib.parse.urlparse(p["url"]).path.split("/l/")[-1].strip("/")
        time.sleep(1.5)   # stay under Gumroad's rate limit (429 seen 12/28 with 65 products)
        d = json.loads(_get(f"{STORE}/l/{urllib.parse.quote(slug)}.json"))
        if d.get("is_published") is False:
            continue
        rec = d.get("recurrences") or None
        products.append({
            "slug": slug,
            "order": i,
            "name": d.get("name") or p.get("name"),
            "url": f"{STORE}/l/{slug}",
            "summary": d.get("summary") or "",
            "description_html": d.get("description_html") or "",
            "price_cents": d.get("price_cents") or 0,
            "price_formatted": d.get("price_formatted") or "",
            "currency": (d.get("currency_code") or "usd").upper(),
            "pay_what_you_want": bool(d.get("is_pay_what_you_want")),
            "suggested_price_cents": d.get("suggested_price_cents"),
            "recurring": bool(d.get("is_recurring_billing")),
            "recurrences": [e.get("recurrence") for e in (rec or {}).get("enabled", [])],
            "image": _cover(d),
            "thumbnail": d.get("thumbnail_url"),
            "updated_at": d.get("updated_at"),
        })
    return products


def _cover(d: dict) -> str | None:
    for c in d.get("covers") or []:
        if c.get("type") == "image" and c.get("url"):
            return c["url"]
    return d.get("thumbnail_url")


# --------------------------------------------------------------------------- sanitize
ALLOWED = {"p", "h2", "h3", "h4", "ul", "ol", "li", "strong", "em", "b", "i", "br", "code", "a", "blockquote"}
VOID = {"br"}
DROP_CONTENT = {"script", "style", "iframe", "object", "embed", "form", "svg"}


class Clean(HTMLParser):
    """Allow-list sanitizer. Gumroad links to our own products become shop links."""

    def __init__(self, slugs: set[str]):
        super().__init__(convert_charrefs=True)
        self.slugs, self.out, self.stack, self.skip = slugs, [], [], 0

    def handle_starttag(self, tag, attrs):
        if tag in DROP_CONTENT:
            self.skip += 1
            return
        if self.skip or tag not in ALLOWED:
            return
        if tag in ("h2", "h3"):
            tag = {"h2": "h3", "h3": "h4"}[tag]  # page owns h1/h2
        if tag == "a":
            href = dict(attrs).get("href") or ""
            href = self._href(href)
            if not href:
                self.stack.append(None)
                return
            ext = not href.startswith("/")
            rel = ' rel="nofollow noopener" target="_blank"' if ext else ""
            self.out.append(f'<a href="{html.escape(href, quote=True)}"{rel}>')
            self.stack.append("a")
            return
        self.out.append(f"<{tag}>")
        if tag not in VOID:
            self.stack.append(tag)

    def _href(self, href: str) -> str | None:
        href = href.strip()
        if not re.match(r"^https?://", href, re.I):
            return None
        u = urllib.parse.urlparse(href)
        host = u.netloc.lower()
        if host.endswith(".gumroad.com"):   # own store, old or new subdomain (slug is checked below)
            slug = u.path.split("/l/")[-1].strip("/") if "/l/" in u.path else ""
            if slug in self.slugs:
                return f"/shop/{slug}/"
        if host == "yeogreenji.github.io":
            return u.path or "/"
        return href

    def handle_endtag(self, tag):
        if tag in DROP_CONTENT:
            self.skip = max(0, self.skip - 1)
            return
        if self.skip or tag not in ALLOWED or tag in VOID:
            return
        if tag in ("h2", "h3"):
            tag = {"h2": "h3", "h3": "h4"}[tag]
        # close the most recent matching element
        for i in range(len(self.stack) - 1, -1, -1):
            name = self.stack[i]
            if name == tag or (tag == "a" and name is None):
                popped = self.stack[i:]
                del self.stack[i:]
                for n in reversed(popped):
                    if n:
                        self.out.append(f"</{n}>")
                return

    def handle_data(self, data):
        if not self.skip:
            self.out.append(html.escape(data, quote=False))

    def result(self) -> str:
        for n in reversed(self.stack):
            if n:
                self.out.append(f"</{n}>")
        s = "".join(self.out)
        s = re.sub(r"<a [^>]*>\s*</a>", "", s)          # Gumroad leaves empty anchors
        s = re.sub(r"<(p|li)>\s*</\1>", "", s)
        return s


def clean_html(raw: str, slugs: set[str]) -> str:
    c = Clean(slugs)
    c.feed(raw or "")
    c.close()
    return c.result()


def plain(raw: str) -> str:
    t = re.sub(r"<[^>]+>", " ", raw or "")
    return re.sub(r"\s+", " ", html.unescape(t)).strip()


# --------------------------------------------------------------------------- model
def shelf_of(p: dict):
    key = (p["name"] + " " + p["slug"]).lower()
    for s in SHELVES:
        if any(w in key for w in s[3]):
            return s
    return OTHER


def blurb(p: dict, limit: int = 160) -> str:
    s = (p.get("summary") or "").strip()
    if not s:
        m = re.search(r"<p>(.*?)</p>", p.get("description_html") or "", re.S)
        s = plain(m.group(1)) if m else plain(p.get("description_html") or "")
    if len(s) > limit:
        s = s[: limit - 1].rsplit(" ", 1)[0].rstrip(",.;:") + "…"
    return s


def price_label(p: dict) -> str:
    if p["recurring"]:
        return p["price_formatted"] or "Subscription"
    if p["pay_what_you_want"] and not p["price_cents"]:
        return "Free"
    return p["price_formatted"] or f"${p['price_cents'] / 100:g}"


def price_value(p: dict) -> str:
    cents = p["price_cents"]
    if p["recurring"] and not cents:
        m = re.search(r"[\d.]+", p["price_formatted"] or "")
        return m.group(0) if m else "0"
    return f"{cents / 100:.2f}"


def short_name(name: str) -> str:
    return re.split(r"\s+[—–|｜]\s+|: ", name, maxsplit=1)[0].strip()


def lang_of(p: dict) -> str:
    n = p["name"]
    if re.search(r"[぀-ヿ]", n):
        return "ja"
    if re.search(r"\b(desde|aprende|coreano|días)\b", n, re.I):
        return "es"
    return "en"


# --------------------------------------------------------------------------- render
CSS = """
:root{--bg:#fff;--fg:#111;--muted:#5c5c5c;--card:#fff;--line:#e2e2e2;--accent:#111;--accent-fg:#fff;--hover:#1f4bff;--hover-fg:#fff;--edge:rgba(0,0,0,.12);--soft:#f3f3f3;--ok:#111}
@media (prefers-color-scheme:dark){:root{--bg:#0f0f0f;--fg:#f0f0f0;--muted:#a3a3a3;--card:#0f0f0f;--line:#2b2b2b;--accent:#f0f0f0;--accent-fg:#0f0f0f;--hover:#7d97ff;--hover-fg:#0f0f0f;--edge:rgba(255,255,255,.14);--soft:#1b1b1b;--ok:#f0f0f0}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 system-ui,-apple-system,"Segoe UI","Apple SD Gothic Neo","Malgun Gothic",sans-serif}
a{color:var(--fg)}a:hover{color:var(--hover)}:focus-visible{outline:2px solid var(--hover);outline-offset:2px}img{max-width:100%;height:auto;display:block}
header.top{border-bottom:1px solid var(--line)}
header.top div{max-width:1080px;margin:0 auto;padding:12px 16px;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.brand{font-weight:700;color:var(--fg);text-decoration:none;letter-spacing:.01em}.brand span{color:var(--muted)}
header.top nav a{color:var(--muted);text-decoration:none;font-size:.93rem;margin-left:14px}header.top nav a:hover{color:var(--fg)}
main{max-width:1080px;margin:0 auto;padding:28px 16px 56px}
h1{font-size:clamp(1.6rem,4vw,2.3rem);line-height:1.2;margin:0 0 10px;letter-spacing:-.01em}
.lead{color:var(--muted);max-width:640px;margin:0 0 20px}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px;padding:0;list-style:none}
.chips a{display:inline-block;padding:6px 12px;border:1px solid var(--line);border-radius:0;color:var(--fg);text-decoration:none;font-size:.9rem;background:transparent}
.chips a:hover{border-color:var(--fg)}
.shelf{margin-top:40px;scroll-margin-top:16px}.shelf h2{font-size:1.25rem;margin:0 0 4px}.shelf p.sub{margin:0 0 16px;color:var(--muted);font-size:.92rem}
.grid{display:grid;gap:36px 20px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));list-style:none;margin:0;padding:0}
.card{display:flex;flex-direction:column;height:100%}
.card:hover .thumb img{opacity:.92}
.thumb{text-decoration:none;aspect-ratio:1/1;background:var(--soft);display:flex;align-items:center;justify-content:center;overflow:hidden}
.thumb img{width:100%;height:100%;object-fit:contain;outline:1px solid var(--edge);outline-offset:-1px}
.ph{font-weight:700;font-size:1.05rem;color:var(--fg);padding:16px;text-align:center;line-height:1.3}
.body{padding:12px 0 0;border-top:1px solid var(--line);margin-top:12px;display:flex;flex-direction:column;gap:8px;flex:1}
.body h3{font-size:1rem;line-height:1.35;margin:0}.body h3 a{color:var(--fg);text-decoration:none}.body h3 a:hover{color:var(--hover)}
.body p{margin:0;color:var(--muted);font-size:.9rem}
.row{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:6px}
.price{font-weight:700}.price.free{color:var(--ok)}
.btn{display:inline-block;padding:9px 14px;border-radius:0;background:var(--accent);color:var(--accent-fg);text-decoration:none;font-weight:600;font-size:.92rem;border:0}
.btn:hover{background:var(--hover);color:var(--hover-fg)}.btn{min-height:44px;line-height:26px}.btn.ghost{background:transparent;color:var(--fg);border:1px solid var(--fg)}
.trust{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));margin:28px 0 0;padding:0;list-style:none}
.trust li{border-top:2px solid var(--fg);padding:10px 0 0;font-size:.9rem}.trust strong{display:block}
.crumb{font-size:.9rem;color:var(--muted);margin-bottom:14px}.crumb a{color:var(--muted)}
.pd{display:grid;gap:28px;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);align-items:start}
@media (max-width:760px){.pd{grid-template-columns:minmax(0,1fr)}.buybox{position:static}}
.pd .hero img{width:100%;height:auto}
.pd .hero{overflow:hidden;background:var(--soft)}
.buybox{background:var(--bg);border-top:2px solid var(--fg);padding:16px 0 0;position:sticky;top:16px}
.buybox .price{font-size:1.6rem}.buybox .btn{width:100%;text-align:center;padding:13px 16px;font-size:1rem;margin-top:12px}
.buybox .try{margin:10px 0 0;font-size:.95rem}.buybox .try a{color:var(--fg);text-decoration:underline;text-underline-offset:3px}
.buybox ul{margin:14px 0 0;padding-left:18px;color:var(--muted);font-size:.88rem}
.desc{max-width:720px;margin-top:28px}.desc h3{font-size:1.1rem;margin:1.6em 0 .4em}.desc h4{font-size:1rem;margin:1.4em 0 .3em}
.desc li{margin:.25em 0}.desc a,.crumb a,.lead a{text-decoration:underline;text-underline-offset:2px}
.shelf:first-of-type .grid>li:first-child{grid-column:span 2}
@media (max-width:560px){.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 12px}.body h3{font-size:.9rem}.body p{display:none}.row{flex-wrap:wrap}.row .btn{width:100%;text-align:center}.shelf:first-of-type .grid>li:first-child .body p{display:block}}
footer{border-top:1px solid var(--line);color:var(--muted);font-size:.88rem}
footer div{max-width:1080px;margin:0 auto;padding:20px 16px 32px}footer a{color:var(--muted)}
"""

GUMROAD_JS = '<script src="https://gumroad.com/js/gumroad.js" defer></script>'


def head(title: str, desc: str, canonical: str, image: str | None, extra: str = "", lang: str = "en", robots: str = "") -> str:
    img = f'<meta property="og:image" content="{html.escape(image)}">\n<meta name="twitter:card" content="summary_large_image">' if image else '<meta name="twitter:card" content="summary">'
    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">{robots}
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{canonical}">
<meta property="og:site_name" content="Brie Lab">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{canonical}">
{img}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='0' fill='%23111111'/%3E%3Ctext x='16' y='22' font-size='17' text-anchor='middle' fill='white' font-family='Arial' font-weight='700'%3EB%3C/text%3E%3C/svg%3E">
{extra}
<style>{CSS}</style>
{GUMROAD_JS}
</head>
<body>
<header class="top"><div><a class="brand" href="/shop/">Brie <span>Lab</span> Shop</a>
<nav><a href="/shop/">All products</a><a href="/">Free tools</a></nav></div></header>
"""


FOOT = """<footer><div>Checkout, payment, download links and receipts are handled securely by <a href="https://gumroad.com" rel="nofollow noopener" target="_blank">Gumroad</a>. Questions about an order: reply to your receipt email.
· <a href="/privacy.html">Privacy</a> · <a href="/">Free tools</a></div></footer>
</body>
</html>
"""


def buy_url(p: dict) -> str:
    """Gumroad link tagged so UTM Links counts clicks from the shop."""
    sep = "&" if "?" in p["url"] else "?"
    return f'{p["url"]}{sep}utm_source=site&utm_medium=shop&utm_campaign={urllib.parse.quote(p["slug"])}'


def thumb_html(p: dict, size_hint: str = "") -> str:
    src = p.get("thumbnail") or p.get("image")
    if src:
        return f'<img src="{html.escape(src)}" alt="{html.escape(short_name(p["name"]))}" loading="lazy" width="600" height="450">'
    return f'<div class="ph">{html.escape(short_name(p["name"]))}</div>'


def card(p: dict) -> str:
    pl = price_label(p)
    free = " free" if pl == "Free" else ""
    cta = "Get it free" if pl == "Free" else "Buy"
    return f"""<li><article class="card">
<a class="thumb" href="/shop/{p['slug']}/" tabindex="-1" aria-hidden="true">{thumb_html(p)}</a>
<div class="body"><h3><a href="/shop/{p['slug']}/">{html.escape(p['name'])}</a></h3>
<p>{html.escape(blurb(p))}</p>
<div class="row"><span class="price{free}">{html.escape(pl)}</span><a class="btn" href="{html.escape(buy_url(p))}" data-gumroad-overlay-checkout="true">{cta}</a></div></div>
</article></li>"""


def render_index(products: list[dict], updated: str) -> str:
    shelves: dict[str, list] = {}
    meta = {s[0]: s for s in SHELVES + [OTHER]}
    for p in products:
        shelves.setdefault(shelf_of(p)[0], []).append(p)
    order = [s[0] for s in SHELVES + [OTHER] if s[0] in shelves]
    chips = "".join(f'<li><a href="#{k}">{html.escape(meta[k][1])} ({len(shelves[k])})</a></li>' for k in order)
    body = []
    for k in order:
        s = meta[k]
        body.append(f'<section class="shelf" id="{k}"><h2>{html.escape(s[1])}</h2><p class="sub">{html.escape(s[2])}</p>'
                    f'<ul class="grid">{"".join(card(p) for p in shelves[k])}</ul></section>')
    n_free = sum(1 for p in products if price_label(p) == "Free")
    desc = (f"{len(products)} digital products from Brie Lab: 2027 planners and budget spreadsheets, Korean learning workbooks, "
            f"Korean localization kits and work templates. {n_free} free downloads. Instant delivery.")
    ld = {"@context": "https://schema.org", "@type": "CollectionPage", "name": "Brie Lab Shop",
          "url": f"{SITE}/shop/", "description": desc,
          "mainEntity": {"@type": "ItemList", "numberOfItems": len(products),
                         "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": f"{SITE}/shop/{p['slug']}/",
                                              "name": p["name"]} for i, p in enumerate(products)]}}
    extra = f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>'
    first_img = next((p.get("image") for p in products if p.get("image")), None)
    return head("Brie Lab Shop — planners, spreadsheets, Korean workbooks & templates", desc, f"{SITE}/shop/", first_img, extra) + f"""<main>
<h1>Digital tools that do the work for you</h1>
<p class="lead">Planners, spreadsheets, Korean learning workbooks and localization kits. Pay once, download instantly. Many come with a free version so you can try first.<br><span lang="ko">결제 즉시 다운로드되는 디지털 상품입니다.</span></p>
<ul class="chips">{chips}</ul>
{''.join(body)}
<ul class="trust">
<li><strong>Instant download</strong>Files or links arrive by email right after checkout.</li>
<li><strong>Secure checkout</strong>Cards and PayPal via Gumroad. Prices in USD; local taxes added at checkout where required.</li>
<li><strong>Try free first</strong>Free samples and browser tools for most products.</li>
</ul>
<p class="lead" style="margin-top:20px;font-size:.85rem">Catalog synced automatically from our Gumroad store · last update {updated}</p>
</main>
""" + FOOT


# 12/31: Google left the whole site "crawled, not indexed". Product pages repeat the Gumroad
# description word for word, so they are kept out of Google only (Bing and others still index).
# Undo by setting this to "" and restoring the product rows in update_sitemap(). Recheck 1/14.
GOOGLE_NOINDEX = '\n<meta name="googlebot" content="noindex">'

# Free try pages on this site, shown under the buy button of the matching product.
TRY_LINKS = {
    "qrjhdk": ("/offdesk/?utm_source=site&utm_medium=shop&utm_campaign=offdesk_try", "Try the weekly report, no sign-up"),
}


def render_product(p: dict, products: list[dict], slugs: set[str]) -> str:
    desc_html = clean_html(p["description_html"], slugs)
    pl = price_label(p)
    free = pl == "Free"
    meta_desc = blurb(p, 155) or short_name(p["name"])
    same = [q for q in products if q["slug"] != p["slug"] and shelf_of(q)[0] == shelf_of(p)[0]][:3]
    if len(same) < 3:
        same += [q for q in products if q["slug"] != p["slug"] and q not in same][: 3 - len(same)]
    offer = {"@type": "Offer", "url": f"{SITE}/shop/{p['slug']}/", "priceCurrency": p["currency"],
             "price": price_value(p), "availability": "https://schema.org/InStock"}
    ld = {"@context": "https://schema.org", "@type": "Product", "name": p["name"],
          "description": plain(p["description_html"])[:500] or meta_desc,
          "brand": {"@type": "Brand", "name": "Brie Lab"}, "sku": p["slug"],
          "url": f"{SITE}/shop/{p['slug']}/", "offers": offer}
    if p.get("image"):
        ld["image"] = p["image"]
    crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Shop", "item": f"{SITE}/shop/"},
        {"@type": "ListItem", "position": 2, "name": shelf_of(p)[1], "item": f"{SITE}/shop/#{shelf_of(p)[0]}"},
        {"@type": "ListItem", "position": 3, "name": short_name(p["name"])}]}
    extra = (f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n'
             f'<script type="application/ld+json">{json.dumps(crumbs, ensure_ascii=False)}</script>')
    if p["recurring"]:
        terms = "Billed " + " or ".join(r for r in p["recurrences"] if r) + ". Cancel any time." if p["recurrences"] else "Subscription. Cancel any time."
    elif free:
        terms = "Free. Enter $0 at checkout, or pay what you like."
    else:
        terms = "One-time payment. No subscription."
    hero = (f'<img src="{html.escape(p["image"])}" alt="{html.escape(short_name(p["name"]))}" width="1200" height="900">'
            if p.get("image") else f'<div class="thumb"><div class="ph">{html.escape(short_name(p["name"]))}</div></div>')
    shelf = shelf_of(p)
    t = TRY_LINKS.get(p["slug"])
    try_html = f'\n<p class="try"><a href="{html.escape(t[0])}">{html.escape(t[1])} →</a></p>' if t else ""
    return head(f"{p['name']} | Brie Lab", meta_desc, f"{SITE}/shop/{p['slug']}/", p.get("image"), extra, lang_of(p), GOOGLE_NOINDEX) + f"""<main>
<div class="crumb"><a href="/shop/">Shop</a> › <a href="/shop/#{shelf[0]}">{html.escape(shelf[1])}</a></div>
<div class="pd">
<div><div class="hero">{hero}</div></div>
<aside class="buybox">
<h1 style="font-size:1.4rem">{html.escape(p['name'])}</h1>
<div class="price{' free' if free else ''}">{html.escape(pl)}</div>
<a class="btn" href="{html.escape(buy_url(p))}" data-gumroad-overlay-checkout="true">{'Get it free' if free else 'Buy now'}</a>{try_html}
<ul><li>{html.escape(terms)}</li><li>Instant delivery by email after checkout.</li><li>Secure checkout by Gumroad (card or PayPal).</li></ul>
</aside>
</div>
<section class="desc">{desc_html}</section>
<section class="shelf"><h2>You may also like</h2><ul class="grid">{''.join(card(q) for q in same)}</ul></section>
</main>
""" + FOOT


# --------------------------------------------------------------------------- sitemap
def update_sitemap(products: list[dict], today: str) -> None:
    path = ROOT / "sitemap.xml"
    sm = path.read_text(encoding="utf-8")
    sm = re.sub(r"\s*<!-- shop:start -->.*?<!-- shop:end -->", "", sm, flags=re.S)
    rows = [f'<url><loc>{SITE}/shop/</loc><lastmod>{today}</lastmod></url>']
    # product pages are Google-noindexed (see GOOGLE_NOINDEX), so only the list page is listed
    block = "\n<!-- shop:start -->\n" + "\n".join(rows) + "\n<!-- shop:end -->"
    sm = sm.replace("</urlset>", block.lstrip("\n") + "\n</urlset>") if "</urlset>" in sm else sm
    sm = re.sub(r"\n{2,}", "\n", sm)
    path.write_text(sm, encoding="utf-8")


# --------------------------------------------------------------------------- main
def build(products: list[dict]) -> None:
    products = sorted(products, key=lambda p: p.get("order", 0))
    slugs = {p["slug"] for p in products}
    # date of the newest product change, so an unchanged catalog rebuilds byte-identically
    stamps = [p.get("updated_at") or "" for p in products]
    today = (max(stamps)[:10] if any(stamps) else dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d"))
    SHOP.mkdir(exist_ok=True)
    # remove pages of products no longer on Gumroad
    for d in SHOP.iterdir():
        if d.is_dir() and d.name not in slugs:
            shutil.rmtree(d)
    for p in products:
        out = SHOP / p["slug"]
        out.mkdir(exist_ok=True)
        (out / "index.html").write_text(render_product(p, products, slugs), encoding="utf-8")
    (SHOP / "index.html").write_text(render_index(products, today), encoding="utf-8")
    update_sitemap(products, today)


INDEXNOW_KEY = "4cd57d19f93e07cb6425caeacbf15b77"  # served at /4cd57d19f93e07cb6425caeacbf15b77.txt


def indexnow(paths: list[str]) -> None:
    """Tell Bing, Naver, Yandex and Seznam about changed pages (free, no account)."""
    urls = sorted({f"{SITE}{p}" for p in paths})
    if not urls:
        return
    body = json.dumps({"host": "yeogreenji.github.io", "key": INDEXNOW_KEY,
                       "keyLocation": f"{SITE}/{INDEXNOW_KEY}.txt", "urlList": urls}).encode()
    for endpoint in ("https://api.indexnow.org/indexnow", "https://searchadvisor.naver.com/indexnow"):
        try:
            req = urllib.request.Request(endpoint, data=body, method="POST",
                                         headers={"Content-Type": "application/json; charset=utf-8", "User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                print(f"indexnow {endpoint}: {r.status} ({len(urls)} urls)")
        except Exception as e:  # never fail the sync over a ping
            print(f"indexnow {endpoint}: {e}")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--offline", action="store_true", help="rebuild from shop/products.json")
    ap.add_argument("--indexnow", nargs="*", metavar="PATH", help="only ping IndexNow for these site paths")
    args = ap.parse_args()
    if args.indexnow is not None:
        indexnow(args.indexnow)
        return 0
    cache = SHOP / "products.json"
    old = json.loads(cache.read_text(encoding="utf-8")) if cache.exists() else []
    if args.offline:
        products = old
    else:
        products = fetch_catalog()
        if len(products) < MIN_PRODUCTS:
            print(f"only {len(products)} products fetched; keeping the current shop", file=sys.stderr)
            return 1
        if old and len(products) < len(old) * (1 - MAX_DROP):
            print(f"catalog dropped from {len(old)} to {len(products)}; keeping the current shop", file=sys.stderr)
            return 1
        # keep the cache stable so unchanged catalogs make no commit
        SHOP.mkdir(exist_ok=True)
        cache.write_text(json.dumps(products, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    build(products)
    print(f"built {len(products)} products")
    return 0


if __name__ == "__main__":
    sys.exit(main())
