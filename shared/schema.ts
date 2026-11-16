import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

/* ----------------------------------------------------------------------
 * Project Hyperion — data schema
 *
 * The app is single-user and reads mostly from seeded "mock" data exposed
 * via API routes. We persist two things to SQLite so the user can
 * interact in a meaningful way:
 *
 *   - funds: 13F filing fund directory (prepopulated)
 *   - filings: parsed 13F filings + holdings (seeded snapshots)
 * ---------------------------------------------------------------------- */

export const funds = sqliteTable("funds", {
  id: text("id").primaryKey(),                  // e.g. "berkshire"
  name: text("name").notNull(),                 // "Bridgewater Associates"
  manager: text("manager").notNull(),           // "Warren Buffett"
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

export const insertFundSchema = createInsertSchema(funds);
export const insertFilingSchema = createInsertSchema(filings).omit({ id: true });

export type Fund = typeof funds.$inferSelect;
export type Filing = typeof filings.$inferSelect;
export type InsertFund = z.infer<typeof insertFundSchema>;
export type InsertFiling = z.infer<typeof insertFilingSchema>;
