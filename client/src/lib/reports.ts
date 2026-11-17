/* ----------------------------------------------------------------------
 * Hyperion Analysis reports — data-driven from the repo's reports/ folder.
 *
 * Each `reports/<TICKER>.md` file is one single-company report in BLUF
 * format (HYPERION_RULES.md section H). Dropping a new file there is all it
 * takes: it gets a hash route (#/<TICKER>) and a "Hyperion Analysis
 * Available" badge wherever that ticker appears in a movers panel.
 * Files are bundled at build time (Vite raw import), so the static export
 * includes them with no server. An optional front-matter line
 * `aliases: LEN.B` points other share classes at the same report.
 * ---------------------------------------------------------------------- */

export interface Report {
  ticker: string;
  company: string;
  title: string;
  score?: number;
  band?: string;
  asOf?: string;
  aliases: string[];
  body: string;
}

const files = import.meta.glob("../../../reports/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export function parseReport(fileName: string, raw: string): Report {
  const fallbackTicker = fileName.replace(/^.*\//, "").replace(/\.md$/i, "").toUpperCase();
  const meta: Record<string, string> = {};
  let body = raw;
  const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (fm) {
    body = raw.slice(fm[0].length);
    for (const line of fm[1].split(/\r?\n/)) {
      const m = line.match(/^(\w+):\s*(.*)$/);
      if (m) meta[m[1]] = m[2].replace(/^"(.*)"$/, "$1").trim();
    }
  }
  const ticker = (meta.ticker || fallbackTicker).toUpperCase();
  return {
    ticker,
    company: meta.company || ticker,
    title: meta.title || `${ticker} — Hyperion Analysis`,
    score: meta.score ? Number(meta.score) : undefined,
    band: meta.band,
    asOf: meta.asOf,
    aliases: (meta.aliases || "").split(/[,\s]+/).map((a) => a.trim().toUpperCase()).filter(Boolean),
    body,
  };
}

const PARSED: Report[] = Object.entries(files).map(([file, raw]) => parseReport(file, raw));

/** Canonical tickers first, then aliases (an alias never overrides a canonical ticker). */
export const REPORTS: Record<string, Report> = Object.fromEntries([
  ...PARSED.flatMap((r) => r.aliases.map((a) => [a, r] as const)),
  ...PARSED.map((r) => [r.ticker, r] as const),
]);

export const REPORT_TICKERS: string[] = PARSED.map((r) => r.ticker).sort();

export function getReport(ticker: string | undefined | null): Report | undefined {
  if (!ticker) return undefined;
  return REPORTS[ticker.toUpperCase()];
}

export function hasReport(ticker: string | undefined | null): boolean {
  return !!getReport(ticker);
}

/** Hash href for a report, e.g. "#/VMC". */
export function reportHref(ticker: string): string {
  return `#/${ticker.toUpperCase()}`;
}
