import type { Express } from "express";
import type { Server } from "node:http";
import { storage } from "./storage";

/* ----------------------------------------------------------------------
 * Project Hyperion API routes.
 *
 * Provider seam (search for "PROVIDER:" in seed files):
 *   - 13F filings:     data.sec.gov submissions polling
 *
 * No live API keys are required — all responses come from seeded data.
 * ---------------------------------------------------------------------- */

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  /* -------- Health -------- */
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", provider: "demo-seeded", time: new Date().toISOString() });
  });

  /* ============================
   *  13F INSTITUTIONAL TRACKER
   * ============================ */

  app.get("/api/funds", async (_req, res) => {
    res.json(await storage.listFunds());
  });

  app.get("/api/funds/:id", async (req, res) => {
    const fund = await storage.getFund(req.params.id);
    if (!fund) return res.status(404).json({ message: "Fund not found" });

    const filingsList = await storage.listFilings(fund.id);
    const latest = filingsList[0];
    const prior = filingsList[1];

    res.json({
      fund,
      filings: filingsList,
      latest,
      prior,
    });
  });

  // Snapshot used on the 13F overview row
  app.get("/api/13f/overview", async (_req, res) => {
    const funds = await storage.listFunds();
    const filings = await storage.listAllLatestFilings();
    const byFund = new Map(filings.map((f) => [f.fundId, f]));
    res.json(
      funds.map((f) => {
        const filing = byFund.get(f.id);
        const positions = filing ? JSON.parse(filing.positions) : [];
        const topPositions = positions.slice(0, 3).map((p: any) => p.ticker);
        const movers = positions.filter((p: any) => p.action === "new" || p.action === "exited").length;
        return {
          fund: f,
          period: filing?.period,
          filedAt: filing?.filedAt,
          totalValue: filing?.totalValue,
          numPositions: filing?.numPositions,
          topPositions,
          movers,
        };
      }),
    );
  });

  return httpServer;
}
