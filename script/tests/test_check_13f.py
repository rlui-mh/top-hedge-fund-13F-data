"""Unit tests for script/check_13f.py (stdlib unittest, no network).

Run: python3 -m unittest discover -s script/tests -v
"""
import atexit
import contextlib
import datetime as dt
import io
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import check_13f as w  # noqa: E402

TCI, PSQ, BRK = "0001647251", "0001336528", "0001067983"


def fund(name, period, acc, form="13F-HR", filed="2026-08-14", seen=None):
    return {"name": name, "last_period_of_report": period, "last_accession": acc,
            "last_form": form, "last_filing_date": filed, "seen_accessions": seen or [acc]}


def base_state(q2_all=True):
    return {
        "watch_since": "2025-10-01",
        "funds": {
            TCI: fund("TCI Fund Management", "2026-06-30", "0001647251-26-000007"),
            PSQ: fund("Pershing Square Capital Management", "2026-03-31", "0001172661-26-002336",
                      filed="2026-05-15", seen=["0001172661-26-002336", "0001172661-26-003777"]),
            BRK: fund("Berkshire Hathaway", "2026-06-30", "0001193125-26-352200"),
        },
    }


def subs(*filings):
    """Fake EDGAR submissions JSON: filings = (form, accession, period, filed)."""
    filings = list(filings) + [("4", "0000000000-26-000001", "", "2026-11-01"),
                               ("13F-HR", "0000950123-15-000001", "2015-06-30", "2015-08-14")]
    return {"filings": {"recent": {
        "form": [f[0] for f in filings], "accessionNumber": [f[1] for f in filings],
        "reportDate": [f[2] for f in filings], "filingDate": [f[3] for f in filings]}}}


class FakeEdgar:
    def __init__(self, by_cik=None):
        self.by_cik = by_cik or {}
        self.calls = []

    def __call__(self, url):
        self.calls.append(url)
        cik = url.split("CIK")[1][:10]
        return self.by_cik.get(cik, subs())


class Run:
    def __init__(self, state):
        tmp = tempfile.mkdtemp(prefix="check13f-")
        atexit.register(shutil.rmtree, tmp, True)
        self.path = Path(tmp) / "13f_state.json"
        self.path.write_text(json.dumps(state))

    def __call__(self, today, fetcher, *extra):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = w.main(["--today", today, "--state", str(self.path), *extra], fetcher=fetcher)
        return code, json.loads(out.getvalue())

    def state(self):
        return json.loads(self.path.read_text())


class QuarterTests(unittest.TestCase):
    def test_target_quarter(self):
        cases = {"2026-11-15": "2026-09-30", "2026-09-30": "2026-06-30", "2026-10-01": "2026-09-30",
                 "2027-01-01": "2026-12-31", "2027-01-02": "2026-12-31", "2026-04-01": "2026-03-31",
                 "2026-03-31": "2025-12-31"}
        for today, qend in cases.items():
            self.assertEqual(w.target_quarter_end(dt.date.fromisoformat(today)).isoformat(), qend, today)
        self.assertEqual(w.quarter_label(dt.date(2026, 9, 30)), "2026-Q3")


