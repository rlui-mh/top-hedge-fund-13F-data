<h1 align="center">Top Hedge Fund 13F Data</h1>

<p align="center">Track the quarterly 13F holdings of TCI, Pershing Square and Berkshire Hathaway, with a deterministic SEC EDGAR watcher and Hohn-first research reports. No API key required.</p>

<p align="center">
  <a href="https://github.com/rlui-mh/top-hedge-fund-13F-data/actions/workflows/ci.yml"><img src="https://github.com/rlui-mh/top-hedge-fund-13F-data/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status" /></a>
  <img src="https://img.shields.io/badge/python-3%20stdlib-blue" alt="Python 3 standard library" />
  <img src="https://img.shields.io/badge/TypeScript-React-3178c6" alt="TypeScript and React" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/API%20key-not%20required-brightgreen" alt="No API key required" />
</p>

<p align="center">
  <a href="#quick-start"><strong>Quick Start</strong></a> ·
  <a href="#13f-watcher">13F Watcher</a> ·
  <a href="#exit-codes">Exit Codes</a> ·
  <a href="#cli-reference">CLI Reference</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="https://www.richardlui.dev/games/stocks/">Live Site</a>
</p>

<p align="center">
  <img src="./docs/pipeline-flowchart.png" alt="From SEC 13F Filings to the Hedge Fund Tracker — Watch, Refresh, Compute, Output" width="100%" />
</p>

