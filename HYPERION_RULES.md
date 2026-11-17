# Hyperion Rules

This is the definitive spec for how Project Hyperion must behave.
- **Part 1** is the product rules. Each one is numbered and testable, and each was checked against the code on `main`.
- **The investing lens** comes next. It is background and inspiration, not product requirements. **Chris Hohn (TCI) is the primary lens.** Warren Buffett, Philip Fisher and Benjamin Graham are supporting lenses: they are used only where they agree with Hohn or add a check he doesn't contradict, and when a lens conflicts with Hohn, Hohn wins.

If code and this document disagree, treat it as a bug in one of them. Fix it deliberately and update the other in the same PR.

## Contents

- [Part 1: Hyperion product rules](#part-1-hyperion-product-rules)
  - [A. Scope](#a-scope) · [B. Layout and shell](#b-layout-and-shell) · [C. Funds](#c-funds) · [D. Fund detail page](#d-fund-detail-page) · [E. Movers](#e-movers) · [F. Deployment](#f-deployment) (incl. R40 deterministic 13F watcher) · [G. Known data caveats](#g-known-data-caveats) · [H. Report format (BLUF)](#h-report-format-bluf) (incl. R37–R38 Competition & moat, R39 Sourced DCF inputs, R41 Fund behavior: Fact vs Inference) · [I. Hyperion Analysis reports in the app](#i-hyperion-analysis-reports-in-the-app) · [J. Responsive / mobile](#j-responsive--mobile)
- [Investing lens hierarchy (Hohn first)](#investing-lens-hierarchy-hohn-first)
  - [How earlier Graham/Fisher conflicts resolve under Hohn](#how-earlier-grahamfisher-conflicts-resolve-under-hohn)
- [⭐ Where they overlap most](#-where-they-overlap-most)
  - [Overlap matrix](#overlap-matrix) · [Top overlap areas, ranked](#top-overlap-areas-ranked) · [Where they differ](#where-they-differ)
- [Part 2: Primary lens: Chris Hohn (TCI)](#part-2-primary-lens-chris-hohn-tci)
- [Part 3: Supporting lens: Warren Buffett (valuation without a written DCF)](#part-3-supporting-lens-warren-buffett-valuation-without-a-written-dcf)
- [Part 4: Supporting lens: Benjamin Graham, *The Intelligent Investor*](#part-4-supporting-lens-benjamin-graham-the-intelligent-investor)
- [Part 5: Supporting lens: Philip Fisher, *Common Stocks and Uncommon Profits*](#part-5-supporting-lens-philip-fisher-common-stocks-and-uncommon-profits)
- [Proposed Hohn-first scorecard (idea for later)](#proposed-hohn-first-scorecard-idea-for-later)
- [Ideas for later: applying the lens to Hyperion](#ideas-for-later-applying-the-lens-to-hyperion)
- [Sources](#sources)

## Part 1: Hyperion product rules

### A. Scope

**R1. Hyperion is the 13F Tracker plus single-company report pages.** The main page is `client/src/pages/Funds13F.tsx`. The only other page is a Hyperion Analysis report at `#/<TICKER>`, which exists only for tickers that have a report file (see [I. Hyperion Analysis reports](#i-hyperion-analysis-reports-in-the-app)). Every other route goes to the 13F Tracker, including `#/`, `#/13f` and any unknown hash such as `#/macro` or `#/AAPL` with no report (see `client/src/App.tsx`). There is no 404 page.

**R2. These features were deliberately removed and must not come back unless Richard asks for them:**
- the Macro Pulse page, the AI & Semis page and the Fundamentals (company) page
- market quotes, quote tiles and sparklines
- the live "market drivers" (Exa + Claude) service
- the server routes `/api/quotes*`, `/api/macro/*`, `/api/ai/*` and `/api/companies*`
- the market-data and companies seed files, the `companies` and `quote_drivers` tables, and the `exa-js` and `@anthropic-ai/sdk` dependencies

**R3. The server API is limited to what the 13F Tracker uses:**
- `GET /api/health`
- `GET /api/funds`
- `GET /api/funds/:id`, which returns `{ fund, filings, latest, prior }` with filings newest `filedAt` first
- `GET /api/13f/overview`

All of these are read-only and served from seeded data. No API keys are required.

### B. Layout and shell

**R4. There is no sidebar.** That means no logo rail, no "Workspaces" nav, no collapse (`<<`) button, no "v0.1 · single-user local build / Data is demo / mock" footer and no hamburger or mobile menu. The shell (`client/src/components/AppShell.tsx`) is a 44px header plus one scrolling main region that uses the full width. On desktop and on a 390px mobile viewport, the main region starts at x = 0.

**R5. The header title reads "13F Tracker".** It also shows "Investor Intelligence Terminal" on wider screens, a market-session pill and a UTC clock.

**R6. The page order is fixed:**
1. the collapsible "What is a 13F?" explainer
2. the Fund library and the selected fund's detail. These sit side by side at `md` (768px) and up while the library is open, and stack with the library on top below `md` (see R33)
3. the "13F Automation Flow" panel
4. the "Cross-fund Overlap Analysis" panel, a Phase 2 placeholder

When the page first loads, the first fund in the overview (TCI) is selected.

### C. Funds

**R7. Hyperion tracks exactly three funds, in this order:**

| id | Fund | Manager | CIK |
|---|---|---|---|
| `tci` | TCI Fund Management | Christopher Hohn | 0001647251 |
| `pershing` | Pershing Square Capital | Bill Ackman | 0001336528 |
| `berkshire` | Berkshire Hathaway | Warren Buffett | 0001067983 |

Funds are defined in `FUNDS_SEED` and their filings in `FILINGS_SEED` and `FILINGS_PRIOR` (`server/seed/funds.ts`). No other fund, and no filing for any other fund, may exist there. The Fund library subtitle therefore reads "3 prepopulated", and all three are highlighted as featured funds.

**R8. Each fund card shows:**
- name, AUM, manager and style
- the latest filing period
- the 13F value
- a mover pill, shown only when the count is greater than 0 (see R12)

### D. Fund detail page

**R9. The "New & exited positions" panel is the first section of every fund's detail view,** above the fund header (manager, AUM, 13F value, positions), the "Quarter-to-quarter change" table, "Sector composition" and "Conviction moves". Its subtitle reads `Movers this quarter · N movers · new, exited, or size Δ ≥ 10%`.

**R10. The panel has four groups, in this order.** Each group header shows its count, and an empty group shows "None".

| Group | Each row shows | Sort | Colour |
|---|---|---|---|
| **New** | ticker, name, latest value (`$…M`) | filing order of the latest quarter | green (`delta-pos`, teal-green `--pos`) |
| **Exited** | ticker, name, prior value (`$…M`) | filing order of the prior quarter | red/orange (`delta-neg`, burnt-orange `--neg`) |
| **Increased ≥10%** | ticker, name, % change (e.g. `+12.3%`) | largest change first | green (`delta-pos`) |
| **Decreased ≥10%** | ticker, name, % change (e.g. `-32.4%`) | largest absolute change first | red/orange (`delta-neg`) |

The layout is one column on mobile, two columns at `md` and four columns at `xl`.

### E. Movers

**R11. Definition** (`shared/movers.ts`, `computeMovers`, with `MOVER_THRESHOLD_PCT = 10`). Each fund's **latest** filing is compared with its **prior** filing, which is the next newest by `filedAt`. Positions are matched by CUSIP, or by ticker when there is no CUSIP.

| Type | Rule |
|---|---|
| **New** | in the latest filing but not the prior one |
| **Exited** | in the prior filing but not the latest one |
| **Increased** | held in both, and size changed by +10% or more |
| **Decreased** | held in both, and size changed by -10% or more |

- Size change is measured in shares when both quarters have a positive share count. Otherwise it is measured in reported value.
- Exactly ±10.0% counts as a mover.
- If a fund has no prior filing, it has 0 movers.
- The seed's own `action` and `change` fields are not used to decide movers.

**R12. Counts must match everywhere.** `/api/13f/overview` (server) and the static export (`script/build-static.ts`) both call the same `computeMovers`. So each fund card's pill equals the total of the four groups in that fund's panel. The pill uses `moverLabel`: **"1 mover"** in the singular and "N movers" otherwise. It is displayed in upper case as "1 MOVER" or "4 MOVERS".

Today's values (2026-Q3 refresh, Nov 17, 2026) are TCI 3, Pershing Square 5 and Berkshire 8.

**R13. "Conviction moves" is a separate panel and must not be confused with movers.** It lists positions whose share change is 15% or more (QoQ Δ ≥ 15%).

### F. Deployment

**R14. The public site runs as a fully static build.** It is served at **https://www.richardlui.dev/games/stocks/** and linked from the **"Stocks to beat S&P"** card on the Shits and Gigs page (https://www.richardlui.dev/shits-and-gigs). The built files live in `games/stocks/` of `rlui-mh/richard-lui-personal-site`, which deploys on Vercel when changes merge to `main`.

**R15. How the static build works** (`npm run build:static` → `dist/static/`):
- **Base path:** Vite builds with `base` set to `HYPERION_BASE`, which defaults to `/games/stocks/`.
- **Data:** the build sets `VITE_STATIC_API = "true"`, so `client/src/lib/queryClient.ts` reads `${BASE_URL}api/<path>.json` instead of calling a server. A non-JSON response, such as the site's catch-all rewrite to its own index page, is treated as a 404.
- **Exported data:** `api/funds.json`, `api/funds/<id>.json` for the three funds only, and `api/13f/overview.json`. They are produced from the same seeds, ordering and mover logic as the server. The build also writes `api/reports.json` (ticker, route, file) and copies `reports/*.md` to `reports/` (see R31).
- **Routing:** the app uses hash routing (`#/…`, via wouter `useHashLocation`). Deep links and refreshes therefore never 404 on static hosting, with or without a trailing slash.

**R16. No secrets in the client or the static output.** The build reads no API keys. `.env` files and `data.db` are git-ignored.

**R17. The site shows a static snapshot.** It reflects the seed data at the time of the last static build, and nothing updates on its own. To change what the site shows, edit `server/seed/funds.ts` and redeploy.

**R18. To rebuild and redeploy the site:**
1. In `project-hyperion`, check out the latest `main` and run `npm ci`. If the native `better-sqlite3` build fails on a machine without build tools, use `npm ci --ignore-scripts`; the static build doesn't need SQLite. Then run `npm run check` and `npm run build:static`.
2. In `richard-lui-personal-site`, create a branch from the latest `main`. Delete `games/stocks/` completely, so stale hashed assets and removed funds don't linger, then copy in the contents of `dist/static/`.
3. Commit, push and open a PR. Wait for the Vercel check to report success and the PR to be CLEAN, then squash-merge.
4. Confirm `https://www.richardlui.dev/games/stocks/` serves the new `assets/index-*.js` and that `api/13f/overview.json` returns `application/json`.

(Before `build:static` existed, the same tweaks were kept by hand in `/workspace/hyp-site` on Grok Bot's box. The script replaces that copy.)

**R19. The server build still works.** `npm run check`, `npm run build` and `npm run dev` stay supported. The server build uses `base: "./"` and the live `/api` routes.

**R40. The 13F watcher is deterministic code, not LLM judgment.** Whether to refresh 13F data is decided only by `python3 script/check_13f.py` (Python stdlib only), reading the committed state file `data/13f_state.json` (TCI 0001647251, Pershing Square 0001336528, Berkshire Hathaway 0001067983). An agent or routine runs it and acts on the exit code; it never second-guesses the result.
- **Target quarter:** the most recently ended calendar quarter (Mar 31, Jun 30, Sep 30, Dec 31) before today.
- **Exit codes:** `0` = quarter complete, do nothing (every fund already has a 13F-HR or 13F-HR/A for the target quarter, and no network call is made); `10` = no new filings, do nothing; `20` = new filings, do the data refresh (the JSON lists each one with its EDGAR link); `1` = error, report it and do not refresh.
- **13F-NT notices** count as new (a heads-up), never as complete. Once every fund is complete, EDGAR is not checked again until the next quarter ends.
- **After the refresh is merged,** run `python3 script/check_13f.py --commit-state` (optionally `--accession <id>` for each filing handled) and commit `data/13f_state.json`, so the next run sees it.
- **EDGAR etiquette:** requests send a User-Agent with a contact name and email (override with `SEC_USER_AGENT`) and stay under 10 per second. Tests: `python3 -m unittest discover -s script/tests`.

### G. Known data caveats

**C1. Berkshire's 2026-Q1 filing is incomplete.** The 2026-Q1 seed lists only 11 positions against 29 in 2026-Q2, so Q2-vs-Q1 history inflates Berkshire's "New" count. Since the 2026-Q3 refresh (filed 2026-11-16), the live movers compare Q3 with the full Q2 filing (30 positions), so this no longer affects the current view.

**C2. Pershing Square is two quarters behind.** Its latest holdings filing is 2026-Q1. For 2026-Q2 and 2026-Q3 it filed only 13F-NT notices (2026-08-14 and 2026-11-16), which carry no holdings, while TCI and Berkshire are on 2026-Q3. Its prior filing is labelled 2025-Q4 but dated 2025-11-14, before that quarter even ended, so the date looks wrong.

**C3. Pershing's ~95% GOOGL and GOOG cuts are real in the seed data,** so they show as Decreased ≥10%. They are not a calculation bug.

**C4. Share-count units are mixed across older seeds.** Some positions use raw share counts and some use millions. Movers only compare a position with the same position in the adjacent quarter, so check units whenever you add a new filing.

**C5. Filing dates can show a day early.** `fmtDate` parses date-only strings as UTC midnight, so in US time zones a filing dated 2026-08-14 displays as "Aug 13, 2026".

**C6. Some panels are placeholders.** Values are in $M (`value`), while `totalValue` is in dollars. Sector labels come from a hard-coded `SECTOR_HINTS` map, and unknown tickers show as "Other". "Cross-fund Overlap Analysis" and "13F Automation Flow" are descriptive placeholders, not live features.

**C7. Spin-offs show as "New" movers.** The movers logic compares quarter-end holdings by CUSIP, so shares received in a spin-off appear as a new position. Example: TCI's 623,651 MBGL shares at Sep 30, 2026 came from S&P Global's one-for-one spin-off (record date June 15, 2026), not a purchase. Reports must say so (R41).

**C8. Abbreviated Berkshire Q1-2026 seed.** The 2026-Q1 Berkshire filing in `server/seed/funds.ts` lists only its 11 largest holdings, so Q2-2026 rows for smaller positions held at Mar 31 were marked "new". Lennar was corrected from the 13F (LEN 10,099,642 → 13,111,741, +29.8%; LEN.B 237,703 → 298,117, +25.4%); other Q2 "new" flags were not re-checked. Latest-quarter movers (Q3 vs Q2) are unaffected.


### H. Report format (BLUF)

These rules apply to every investing analysis report Hyperion produces, whether a Page, markdown or a PR description. The format follows the Animalz *bottom line up front* (BLUF) article ([S4](#sources)): put the most important point first, then give the reasoning, and cut the throat-clearing.

**R20. The bottom line comes first.** The report opens with the verdict in 2–3 sentences, before any table, heading, context or methodology. Those sentences say which company fits the lens better (or whether to act), give the score (for example "72 vs 66"), and make a one-line valuation or action call for each company. Test: a reader who stops after the first three sentences knows the answer.

**R21. "What the company does" comes next.** Every company covered gets 2–3 plain-English sentences on:
- what it sells;
- who buys it;
- where it operates;
- its rough revenue scale, with a cited source.

No jargon goes undefined.

**R22. The order is fixed.** The sections run in this order:
1. BLUF
2. What the company does
3. Competition & moat (R37)
4. Compact scorecard
5. Key reasons and key risks / thesis breakers (3–5 short bullets each, per company)
6. Valuation in a few lines plus at most one small sensitivity table
7. Appendix

The appendix holds the full gate walk-through, methodology, the R39 DCF inputs table, assumptions, data gaps and the source list.

**R23. Keep the main body short.** Everything before the appendix is about 400–600 words of prose (up to about 650–700 when R26's first-use definitions need the room, excluding tables), readable in about 2 minutes. A company report with the Competition & moat section (R37) may run to **about 900 words in total, counting table text**, readable in about 4 minutes; make room by shortening other prose, never by thinning the competition analysis. Deep detail goes in the appendix, and the appendix itself is trimmed.

**R24. Headings state conclusions, not topics.** For example, "VMC is fully priced; MLM is modestly cheap" rather than "Valuation".

**R25. Rigor survives the cut.** Every figure still cites a source and its as-of date. Estimates are labelled [est] with their assumptions, which may sit in the appendix. The report ends with a "not investment advice" line.

**R26. Write for a reader with college-level stock knowledge, and explain jargon the first time.** Assume the reader knows what a stock, revenue, earnings and a P/E ratio are. Every other term of art gets a short plain-English explanation in parentheses or a clause the first time it appears, for example:
- aggregates (crushed stone, sand and gravel used in concrete and roads)
- ROIC (return on invested capital)
- DCF (discounted cash flow: today's value of the cash a business should produce)
- WACC (the discount rate)
- EBITDA (earnings before interest, taxes, depreciation and amortization)
- owner earnings (the cash an owner could take out each year)
- 13F (a fund's quarterly holdings report to the SEC)
- moat, hard gate, pro forma, synergies and the names of laws such as the IIJA

Use clear, plain sentences, one idea per sentence where possible. When a number needs context to mean anything (a yield vs the 10-year Treasury, a growth rate vs CPI), give it. Test: a business-school undergraduate can read the main body without looking anything up.

**R37. Every company report has a deep "Competition & moat" section.** It comes right after "What the company does" (R22) and before the scorecard, because Hohn analyses competition before anything else ([Part 2 §1](#1-competition-and-moats-come-first), [§5](#5-conviction-first-the-research-process)). Its heading states the conclusion (R24). It must contain:
1. **Who the company competes with:** the named national rivals and the kind of local or private competitors, with market share (company-wide, and for key markets where it is published) and how fragmented or concentrated the industry is. Separate businesses with different rivals (for example stone vs lime) are covered separately.
2. **Local market structure, where it matters:** how far the product economically travels, where the company meets each named rival head to head, and which markets are most crowded.
3. **A compact competitor table:** each rival's scale, a comparable unit price or margin, and where it meets the company, with a note on any definitions that differ.
4. **How the moat ties to those rivals:** for each moat type (reserves, permits, distribution, scale, integration, IP, network and so on), say which rivals it beats and why, and say plainly where the moat is weaker or a rival is as strong or stronger.
5. **Pricing evidence against rivals:** unit price and unit profit vs named peers, and whether the whole industry is raising prices (rational competition) or one company is.
6. **Hohn's tests, applied by name:** is the moat sustainable, difficult to compete with and difficult to replace (source [S5](#sources)); are substitution and competition risk low; is the competition rational, weak or "apparent"; is scale the only advantage (helpful but not sufficient); and the bear case, "tell me how tech or competition could disrupt this".
7. **What was not done:** if no reference calls with customers, competitors or their former executives were made, say so.

Use a compact table plus short prose, follow R26, and cite every figure. Inferences, such as local market shares no one publishes, are labelled as inferences.

**R38. No moat points without the competition section.** The scorecard's S1 (Moat) and S5 (Industry structure) lines ([proposed scorecard](#proposed-hohn-first-scorecard-idea-for-later)) are scored only after the R37 section is written, and the S1 "Why" cell names the competition finding. A report without it shows S1 and S5 as "not scored" and gives no total. If the competition work changes a moat or industry-structure judgement, re-score S1 and S5 and update the BLUF in the same change.

**R39. Every DCF input is sourced; no invented growth rates.** Each driver in a report's DCF is cited inline or in the appendix inputs table:
1. **Years 1–3 growth** come from company guidance and public sell-side consensus (name the source and its date). If consensus is not publicly available, say so; never invent it.
2. **Years 4–5** are built bottom-up as volume × price × margin. Volume comes from USGS, IIJA/federal highway funding, PCA, ARTBA or company guidance; price from the 10-K's historical price CAGR and the current year's pricing guidance.
3. **Terminal growth** is tied to a cited long-run nominal GDP or inflation estimate (Fed Summary of Economic Projections or CBO).
4. **WACC** is computed, with the calculation shown, from a cited risk-free rate (10-year Treasury on a stated date), a cited beta, Damodaran's current implied equity risk premium, a pre-tax cost of debt from the 10-K or bond yields, and the target or market capital structure.
5. **The sensitivity grid** is centred on the sourced base case, and its ranges are the actual spread of sourced views (for example bear/base/bull pricing paths and Damodaran's alternative risk premiums), not arbitrary ±2-point steps.
6. **An inputs table** lists every input with its value and source. It may sit in the appendix so the main body stays within R23. Any estimate is labelled [est] with a one-line reason. No core driver (growth, margin, terminal growth, WACC) may be unsourced.
7. **A reverse DCF** (the growth the current price implies) is kept and compared with consensus and guidance.
8. **Capital-heavy businesses** (homebuilders, distributors) also subtract reinvestment: a balance-sheet ratio (for example inventory plus land deposits ÷ revenue, from the latest 10-Q) × each year's revenue increase (`wc`/`rev0` in `script/dcf/hyperion_dcf.py`). When returns are below the cost of capital, growth lowers value and no growth rate reaches the price; the reverse DCF then reports the starting operating profit the price implies (see `reports/LEN.md`).

A DCF that breaks R39 cannot earn scorecard S4 points.

**R41. Fund behavior is Fact or Inference, never blurred.** Every claim in a report about what a fund did or intends (bought, sold, added, exited, "a bet on", "conviction in") is labelled:
- **Fact:** what a filing shows, with the filing cited (fund, form, period, share count). Example: "TCI's 13F shows 623,651 MBGL shares at Sep 30, 2026."
- **Inference:** a conclusion drawn from facts, with the reasoning stated and at least one alternative explanation. Example: "TCI likely disposed of most of its spin-off shares; alternatively it sold the entitlement before the distribution."
- **13F limits:** a 13F is a quarter-end snapshot of long positions in US-listed securities. It cannot show trades within the quarter, their timing or prices, short sales, hedges, options economics beyond listed puts and calls, or "when-issued" trading. It cannot prove why a fund acted. A change between two quarter-ends is a fact about holdings, not about intent.
- **Corporate actions are not trades:** shares received in a spin-off, merger or split are not purchases, even when the tracker shows them as "New" (caveat C7).
- **BLUF:** never state an inference as fact in the bottom line. If fund behavior appears there, it carries the Fact / Inference labels.

### I. Hyperion Analysis reports in the app

**R27. Reports live in the repo, one company per file.** Each report is `reports/<TICKER>.md` (ticker in upper case). It has YAML-style front matter with `ticker`, `company`, `title`, `score`, `band` and `asOf`, followed by a Markdown body. Each file covers exactly one company, follows the BLUF format in section H (R20–R26), and may mention a peer's score in one line for context. Comparisons live in each company's own report, not in a combined report.

**R28. Each report has its own route.** `#/<TICKER>` (for example https://www.richardlui.dev/games/stocks/#/VMC) renders `client/src/pages/Report.tsx` for that file. The page shows a "Back to 13F Tracker" link (to `#/`) at the top and bottom, a "Hyperion Analysis" label, the ticker, company, title and score pill, then the body. The body is rendered by `client/src/components/Markdown.tsx`, which supports headings, paragraphs, bullets, tables, blockquotes (the BLUF box), bold, italic and links. Lowercase routes (`#/vmc`) work too. A hash with no matching file falls back to the 13F Tracker (R1).

**R27a. Share classes and rejects.** A report may list other share classes in an optional `aliases:` front-matter line (for example `aliases: LEN.B`); the badge then also shows on those mover rows and links to the main ticker's route (`#/LEN`; dotted tickers such as `#/LEN.B` are not routes). A company that fails any hard gate omits `score` and sets `band` to "Reject (fails HGx…)", optionally with an indicative total; the page shows that band in the pill instead of a score.

**R29. The report list is data-driven.** `client/src/lib/reports.ts` builds the list from `import.meta.glob("reports/*.md")`, so adding or removing a file is the only step needed to add or remove a route and its badges. Do not hard-code tickers anywhere else.

**R30. "Hyperion Analysis Available" badge.** In the "New & exited positions" panel (R9–R10), every mover row whose ticker has a report shows a small badge reading **"Hyperion Analysis Available"** under the ticker and name. It links to `#/<TICKER>`. This applies in all four groups and for every fund. Rows without a report show no badge. The badge's tap target is at least 44px tall.

**R31. Reports ship with the static site.** Report bodies are bundled into the client JS at build time, so `#/<TICKER>` works on static hosting with no server. `npm run build:static` also writes `api/reports.json` and copies the raw Markdown to `reports/<TICKER>.md` in the output.

### J. Responsive / mobile

**R32. Zoom is never blocked.** `client/index.html` uses `<meta name="viewport" content="width=device-width, initial-scale=1">`, with no `maximum-scale` and no `user-scalable=no`, so pinch zoom works.

**R33. The page never scrolls sideways.** At 390×844 (iPhone), 768px, desktop and desktop at 200% zoom, `document.documentElement.scrollWidth <= innerWidth` and the main region's `scrollWidth <= clientWidth`, on the 13F Tracker and on every report page. Layouts use fluid widths (`minmax(0, 1fr)` grid tracks and `min-w-0`), and below `md` (768px) the Fund library stacks above the fund detail. Wide tables, such as "Quarter-to-quarter change" and report tables, scroll inside their own `overflow-x-auto` container, never the page.

**R34. The Fund library is collapsible on every screen size.** Its header is a toggle button reading "Fund library" with a chevron (`aria-expanded`, `data-testid="button-toggle-fund-rail"`). Open, it shows the fund count and the list. Collapsed, it shows the selected fund's name, and on `md` and up the detail takes the full width. The library starts open. Below `md`, picking a fund collapses it automatically and scrolls the detail into view.

**R35. Tap targets are at least 44px tall.** This covers the Fund library toggle, the fund rows, the "What is a 13F?" toggle, the report badges and the report back links. Report text uses rem and `clamp()` sizes, so it reflows at 200% zoom.

**R36. How to check it.** Run headless Chrome at 390×844, 768×1024, 1440×900 and 720×450 at device scale factor 2 (a 1440px window at 200% zoom). Assert R33's overflow checks, the toggle flipping open → closed → open, auto-collapse after a fund is picked on mobile, `#/VMC` and `#/MLM` rendering, the badges linking to their reports, the `#/macro` fallback, and no console errors.

---

## Investing lens hierarchy (Hohn first)

| Rank | Lens | Role |
|---|---|---|
| **1 (primary)** | **Chris Hohn, TCI** ([Part 2](#part-2-primary-lens-chris-hohn-tci)) | Decides what is investable and how to think about it: moats first, essential products, pricing power, excluded industries, conviction before valuation, long-horizon DCF, concentration, long holding, and selling only when the thesis or industry structure breaks. |
| 2 (supporting) | Warren Buffett ([Part 3](#part-3-supporting-lens-warren-buffett-valuation-without-a-written-dcf)) | A cross-check on valuation (earnings yield plus growth, owner earnings, no false precision) and the source of definitions Hohn himself uses (moat, pricing power, risk). |
| 3 (supporting) | Philip Fisher ([Part 5](#part-5-supporting-lens-philip-fisher-common-stocks-and-uncommon-profits)) | Research depth: scuttlebutt and the 15 points, especially margins, competitive position, management candour and integrity. |
| 4 (supporting) | Benjamin Graham ([Part 4](#part-4-supporting-lens-benjamin-graham-the-intelligent-investor)) | Safety checks: financial strength, accounting skepticism, Mr. Market discipline, and avoiding hot new issues and speculation. |

**How the hierarchy works:**
1. **Hohn decides.** A company must pass Hohn's tests (industry not excluded, a durable multi-layer moat, an essential product, pricing power) before any other lens is consulted.
2. **Supporting lenses only add.** A Buffett, Fisher or Graham check is used only where it agrees with Hohn, or adds a check he doesn't contradict, such as Graham's balance-sheet strength or Fisher's integrity test.
3. **On conflict, Hohn wins.** No supporting lens can make a Hohn-excluded or moat-less business investable. Graham-style cheapness can't rescue it either, because, per Hohn, a great manager or a low price can't fix a structurally poor business.

**What this replaces.** Buffett has described himself as roughly 85% Graham and 15% Fisher. That was his own self-description, paraphrased here. An earlier version of this document used that 85/15 split as Hyperion's weighting. **Hyperion now ranks Hohn first**, and the 85/15 weighting and its scorecard are retired.

### How earlier Graham/Fisher conflicts resolve under Hohn

| Conflict | Graham | Fisher | Resolution (Hohn wins) |
|---|---|---|---|
| **Diversification vs. concentration** | Hold roughly 10–30 names; no single stock should hurt you badly. | Concentrate in a few outstanding companies. | **Concentration.** Hohn holds about 10–15 companies, with positions of roughly 10–15% and in the past up to 25%. Risk is managed by knowing the business deeply, not by owning many. |
| **Buy cheap vs. pay up for quality** | Buy only at a statistical discount: moderate P/E and P/B, a margin of safety. | A great growth company is often worth a price that looks high. | **Quality first, then a fair price for a durable compounder.** Valuation comes only after conviction on the moat. A great company held for decades is undervalued by short-horizon models, so paying a fair price beats buying a cheap business without a moat. |
| **When to sell** | Trim or sell when price exceeds value, and rebalance the stock/bond mix. | Rarely: when the original judgement was wrong, the company no longer meets the 15 points, or a clearly better opportunity appears. | **Sell only when the thesis or industry structure breaks,** meaning conviction in the moat's durability weakens or industry dynamics change. TCI's exit from US cable after about eight years is the example. Never sell on price alone or on a market forecast. |
| **Valuation method** | Distrusts long-range forecasts; relies on current and past numbers. | Emphasises future growth over current cheapness. | **A DCF over a long horizon.** The longer cash flows can be reliably projected, the higher the value, and that is where short-horizon investors misprice great companies. This is subject to Buffett's warning against false precision (see [Part 3](#part-3-supporting-lens-warren-buffett-valuation-without-a-written-dcf)). |
| **Dividends** | A long dividend record is required. | Don't overstress dividends. | **Not a criterion.** Dividends don't appear in Hohn's tests in the sources. What matters is moat, pricing power and returns on capital. |
| **Growth** | Modest earnings-growth screen. | Seek companies with years of sales growth. | **Growth counts only behind barriers to entry.** Growth without barriers is a trap; airlines are the example. |

---

## ⭐ Where they overlap most

> **This is the highlight.** These are the ideas the four investors most agree on, and therefore the most robust parts of Hyperion's investing lens.

### Overlap matrix

Key: **✅ strong** = an explicit, central part of their approach · **◐ partial** = consistent or implied, but not central or stated differently · **✖ conflicts** = their approach points the other way · **—** = not addressed in the sources used here.

| Principle | Hohn (primary) | Buffett | Fisher | Graham |
|---|---|---|---|---|
| Ignore the crowd and short-termism | ✅ strong | ✅ strong | ✅ strong | ✅ strong |
| Durable moat / competitive advantage | ✅ strong | ✅ strong | ✅ strong | ◐ partial |
| Map named competitors before valuing (competition first) | ✅ strong | ◐ partial | ✅ strong | — |
| Deep research (references, scuttlebutt, knowing the business) | ✅ strong | ✅ strong | ✅ strong | ◐ partial |
| Long-term holding, rare selling | ✅ strong | ✅ strong | ✅ strong | ✖ conflicts |
| Concentration in a few great companies | ✅ strong | ✅ strong | ✅ strong | ✖ conflicts |
| Pricing power above inflation | ✅ strong | ✅ strong | ◐ partial | — |
| Integrity and business quality over management charisma | ◐ partial | ✅ strong | ✅ strong | ◐ partial |
| Risk = not knowing what you're doing | ✅ strong | ✅ strong | ◐ partial | ◐ partial |
| Avoid promotional / hot new issues | ◐ partial | — | ✅ strong | ✅ strong |
| Margin of safety | ◐ partial | ◐ partial | ◐ partial | ✅ strong |
| High returns on capital and compounding | ✅ strong | ✅ strong | ◐ partial | — |
| Essential (not discretionary) products | ✅ strong | — | — | — |
| Whole industries excluded up front | ✅ strong | ✖ conflicts | — | ✖ conflicts |
| Long-horizon DCF as the main valuation tool | ✅ strong | ◐ partial | ◐ partial | ✖ conflicts |
| Dividends as a requirement | — | — | ✖ conflicts | ✅ strong |
| Engaged owner / activism | ✅ strong | — | — | ◐ partial |

### Top overlap areas, ranked

Ranked by how many of the four share the idea: strong marks first, then partial. Hohn's view is listed first in each.

1. **Ignore the crowd and short-termism (all four, strong).**
   - **Hohn:** long-termism in a great company is a "free lunch", because sell-side models only look two or three years out.
   - **Buffett:** ignores short-term noise and judges the business.
   - **Fisher:** don't follow the crowd.
   - **Graham:** Mr. Market's moods are there to be used, not followed.
2. **Moats, competitive advantage and pricing power (Hohn, Buffett and Fisher strong; Graham partial).**
   - **Hohn:** barriers to entry come first, and pricing power above inflation is the ultimate test. He credits Buffett for this. A moat must be sustainable, difficult to compete with and difficult to replace, checked against named rivals before any valuation (S5).
   - **Buffett:** a moat is a deal-breaker. Without one, earnings growth is at risk.
   - **Fisher:** worthwhile, defensible margins and industry-specific advantages.
   - **Graham:** only indirectly, through earnings stability and size.
3. **Deep research and scuttlebutt (Hohn, Buffett and Fisher strong; Graham partial).**
   - **Hohn:** reference checks, competitor conversations, management meetings and internal bear challenges.
   - **Fisher:** scuttlebutt with customers, suppliers, competitors and ex-employees.
   - **Buffett:** time spent understanding why a business is worth owning and its main risks matters more than spreadsheets.
   - **Graham:** thorough analysis, but mostly of published numbers.
4. **Long-term holding and rare selling (Hohn, Buffett and Fisher strong; Graham conflicts).**
   - **Hohn:** an average holding of about 8 years; sells only when conviction in durability weakens.
   - **Fisher:** the time to sell is almost never.
   - **Buffett:** holds great businesses for the long term.
   - **Graham:** would trim when price exceeds value, which conflicts.
5. **Concentration (Hohn, Buffett and Fisher strong; Graham conflicts).**
   - **Hohn:** 10–15 holdings with large positions.
   - **Fisher:** don't overdiversify.
   - **Buffett:** a concentrated owner, via Hohn's citation.
   - **Graham:** 10–30 names for defensive investors, which conflicts.
6. **Integrity and quality over management charisma (Buffett and Fisher strong; Hohn and Graham partial, tied with 7).**
   - **Fisher:** management of unquestionable integrity, and candour in bad times.
   - **Buffett:** trustworthy capital allocation and honest accounting are deal-breakers.
   - **Hohn:** management matters somewhat, but business quality trumps it, and a great manager can't fix a bad business.
   - **Graham:** shareholders should hold management accountable.
7. **Risk is not knowing what you're doing (Hohn and Buffett strong; Fisher and Graham partial).**
   - **Hohn:** uses Buffett's definition, so concentration in well-understood businesses is not reckless.
   - **Fisher:** implies the same through deep knowledge of few companies.
   - **Graham:** manages risk through margin of safety and diversification instead.
8. **Avoid promotional or hot new issues (Graham and Fisher strong; Hohn partial).**
   - **Graham:** avoid IPOs and hot stocks.
   - **Fisher:** avoid promotional companies.
   - **Hohn:** consistent, because unproven businesses rarely clear his quality and moat bar.
9. **Margin of safety (Graham strong; Hohn, Buffett and Fisher partial).**
   - **Graham:** makes it explicit, as cheapness against a conservative value.
   - **Hohn and Buffett:** get theirs mainly from **durability**, meaning moats, pricing power and long-horizon value that short-term models miss. Buffett adds that the value should be obvious rather than a close call.
   - **Fisher:** gets his from business quality.

### Where they differ

- **Valuation method.**
  - **Hohn:** prefers a long-horizon DCF.
  - **Buffett:** doesn't write one down. He starts from earnings yield and growth, and wants value that "screams out".
  - **Graham:** distrusts long forecasts and uses current and past numbers.
- **Cheap vs. quality.** Graham buys statistical cheapness. Hohn, Buffett and Fisher will pay a fair price for a durable compounder.
- **Diversification.** Graham diversifies widely. The others concentrate.
- **Industry exclusions.**
  - **Hohn:** rules out whole industries, including banks, insurance, airlines, commodity producers, retail, utilities and media.
  - **Buffett:** owns some of these. Berkshire's seeded 13F in Hyperion includes Bank of America (bank), Chubb (insurer) and Chevron (commodity producer).
  - **Graham:** has criteria for utilities and no blanket exclusions.
- **Essential products.** Only Hohn makes "essential, not discretionary" an explicit test.
- **Dividends.** Graham requires a long dividend record. Fisher says not to overstress dividends. Hohn's sources don't use them.
- **Selling.** Graham sells on price. Hohn and Fisher sell on a broken thesis.
- **Activism.** Hohn is an engaged, sometimes activist owner. Graham encourages shareholder accountability. Buffett and Fisher are not covered here.

---

## Part 2: Primary lens: Chris Hohn (TCI)

Everything here is paraphrased from the [sources](#sources) (S1 = The Compounding Tortoise, S2 = Morningstar, S5 = Sherry Yang's Medium summary of a Hohn video interview). Short phrases in quotation marks appear verbatim in those sources. S5's quotes are as the blogger rendered them ("shared mostly in his own words"); they were not checked against the video itself. Where a point comes from a source author's own commentary rather than from Hohn, it says so.

### 1. Competition and moats come first
- Growth and novelty don't matter by themselves. What matters most is high barriers to entry, the "moats" Buffett popularised (S1).
- His reasoning is that "competition kills profits", and substitution can eliminate a business entirely (S1). S5 puts it the same way: low substitution risk and low competition risk are key, because "both kill profits".
- **The three-part moat test (S5):** "The best moats are sustainable, difficult to compete with, and difficult to replace." Hyperion applies all three, by name, against a company's actual rivals (R37).
- He wants **multiple layers** of moat, so that rivals can't replicate the business and new alternatives can't erode it (S1).
- **Moat types he names (S1):**
  - **Irreplaceable physical assets:** airports, toll roads, railroads and telecom towers, often natural monopolies. For example, nobody will build a second Madrid airport next door.
  - **Hard-to-replicate IP:** aircraft engines, with two dominant players and no new entrant in over 50 years.
  - **Installed base and aftermarket:** recurring spare parts and maintenance on engines.
  - **Scale:** helpful, though not enough on its own (S1, S5). A company whose only edge over an equal-sized rival is scale has not passed the moat test.
  - **Network effects:** Visa and Meta.
  - **Brands:** McDonald's, though not every brand qualifies.
  - **Switching costs:** mission-critical software. Microsoft bundling Teams to beat Zoom is the example.
- **Exchanges as natural monopolies.** Deutsche Börse's Eurex and the London Stock Exchange are cited as winner-takes-all on liquidity, with growth that needs little capital (S1). S5 adds that their newer data businesses are "more vulnerable, but still valuable": a moat in one division doesn't automatically cover the next.
- His framing is that good companies tend to stay good, and bad companies stay bad (S1).

### 2. Pricing power and essential products
- **Essential, not discretionary.** The product must be essential. Recurring revenue helps, but it is secondary. Rating agencies are the example: a refinancing can be delayed, but a rating is eventually unavoidable (S1).
- **No discretionary products.** He has never invested in high-end handbags, because he can't see what makes one bag essential (S1).
- **The ultimate test is pricing power,** meaning the ability to raise prices above inflation. He credits Buffett with this idea (S1). S5: "Pricing power above inflation is the real test of a moat." Most companies don't have it.
- **Recurring matters less than essential (S5):** asked about recurring revenue, "It's important, but what matters more is: is it essential?"
- **Growth isn't required for its own sake.** Whether a company must grow depends on valuation (S5), but "growth without barriers to entry? Not interested."
- **The 1% example (S1).** With a 20% profit margin, raising prices just 1% above inflation makes profits grow about 5% faster than revenue. Extra pricing flows almost straight to profit (1% of revenue ÷ 20% margin = 5% of profit).

### 3. "Apparent competition" and regulation
- **The competition he likes, in his words (S5):** "Rational competition. Weak competition. Apparent competition." For aircraft engines, "reliability matters more than price. It's a rational market."
- **Apparent competition is ideal:** rivals that exist but are weak and rational, so the industry competes on reliability and relationships rather than price. Aircraft engines are the example: Pratt & Whitney stays in the market despite major technical problems (S1).
- **Regulation is nuanced.** Strong moats can attract regulators, but regulated businesses aren't automatically out (S1).
  - Hohn has owned airports and electricity transmission companies.
  - Spain's Aena has regulated landing charges, but a much larger unregulated segment (shops, advertising, parking) makes up about 70% of its value. That makes it attractive.
- **Capital intensity is not a reason to reject (S5).** "Capital intensity alone doesn't matter. What matters is: are the returns high? Is there a barrier to entry?" At airports, the unregulated shops, ads and parking need little capital and earn high returns.

### 4. Excluded industries: a curated universe
- **Excluded industries named in the sources:**
  - **Both sources:** banks, retail, insurance and media/advertising agencies.
  - **S2 only:** commodity producers, airlines and utilities.
  - **S1 only:** auto, commodity manufacturing, most manufacturing, tobacco (on ethical grounds), traditional asset managers, fossil-fuel utilities and wireless telecom.
  - **S5's list** (banks, autos, retail, traditional asset managers, insurance, commodities, fossil fuels, airlines, media, wireless and ad agencies) matches S1 and S2; it names "commodities" and "fossil fuels" outright. A commodity-adjacent company (aggregates, lime) therefore needs an explicit HG1 argument for why it is a local franchise rather than a commodity.
- **Disruption is underestimated (S5):** "people underestimate disruption and competition. First-mover advantage fades when tech catches up."
- **Why they are excluded:** no sustainable competitive advantage, or problems such as leverage and opacity (banks), commodity economics, intense competition, or disruption (S1, S2).
- **Growth without barriers is a trap.** Air travel has grown for a century, yet airlines have earned minimal profits (S1).
- **Only about 200 companies** worldwide meet his bar for quality and investability (S1, S2).

### 5. Conviction first: the research process
- **Valuation comes last.** TCI doesn't start on valuation until it is convinced the moat will endure (S1). S5: "We don't even model it until we're comfortable the moat is real." This is why R37 puts the competition section before the scorecard and valuation.
- **How conviction is built (S1):**
  - exhaustive **reference checks**
  - meeting and assessing **management**
  - **conversations with competitors**, for example with former CEOs of a competitor (S5)
  - **internal challenges from bearish team members** to stress-test every disruption assumption. S5's version of the question: "Tell me how tech or competition could disrupt this."
- **Management is not critical if the assets are strong** (S5), consistent with §10.
- **The aim** is to find a good or great business within the small set of companies whose future can reasonably be predicted (S1).

### 6. Valuation and DCF
- **DCF is the preferred tool.** The longer cash flows can be reliably projected, the higher the intrinsic value (S1).
- **For a great company the entry price matters less (S5):** "If it's a great company, it doesn't matter what you pay. The intrinsic value grows." Short-term multiples mislead. Hyperion keeps scoring price (scorecard line S4), because this only holds when the moat is proven and the horizon is long; S5 also says "DCF matters most".
- **Long-termism in a great company is "a free lunch"** (S1, S2).
  - Sell-side models typically look only two or three years out, matching the typical investor's horizon.
  - A company that stays good for decades is therefore systematically undervalued. Most of a long-term compounder's value sits in the later years, the terminal value, which short-horizon models underweight (S2).
  - Moody's is the example: about 7% average annual revenue growth over a century (S1).
- **No false precision.** The sources point out that small changes in assumptions swing a valuation widely (S2), and S1's commentary warns against over-precise multiples.
  - Hyperion treats the DCF as a reasoning tool that values durability, not as a precise price target. This matches Buffett's view in [Part 3](#part-3-supporting-lens-warren-buffett-valuation-without-a-written-dcf).
- **Sourced inputs only.** Because small assumption changes swing the value, every DCF driver must be cited ([R39](#h-report-format-bluf)); Hyperion never makes up growth rates.

### 7. Concentration and sizing
- **Concentration:** about 10–15 holdings (S1, S2), with positions of about 10–15% of the fund, and in the past up to 25% (S1).
- **Hohn calls this a double-edged sword.** It is excellent when right and painful when wrong, but there aren't hundreds of great companies (S1).
- **Risk means not knowing what you're doing.** Hohn uses Buffett's definition: deep understanding of the business is what reduces risk, whatever the position size (S1).

### 8. Holding period and sell discipline
- **Long holding:** the average holding period is about **8 years** (S1, S2), compared with under a year for a typical US stock. Hohn likens it to private equity: there is no pressure to sell at bad prices (S1).
- **When to sell:** when **conviction in the business's durability weakens**, which is more than a matter of price or apparent value, or when **industry dynamics change** (S1).
- **Example:** TCI sold its US cable investments (Charter, Time Warner Cable) after about eight years, once the industry became saturated and private-equity-funded overbuilding increased competition (S1).

### 9. AI and disruption
- **Owning Google anyway.** Per S5 he owns Google but calls it risky because AI is unpredictable.
- **AI is eroding moats faster than before.** That raises the bar: Hohn wants **multiple barriers to entry plus an essential need** (S1).
- **Infrastructure fits best,** such as toll roads and airports, because it is predictable, irreplaceable and necessary whatever happens to technology. Businesses with unpredictable dynamics or discretionary demand are avoided (S1).

### 10. Business quality over management
- **Quality trumps everything.** Management matters somewhat, but a great manager can't fix a structurally poor business, and investors often overweight their impressions of management (S1).
- **What makes a good investor (S5):** humility, a focus on company fundamentals rather than market moves, concentration, long-termism, independent thinking, and intuition ("thinking without thinking" about people, business and trust).
- **Time helps only great businesses.** Long-termism works only when the business is exceptional; otherwise time becomes a liability (S1).

### 11. Compounding and returns on capital
- **Durability compounds.** Hohn's focus is durable businesses whose returns keep improving through pricing above inflation and low maintenance investment (S1, the author's summary of Hohn).
- **ROIC well above rivals.** The S1 authors add that the strongest signal is ROIC and incremental ROIC well above competitors, for example double or triple. This is the source author's commentary, consistent with Hohn's moat focus, but not a direct Hohn quote.
- **Equities compound.** In S1, the point that equities are the asset class that compounds (unlike bonds or property) is made by **Terry Smith**, not Hohn. Hyperion adopts it as consistent with Hohn's long-horizon view.

### 12. Engaged owner and activism
- **Act as an owner.** A willing, engaged shareholder in a public company can exert real influence, through constructive dialogue or, when needed, activist campaigns (S1).
- **Activism has limits.** It is pointless in a bad industry or a bad company, and the strength of the argument can win over other shareholders whatever the activist's stake (S1).
- **The best companies are usually public,** because scale and scope matter in many industries (S1).

---

## Part 3: Supporting lens: Warren Buffett (valuation without a written DCF)

Paraphrased from S3 (nVariant, *Why Warren Buffett never calculates a DCF*). ⟷ marks an overlap with Hohn.

- **No written DCF, no false precision.**
  - Munger said he never saw Buffett do a DCF. Buffett's view, as quoted there, is: "If [the value of a company] doesn't just scream out at you, it's too close."
  - DCF outputs swing wildly with small changes in assumptions, and give you endless levers to justify a business you have fallen for.
  - ⟷ Hohn also values long-term cash flows, but Buffett does it implicitly rather than in a spreadsheet. Both avoid false precision.
- **Start with earnings yield.** Earnings per share ÷ price; for example, a $100 stock earning $10 after tax yields 10%.
- **Then estimate growth.** Buffett accepts a lower yield for faster, durable growth, and wants a higher yield for slower growth.
- **Use owner earnings, not reported GAAP earnings.** These are the earnings an owner could actually take out, after adjusting for things like depreciation that understates real reinvestment, or heavy stock-option grants.
- **Three deal-breakers,** any of which makes the arithmetic irrelevant:
  1. **No strong moat,** so growth is at risk from competitors or changing tastes. ⟷ This is Hohn's first test.
  2. **Poor capital allocation by management.** Buffett trusted Tim Cook to buy back stock and pay dividends sensibly, and to avoid speculative big acquisitions. ⟷ Partial overlap: Hohn says management matters, but less than business quality.
  3. **Overstated earnings or misleading financials.** ⟷ This is consistent with Hohn's research and is also a Graham theme.
- **The upside is a re-rating of the P/E.**
  - Buffett began buying Apple in 2016 at about $24 (split-adjusted), against $2.32 of GAAP earnings: about a 10× P/E, or roughly a 9.7% earnings yield. EPS had grown about 18% a year over the prior five years.
  - If EPS grew around 15% a year, he would earn about that even if the P/E stayed low. When the P/E later re-rated to about 21×, his returns were roughly double the EPS growth (as of the article's January 2023 writing).
  - ⟷ This matches Hohn's "free lunch": the market under-prices a durable compounder.
- **The key skill is research,** meaning understanding why a business is worth owning and what its biggest risks are, rather than building complex models. ⟷ Strong overlap with Hohn's conviction-first process.

---

## Part 4: Supporting lens: Benjamin Graham, *The Intelligent Investor*

> **Supporting lens.** Graham is used only where he agrees with Hohn or adds a check Hohn doesn't contradict, such as financial strength, accounting skepticism, Mr. Market discipline and avoiding hot new issues. Where Graham conflicts with Hohn (diversification, buying statistically cheap, selling when price passes value, distrust of long-range forecasts), Hohn wins. See [Investing lens hierarchy](#investing-lens-hierarchy-hohn-first).

Everything below is paraphrased. It summarises the book's ideas in plain language and is not quoted from it.

### 1. Investment vs. speculation
- An investment is a commitment made after thorough analysis that promises reasonable safety of the money put in and an adequate (not spectacular) return. Anything that doesn't meet that test is speculation.
- Speculation isn't forbidden, but be honest about it. Know when you are speculating, never confuse it with investing, and keep it to a small, separate amount you can afford to lose.
- Treating a speculative bet as an investment, or putting serious money into speculation, is the real danger.
- A stock is a part-ownership of a real business, not a ticker that wiggles. Approach investing in the same businesslike way you would run a business.

### 2. Mr. Market
- Picture the market as an obliging but moody business partner. Every day he offers to buy your share or sell you his, at a price that swings with his mood.
- Some days he is euphoric and asks far too much, and other days he is gloomy and will sell for far too little.
- You are never obliged to deal with him. Use his offers when they suit you, and ignore them otherwise.
- His quotes are there to serve you, not to guide you. A falling price is not, by itself, a reason to sell a sound holding. If anything, it can be a chance to buy more.
- Investors who own good businesses should judge how they are doing by the businesses' results, not by daily price moves.

### 3. Margin of safety
- This is the central idea of sound investing. Buy only when the price is well below a conservative estimate of what the asset is worth.
- The gap protects you against errors in analysis, bad luck and unforeseeable events. It doesn't need precise forecasts to work.
- For bonds, the margin is earnings comfortably exceeding interest charges over many years, including bad ones.
- For stocks, it can come from earnings power well above the bond yield, or from a price well below the value of the net assets.
- A margin of safety doesn't guarantee that every investment works. Across a diversified group, though, it makes a good overall result much more likely than a bad one.
- Paying too much for even an excellent company removes the margin of safety. Quality doesn't make up for overpaying.

### 4. Defensive vs. enterprising investor
- Your approach should depend on how much time, effort and expertise you will commit, not on how much risk you would like to take.
- **Defensive (passive) investors** aim for safety and freedom from bother. They want a solid, reasonable result with little effort and few decisions.
- **Enterprising (active) investors** commit real time and skill to find investments that are sounder or more attractive than average. They can hope for better results only if their work is genuinely better than average.
- There is no sound middle ground of half-hearted effort. Pick one role and stick to its discipline.

### 5. Asset allocation: stocks and bonds
- Keep at least 25% and at most 75% of the portfolio in high-grade bonds, with the rest in stocks. So stocks are also always between 25% and 75%.
- A 50/50 split is the simple default for a defensive investor.
- Move toward more stocks only when prices look clearly cheap, and toward more bonds when the market looks clearly overpriced. Never go beyond the 25–75% limits.
- Rebalance back to the target mix when market moves push it off by a meaningful amount, for example around five percentage points. This makes you trim what has risen and add to what has fallen, which goes against the crowd.

### 6. The defensive investor's stock-selection criteria
These are Graham's screens for a defensive investor picking individual stocks. The dollar thresholds were set in the early 1970s and need adjusting for inflation.
1. **Adequate size.** Only sizeable, established companies. In Graham's day that meant at least about $100M in annual sales for an industrial company, or about $50M in total assets for a utility. Small firms are more vulnerable.
2. **Strong financial condition.** For industrial companies, current assets of at least twice current liabilities, and long-term debt no larger than net current assets (working capital). For utilities, debt no more than about twice stock equity.
3. **Earnings stability.** Positive earnings for the common stock in each of the past ten years.
4. **Dividend record.** Dividends paid without interruption for at least the past twenty years.
5. **Earnings growth.** Per-share earnings up by at least about one-third over the past ten years, comparing three-year averages at the start and end of the period.
6. **Moderate price-to-earnings.** Price no more than about 15 times average earnings over the past three years.
7. **Moderate price-to-assets.** Price no more than about 1.5 times book value. A lower P/E can justify a somewhat higher price-to-book, as long as P/E multiplied by P/B is no more than about 22.5. The square root of 22.5 × EPS × book value per share is often called the "Graham number", the most a defensive investor should pay under these rules.

For an enterprising investor, Graham allows a looser screen in exchange for more work. It asks for somewhat lower financial-strength requirements, some current dividend, recent earnings above those of a few years earlier, and a price close to net tangible assets. His most bargain-focused idea is buying a diversified group of companies selling below their net current assets (working capital minus all liabilities).

### 7. Diversification
- Hold an adequate but not excessive number of stocks. For a defensive investor that means roughly 10 to 30 large, prominent, conservatively financed companies.
- Diversification is how the margin-of-safety approach plays out. Any single holding can disappoint, but a group of soundly bought holdings should do well overall.
- A single bad stock should never be able to seriously damage the whole portfolio.
- Owning a low-cost, broadly diversified fund is a perfectly respectable way to get the same protection.

### 8. Dollar-cost averaging
- Invest the same amount at regular intervals (monthly or quarterly), whatever the market level.
- You automatically buy more shares when prices are low and fewer when they are high. This removes the temptation and the impossibility of trying to time the market.
- It fits the defensive investor especially well, because it replaces prediction with a fixed routine.

### 9. Inflation
- Bonds alone leave you exposed to inflation eating away their real value. That is one reason a defensive investor holds some stocks.
- Stocks tend to protect against inflation better than bonds over long periods, but the protection is partial and unreliable. In the short run and over some long stretches, stocks have not kept up.
- Don't let fear of inflation become an excuse to pile into stocks at any price. Keep the balance between stocks and bonds, and stay within the 25–75% limits.

### 10. Temperament: your own worst enemy
- The investor's biggest risk is usually their own behaviour. That includes excitement in rising markets, despair in falling ones, impatience, overconfidence and the urge to do something.
- Success depends less on intelligence or inside knowledge than on discipline, patience and emotional control.
- Market history shows big swings in both directions. Expect them, and decide in advance how you will respond, so that you don't react in the moment.
- Judge yourself by your process and your long-term results, not by whether you beat the market in any given month or year.

### 11. Avoid IPOs, new issues and "hot" stocks
- New issues are usually sold when market conditions favour the sellers. They tend to arrive in bunches near market peaks and are often priced on optimism rather than proven results.
- Treat new common-stock offerings with strong scepticism, and generally avoid them unless they pass the same tests you would apply to any established stock.
- Be equally wary of fashionable stories, popular glamour stocks, and companies whose prices have run far ahead of what their earnings can support.
- Don't buy low-quality bonds or preferred stocks just for the yield. Their extra income rarely makes up for the risk of loss.

### 12. Price vs. value
- Price is what the market offers today. Value is what the business is actually worth, based on its assets, earnings power, dividends and soundness.
- In the short run they can drift far apart. Over the long run, price tends to follow the business's real results.
- The investor's job is to take advantage of that gap, not to forecast the gap's next move.
- A good company is not automatically a good investment. Whether it is depends on the price you pay.
- Be wary of accounting tricks and one-off items. Look at earnings averaged over several years rather than one quarter's headline number.

### 13. Management and shareholder rights
- Shareholders are the owners and should act like it.
- Judge management by results: earnings, returns on capital, the condition of the business and how it treats shareholders.
- Pay attention to dividend policy and how retained earnings are used. Profits kept in the business should earn a good return for owners, or come back to them.
- Watch for excessive pay, empire-building acquisitions, and decisions that serve insiders rather than owners.
- When management is plainly underperforming, it is legitimate and healthy for shareholders to demand change, for example through votes or by supporting outside shareholders who push for improvement.

### 14. Don't follow the crowd
- The market's mood swings between excessive optimism and excessive pessimism. The crowd is usually most confident at the top and most afraid at the bottom.
- Form your own judgment from facts and reasoning. You are not right because many people agree with you or wrong because they disagree. You are right when your facts and reasoning are right.
- Have the courage of your convictions once you've done the work, and be willing to act differently from the majority.
- Don't take hot tips or market predictions, including professional ones, as a basis for investing. Forecasting the market's short-term direction is not a reliable skill.

### 15. Investment funds and advisers (supporting principles)
- For most people, a sensible, low-cost, diversified investment fund is a good way to be a defensive investor.
- Be sceptical of funds and managers chasing recent performance. Last year's top performers often disappoint.
- Advisers should be used mainly to protect you from mistakes, not to promise above-average returns. Expect honesty and competence, not miracles.

---

## Part 5: Supporting lens: Philip Fisher, *Common Stocks and Uncommon Profits*

Everything below is paraphrased. It summarises the book's ideas in plain language and is not quoted from it. Where the book's exact wording or list order is uncertain, the idea is described in general terms.

> **Supporting lens.** Fisher overlaps heavily with Hohn: moats and margins, scuttlebutt-style research, concentration, long holding and rare selling. His checks are used to deepen Hohn's research process. Where Fisher's growth enthusiasm conflicts with Hohn's rule that growth without barriers to entry doesn't count, Hohn wins. See [Investing lens hierarchy](#investing-lens-hierarchy-hohn-first).

### 1. The 15 points to look for in a common stock

Fisher's checklist for finding an outstanding company is mostly qualitative. A great company doesn't have to score perfectly on every point, but failing badly on several, or on integrity, is a strong warning.

1. **Sales growth potential.** The company has products or services with enough market potential for a sizeable rise in sales over at least several years.
2. **A drive to keep developing products.** Management is determined to keep developing new products or processes that will lift total sales further once current growth lines mature.
3. **Effective research and development for its size.** The R&D effort produces commercially useful results relative to how much is spent and how big the company is, not just a large budget.
4. **An above-average sales organisation.** The company is good at selling, distributing and serving customers, not just at making things.
5. **Worthwhile profit margins.** The business earns margins that make its growth actually pay off for owners.
6. **Maintaining or improving margins.** The company is actively working to protect and widen margins, through efficiency, better processes and pricing power, rather than relying on price increases that competitors can match.
7. **Good labour and personnel relations.** Employees are treated well and turnover is low. Good relations show up in productivity and fewer disruptions.
8. **Good executive relations.** The climate among senior people is healthy. Promotions are on merit, pay is fair, and politics and infighting are limited.
9. **Depth of management.** There is real bench strength, with authority delegated and a pipeline of capable people, so the company doesn't depend on one or two individuals.
10. **Cost analysis and accounting controls.** Management knows precisely what each part of the business costs and earns, and uses that to make decisions.
11. **Industry-specific signs of strength.** Look at the factors that matter in this particular industry and show how the company compares with competitors, such as patents, special know-how, customer relationships or scale. These are broadly what is now called a moat.
12. **A long-range outlook on profits.** Management is willing to give up some short-term profit to build long-term strength, for example in customer relationships and product investment.
13. **No growth that relies on diluting existing owners.** Foreseeable growth can be funded without equity financing large enough to substantially dilute current shareholders' benefit.
14. **Candour when things go wrong.** Management talks openly with investors when things are going well, and stays just as open about problems and disappointments rather than going quiet.
15. **Management of unquestionable integrity.** Leaders act as trustees for shareholders and don't enrich themselves at owners' expense. Fisher treats a lack of integrity as disqualifying however good the other points look.

### 2. The "scuttlebutt" method
- Much of what you need for the 15 points isn't in the financial statements. Fisher's answer is "scuttlebutt": informal, persistent research into what the business community says about a company.
- Talk to customers, suppliers, competitors, former employees, industry experts and researchers. Each sees a different side, and together they give a surprisingly accurate picture of a company's real strengths and weaknesses.
- Competitors are often especially revealing about each other.
- Only after scuttlebutt has built a strong case is it worth approaching management. Then use the meeting to fill specific gaps, not as a substitute for the groundwork.
- Expect to investigate many companies to find a few worth owning.

### 3. What not to do: Fisher's "don'ts"

Fisher grouped his warnings as a set of five "don'ts" and a further set of "don'ts". In paraphrase:

- **Don't buy promotional companies.** Avoid young companies that haven't yet proven a profitable business. The story usually runs ahead of the results.
- **Don't sell good stocks just because they look high, and don't quibble over small price differences.**
  - A high price-to-earnings ratio doesn't by itself mean future growth is already in the price. For a truly outstanding company, it often isn't.
  - Missing a great company over a few cents per share when buying, or a small gain when selling, is a costly false economy.
- **Don't judge a company by surface impressions.** A polished annual report, a good-sounding story or the market a stock trades on are not substitutes for knowing the business.
- **Don't overstress dividends.** A company that reinvests profits at high returns can create more value for owners than one that pays them out. Dividends matter far less than finding the right company.
- **Don't overdiversify.** Spreading money across too many companies you know little about is worse than owning a smaller number you understand well. Some diversification is sensible, but quality beats quantity.
- **Don't follow the crowd.** Market fashions and the prevailing mood about whole groups of stocks change, and popular views are often already reflected in prices. Look for value where the crowd isn't looking.
- **Don't be afraid to buy on a war scare.** Market drops driven by fear of war or similar crises have historically been buying opportunities for good companies, partly because such events tend to bring inflation that erodes cash.
- **"Don't forget your Gilbert and Sullivan."** Past price ranges and old per-share figures, such as last year's high, how far a stock has risen, or historical earnings per share, mean little on their own. What matters is the business's future.
- **Consider time as well as price.** When buying a true growth company, it can be wiser to buy over a period of time, or to set a date, than to wait indefinitely for a specific low price that may never come.

### 4. When to buy
- The best times to buy are often when an outstanding, well-run company runs into a **temporary problem** that the market overreacts to. An example is the costly start-up of a new plant or product, or a short-term setback that doesn't change the long-term picture.
- Another good time is **before new earnings power shows up in reported results**, when a new product, process or improvement is clearly on its way but hasn't yet reached the numbers.
- Don't let fears about the general market or the economy stop you from buying an outstanding company at the right moment. Trying to forecast the overall market is much less reliable than understanding one excellent business.

### 5. When to sell, which is rarely
Fisher's view is that if the original buying decision was made properly, the time to sell is close to never. He accepts three reasons:
1. **The original judgement was wrong.** The company turns out not to be what you thought. Admit it and get out, rather than waiting for the price to recover.
2. **The company no longer meets the 15 points.** This can happen through a decline in management, or because its growth has run out and it can no longer outgrow its industry.
3. **A clearly better opportunity appears.** Switching should be rare and only for a decisively better company, because the bar for selling an outstanding company is very high.

Never sell just because of a forecast that the market will fall, and never sell an outstanding company only because its price has risen a lot.

### 6. Concentration and the long term
- Own a relatively **small number of outstanding companies** you understand deeply, and hold them for many years so that their growth compounds.
- The biggest rewards come from staying with truly exceptional companies for the long run, not from frequent trading.
- Patience is essential. It can take years for a great company's value to be fully recognised.

---

## Proposed Hohn-first scorecard (idea for later)

> **Status: a proposal, not a current app rule.** Nothing below is built into Hyperion. It would need data Hyperion doesn't have (industry classification, moat assessment, pricing history, ROIC, cash flows, balance sheets) and Richard's approval before it became a rule in Part 1. It replaces the retired 85% Graham / 15% Fisher scorecard.

**Step 1: hard gates.** Failing any gate means **reject**, whatever the score.

| Gate | Fails when | Lens |
|---|---|---|
| HG1: Excluded industry | The company is in an industry Hohn excludes ([Part 2 §4](#4-excluded-industries-a-curated-universe)) | Hohn |
| HG2: No durable multi-layer moat | Fewer than two credible moat types, or a moat that substitution or AI can clearly erode | Hohn |
| HG3: Discretionary product | Demand is discretionary rather than essential | Hohn |
| HG4: No pricing power | No evidence of raising prices above inflation without losing customers | Hohn (and Buffett) |
| HG5: Integrity failure | Questionable integrity, misleading accounts, or no candour in bad times | Fisher #15 and Buffett's deal-breakers |

**Step 2: score out of 100.** Only companies that pass every gate are scored.

| # | Item | Points | What earns full marks |
|---|---|---|---|
| S1 | **Moat durability and layers** | 30 | Several reinforcing moat types (physical assets, IP, installed base, network, switching costs, scale, brand), durable against AI and substitution, with "apparent" rather than real competition. **Scored only after a Competition & moat analysis against named rivals (R37–R38);** scale alone doesn't earn full marks (source S5) |
| S2 | **Pricing power** | 20 | A long record of real (above-inflation) price increases, margins that hold or expand, and an essential product |
| S3 | **ROIC and compounding** | 15 | ROIC and incremental ROIC well above rivals, with a reinvestment runway or growth that needs little capital |
| S4 | **Long-horizon DCF value vs. price** | 15 | The price is fair or better against a long-horizon DCF built only from sourced inputs ([R39](#h-report-format-bluf): consensus/guidance for years 1–3, volume × price for years 4–5, Fed/CBO terminal growth, computed WACC, inputs table), sense-checked with Buffett's earnings yield plus durable growth and a reverse DCF. Value should be obvious, not a close call |
| S5 | **Industry structure and regulation** | 5 | Rational, weak competitors, shown with named rivals and market shares (R37); regulation that is limited or confined to part of the value (the Aena pattern) |
| S6 | **Supporting Graham checks** | 8 | Financial strength (current ratio, modest debt) 4; earnings stability 2; no obvious speculative or "hot issue" profile 2 |
| S7 | **Supporting Fisher/Buffett checks** | 7 | Management candour and capital allocation 3; product and R&D pipeline 2; growth without heavy dilution 2 |
| | **Total** | **100** | |

**Reading a score:**
- **Reject:** any hard gate fails.
- **Investable:** 70 or more.
- **High conviction:** 85 or more, with S1 at least 24 and S2 at least 15.

**Sizing idea (Hohn):** a portfolio of about 10–15 high-conviction names, with the best at about 10–15% each.

**Selling idea (Hohn):** re-run the hard gates. A company that newly fails HG2, HG3 or HG4, or whose industry structure changes, is a sell candidate. A high price on its own is not.

---

## Ideas for later: applying the lens to Hyperion

*These are ideas only. They are **not** current rules, and none of them is built. Each needs Richard's go-ahead before it changes Part 1. They follow the [lens hierarchy](#investing-lens-hierarchy-hohn-first): Hohn decides, and the others support.*

**Hohn-first ideas**
- **Moat-type tags.** Tag each holding of the three tracked funds (TCI, Pershing Square, Berkshire) with its moat type(s): physical asset, IP, installed base, scale, network, brand, switching costs. Show how many layers each has.
- **Excluded-industry flag.** Flag holdings in Hohn's excluded industries. Berkshire's seeded positions in banks (BAC), insurance (CB) and commodity producers (CVX) are the obvious first cases, while TCI's own holdings should mostly pass.
- **Essential vs. discretionary tag** on each holding.
- **Hohn-first scorecard.** Implement the [proposed scorecard](#proposed-hohn-first-scorecard-idea-for-later) for each holding: hard gates first, then the 100-point score. This needs fundamentals and pricing-history data.
- **Holding-period tracker.** Count how many consecutive quarters each fund has held each position, and compare with Hohn's average of about 8 years.
- **Concentration lens.** Show each fund's number of holdings and top-position weights against Hohn's pattern (10–15 names, positions of 10–15%).
- **Sell-discipline labels.** When a tracked fund exits, record whether the reason looks like a broken thesis or industry structure (Hohn's reason) or something else (price, rebalancing). Never present an exit as a market-timing signal.
- **Pricing-power evidence.** For each holding, note recent price increases against inflation, along with gross and operating margin trends.

**Supporting-lens ideas** (only where consistent with Hohn)
- **Buffett cross-check.** Show the earnings yield on owner earnings and a simple yield-plus-growth estimate next to any DCF, as a sanity check against false precision.
- **Graham safety check.** Show the current ratio and debt against net current assets as a supporting balance-sheet check. It is not a cheapness gate.
- **Fisher scuttlebutt notes.** Add a short, human-entered research note per high-conviction holding covering references, competitor views, management candour and integrity.
- **"Temporary problem" flag (Fisher, when to buy).** Highlight holdings that a fund added to during a company-specific, apparently temporary setback, provided the moat is intact.

---

## Sources

**Primary lens: Chris Hohn**
- **S1:** The Compounding Tortoise, *15 Powerful Lessons from Chris Hohn on Superior Investments* (11 June 2026): https://thecompoundingtortoise.substack.com/p/15-powerful-lessons-from-chris-hohn-056. Sections 1–7 cover Hohn; later sections cover Terry Smith and the authors' own commentary.
- **S2:** Mark LaMonica, Morningstar Australia, *Unconventional wisdom: The simple way to beat the market* (6 February 2026): https://www.morningstar.com.au/personal-finance/unconventional-wisdom-simple-way-beat-market
- **S5:** Sherry Yang, Medium, *Lessons from Sir Chris Hohn: Moats and Long-Term Thinking* (30 June 2025): https://medium.com/@yangzqsherry/lessons-from-sir-chris-hohn-moats-and-long-term-thinking-2e24ac70ed79. A blogger's takeaways from a video interview with Hohn (https://www.youtube.com/watch?v=M01NZc2QlDk), "shared mostly in his own words". It is secondhand: quotes are as rendered by the author and were not checked against the video. Added Nov 2026 at Richard's request; used for the three-part moat test, the capital-intensity test and the "rational, weak, apparent" competition wording.

**Supporting lens: Warren Buffett**
- **S3:** nVariant Capital Fund, *Why Warren Buffett never calculates a DCF* (15 January 2023): https://nvariant.substack.com/p/why-warren-buffett-never-calculates

**Report format**
- **S4:** Jan-Erik Asplund (refreshed by Nathan Wahl), Animalz, *BLUF: The Military Standard That Can Make Your Writing More Powerful* (published 9 Sep 2019, updated 3 Feb 2026): https://www.animalz.co/blog/bottom-line-up-front

**Supporting lenses: Graham and Fisher**
- Benjamin Graham, *The Intelligent Investor* (revised edition), paraphrased in [Part 4](#part-4-supporting-lens-benjamin-graham-the-intelligent-investor).
- Philip A. Fisher, *Common Stocks and Uncommon Profits*, paraphrased in [Part 5](#part-5-supporting-lens-philip-fisher-common-stocks-and-uncommon-profits).
- Buffett's "about 85% Graham / 15% Fisher" self-description, paraphrased, is mentioned only as history.

**Hyperion data**
- Berkshire's seeded 13F holdings in `server/seed/funds.ts`, which include BAC, CB and CVX.
