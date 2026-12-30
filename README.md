# Free browser tools — yeogreenji.github.io

Small, free, no-sign-up tools, served as static pages from GitHub Pages. Each tool is a plain HTML
page with its own script: nothing is uploaded anywhere and every calculation runs in the browser.

**Live: <https://yeogreenji.github.io/>**

## What is here

### Korean for visitors and fans (English)

| Tool | Path |
|---|---|
| Korean age calculator — international, year and traditional age, and which one Korea uses since 2023 | `/korean-age-calculator/` |
| Korean name to English — official romanization plus the common spelling | `/korean-name-romanization/` |
| Korean couple 100-day calculator — 100th, 200th and 1000th day dates | `/korean-couple-anniversary/` |
| Hangul chart — every consonant and vowel with pronunciation (also Spanish and Japanese) | `/hangul-chart/` |
| Korean numbers converter — Sino-Korean and native Korean, and when each is used | `/korean-numbers/` |
| Korean zodiac (띠) by birth year — animal, element and 60-year cycle name | `/korean-zodiac/` |
| Korean keyboard converter — `dkssud` → 안녕, and Hangul back to keys | `/korean-keyboard-converter/` |
| Oppa, hyung, unnie or noona — what to call someone, by gender, age and setting | `/korean-honorifics/` |
| Korean in-laws — the 호칭 and titles a marriage puts on a family | `/korean-in-laws/` |

### Korean localization QA

- **Hangul Lint** — `/hangul-lint/` — checks Korean UI strings for particle (조사) errors, broken
  placeholders, spacing and length. The explainer on particles and placeholders is at
  `/hangul-lint/korean-particles-placeholders.html`.

### Korean exam practice

- **TOPIK II writing checker (Q53·Q54)** — `/topik-writing/` — 원고지 cell counts, formal written
  style and paragraph structure.

### Korea regulations in English

- **Korea cosmetics regulation** — `/korea-cosmetics-regulation/` — plain-English notes on MFDS
  rules for cosmetics sold in Korea, with official sources.
- **Korea reimbursement changes** — `/korea-reimbursement-changes/` — HIRA and MOHW drug and
  medical-device notices in English, each with its official notice number (December 2026:
  152 notices in the last 90 days, data checked 29 Dec 2026).

### Korea market how-to (Korean)

- **Restock alert** — `/restock-alert/` — getting a Telegram message when a sold-out listing is
  back, checked every five minutes: how to build it yourself, or have it set up.
- **DART disclosure alert** — `/disclosure-alert/` — Telegram alerts for DART filings and keyword
  news on the stocks you follow.
- **Government grant alert** — `/startup-grant-alert/` — K-Startup announcements filtered by
  keyword, with the Python script that runs it.

### Developer utilities

| Tool | What it does | Path |
|---|---|---|
| CronBeat | Cron job monitoring: add one `curl` and get a Slack or Discord alert when the job stops running. 20 checks free, no sign-up | `/cronbeat/` |
| Cron expression explainer | Crontab in plain English, with the next run times | `/cron/` |
| OGCard | Open Graph share image API (1200×630) from a URL, no API key | `/ogcard/` |
| Open Graph checker | Link-card previews for Facebook, X, LinkedIn and Slack, and what to fix | `/ogcard/checker/` |
| AgentLint | Lints `CLAUDE.md`, `settings.json` and `.mcp.json` for leaked keys, broken hooks and risky permissions | `/agent-lint/` |
| Apps Script 6-minute limit | Run a long Google Sheets job in resumable batches past Google's 6-minute limit | `/apps-script-6-minute-limit/` |

How to monitor cron jobs: `/cronbeat/how-to-monitor-cron-jobs/`.

### Camera and colour

- **Free Log LUTs** — `/free-log-luts/` — `.cube` LUTs that give one look across Sony S-Log3, Canon
  C-Log3, Panasonic V-Log, Fujifilm F-Log2, Apple Log and Rec.709; free sample of 8 LUTs, one for
  each format.

### Semiconductor calculators

- **Die per wafer and yield** — `/die-per-wafer-calculator/` — exact die count with a wafer map,
  five yield models and cost per good die.
- **Defect density (D₀) from yield** — `/defect-density-calculator/` — back from die yield to D₀ and
  a yield prediction for another die size.
- **Thermal oxidation (Deal-Grove)** — `/thermal-oxidation-calculator/` — SiO₂ thickness from time,
  or time for a target thickness; dry or wet, (100) or (111).

### Google Sheets & Excel formula guides (Korean)

Eight formula guides in Korean, each checked on a sample sheet:

