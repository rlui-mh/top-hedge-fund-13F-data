import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

/* ----------------------------------------------------------------------
 * Project Hyperion — data schema
 *
 * The app is single-user and reads mostly from seeded "mock" data exposed
 * via API routes. We persist three things to SQLite so the user can
 * interact in a meaningful way:
 *
 *   - funds: 13F filing fund directory (prepopulated)
 *   - filings: parsed 13F filings + holdings (seeded snapshots)
 *   - companies: company fundamentals registry (seeded)
 *
 * Live market quotes / news / Fed data are returned by route handlers
 * from seeded JSON sources with clear provider-seam abstractions —
 * not persisted in SQLite.
 * ---------------------------------------------------------------------- */

export const funds = sqliteTable("funds", {
  id: text("id").primaryKey(),                  // e.g. "bridgewater"
  name: text("name").notNull(),                 // "Bridgewater Associates"
  manager: text("manager").notNull(),           // "Ray Dalio"
  cik: text("cik").notNull(),                   // SEC CIK (zero-padded)
  aum: text("aum").notNull(),                   // display string ("$152B")
  style: text("style").notNull(),               // "Global Macro" etc.
});

export const filings = sqliteTable("filings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  fundId: text("fund_id").notNull().references(() => funds.id),
  period: text("period").notNull(),             // "2024-Q4"
  filedAt: text("filed_at").notNull(),          // ISO date
  totalValue: real("total_value").notNull(),    // total reported value USD
  numPositions: integer("num_positions").notNull(),
  /* JSON-serialized positions:
     [{ ticker, name, value, shares, weight, change, action }]
     action: "new" | "increased" | "decreased" | "exited" | "unchanged"
  */
  positions: text("positions").notNull(),
});

export const companies = sqliteTable("companies", {
  ticker: text("ticker").primaryKey(),
  name: text("name").notNull(),
  exchange: text("exchange").notNull(),
  sector: text("sector").notNull(),
  industry: text("industry").notNull(),
  /* JSON payload with full company intelligence package */
  payload: text("payload").notNull(),
});

export const insertFundSchema = createInsertSchema(funds);
export const insertFilingSchema = createInsertSchema(filings).omit({ id: true });
export const insertCompanySchema = createInsertSchema(companies);

export type Fund = typeof funds.$inferSelect;
export type Filing = typeof filings.$inferSelect;
export type Company = typeof companies.$inferSelect;
export type InsertFund = z.infer<typeof insertFundSchema>;
export type InsertFiling = z.infer<typeof insertFilingSchema>;
export type InsertCompany = z.infer<typeof insertCompanySchema>;

/* ------- Quote driver cache (persisted, 2-hour TTL) ------- */

export interface QuoteDriverSource {
  title: string;
  source: string;
  url: string;
}

export interface QuoteDriver {
  symbol: string;
  tag: string;           // ≤ 6 words shown inline on the tile
  sentence: string;      // 1-2 sentence shown in the hover tooltip
  sources: QuoteDriverSource[];
  generatedAt: string;   // ISO — cached for 2 hours
}

/* ------- Wire-format types for non-persisted API responses ------- */

export interface Quote {
  symbol: string;
  name: string;
  group: "equity" | "commodity" | "fx" | "rates" | "crypto";
  price: number;
  change: number;        // absolute change
  changePct: number;     // %
  unit?: string;         // "$/bbl", "%", "bps"
  asOf: string;          // ISO
  spark?: number[];      // small intraday/historical series
}

export interface MacroBriefSection {
  heading: string;
  body: string;
  citations: { title: string; source: string; url: string }[];
}

export interface MacroBrief {
  generatedAt: string;
  model: string;
  sections: MacroBriefSection[];
}

export interface PolicyItem {
  id: string;
  date: string;
  source: string;        // "White House", "USTR", etc.
  headline: string;
  summary: string;
  category: "Tariff" | "Statement" | "Executive Order" | "Trade" | "Fed";
  impact: "high" | "medium" | "low";
}

export interface FedWatch {
  currentRate: string;        // "4.25-4.50%"
  nextMeeting: string;        // ISO
  probabilities: { outcome: string; pct: number }[];
}

export interface GeoRisk {
  region: string;
  level: "elevated" | "high" | "extreme" | "moderate";
  summary: string;
  delta: number;              // 30-day risk score delta
}

export interface IpoEvent {
  ticker: string;
  name: string;
  date: string;
  priceRange: string;
  expectedRaise: string;
  exchange: string;
  status: "upcoming" | "priced" | "recent";
}

export interface AiNewsBriefItem {
  headline: string;
  summary: string;
  citations: { source: string; url: string }[];
}

export interface SemiCompanyCard {
  ticker: string;
  name: string;
  price: number;
  changePct: number;
  marketCap: string;
  consensus: { rating: "Buy" | "Hold" | "Sell"; pt: number };
  earningsNote: string;
  milestone: string;
  exportExposure: "high" | "medium" | "low";
}

export interface ChokePoint {
  area: string;
  controllingPlayer: string;
  share: number;       // 0-100
  risk: "extreme" | "high" | "moderate";
  note: string;
}

export interface ModelLab {
  name: string;
  flagship: string;
  releaseCadence: string;
  recent: string;
  focus: string;
}
