#!/usr/bin/env python3
"""Deterministic 13F watcher for Project Hyperion (Python 3 stdlib only).

Decides, with plain code and no LLM judgment, whether the tracked funds have
filed anything new on SEC EDGAR for the most recently ended calendar quarter.

Usage:
    python3 script/check_13f.py                       # check (prints JSON)
    python3 script/check_13f.py --today 2026-11-15    # pretend today is that date
    python3 script/check_13f.py --commit-state        # record new filings in state
    python3 script/check_13f.py --commit-state --accession 0001647251-26-000009

Exit codes (check mode):
    0  = quarter complete: every fund has a 13F-HR or 13F-HR/A for the target
         quarter (or later). No network call is made. Do nothing.
    10 = no new filings since the state file was last committed. Do nothing.
    20 = new filings found (13F-HR, 13F-HR/A or 13F-NT). Do the data refresh.
    1  = error (bad state file, network/HTTP failure, bad arguments).
--commit-state exits 0 after writing the state file (1 on error).

Rules:
  * Target quarter = the most recently ENDED calendar quarter (Mar 31, Jun 30,
    Sep 30, Dec 31) strictly before today.
  * A fund is complete when its state has last_form 13F-HR or 13F-HR/A and
    last_period_of_report >= the target quarter end.
  * A 13F-NT (notice: holdings reported by another manager or withheld) counts
    as NEW, so it triggers a heads-up, but never as COMPLETE.
  * Filings dated before the state file's "watch_since" are history, not new.
  * Once every fund is complete, EDGAR is not checked again until the next
    quarter ends (late amendments for that quarter are not watched).

SEC fair-access policy: requests carry a declared User-Agent and stay under
10 requests/second (https://www.sec.gov/os/accessing-edgar-data). The
User-Agent comes from --user-agent, else the SEC_USER_AGENT environment
variable, else a default with a contact name and email ("Project Hyperion"
and the repo author's commit email), as SEC asks.
An empty User-Agent is rejected. Transient EDGAR failures (HTTP 429 or 5xx)
are retried once after a short backoff.
"""
from __future__ import annotations

import argparse
import copy
import datetime as dt
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Callable, Optional

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_STATE = REPO_ROOT / "data" / "13f_state.json"
DEFAULT_USER_AGENT = "Project Hyperion rlui@tractian.com"
SUBMISSIONS_URL = "https://data.sec.gov/submissions/CIK{cik}.json"
HOLDINGS_FORMS = ("13F-HR", "13F-HR/A")
WATCHED_FORMS = HOLDINGS_FORMS + ("13F-NT", "13F-NT/A")
MIN_REQUEST_INTERVAL = 0.15  # seconds -> at most ~6.7 requests/second
RETRY_BACKOFF = 1.0  # seconds before the single retry of a 429 / 5xx response

EXIT_COMPLETE, EXIT_NONE, EXIT_NEW, EXIT_ERROR = 0, 10, 20, 1

Fetcher = Callable[[str], dict]


class WatchError(Exception):
    pass


# ---------------------------------------------------------------- quarters
def target_quarter_end(today: dt.date) -> dt.date:
    """Most recently ended calendar quarter end strictly before `today`."""
    candidates = [dt.date(today.year, m, d) for m, d in ((3, 31), (6, 30), (9, 30), (12, 31))]
    candidates.append(dt.date(today.year - 1, 12, 31))
    return max(c for c in candidates if c < today)


def quarter_label(qend: dt.date) -> str:
    return f"{qend.year}-Q{(qend.month - 1) // 3 + 1}"


# ---------------------------------------------------------------- state
def _check_iso_date(value, what: str, allow_empty: bool = False) -> None:
    if allow_empty and value == "":
        return
    if isinstance(value, str):
        try:
            parsed = dt.date.fromisoformat(value)
        except ValueError:
            parsed = None
        if parsed is not None and parsed.isoformat() == value:
            return
    raise WatchError(f"{what} must be a YYYY-MM-DD date, got {value!r}")


def load_state(path: Path) -> dict:
    try:
        with open(path) as f:
            state = json.load(f)
    except (OSError, json.JSONDecodeError) as e:
        raise WatchError(f"cannot read state file {path}: {e}") from e
    if not isinstance(state, dict):
        raise WatchError(f"state file {path} must contain a JSON object")
    funds = state.get("funds")
    if not isinstance(funds, dict) or not funds:
        raise WatchError(f"state file {path} has no 'funds' mapping")
    if "watch_since" in state:
        _check_iso_date(state["watch_since"], f"state file {path}: 'watch_since'", allow_empty=True)
    for cik, fund in funds.items():
        if not (len(cik) == 10 and cik.isdigit()):
            raise WatchError(f"CIK must be 10 digits, got {cik!r}")
        if not isinstance(fund, dict):
            raise WatchError(f"fund {cik} must be a JSON object")
        for key in ("name", "last_period_of_report", "last_accession", "last_form"):
            if key not in fund:
                raise WatchError(f"fund {cik} is missing {key!r}")
        _check_iso_date(fund["last_period_of_report"], f"fund {cik}: 'last_period_of_report'",
                        allow_empty=True)
        if "last_filing_date" in fund:
            _check_iso_date(fund["last_filing_date"], f"fund {cik}: 'last_filing_date'",
                            allow_empty=True)
        fund.setdefault("seen_accessions", [])
        if not isinstance(fund["seen_accessions"], list):
            raise WatchError(f"fund {cik}: 'seen_accessions' must be a list")
    return state


