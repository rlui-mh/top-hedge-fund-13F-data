import { funds, filings, companies } from "@shared/schema";
import type {
  Fund, InsertFund,
  Filing, InsertFiling,
  Company, InsertCompany,
  QuoteDriver,
} from "@shared/schema";
import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, desc, and } from "drizzle-orm";
import { FUNDS_SEED, FILINGS_SEED, FILINGS_PRIOR } from "./seed/funds";
import { COMPANIES_SEED } from "./seed/companies";

const sqlite = new Database("data.db");
sqlite.pragma("journal_mode = WAL");

export const db = drizzle(sqlite);

// Ensure tables exist (single-file SQLite, no migrations).
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS quote_drivers (
    symbol      TEXT PRIMARY KEY,
    tag         TEXT NOT NULL,
    sentence    TEXT NOT NULL,
    sources     TEXT NOT NULL,
    generated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS funds (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    manager TEXT NOT NULL,
    cik TEXT NOT NULL,
    aum TEXT NOT NULL,
    style TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS filings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fund_id TEXT NOT NULL REFERENCES funds(id),
    period TEXT NOT NULL,
    filed_at TEXT NOT NULL,
    total_value REAL NOT NULL,
    num_positions INTEGER NOT NULL,
    positions TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS companies (
    ticker TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    exchange TEXT NOT NULL,
    sector TEXT NOT NULL,
    industry TEXT NOT NULL,
    payload TEXT NOT NULL
  );
`);

export interface IStorage {
  getDriver(symbol: string): Promise<QuoteDriver | undefined>;
  setDriver(driver: QuoteDriver): Promise<void>;
  listFunds(): Promise<Fund[]>;
  getFund(id: string): Promise<Fund | undefined>;
  listFilings(fundId: string): Promise<Filing[]>;
  latestFiling(fundId: string): Promise<Filing | undefined>;
  listAllLatestFilings(): Promise<Filing[]>;
  getCompany(ticker: string): Promise<Company | undefined>;
  listCompanies(): Promise<Company[]>;
  searchCompanies(q: string): Promise<Company[]>;
}

class DatabaseStorage implements IStorage {
  async getDriver(symbol: string): Promise<QuoteDriver | undefined> {
    const row = sqlite.prepare(
      "SELECT symbol, tag, sentence, sources, generated_at FROM quote_drivers WHERE symbol = ?",
    ).get(symbol) as { symbol: string; tag: string; sentence: string; sources: string; generated_at: string } | undefined;
    if (!row) return undefined;
    return {
      symbol: row.symbol,
      tag: row.tag,
      sentence: row.sentence,
      sources: JSON.parse(row.sources),
      generatedAt: row.generated_at,
    };
  }

  async setDriver(driver: QuoteDriver): Promise<void> {
    sqlite.prepare(
      "INSERT OR REPLACE INTO quote_drivers (symbol, tag, sentence, sources, generated_at) VALUES (?, ?, ?, ?, ?)",
    ).run(driver.symbol, driver.tag, driver.sentence, JSON.stringify(driver.sources), driver.generatedAt);
  }

  async listFunds() {
    const rows = db.select().from(funds).all();
    const order = new Map(FUNDS_SEED.map((f, i) => [f.id, i]));
    return rows.sort((a, b) => {
      const ai = order.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const bi = order.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      if (ai !== bi) return ai - bi;
      return a.name.localeCompare(b.name);
    });
  }
  async getFund(id: string) {
    return db.select().from(funds).where(eq(funds.id, id)).get();
  }
  async listFilings(fundId: string) {
    return db
      .select()
      .from(filings)
      .where(eq(filings.fundId, fundId))
      .orderBy(desc(filings.filedAt))
      .all();
  }
  async latestFiling(fundId: string) {
    return db
      .select()
      .from(filings)
      .where(eq(filings.fundId, fundId))
      .orderBy(desc(filings.filedAt))
      .limit(1)
      .get();
  }
  async listAllLatestFilings() {
    // Return one filing per fund, latest-by-filedAt.
    const all = db.select().from(filings).orderBy(desc(filings.filedAt)).all();
    const seen = new Set<string>();
    const out: Filing[] = [];
    for (const f of all) {
      if (seen.has(f.fundId)) continue;
      seen.add(f.fundId);
      out.push(f);
    }
    return out;
  }
  async getCompany(ticker: string) {
    return db
      .select()
      .from(companies)
      .where(eq(companies.ticker, ticker.toUpperCase()))
      .get();
  }
  async listCompanies() {
    return db.select().from(companies).orderBy(companies.name).all();
  }
  async searchCompanies(q: string) {
    const all = db.select().from(companies).all();
    const needle = q.trim().toLowerCase();
    if (!needle) return all.slice(0, 8);
    return all
      .filter(
        (c) =>
          c.ticker.toLowerCase().includes(needle) ||
          c.name.toLowerCase().includes(needle),
      )
      .slice(0, 12);
  }
}

export const storage = new DatabaseStorage();

/* ---------- Seed (idempotent) ---------- */

export function ensureSeed(): void {
  const insertFund = sqlite.prepare(
    "INSERT OR REPLACE INTO funds (id, name, manager, cik, aum, style) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const upsertFunds = sqlite.transaction((rows: Fund[]) => {
    for (const r of rows) insertFund.run(r.id, r.name, r.manager, r.cik, r.aum, r.style);
  });
  upsertFunds(FUNDS_SEED);

  // This is a demo/local seed store. Rebuilding filings on startup keeps
  // quarter-over-quarter examples deterministic as the seed universe evolves.
  sqlite.prepare("DELETE FROM filings").run();
  const ins = sqlite.prepare(
    "INSERT INTO filings (fund_id, period, filed_at, total_value, num_positions, positions) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const insertFilings = sqlite.transaction((rows: Omit<Filing, "id">[]) => {
    for (const r of rows)
      ins.run(r.fundId, r.period, r.filedAt, r.totalValue, r.numPositions, r.positions);
  });
  insertFilings([...FILINGS_SEED, ...FILINGS_PRIOR]);

  const cCount = sqlite.prepare("SELECT COUNT(*) AS n FROM companies").get() as { n: number };
  if (cCount.n === 0) {
    const ins = sqlite.prepare(
      "INSERT INTO companies (ticker, name, exchange, sector, industry, payload) VALUES (?, ?, ?, ?, ?, ?)",
    );
    const tx = sqlite.transaction((rows: typeof COMPANIES_SEED) => {
      for (const r of rows) {
        ins.run(
          r.meta.ticker,
          r.meta.name,
          r.meta.exchange,
          r.meta.sector,
          r.meta.industry,
          JSON.stringify(r.payload),
        );
      }
    });
    tx(COMPANIES_SEED);
  }
}

ensureSeed();