| Guide | Path | What it solves |
|---|---|---|
| Compare two lists | `/google-sheets-compare-two-lists/` | Duplicates, rows missing on the other side, amounts that differ — COUNTIF, XLOOKUP, FILTER |
| Conditional formatting | `/google-sheets-conditional-formatting/` | Eight custom formulas that colour the whole row: duplicate ID, overdue, due in 7 days, top 3 |
| Date formulas | `/google-sheets-date-formulas/` | Month-end totals (EOMONTH), working days (NETWORKDAYS), due dates (WORKDAY), week numbers |
| Merge tabs | `/google-sheets-merge-tabs/` | Monthly or per-owner tabs combined into one sheet with QUERY and VSTACK |
| QUERY sales log | `/google-sheets-query-sales-log/` | By owner, by region this month, a cross-tab, top 3 — seven QUERY formulas |
| SUMIFS conditions | `/google-sheets-sumifs-conditions/` | Date range, two conditions, wildcard, exclude, blanks, OR — eight patterns |
| Clean a list | `/google-sheets-text-cleanup/` | TRIM and PROPER, phone digits, email domains, unique emails |
| XLOOKUP on two criteria | `/google-sheets-xlookup-two-criteria/` | Two-criteria lookup, latest value, discount tiers |

### Spreadsheets, templates and small generators

| Tool | Path |
|---|---|
| Free invoice generator — line items, tax, discount, any currency, PDF download | `/invoice/` |
| Resume keyword checker — match a resume to a job description | `/resume-match/` |
| Free Notion widgets — clock, countdown, progress bar, quote | `/widgets/` |
| Reading tracker, Reading Wrapped 2026, Shelf Stats, TBR picker, 2027 reading challenge | `/reading-tracker/` · `/reading-wrapped/` · `/shelf-stats/` · `/tbr-picker/` · `/reading-challenge-2027/` |
| Habit tracker, printable habit tracker, 50 habit tracker ideas | `/habit-tracker/` · `/printable-habit-tracker/` · `/habit-tracker-ideas/` |
| Sketch Shorts — a short script into a hand-drawn vertical video | `/sketch-shorts/` |
| PinBatch — Pinterest pins in bulk | `/pinbatch/` |
| 미수금 관리 엑셀 양식 — balance, days overdue, 30/60-day flags | `/excel-receivables-template/` |
| 재고·발주·견적서 엑셀 양식 | `/excel-inventory-quote-template/` |
| 스마트스토어·쿠팡 상품명 금지어 검사기 | `/smartstore-product-name-checker/` |
| 생활 계산기 연구소 — 글자 수 세기, 만 나이 계산기 등 | `/autonomous-luca/` |

### Arabic printables and Ramadan (Arabic · English)

- **Arabic alphabet flashcards** — `/arabic-alphabet-flashcards/` — eight fold-over cards (Alif to
  Daal) with the picture word, sound hint and all four letter shapes; US Letter and A4.
- **Arabic alphabet tracing worksheets** — `/arabic-alphabet-worksheets/` — a letter chart, tracing
  pages for Alif in its four shapes, and fold-over flashcards.
- **Arabic numbers worksheets** — `/arabic-numbers-worksheets/` — a 0 to 20 chart with tracing.
- **Free Ramadan 2027 tracker** — `/free/ramadan-arabic/` — a 30-day Quran reading plan in English
  and Arabic, and an alphabet chart for children.
- **Salla and Zid Ramadan banners** — `/salla-ramadan-banners/` — Arabic guide to designing and
  installing a Ramadan banner in a Salla or Zid store without the account password.

### Debt payoff and money calculators (English)

`/debt-payoff-calculator/` holds seventeen: snowball vs avalanche, credit card payoff, loan payoff,
minimum payments, balance transfer, card interest and APR, mortgage, student loan, car loan, DTI,
the 50/30/20 budget, a monthly budget spreadsheet, emergency fund and savings goal.

## How it is built

- Hand-written HTML, CSS and JavaScript, one directory per page: no framework and no client-side
  build, statically published on GitHub Pages.
- GitHub Actions do the housekeeping: `indexnow-pages` announces changed pages to IndexNow on every
  push, `shop-sync` regenerates the shop page (with `scripts/build_shop.py`), `cronbeat-sweep` runs
  CronBeat's scheduled checks, and `cronbeat-e2e` holds its end-to-end tests.
- Inputs never leave the browser. Some pages carry Google AdSense; privacy policy at
  <https://yeogreenji.github.io/privacy.html>.

## Shop

Paid spreadsheets, planners and workbooks (with free versions linked from the tools above) are at
<https://yeogreenji.github.io/shop/>.

## Elsewhere

- English creator-rate calculators, ten of them, free and no sign-up:
  <https://creator-calc-hub.vercel.app>

Feedback and corrections: open an issue here.
