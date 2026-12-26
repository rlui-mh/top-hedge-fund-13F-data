# Working rules for this repo

These rules apply to every contributor, human or agent. The product, report and
data rules live in [HYPERION_RULES.md](HYPERION_RULES.md); they win if anything
here disagrees.

## Before changing code
- Read this file, the README and the relevant sections of `HYPERION_RULES.md` first.
- The 13F watcher is deterministic code, not judgment: whether to refresh 13F data
  is decided only by `python3 script/check_13f.py` and its exit code (R40).
- The public site is a static build (`npm run build:static` -> `dist/static/`,
  R15) with no secrets in the client or output (R16). It shows a snapshot of the
  seed data (R17); redeploy steps are in R18.
- Never commit `.env` files, `data.db` or API keys.

## Branches and commits
- Branch from `main`. Name branches after the commit type: `feat/<scope>-<short-thing>`, `fix/<scope>-<short-thing>`, `chore/<scope>-<short-thing>`.
- Use Conventional Commits: `<type>(<scope>): <subject>`, e.g. `fix(watcher): emit JSON error on timeout`.
- Never add `Co-Authored-By`, `Signed-off-by`, or "Generated with…" trailers to commits or PR descriptions.

## Pull requests
- One concern per PR. Aim for under ~400 changed lines and 15 files; split anything bigger.
- Use the PR template sections: `## What`, `## Why / root cause`, `## Tests`, `## Links`.
- Open PRs for review. Never merge, force-push to `main`, or change repository settings without the maintainer's explicit OK.

## Checks (run locally before opening a PR)
```bash
python3 -m unittest discover -s script/tests -v   # 13F watcher, offline
npm ci
npm run check                                    # TypeScript type-check
npm run build:static                             # static export into dist/static/
```
- Add or update tests next to the code for every behavior change, and say in the PR what ran.
- Watcher tests must stay offline; EDGAR is mocked.