def save_state(path: Path, state: dict) -> None:
    tmp = path.with_suffix(".tmp")
    with open(tmp, "w") as f:
        json.dump(state, f, indent=2, sort_keys=False)
        f.write("\n")
    os.replace(tmp, path)


def fund_complete(fund: dict, qend: dt.date) -> bool:
    return (
        fund.get("last_form") in HOLDINGS_FORMS
        and bool(fund.get("last_period_of_report"))
        and fund["last_period_of_report"] >= qend.isoformat()
    )


def known_accessions(fund: dict) -> set:
    return set(fund.get("seen_accessions", [])) | {fund.get("last_accession")}


# ---------------------------------------------------------------- EDGAR
def make_http_fetcher(user_agent: str) -> Fetcher:
    last = [0.0]

    def get_once(url: str) -> bytes:
        wait = MIN_REQUEST_INTERVAL - (time.monotonic() - last[0])
        if wait > 0:
            time.sleep(wait)
        req = urllib.request.Request(
            url, headers={"User-Agent": user_agent, "Accept": "application/json"}
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                return resp.read()
        finally:
            last[0] = time.monotonic()

    def fetch(url: str) -> dict:
        for attempt in (1, 2):
            try:
                body = get_once(url)
                break
            except urllib.error.HTTPError as e:
                transient = e.code == 429 or 500 <= e.code < 600
                if transient and attempt == 1:
                    time.sleep(RETRY_BACKOFF)
                    continue
                raise WatchError(f"HTTP {e.code} from {url}") from e
            except urllib.error.URLError as e:
                raise WatchError(f"network error for {url}: {e.reason}") from e
            except OSError as e:  # e.g. socket timeout (TimeoutError) or connection reset
                raise WatchError(f"network error for {url}: {e}") from e
        try:
            data = json.loads(body)
        except (json.JSONDecodeError, UnicodeDecodeError) as e:
            raise WatchError(f"non-JSON response from {url}") from e
        if not isinstance(data, dict):
            raise WatchError(f"unexpected JSON response from {url}: not an object")
        return data

    return fetch


def filing_url(cik: str, accession: str) -> str:
    return (
        f"https://www.sec.gov/Archives/edgar/data/{int(cik)}/"
        f"{accession.replace('-', '')}/{accession}-index.htm"
    )


def unseen_filings(cik: str, fund: dict, submissions: dict, watch_since: str = "") -> list:
    if not isinstance(submissions, dict):
        raise WatchError(f"unexpected EDGAR submissions payload for CIK {cik}: not an object")
    filings = submissions.get("filings", {})
    if not isinstance(filings, dict):
        raise WatchError(f"unexpected EDGAR submissions payload for CIK {cik}: 'filings' is not an object")
    recent = filings.get("recent", {})
    if not isinstance(recent, dict):
        raise WatchError(f"unexpected EDGAR submissions payload for CIK {cik}: 'filings.recent' is not an object")
    columns = {}
    for key in ("form", "accessionNumber", "reportDate", "filingDate"):
        col = recent.get(key, [])
        if not isinstance(col, list):
            raise WatchError(f"unexpected EDGAR submissions payload for CIK {cik}: '{key}' is not a list")
        columns[key] = col
    forms = columns["form"]
    accs = columns["accessionNumber"]
    periods = columns["reportDate"]
    dates = columns["filingDate"]
    for key in ("accessionNumber", "reportDate", "filingDate"):
        if len(columns[key]) != len(forms):
            raise WatchError(
                f"malformed EDGAR submissions payload for CIK {cik}: '{key}' has "
                f"{len(columns[key])} entries but 'form' has {len(forms)}"
            )
    known = known_accessions(fund)
    out = []
    for i, form in enumerate(forms):
        if form not in WATCHED_FORMS or accs[i] in known:
            continue
        if watch_since and i < len(dates) and dates[i] < watch_since:
            continue  # history from before the state file was seeded
        out.append(
            {
                "cik": cik,
                "fund": fund["name"],
                "form": form,
                "accession": accs[i],
                "period_of_report": periods[i] if i < len(periods) else "",
                "filing_date": dates[i] if i < len(dates) else "",
                "url": filing_url(cik, accs[i]),
            }
        )
    out.sort(key=lambda f: (f["filing_date"], f["accession"]))
    return out


# ---------------------------------------------------------------- check
def check(state: dict, today: dt.date, fetcher: Optional[Fetcher]) -> tuple:
    qend = target_quarter_end(today)
    funds = state["funds"]
    base = {"quarter": quarter_label(qend), "quarter_end": qend.isoformat()}
    pending = [cik for cik, f in funds.items() if not fund_complete(f, qend)]
    if not pending:  # PAUSE RULE: no network call at all
        return {"status": "complete", **base}, EXIT_COMPLETE
    if fetcher is None:
        raise WatchError("no fetcher available")
    new_filings = []
    complete_after = {cik for cik in funds if cik not in pending}
    for cik in pending:
        subs = fetcher(SUBMISSIONS_URL.format(cik=cik))
        found = unseen_filings(cik, funds[cik], subs, state.get("watch_since", ""))
        new_filings.extend(found)
        if any(
            f["form"] in HOLDINGS_FORMS and f["period_of_report"] >= qend.isoformat()
            for f in found
        ):
            complete_after.add(cik)
    result = {
        "status": "new" if new_filings else "none",
        **base,
        "new_filings": new_filings,
        "funds_pending": [
            {"cik": c, "fund": funds[c]["name"]} for c in funds if c not in complete_after
        ],
        "quarter_complete_after_this": len(complete_after) == len(funds),
    }
    return result, (EXIT_NEW if new_filings else EXIT_NONE)


def commit_state(state: dict, today: dt.date, fetcher: Fetcher, only: Optional[set]) -> dict:
    """Record new filings in state (run after the data refresh is merged)."""
    result, _ = check(state, today, fetcher)
    recorded = []
    for f in result.get("new_filings", []):
        if only and f["accession"] not in only:
            continue
        fund = state["funds"][f["cik"]]
        if f["accession"] not in fund["seen_accessions"]:
            fund["seen_accessions"].append(f["accession"])
        is_newer = (f["period_of_report"], f["filing_date"]) >= (
            fund["last_period_of_report"],
            fund.get("last_filing_date", ""),
        )
        if f["form"] in HOLDINGS_FORMS and is_newer:
            fund.update(
                last_period_of_report=f["period_of_report"],
                last_accession=f["accession"],
                last_form=f["form"],
                last_filing_date=f["filing_date"],
            )
        recorded.append(f["accession"])
    if only:
        missing = sorted(only - set(recorded))
        if missing:
            raise WatchError(f"accession(s) not found among new filings: {', '.join(missing)}")
    if recorded:
        state["updated"] = today.isoformat()
    qend = target_quarter_end(today)
    return {
        "status": "state_committed",
        "quarter": quarter_label(qend),
        "recorded": recorded,
        "quarter_complete": all(fund_complete(f, qend) for f in state["funds"].values()),
    }


# ---------------------------------------------------------------- CLI
def main(argv=None, fetcher: Optional[Fetcher] = None) -> int:
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("--today", help="override today's date (YYYY-MM-DD), for tests")
    p.add_argument("--state", default=str(DEFAULT_STATE), help="path to 13f_state.json")
    p.add_argument("--commit-state", action="store_true",
                   help="write newly found filings into the state file")
    p.add_argument("--accession", action="append",
                   help="with --commit-state, record only this accession (repeatable)")
    p.add_argument("--user-agent", default=None,
                   help="User-Agent sent to SEC EDGAR (default: $SEC_USER_AGENT or the project default)")
    try:
        args = p.parse_args(argv)
    except SystemExit as e:
        return EXIT_ERROR if e.code else 0
    try:
        if args.accession and not args.commit_state:
            raise WatchError("--accession can only be used with --commit-state")
        user_agent = args.user_agent
        if user_agent is None:
            user_agent = os.environ.get("SEC_USER_AGENT") or DEFAULT_USER_AGENT
        if not user_agent.strip():
            raise WatchError("User-Agent must not be empty (set --user-agent or SEC_USER_AGENT)")
        today = dt.date.fromisoformat(args.today) if args.today else dt.date.today()
        state_path = Path(args.state)
        state = load_state(state_path)
        fetch = fetcher or make_http_fetcher(user_agent)
        if args.commit_state:
            before = copy.deepcopy(state)
            out = commit_state(state, today, fetch, set(args.accession or []) or None)
            if state != before:
                save_state(state_path, state)
            else:
                out["state_written"] = False
            print(json.dumps(out, indent=2))
            return 0
        result, code = check(state, today, fetch)
        print(json.dumps(result, indent=2))
        return code
    except (WatchError, ValueError, OSError) as e:
        print(json.dumps({"status": "error", "error": str(e)}, indent=2))
        return EXIT_ERROR


if __name__ == "__main__":
    sys.exit(main())
