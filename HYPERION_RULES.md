# Hyperion Rules

This is the definitive spec for how Project Hyperion must behave.
- **Part 1** is the product rules. Each one is numbered and testable, and each was checked against the code on `main`.
- **The investing principles** that follow are background and inspiration, not product requirements. They start with how the two sources are weighted (85% Graham / 15% Fisher), then cover Benjamin Graham's *The Intelligent Investor* (Part 2) and Philip Fisher's *Common Stocks and Uncommon Profits* (Part 3).

If code and this document disagree, treat it as a bug in one of them. Fix it deliberately and update the other in the same PR.

## Contents

- [Part 1: Hyperion product rules](#part-1-hyperion-product-rules)
  - [A. Scope](#a-scope) · [B. Layout and shell](#b-layout-and-shell) · [C. Funds](#c-funds) · [D. Fund detail page](#d-fund-detail-page) · [E. Movers](#e-movers) · [F. Deployment](#f-deployment) · [G. Known data caveats](#g-known-data-caveats)
- [Weighting: 85% Graham / 15% Fisher](#weighting-85-graham--15-fisher)
  - [What the weighting means for Hyperion](#what-the-weighting-means-for-hyperion) · [Where Graham and Fisher conflict](#where-graham-and-fisher-conflict-and-how-8515-resolves-it) · [Proposed 100-point scorecard (idea for later)](#proposed-100-point-scorecard-idea-for-later)
- [Part 2: Guiding principles from *The Intelligent Investor* (Benjamin Graham)](#part-2-guiding-principles-from-the-intelligent-investor-benjamin-graham)
- [Part 3: Guiding principles from *Common Stocks and Uncommon Profits* (Philip Fisher)](#part-3-guiding-principles-from-common-stocks-and-uncommon-profits-philip-fisher)
- [Ideas for later: how Graham and Fisher could apply to Hyperion](#ideas-for-later-how-graham-and-fisher-could-apply-to-hyperion)

---

## Part 1: Hyperion product rules

### A. Scope

**R1. Hyperion is only the 13F Tracker.** The client has exactly one page, `client/src/pages/Funds13F.tsx`. Every route goes to it, including `#/`, `#/13f` and any unknown hash such as `#/macro` (see `client/src/App.tsx`). There is no 404 page.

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
2. a two-column row: the Fund library on the left and the selected fund's detail on the right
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

Today's values are TCI 4, Pershing Square 5 and Berkshire 24.

**R13. "Conviction moves" is a separate panel and must not be confused with movers.** It lists positions whose share change is 15% or more (QoQ Δ ≥ 15%).

### F. Deployment

**R14. The public site runs as a fully static build.** It is served at **https://www.richardlui.dev/games/stocks/** and linked from the **"Stocks to beat S&P"** card on the Shits and Gigs page (https://www.richardlui.dev/shits-and-gigs). The built files live in `games/stocks/` of `rlui-mh/richard-lui-personal-site`, which deploys on Vercel when changes merge to `main`.

**R15. How the static build works** (`npm run build:static` → `dist/static/`):
- **Base path:** Vite builds with `base` set to `HYPERION_BASE`, which defaults to `/games/stocks/`.
- **Data:** the build sets `VITE_STATIC_API = "true"`, so `client/src/lib/queryClient.ts` reads `${BASE_URL}api/<path>.json` instead of calling a server. A non-JSON response, such as the site's catch-all rewrite to its own index page, is treated as a 404.
- **Exported data:** `api/funds.json`, `api/funds/<id>.json` for the three funds only, and `api/13f/overview.json`. They are produced from the same seeds, ordering and mover logic as the server.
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

### G. Known data caveats

**C1. Berkshire's prior quarter is incomplete.** Its latest filing (2026-Q2) lists 29 positions, but the prior one (2026-Q1) lists only 11. Positions such as GOOGL, GOOG, DAL, SIRI and KR therefore count as "New" (18 new in total), which inflates Berkshire's mover count to 24. Fixing it means seeding the full Q1 holdings, not changing the mover rules.

**C2. Pershing Square is one quarter behind.** Its latest filing is 2026-Q1, while TCI and Berkshire are on 2026-Q2. Its prior filing is labelled 2025-Q4 but dated 2025-11-14, before that quarter even ended, so the date looks wrong.

**C3. Pershing's ~95% GOOGL and GOOG cuts are real in the seed data,** so they show as Decreased ≥10%. They are not a calculation bug.

**C4. Share-count units are mixed across older seeds.** Some positions use raw share counts and some use millions. Movers only compare a position with the same position in the adjacent quarter, so check units whenever you add a new filing.

**C5. Filing dates can show a day early.** `fmtDate` parses date-only strings as UTC midnight, so in US time zones a filing dated 2026-08-14 displays as "Aug 13, 2026".

**C6. Some panels are placeholders.** Values are in $M (`value`), while `totalValue` is in dollars. Sector labels come from a hard-coded `SECTOR_HINTS` map, and unknown tickers show as "Other". "Cross-fund Overlap Analysis" and "13F Automation Flow" are descriptive placeholders, not live features.

---

## Weighting: 85% Graham / 15% Fisher

Warren Buffett has described his own approach as roughly 85% Benjamin Graham and 15% Philip Fisher. That is a paraphrase of a remark he made, not an exact quote. Hyperion's investing lens adopts the same split: Graham is the foundation, and Fisher is the refinement.

### What the weighting means for Hyperion

1. **Graham is the primary gate.** His quantitative, margin-of-safety rules decide whether a stock passes at all: price relative to earnings and assets, financial strength, the earnings and dividend record, and a real discount to a conservative estimate of value (Part 2, §3 and §6).
2. **Fisher is a secondary overlay.** His qualitative checks on growth runway, management quality and depth, competitive position and integrity (Part 3) act as a tie-breaker between candidates that pass Graham, and as a conviction modifier for how strongly to hold or add to them. In any scoring they carry about **15%** of the weight.
3. **Fisher can't override a Graham fail on price or safety.** If a stock fails the margin-of-safety test or the financial-strength test, an excellent Fisher profile goes on a watch list, not a buy list. It can be reconsidered only if the price falls or the balance sheet improves enough to pass Graham.
4. **Fisher can lower conviction in a Graham pass.** A statistically cheap company with serious Fisher red flags, such as questionable integrity, no candour about problems, or growth that depends on heavy dilution, should be treated as a weaker candidate or a value trap. Integrity is the one Fisher point that can **veto** a pass. It can never **rescue** a fail.

### Where Graham and Fisher conflict, and how 85/15 resolves it

| Topic | Graham | Fisher | Resolution under 85/15 |
|---|---|---|---|
| **Diversification vs. concentration** | Hold roughly 10–30 sound companies; no single stock should be able to hurt you badly. | Concentrate in a small number of outstanding companies you know deeply; over-diversifying dilutes results. | Diversify by default, as Graham says. Within that, Fisher's conviction can justify **larger weights** in the highest-scoring names, but never so concentrated that one holding can do serious damage. |
| **Buy cheap vs. pay up for quality** | Buy only with a margin of safety: moderate P/E, moderate price-to-assets, price well below value. | A truly outstanding growth company is often worth a price that looks high on current numbers. | The price gate stays Graham's. Fisher quality can tip the choice between names that **already pass** the price tests, or justify sitting near the top of Graham's acceptable range, but not paying beyond it. |
| **When to sell** | Sell, or rebalance, when price clearly exceeds value or when the stock/bond mix drifts. Mr. Market's high prices are an opportunity to trim. | Rarely. Sell only if the original judgement was wrong, the company no longer meets the 15 points, or a clearly better opportunity appears. Never sell on a market forecast. | Default to **holding** while a company still passes both lenses (Fisher). Trim or sell when the price goes clearly beyond a conservative value (Graham), when the business fails Graham's safety tests, or when Fisher's sell reasons apply. Market forecasts are never a reason, under either lens. |
| **Dividends** | A long, unbroken dividend record is a defensive requirement. | Don't overstress dividends; reinvesting at high returns can be worth more. | Keep Graham's dividend-record criterion in the gate, but give it modest weight (see the scorecard). Fisher's view is reflected by not penalising sensible retention beyond that. |
| **Research style** | Mostly published numbers: statements, ratios and history. | "Scuttlebutt": qualitative field research with customers, suppliers, competitors and ex-employees. | Numbers come first and decide. Scuttlebutt-style evidence is gathered only for names that pass the numbers, and it feeds the 15% overlay. |

### Proposed 100-point scorecard (idea for later)

> **Status: a proposal, not a current app rule.** Nothing below is built into Hyperion. It would need fundamentals data (sales, earnings history, dividends, balance sheet, book value, price), which Hyperion doesn't have today. It would also need Richard's approval before it became a rule in Part 1.

**Graham: 85 points (the gate)**

| # | Criterion (Part 2 §3, §6) | Points | Full marks when (thresholds as Graham stated them; size needs adjusting for inflation) |
|---|---|---|---|
| G1 | Adequate size | 8 | A large, established company (inflation-adjusted equivalent of Graham's sales and asset floors) |
| G2 | Strong financial condition | 15 | Current ratio ≥ 2 and long-term debt ≤ net current assets (for utilities, debt ≤ about 2× equity) |
| G3 | Earnings stability | 10 | Positive earnings in each of the last 10 years |
| G4 | Dividend record | 6 | Uninterrupted dividends for 20+ years |
| G5 | Earnings growth | 9 | 10-year per-share earnings growth ≥ one-third (3-year averages) |
| G6 | Moderate P/E | 10 | Price ≤ 15× average earnings of the past 3 years |
| G7 | Moderate price-to-assets | 9 | P/B ≤ 1.5, or P/E × P/B ≤ 22.5 (price ≤ the Graham number) |
| G8 | Margin of safety | 18 | Price at a substantial discount, e.g. 25–33% or more, to a conservative value estimate |
| | **Graham subtotal** | **85** | |

Partial credit would scale linearly between "fails" and "full marks".

**Hard gates:** a stock that fails G2 (financial condition) or G8 (margin of safety), or that exceeds both G6 and G7 limits, is a **fail** whatever its total score, Fisher points included.

**Fisher: 15 points (the overlay; condensed from the 15 points in Part 3 §1)**

| # | Condensed Fisher check | Fisher points covered | Points |
|---|---|---|---|
| F1 | Growth runway: products and markets that can grow sales for years, plus effective R&D | 1, 2, 3 | 4 |
| F2 | Profitability engine: worthwhile and defensible margins, and a strong sales organisation | 4, 5, 6 | 3 |
| F3 | People and management depth: labour relations, executive relations and bench strength | 7, 8, 9 | 2 |
| F4 | Competitive position and controls: cost controls, an industry-specific edge (moat), and a long-range outlook | 10, 11, 12 | 3 |
| F5 | Owner-friendliness: no growth that depends on heavy dilution, candour in bad times, unquestioned integrity | 13, 14, 15 | 3 |
| | **Fisher subtotal** | | **15** |

**Integrity veto:** a clear failure on point 15 (integrity) moves the stock to "avoid" even if it passes Graham.

**Reading a score:**
- **Fail:** any hard gate fails, or the integrity veto applies.
- **Pass:** total of 70 or more with all gates passed.
- **High conviction:** total of 85 or more, with a Fisher subtotal of 11 or more.

Fisher points rank and size names that pass. They never turn a fail into a pass.

---

## Part 2: Guiding principles from *The Intelligent Investor* (Benjamin Graham)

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

## Part 3: Guiding principles from *Common Stocks and Uncommon Profits* (Philip Fisher)

Everything below is paraphrased. It summarises the book's ideas in plain language and is not quoted from it. Where the book's exact wording or list order is uncertain, the idea is described in general terms.

Under the 85/15 weighting, these principles are a **secondary overlay** on Graham's gate (see [Weighting](#weighting-85-graham--15-fisher)).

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

## Ideas for later: how Graham and Fisher could apply to Hyperion

*These are ideas only. They are **not** current rules, and none of them is built. Each needs Richard's go-ahead before it changes Part 1. Any scoring should follow the [85% Graham / 15% Fisher weighting](#weighting-85-graham--15-fisher): Graham decides pass or fail, and Fisher ranks and sizes.*

- **Treat 13F moves as a lead, not a verdict.** A famous fund buying a stock is a reason to analyse it, not a reason to buy it.
- **Margin-of-safety view.** For each holding a fund adds or increases, show simple value measures such as P/E on average earnings, price-to-book, P/E × P/B against 22.5, and the Graham number, compared with the current price.
- **Defensive screen badge.** Mark positions that pass Graham's seven defensive criteria (size, financial condition, ten-year earnings stability, twenty-year dividend record, earnings growth, P/E ≤ 15, P/E × P/B ≤ 22.5).
- **Mr. Market context.** Next to a big decrease or exit, show how far the stock's price had moved in the quarter. That helps tell a manager acting on business value apart from one reacting to price.
- **Avoid-the-hot-IPO flag.** Highlight new positions in recent IPOs or very expensive "story" stocks as speculative by Graham's standards.
- **Diversification check.** Show each fund's concentration (top-5 weight, number of holdings) next to Graham's suggested range for a defensive investor. Concentrated funds such as Pershing Square deliberately sit outside it.
- **Long-horizon view.** Show several quarters of a holding's history, not just the latest change, so that one quarter's noise isn't over-read.
- **85/15 scorecard.** Implement the [proposed 100-point scorecard](#proposed-100-point-scorecard-idea-for-later) for holdings in the tracked funds: 85 points from Graham's seven defensive criteria plus margin of safety, and 15 from condensed Fisher checks. Graham hard gates and Fisher's integrity veto would apply. This needs a fundamentals data source.
- **Fisher notes per holding.** Add a short, human-entered "scuttlebutt" note for each high-conviction holding, covering growth runway, margins, management depth and candour, that feeds the Fisher 15 points.
- **"Temporary problem" flag (Fisher, when to buy).** Highlight holdings where a tracked fund **added** while the stock was down on a company-specific, apparently temporary setback.
- **Sell-discipline view.** When a tracked fund exits a position, show whether the reason looks like a Fisher reason (thesis broken, company deteriorated, better opportunity) or a Graham reason (price well above value). Never show it as a market-timing signal.
- **Concentration lens.** Compare each fund's concentration with both ideals: Graham's 10–30 holdings and Fisher's few outstanding companies. Under 85/15, Hyperion would treat moderate diversification as the default.
