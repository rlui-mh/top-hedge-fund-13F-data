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


# ---------------------------------------------------------------- regressions (error contract)
import os
import socket
import urllib.error
from unittest import mock


def http_error(code):
    return urllib.error.HTTPError("https://data.sec.gov/x", code, "err", {}, None)


class HttpFetcherTests(unittest.TestCase):
    """Exercise make_http_fetcher with urllib mocked (no network)."""

    def run_fetch(self, side_effect):
        fetcher = w.make_http_fetcher("test-agent")
        with mock.patch.object(w.urllib.request, "urlopen", side_effect=side_effect) as uo, \
                mock.patch.object(w.time, "sleep") as sl:
            try:
                return fetcher("https://data.sec.gov/x"), None, uo.call_count, sl.call_args_list
            except Exception as e:  # noqa: BLE001 - test inspects the raised error
                return None, e, uo.call_count, sl.call_args_list

    def test_timeout_becomes_watch_error(self):
        _, err, calls, _ = self.run_fetch(socket.timeout("timed out"))
        self.assertIsInstance(err, w.WatchError)
        self.assertIn("network error", str(err))
        self.assertEqual(calls, 1)

    def test_connection_reset_becomes_watch_error(self):
        _, err, _, _ = self.run_fetch(ConnectionResetError("reset"))
        self.assertIsInstance(err, w.WatchError)

    def test_retries_once_on_429_then_succeeds(self):
        ok = mock.MagicMock()
        ok.__enter__.return_value.read.return_value = b'{"filings": {}}'
        data, err, calls, sleeps = self.run_fetch([http_error(429), ok])
        self.assertIsNone(err)
        self.assertEqual(data, {"filings": {}})
        self.assertEqual(calls, 2)
        self.assertIn(mock.call(w.RETRY_BACKOFF), sleeps)

    def test_retries_once_on_503_then_fails(self):
        _, err, calls, _ = self.run_fetch([http_error(503), http_error(503)])
        self.assertIsInstance(err, w.WatchError)
        self.assertIn("HTTP 503", str(err))
        self.assertEqual(calls, 2)

    def test_no_retry_on_403(self):
        _, err, calls, _ = self.run_fetch(http_error(403))
        self.assertIsInstance(err, w.WatchError)
        self.assertIn("HTTP 403", str(err))
        self.assertEqual(calls, 1)

    def test_non_object_json_is_watch_error(self):
        ok = mock.MagicMock()
        ok.__enter__.return_value.read.return_value = b"[]"
        _, err, _, _ = self.run_fetch([ok])
        self.assertIsInstance(err, w.WatchError)


class CliErrorContractTests(unittest.TestCase):
    def assert_json_error(self, code, out):
        self.assertEqual(code, 1)
        self.assertEqual(out["status"], "error")

    def test_timeout_through_cli_emits_json_error(self):
        run = Run(base_state())
        out = io.StringIO()
        with mock.patch.object(w.urllib.request, "urlopen", side_effect=socket.timeout("timed out")), \
                contextlib.redirect_stdout(out):
            code = w.main(["--today", "2026-11-15", "--state", str(run.path)])
        self.assert_json_error(code, json.loads(out.getvalue()))

    def test_ragged_arrays_emit_json_error(self):
        bad = {"filings": {"recent": {"form": ["13F-HR"], "accessionNumber": [],
                                     "reportDate": ["2026-09-30"], "filingDate": ["2026-11-13"]}}}
        code, out = Run(base_state())("2026-11-15", lambda url: bad)
        self.assert_json_error(code, out)
        self.assertIn("accessionNumber", out["error"])

    def test_null_filings_emit_json_error(self):
        code, out = Run(base_state())("2026-11-15", lambda url: {"filings": None})
        self.assert_json_error(code, out)

    def test_non_list_column_emits_json_error(self):
        bad = {"filings": {"recent": {"form": "13F-HR"}}}
        code, out = Run(base_state())("2026-11-15", lambda url: bad)
        self.assert_json_error(code, out)

    def test_list_state_emits_json_error(self):
        run = Run(base_state())
        run.path.write_text("[]")
        code, out = run("2026-11-15", FakeEdgar())
        self.assert_json_error(code, out)

    def test_non_object_fund_emits_json_error(self):
        st = base_state()
        st["funds"][TCI] = "oops"
        code, out = Run(st)("2026-11-15", FakeEdgar())
        self.assert_json_error(code, out)