Project Hyperion follows the 13F filings of three concentrated investors: **TCI Fund Management**
(Christopher Hohn), **Pershing Square Capital Management** (Bill Ackman) and **Berkshire Hathaway**
(Warren Buffett). A small Python script checks SEC EDGAR for new filings, the holdings live in the repo as
seed data, and a static TypeScript/React site shows each fund's positions, quarter-over-quarter movers and
research reports. The site is published at
[richardlui.dev/games/stocks](https://www.richardlui.dev/games/stocks/).

The rules for the product, the reports and the data live in [HYPERION_RULES.md](HYPERION_RULES.md).

## What you get

- **Deterministic filing watch.** `script/check_13f.py` decides from SEC EDGAR submissions whether any tracked fund filed a new 13F, and answers with an exit code. No LLM judgment (rule R40).
- **Three funds, by CIK.** TCI `0001647251`, Pershing Square `0001336528`, Berkshire Hathaway `0001067983`.
- **Movers.** New and exited positions, plus size changes of 10% or more quarter over quarter (`shared/movers.ts`).
- **Research reports.** Hohn-first Hyperion Analysis memos in `reports/<TICKER>.md`, with a sourced DCF in `script/dcf/hyperion_dcf.py`.
- **Static site.** `npm run build:static` exports the whole tracker, with no server and no database, for hosting at a sub-path.
- **No keys.** Public SEC EDGAR data only; the watcher uses the Python 3 standard library.

## Quick Start

```bash
git clone https://github.com/rlui-mh/top-hedge-fund-13F-data.git
cd top-hedge-fund-13F-data

# 1. Watcher: check EDGAR for new 13F filings (Python 3, standard library only)
python3 script/check_13f.py

# 2. Local dev: Express API + Vite client on http://localhost:5000
npm ci
npm run dev

# 3. Static build: dist/static/, ready to publish (rule R15)
npm run build:static
```

`npm run check` type-checks the project. If the native `better-sqlite3` build fails on a machine
without build tools, use `npm ci --ignore-scripts`; the static build does not need SQLite (rule R18).

## 13F watcher

`script/check_13f.py` checks for new 13F filings by the three tracked funds (rule R40).

```bash
python3 script/check_13f.py                      # check EDGAR, print JSON
python3 script/check_13f.py --today 2026-11-15   # pretend today is that date
python3 script/check_13f.py --commit-state       # after the refresh is merged
python3 -m unittest discover -s script/tests -v  # tests (mocked EDGAR, no network)
```

How it decides:

1. **Target quarter:** the most recently ended calendar quarter (Mar 31, Jun 30, Sep 30, Dec 31) before today.
2. **State:** [`data/13f_state.json`](data/13f_state.json) maps each fund CIK to its latest holdings filing (`last_period_of_report`, `last_accession`, `last_form`) plus every 13F accession already handled (`seen_accessions`). Filings dated before `watch_since` are history.
3. **Pause:** if every fund already has a 13F-HR or 13F-HR/A for the target quarter or later, it prints `{"status": "complete", ...}` and exits 0 without any network call. It does not check again until the next quarter ends.
4. **Check:** otherwise it fetches `https://data.sec.gov/submissions/CIK##########.json` for each pending fund (with a declared User-Agent, under 10 requests/second) and reports every 13F-HR, 13F-HR/A or 13F-NT whose accession is not in state.
5. **13F-NT** notices count as new (a heads-up) but never complete a fund.

### Exit codes

| Exit code | `status` | Meaning | Action |
|---|---|---|---|
| 0 | `complete` | Every fund has filed holdings for the target quarter | Do nothing |
| 10 | `none` | No new filings since state was last committed | Do nothing |
| 20 | `new` | New 13F-HR, 13F-HR/A or 13F-NT filings | Refresh the data |
| 1 | `error` | Bad state file, bad arguments or EDGAR/network failure | Report it |

Output (check mode):

```json
{"status": "new", "quarter": "2026-Q3", "quarter_end": "2026-09-30",
 "new_filings": [{"cik": "...", "fund": "...", "form": "13F-HR", "accession": "...",
                  "period_of_report": "2026-09-30", "filing_date": "...", "url": "..."}],
 "funds_pending": [{"cik": "...", "fund": "..."}],
 "quarter_complete_after_this": false}
```

After the data refresh for those filings is merged, run
`python3 script/check_13f.py --commit-state` (add `--accession <id>` once per filing to record only
the ones you handled) and commit `data/13f_state.json`.

The User-Agent defaults to `Project Hyperion rlui@tractian.com`, a declared contact name and
email as SEC's fair-access policy asks for. Set `SEC_USER_AGENT` (or pass `--user-agent`) to send
your own contact string.

### CLI reference

| Flag | Description |
|---|---|
| `--today YYYY-MM-DD` | Override today's date, for testing quarter logic. |
| `--state PATH` | Path to the state file (default `data/13f_state.json`). |
| `--commit-state` | Record newly found filings in the state file; exits 0 on success. |
| `--accession ID` | With `--commit-state`, record only this accession (repeatable). |
| `--user-agent STRING` | User-Agent sent to SEC EDGAR (default: `$SEC_USER_AGENT`, else the project default). |
| `-h`, `--help` | Show usage. |

## Architecture

| Stage | Where | What happens |
|---|---|---|
| **Watch** | `script/check_13f.py`, `data/13f_state.json` | Polls SEC EDGAR submissions for each fund CIK and compares them with the committed state. |
| **Refresh** | `server/seed/funds.ts` | Holdings from each new 13F-HR are recorded as seed data; a 13F-NT is noted but adds no holdings. Then `--commit-state` updates the state file. |
| **Compute** | `shared/movers.ts`, `reports/`, `script/dcf/hyperion_dcf.py` | Movers versus the prior quarter, research memos and the sourced DCF. |
| **Output** | `script/build-static.ts`, `client/` | `npm run build:static` writes `dist/static/` with `api/funds.json`, `api/funds/<id>.json`, `api/13f/overview.json` and the reports, published to richardlui.dev. |

```
SEC EDGAR ──> check_13f.py ──> server/seed/funds.ts ──> shared/movers.ts ──> dist/static/ ──> richardlui.dev
                 │                                          reports/
          data/13f_state.json
```

The same seed data and mover logic also back the local Express API (`server/`) used by `npm run dev`.
The site is a static snapshot: it changes only when the seed data is updated and the site is rebuilt (rule R17).

## Development

```bash
python3 -m unittest discover -s script/tests -v   # watcher tests, offline
npm run check                                    # TypeScript type-check
npm run build:static                             # static export
```

## License

[MIT](./LICENSE)
