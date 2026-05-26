import Anthropic from "@anthropic-ai/sdk";
import { Exa } from "exa-js";
import { storage } from "../storage";
import type { QuoteDriver, QuoteDriverSource } from "@shared/schema";

/* ----------------------------------------------------------------------
 * Quote Driver Service
 *
 * For each of the 7 tracked symbols, this service:
 *   1. Checks the SQLite cache — if < 2 hours old, returns cached result
 *   2. Searches Exa for recent articles explaining the move
 *   3. Sends the top snippets to Claude to synthesize:
 *        - tag:      ≤ 6 words shown inline on the tile
 *        - sentence: 1-2 sentences shown in the hover tooltip
 *   4. Persists the result and returns it
 *
 * If EXA_API_KEY or ANTHROPIC_API_KEY are missing, returns a graceful
 * placeholder so the UI degrades cleanly.
 * ---------------------------------------------------------------------- */

const CACHE_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

const INCLUDE_DOMAINS = [
  "bloomberg.com", "reuters.com", "wsj.com", "ft.com",
  "cnbc.com", "axios.com", "barrons.com", "marketwatch.com",
  "techcrunch.com", "semianalysis.com", "seekingalpha.com",
  "citriniresearch.com", "twitter.com", "x.com",
];

interface SymbolConfig {
  symbol: string;
  query: string;
  label: string;
}

const SYMBOL_CONFIGS: SymbolConfig[] = [
  { symbol: "SPX",   label: "S&P 500",       query: "why is S&P 500 moving today stock market drivers" },
  { symbol: "NDX",   label: "NASDAQ 100",    query: "why is NASDAQ 100 moving today tech stocks catalyst" },
  { symbol: "VIX",   label: "VIX",           query: "VIX volatility spike today what is driving fear gauge" },
  { symbol: "CL",    label: "WTI Crude Oil", query: "crude oil WTI price driver today OPEC supply demand" },
  { symbol: "GC",    label: "Gold",          query: "gold price moving today reason driver" },
  { symbol: "DXY",   label: "Dollar Index",  query: "dollar index DXY moving today why reason" },
  { symbol: "US10Y", label: "10Y Treasury",  query: "10 year treasury yield moving today reason why" },
];

function isFresh(generatedAt: string): boolean {
  return Date.now() - new Date(generatedAt).getTime() < CACHE_TTL_MS;
}

async function fetchDriverForSymbol(
  exa: InstanceType<typeof Exa>,
  anthropic: Anthropic,
  cfg: SymbolConfig,
): Promise<QuoteDriver> {
  // 1. Exa search
  const startDate = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
  const exaResult = await exa.searchAndContents(cfg.query, {
    numResults: 3,
    includeDomains: INCLUDE_DOMAINS,
    startPublishedDate: startDate,
    text: true,
  } as any);

  const results: Array<{ title: string; url: string; publishedDate?: string; text?: string }> =
    exaResult.results ?? [];

  const sources: QuoteDriverSource[] = results.map((r) => ({
    title: r.title ?? "Article",
    source: new URL(r.url).hostname.replace("www.", ""),
    url: r.url,
  }));

  const snippets = results
    .map((r, i) => `[${i + 1}] ${r.title}\n${r.text ?? ""}`)
    .join("\n\n");

  if (!snippets.trim()) {
    return {
      symbol: cfg.symbol,
      tag: "No recent driver found",
      sentence: "No relevant articles found in the last 48 hours.",
      sources: [],
      generatedAt: new Date().toISOString(),
    };
  }

  // 2. Claude synthesis
  const msg = await anthropic.messages.create({
    model: "claude-3-5-haiku-20241022",
    max_tokens: 200,
    system: `You are a terse financial analyst. Given news snippets, produce:
1. TAG: ≤ 6 words explaining the primary driver (e.g. "Fed hawkish, yields rising" or "Oil supply cut fears")
2. SENTENCE: 1-2 sentences with specifics. No filler phrases like "amid" or "as investors weigh". Be direct and concrete.

Output ONLY valid JSON: { "tag": "...", "sentence": "..." }`,
    messages: [
      {
        role: "user",
        content: `Asset: ${cfg.label}\n\nRecent news snippets:\n${snippets}\n\nRespond with JSON only.`,
      },
    ],
  });

  let tag = "Market moving";
  let sentence = "See linked sources for details.";

  try {
    const text = msg.content[0].type === "text" ? msg.content[0].text : "";
    const parsed = JSON.parse(text.trim());
    tag = parsed.tag ?? tag;
    sentence = parsed.sentence ?? sentence;
  } catch {
    // Claude returned non-JSON — use fallback
  }

  return {
    symbol: cfg.symbol,
    tag,
    sentence,
    sources,
    generatedAt: new Date().toISOString(),
  };
}

export async function getQuoteDrivers(): Promise<QuoteDriver[]> {
  const exaKey = process.env.EXA_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;

  if (!exaKey || !anthropicKey) {
    // Return placeholder drivers so the UI degrades gracefully
    return SYMBOL_CONFIGS.map((cfg) => ({
      symbol: cfg.symbol,
      tag: "Add EXA_API_KEY + ANTHROPIC_API_KEY",
      sentence: "Set EXA_API_KEY and ANTHROPIC_API_KEY environment variables to enable live market drivers.",
      sources: [],
      generatedAt: new Date().toISOString(),
    }));
  }

  const exa = new Exa(exaKey);
  const anthropic = new Anthropic({ apiKey: anthropicKey });

  const drivers: QuoteDriver[] = [];

  for (const cfg of SYMBOL_CONFIGS) {
    try {
      // Check cache first
      const cached = await storage.getDriver(cfg.symbol);
      if (cached && isFresh(cached.generatedAt)) {
        drivers.push(cached);
        continue;
      }

      // Fetch fresh
      const driver = await fetchDriverForSymbol(exa, anthropic, cfg);
      await storage.setDriver(driver);
      drivers.push(driver);
    } catch (err: any) {
      console.error(`[drivers] failed for ${cfg.symbol}:`, err?.message ?? err);
      // Return stale cache if available, else placeholder
      const stale = await storage.getDriver(cfg.symbol);
      drivers.push(stale ?? {
        symbol: cfg.symbol,
        tag: "Driver fetch failed",
        sentence: "Unable to fetch market driver. Check server logs.",
        sources: [],
        generatedAt: new Date().toISOString(),
      });
    }
  }

  return drivers;
}