class StateDateValidationTests(unittest.TestCase):
    def test_bad_period_format_is_error(self):
        st = base_state()
        st["funds"][TCI]["last_period_of_report"] = "09/30/2026"
        code, out = Run(st)("2026-11-15", FakeEdgar())
        self.assertEqual((code, out["status"]), (1, "error"))
        self.assertIn("last_period_of_report", out["error"])

    def test_bad_filing_date_and_watch_since_are_errors(self):
        st = base_state()
        st["funds"][BRK]["last_filing_date"] = "2026-13-01"
        code, out = Run(st)("2026-11-15", FakeEdgar())
        self.assertEqual((code, out["status"]), (1, "error"))
        st = base_state()
        st["watch_since"] = "Oct 1 2025"
        code, out = Run(st)("2026-11-15", FakeEdgar())
        self.assertEqual((code, out["status"]), (1, "error"))

    def test_compact_iso_date_is_rejected(self):
        st = base_state()
        st["funds"][TCI]["last_period_of_report"] = "20260630"
        code, out = Run(st)("2026-11-15", FakeEdgar())
        self.assertEqual((code, out["status"]), (1, "error"))

    def test_committed_state_file_still_valid(self):
        w.load_state(w.DEFAULT_STATE)


class CliFlagTests(unittest.TestCase):
    def test_accession_without_commit_state_is_error(self):
        run = Run(base_state())
        code, out = run("2026-11-15", FakeEdgar(), "--accession", "0001647251-26-000009")
        self.assertEqual((code, out["status"]), (1, "error"))
        self.assertIn("--commit-state", out["error"])

    def test_empty_user_agent_flag_is_error(self):
        code, out = Run(base_state())("2026-11-15", FakeEdgar(), "--user-agent", "")
        self.assertEqual((code, out["status"]), (1, "error"))

    def test_blank_user_agent_flag_is_error(self):
        code, out = Run(base_state())("2026-11-15", FakeEdgar(), "--user-agent", "   ")
        self.assertEqual((code, out["status"]), (1, "error"))

    def test_commit_with_nothing_new_does_not_rewrite_state(self):
        run = Run(base_state())
        before = run.path.read_bytes()
        mtime = run.path.stat().st_mtime_ns
        code, out = run("2026-11-17", FakeEdgar(), "--commit-state")
        self.assertEqual(code, 0)
        self.assertEqual(out["recorded"], [])
        self.assertIs(out["state_written"], False)
        self.assertEqual(run.path.read_bytes(), before)
        self.assertEqual(run.path.stat().st_mtime_ns, mtime)
        self.assertFalse(run.path.with_suffix(".tmp").exists())

    def test_commit_with_new_filing_writes_state(self):
        edgar = FakeEdgar({TCI: subs(("13F-HR", "0001647251-26-000009", "2026-09-30", "2026-11-13"))})
        run = Run(base_state())
        code, out = run("2026-11-17", edgar, "--commit-state")
        self.assertEqual(code, 0)
        self.assertNotIn("state_written", out)
        self.assertEqual(run.state()["updated"], "2026-11-17")


class UserAgentTests(unittest.TestCase):
    def sent_user_agent(self, extra=(), env=None):
        run = Run(base_state())
        seen = []

        def fake_urlopen(req, timeout=None):
            seen.append(req.get_header("User-agent"))
            resp = mock.MagicMock()
            resp.__enter__.return_value.read.return_value = json.dumps(subs()).encode()
            return resp

        out = io.StringIO()
        with mock.patch.dict(os.environ, env or {}, clear=False), \
                mock.patch.object(w.urllib.request, "urlopen", side_effect=fake_urlopen), \
                contextlib.redirect_stdout(out):
            if env is not None and "SEC_USER_AGENT" not in env:
                os.environ.pop("SEC_USER_AGENT", None)
            code = w.main(["--today", "2026-11-15", "--state", str(run.path), *extra])
        return code, seen

    def test_default_user_agent_has_contact_email(self):
        code, seen = self.sent_user_agent(env={})
        self.assertEqual(code, 10)
        self.assertTrue(seen)
        self.assertEqual(set(seen), {w.DEFAULT_USER_AGENT})
        self.assertEqual(w.DEFAULT_USER_AGENT, "Project Hyperion rlui@tractian.com")
        self.assertRegex(w.DEFAULT_USER_AGENT, r"^\S.* \S+@\S+\.\S+$")

    def test_env_user_agent_used_when_flag_absent(self):
        _, seen = self.sent_user_agent(env={"SEC_USER_AGENT": "Example App contact"})
        self.assertEqual(set(seen), {"Example App contact"})

    def test_flag_overrides_env(self):
        _, seen = self.sent_user_agent(extra=("--user-agent", "Flag Agent"),
                                       env={"SEC_USER_AGENT": "Env Agent"})
        self.assertEqual(set(seen), {"Flag Agent"})

    def test_empty_env_user_agent_falls_back_to_default(self):
        _, seen = self.sent_user_agent(env={"SEC_USER_AGENT": ""})
        self.assertEqual(set(seen), {w.DEFAULT_USER_AGENT})

if __name__ == "__main__":
    unittest.main()
