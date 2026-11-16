# Project Hyperion

13F tracker and Hohn-first investing reports, published at
https://www.richardlui.dev/games/stocks/. The rules for the product, the reports
and the data live in [HYPERION_RULES.md](HYPERION_RULES.md).

- `npm run check`: type-check.
- `npm run build:static`: static build into `dist/static/` (rule R15).
- `reports/<TICKER>.md`: Hyperion Analysis reports (rules R20–R39).
- `script/dcf/hyperion_dcf.py`: the sourced DCF behind the reports (rule R39).

## 13F watcher (`script/check_13f.py`)

Deterministic check for new 13F filings by TCI Fund Management, Pershing Square
Capital Management and Berkshire Hathaway (rule R40). Python 3 standard library
only, so it runs anywhere with `python3`.

```bash
python3 script/check_13f.py                      # check EDGAR, print JSON
python3 script/check_13f.py --today 2026-11-15   # pretend today is that date
python3 script/check_13f.py --commit-state       # after the refresh is merged
python3 -m unittest discover -s script/tests -v  # tests (mocked EDGAR, no network)
```

How it decides:

1. **Target quarter:** the most recently ended calendar quarter (Mar 31, Jun 30,
   Sep 30, Dec 31) before today.
2. **State:** `data/13f_state.json` maps each fund CIK to its latest holdings
   filing (`last_period_of_report`, `last_accession`, `last_form`) plus every
   13F accession already handled (`seen_accessions`). Filings dated before
   `watch_since` are history.
3. **Pause:** if every fund already has a 13F-HR or 13F-HR/A for the target
   quarter or later, it prints `{"status": "complete", ...}` and exits 0
   without any network call. It does not check again until the next quarter ends.
4. **Check:** otherwise it fetches
   `https://data.sec.gov/submissions/CIK##########.json` for each pending fund
   (with a contact User-Agent, under 10 requests/second) and reports every
   13F-HR, 13F-HR/A or 13F-NT whose accession is not in state.
5. **13F-NT** notices count as new (a heads-up) but never complete a fund.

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
`python3 script/check_13f.py --commit-state` (add `--accession <id>` once per
filing to record only the ones you handled) and commit `data/13f_state.json`.

The User-Agent defaults to the repo's commit contact; set `SEC_USER_AGENT` (or
`--user-agent`) to change it. EDGAR rejected a `users.noreply.github.com`
address with HTTP 403 when tested on Nov 15, 2026.