class CheckTests(unittest.TestCase):
    def test_all_complete_pauses_without_network(self):
        st = base_state()
        st["funds"][PSQ] = fund("Pershing", "2026-09-30", "0001172661-26-009999", form="13F-HR/A")
        for c in (TCI, BRK):
            st["funds"][c]["last_period_of_report"] = "2026-09-30"
        edgar = FakeEdgar()
        code, out = Run(st)("2026-11-20", edgar)
        self.assertEqual(code, 0)
        self.assertEqual(out, {"status": "complete", "quarter": "2026-Q3", "quarter_end": "2026-09-30"})
        self.assertEqual(edgar.calls, [])

    def test_nothing_new_returns_10(self):
        edgar = FakeEdgar({TCI: subs(("13F-HR", "0001647251-26-000007", "2026-06-30", "2026-08-14")),
                           PSQ: subs(("13F-NT", "0001172661-26-003777", "2026-06-30", "2026-08-14"))})
        code, out = Run(base_state())("2026-11-15", edgar)
        self.assertEqual(code, 10)
        self.assertEqual(out["status"], "none")
        self.assertEqual(out["new_filings"], [])
        self.assertEqual(len(out["funds_pending"]), 3)
        self.assertFalse(out["quarter_complete_after_this"])
        self.assertEqual(len(edgar.calls), 3)  # history before watch_since is ignored too

    def test_new_hr_returns_20(self):
        edgar = FakeEdgar({TCI: subs(("13F-HR", "0001647251-26-000009", "2026-09-30", "2026-11-13"))})
        code, out = Run(base_state())("2026-11-15", edgar)
        self.assertEqual(code, 20)
        self.assertEqual(out["status"], "new")
        [f] = out["new_filings"]
        self.assertEqual((f["cik"], f["form"], f["period_of_report"]), (TCI, "13F-HR", "2026-09-30"))
        self.assertEqual(f["url"], "https://www.sec.gov/Archives/edgar/data/1647251/"
                                   "000164725126000009/0001647251-26-000009-index.htm")
        self.assertEqual([p["cik"] for p in out["funds_pending"]], [PSQ, BRK])
        self.assertFalse(out["quarter_complete_after_this"])

    def test_all_three_new_completes_quarter(self):
        edgar = FakeEdgar({
            TCI: subs(("13F-HR", "0001647251-26-000009", "2026-09-30", "2026-11-13")),
            PSQ: subs(("13F-HR", "0001172661-26-005000", "2026-09-30", "2026-11-16")),
            BRK: subs(("13F-HR/A", "0001193125-26-400000", "2026-09-30", "2026-11-16"))})
        code, out = Run(base_state())("2026-11-17", edgar)
        self.assertEqual(code, 20)
        self.assertTrue(out["quarter_complete_after_this"])
        self.assertEqual(out["funds_pending"], [])

    def test_nt_only_is_new_but_not_complete(self):
        st = base_state()
        for c in (TCI, BRK):
            st["funds"][c]["last_period_of_report"] = "2026-09-30"
        edgar = FakeEdgar({PSQ: subs(("13F-NT", "0001172661-26-005001", "2026-09-30", "2026-11-16"))})
        run = Run(st)
        code, out = run("2026-11-17", edgar)
        self.assertEqual(code, 20)
        self.assertEqual(out["new_filings"][0]["form"], "13F-NT")
        self.assertFalse(out["quarter_complete_after_this"])
        self.assertEqual(edgar.calls, [w.SUBMISSIONS_URL.format(cik=PSQ)])  # complete funds skipped
        # after committing the NT, Pershing is still pending and the next check returns 10
        code, _ = run("2026-11-17", edgar, "--commit-state")
        self.assertEqual(code, 0)
        self.assertEqual(run.state()["funds"][PSQ]["last_form"], "13F-HR")
        code, out = run("2026-11-18", edgar)
        self.assertEqual((code, out["status"]), (10, "none"))

    def test_quarter_rollover(self):
        st = base_state()
        st["funds"][PSQ] = fund("Pershing", "2026-09-30", "0001172661-26-005000")
        for c in (TCI, BRK):
            st["funds"][c]["last_period_of_report"] = "2026-09-30"
        run = Run(st)
        edgar = FakeEdgar()
        code, out = run("2026-12-31", edgar)  # Q4 not ended yet -> still Q3, complete
        self.assertEqual((code, out["quarter"]), (0, "2026-Q3"))
        self.assertEqual(edgar.calls, [])
        code, out = run("2027-01-01", edgar)  # Q4 ended -> watch again
        self.assertEqual((code, out["quarter"], out["quarter_end"]), (10, "2026-Q4", "2026-12-31"))
        self.assertEqual(len(edgar.calls), 3)


class CommitStateTests(unittest.TestCase):
    def test_commit_then_pause(self):
        edgar = FakeEdgar({
            TCI: subs(("13F-HR", "0001647251-26-000009", "2026-09-30", "2026-11-13")),
            PSQ: subs(("13F-HR", "0001172661-26-005000", "2026-09-30", "2026-11-16")),
            BRK: subs(("13F-HR", "0001193125-26-400000", "2026-09-30", "2026-11-16"))})
        run = Run(base_state())
        code, out = run("2026-11-17", edgar, "--commit-state")
        self.assertEqual(code, 0)
        self.assertTrue(out["quarter_complete"])
        self.assertEqual(run.state()["funds"][TCI]["last_accession"], "0001647251-26-000009")
        edgar.calls.clear()
        code, out = run("2026-11-18", edgar)
        self.assertEqual((code, out["status"]), (0, "complete"))
        self.assertEqual(edgar.calls, [])

    def test_commit_only_named_accession(self):
        edgar = FakeEdgar({
            TCI: subs(("13F-HR", "0001647251-26-000009", "2026-09-30", "2026-11-13")),
            BRK: subs(("13F-HR", "0001193125-26-400000", "2026-09-30", "2026-11-16"))})
        run = Run(base_state())
        code, out = run("2026-11-17", edgar, "--commit-state", "--accession", "0001647251-26-000009")
        self.assertEqual((code, out["recorded"]), (0, ["0001647251-26-000009"]))
        code, out = run("2026-11-17", edgar)
        self.assertEqual(code, 20)
        self.assertEqual([f["accession"] for f in out["new_filings"]], ["0001193125-26-400000"])

    def test_unknown_accession_is_error(self):
        code, out = Run(base_state())("2026-11-17", FakeEdgar(), "--commit-state", "--accession", "x")
        self.assertEqual((code, out["status"]), (1, "error"))


class ErrorTests(unittest.TestCase):
    def test_fetch_failure_returns_1(self):
        def boom(url):
            raise w.WatchError("HTTP 403 from " + url)
        code, out = Run(base_state())("2026-11-15", boom)
        self.assertEqual((code, out["status"]), (1, "error"))

    def test_bad_state_returns_1(self):
        run = Run(base_state())
        run.path.write_text("{}")
        code, out = run("2026-11-15", FakeEdgar())
        self.assertEqual(code, 1)

    def test_bad_date_returns_1(self):
        code, _ = Run(base_state())("2026-13-45", FakeEdgar())
        self.assertEqual(code, 1)

    def test_seed_state_file_is_valid(self):
        st = w.load_state(w.DEFAULT_STATE)
        self.assertEqual(set(st["funds"]), {TCI, PSQ, BRK})


if __name__ == "__main__":
    unittest.main()
