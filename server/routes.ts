import type { Express, Request, Response } from "express";
import type { Server } from "node:http";
import { storage } from "./storage";
import { getQuoteDrivers } from "./services/drivers";
import {
  QUOTES_SEED,
  quoteJitter,
  MACRO_BRIEF_SEED,
  POLICY_ITEMS_SEED,
  FED_WATCH_SEED,
  GEO_RISK_SEED,
  IPO_EVENTS_SEED,
  AI_NEWS_BRIEF_SEED,
  SEMI_TRACKER_SEED,
  CHOKE_POINTS_SEED,
  MODEL_LABS_SEED,
  AI_STACK,
} from "./seed/marketdata";

/* ----------------------------------------------------------------------
 * Project Hyperion API routes.
 *
 * Provider abstraction seams (search for "PROVIDER:" in seed files):
 *   - Market quotes:   yfinance / Polygon / IEX
 *   - News + brief:    NewsAPI / Bloomberg + Anthropic Claude synthesis
 *   - Policy watch:    whitehouse.gov RSS, USTR
 *   - Fed watch:       CME FedWatch + Fed press calendar
 *   - 13F filings:     data.sec.gov submissions polling
 *   - Fundamentals:    SEC EDGAR 10-K + analyst consensus aggregator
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
   *  TAB 1 — MACRO PULSE
   * ============================ */

  // Live-style market snapshot — trimmed to the 7 key symbols
  const KEY_SYMBOLS = new Set(["SPX", "NDX", "VIX", "CL", "GC", "DXY", "US10Y"]);
  app.get("/api/quotes", (_req, res) => {
    res.json(QUOTES_SEED.filter((q) => KEY_SYMBOLS.has(q.symbol)).map(quoteJitter));
  });

  // Quote drivers — Exa + Claude synthesis, cached 2h in SQLite
  app.get("/api/quotes/drivers", async (_req, res) => {
    try {
      const drivers = await getQuoteDrivers();
      res.json(drivers);
    } catch (err) {
      console.error("[routes] /api/quotes/drivers error:", err);
      res.status(500).json({ message: "Driver fetch failed" });
    }
  });

  // Macro brief (AI-synthesized; here seeded)
  app.get("/api/macro/brief", (_req, res) => {
    res.json(MACRO_BRIEF_SEED);
  });

  // Policy watch
  app.get("/api/macro/policy", (_req, res) => {
    res.json(POLICY_ITEMS_SEED);
  });

  // Fed watch (current rate + CME probabilities)
  app.get("/api/macro/fed", (_req, res) => {
    res.json(FED_WATCH_SEED);
  });

  // Geopolitical risk tracker
  app.get("/api/macro/geo", (_req, res) => {
    res.json(GEO_RISK_SEED);
  });

  // IPO calendar (next 30 days + recent)
  app.get("/api/macro/ipos", (_req, res) => {
    res.json(IPO_EVENTS_SEED);
  });

  /* ============================
   *  TAB 2 — AI & SEMICONDUCTOR INTEL
   * ============================ */

  app.get("/api/ai/stack", (_req, res) => res.json(AI_STACK));
  app.get("/api/ai/news", (_req, res) => res.json(AI_NEWS_BRIEF_SEED));
  app.get("/api/ai/semis", (_req, res) => res.json(SEMI_TRACKER_SEED));
  app.get("/api/ai/chokepoints", (_req, res) => res.json(CHOKE_POINTS_SEED));
  app.get("/api/ai/labs", (_req, res) => res.json(MODEL_LABS_SEED));

  /* ============================
   *  TAB 3 — 13F INSTITUTIONAL TRACKER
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

  /* ============================
   *  TAB 4 — BUSINESS FUNDAMENTALS
   * ============================ */

  app.get("/api/companies", async (_req, res) => {
    const all = await storage.listCompanies();
    res.json(
      all.map(({ payload: _payload, ...meta }) => meta), // strip heavy payload
    );
  });

  app.get("/api/companies/search", async (req: Request, res: Response) => {
    const q = (req.query.q as string) ?? "";
    const results = await storage.searchCompanies(q);
    res.json(
      results.map(({ payload: _payload, ...meta }) => meta),
    );
  });

  app.get("/api/companies/:ticker", async (req, res) => {
    const c = await storage.getCompany(req.params.ticker);
    if (!c) return res.status(404).json({ message: "Company not found" });
    const { payload, ...meta } = c;
    res.json({ ...meta, ...JSON.parse(payload) });
  });

  return httpServer;
}
