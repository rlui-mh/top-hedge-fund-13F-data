/* ----------------------------------------------------------------------
 * Static build — `npm run build:static`
 *
 * Produces a fully static copy of the 13F Tracker (no server, no database,
 * no API keys) in dist/static/, for hosting at a sub-path such as
 * https://www.richardlui.dev/games/stocks/ :
 *
 *   1. Vite client build with base = HYPERION_BASE (default /games/stocks/)
 *      and VITE_STATIC_API = "true", so the client reads JSON files.
 *   2. Exports every GET endpoint the 13F Tracker uses to dist/static/api/:
 *        api/funds.json, api/funds/<id>.json, api/13f/overview.json
 *      plus api/reports.json and reports/<TICKER>.md (the Hyperion Analysis
 *      reports, which are also bundled into the JS for #/<TICKER> routes),
 *      using the same seed data and ordering as server/storage.ts and the
 *      same mover logic (shared/movers.ts) as /api/13f/overview.
 *
 * Deploy: copy the contents of dist/static/ into games/stocks/ in the
 * richard-lui-personal-site repo (delete the old folder first so stale
 * hashed assets and removed funds don't linger).
 * ---------------------------------------------------------------------- */
import fs from "node:fs";
import path from "node:path";
import { build as viteBuild } from "vite";
import { FUNDS_SEED, FILINGS_SEED, FILINGS_PRIOR } from "../server/seed/funds";
import { computeMovers } from "../shared/movers";

const BASE = process.env.HYPERION_BASE ?? "/games/stocks/";
const OUT = path.resolve(import.meta.dirname, "..", "dist", "static");

async function main() {
  process.env.HYPERION_BASE = BASE;
  await viteBuild({
    base: BASE,
    define: { "import.meta.env.VITE_STATIC_API": JSON.stringify("true") },
    build: { outDir: OUT, emptyOutDir: true },
  });

  const write = (p: string, data: unknown) => {
    const f = path.join(OUT, "api", `${p}.json`);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify(data));
  };

  // Mirror server/storage.ts: funds in FUNDS_SEED order; filings get
  // autoincrement ids in insert order and are listed newest filedAt first.
  const funds = FUNDS_SEED.map(({ id, name, manager, cik, aum, style }) => ({ id, name, manager, cik, aum, style }));
  const filings = [...FILINGS_SEED, ...FILINGS_PRIOR].map((r, i) => ({ id: i + 1, ...r }));
  const newestFirst = (a: { filedAt: string; id: number }, b: { filedAt: string; id: number }) =>
    a.filedAt < b.filedAt ? 1 : a.filedAt > b.filedAt ? -1 : a.id - b.id;
  const filingsFor = (fundId: string) => filings.filter((x) => x.fundId === fundId).sort(newestFirst);

  write("funds", funds);
  for (const f of funds) {
    const fl = filingsFor(f.id);
    write(`funds/${f.id}`, { fund: f, filings: fl, latest: fl[0], prior: fl[1] });
  }
  write(
    "13f/overview",
    funds.map((f) => {
      const [filing, prior] = filingsFor(f.id);
      const positions = filing ? JSON.parse(filing.positions) : [];
      const priorPositions = prior ? JSON.parse(prior.positions) : [];
      return {
        fund: f,
        period: filing?.period,
        filedAt: filing?.filedAt,
        totalValue: filing?.totalValue,
        numPositions: filing?.numPositions,
        topPositions: positions.slice(0, 3).map((p: { ticker: string }) => p.ticker),
        movers: computeMovers(positions, priorPositions).length,
      };
    }),
  );

  // Hyperion Analysis reports (reports/<TICKER>.md): list + raw copies.
  const reportsDir = path.resolve(import.meta.dirname, "..", "reports");
  const reportFiles = fs.existsSync(reportsDir)
    ? fs.readdirSync(reportsDir).filter((f) => f.toLowerCase().endsWith(".md")).sort()
    : [];
  fs.mkdirSync(path.join(OUT, "reports"), { recursive: true });
  for (const f of reportFiles) fs.copyFileSync(path.join(reportsDir, f), path.join(OUT, "reports", f));
  write(
    "reports",
    reportFiles.map((f) => {
      const ticker = f.replace(/\.md$/i, "").toUpperCase();
      return { ticker, route: `#/${ticker}`, file: `reports/${f}` };
    }),
  );

  console.log(`static build: ${funds.length} funds, ${filings.length} filings, ${reportFiles.length} reports -> ${OUT} (base ${BASE})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
