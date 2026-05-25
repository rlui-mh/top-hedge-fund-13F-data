import type {
  Quote,
  MacroBrief,
  PolicyItem,
  FedWatch,
  GeoRisk,
  IpoEvent,
  AiNewsBriefItem,
  SemiCompanyCard,
  ChokePoint,
  ModelLab,
} from "@shared/schema";

/* ----------------------------------------------------------------------
 * Mock / seeded market data for Project Hyperion.
 *
 * IMPORTANT: All numeric values are demonstration data — not live prices.
 * The UI surfaces a "Demo data" badge wherever these values are displayed.
 *
 * Provider seams (search for "PROVIDER:" markers) describe where a real
 * data feed would plug in. Currently, these helpers add small bounded
 * jitter so the UI feels live during a session, but the base values are
 * stable seeds.
 * ---------------------------------------------------------------------- */

function spark(start: number, steps = 24, vol = 0.004): number[] {
  const out: number[] = [];
  let v = start;
  let seed = Math.floor(start * 100) || 1;
  for (let i = 0; i < steps; i++) {
    seed = (seed * 9301 + 49297) % 233280;
    const r = (seed / 233280 - 0.5) * 2;
    v = v * (1 + r * vol);
    out.push(+v.toFixed(2));
  }
  out[out.length - 1] = start; // anchor end to "current"
  return out;
}

const NOW = new Date().toISOString();

/* PROVIDER: yfinance / Polygon / IEX cloud */
export const QUOTES_SEED: Quote[] = [
  // Equity indices
  { symbol: "SPX",   name: "S&P 500",       group: "equity",    price: 5872.13, change: +14.21, changePct: +0.24, asOf: NOW, spark: spark(5872, 30, 0.003) },
  { symbol: "NDX",   name: "NASDAQ 100",    group: "equity",    price: 20834.55, change: +85.40, changePct: +0.41, asOf: NOW, spark: spark(20834, 30, 0.004) },
  { symbol: "DJI",   name: "Dow Jones",     group: "equity",    price: 42124.65, change: -45.12, changePct: -0.11, asOf: NOW, spark: spark(42124, 30, 0.0025) },
  { symbol: "RUT",   name: "Russell 2000",  group: "equity",    price: 2284.10, change: +6.18, changePct: +0.27, asOf: NOW, spark: spark(2284, 30, 0.005) },
  { symbol: "VIX",   name: "CBOE VIX",      group: "equity",    price: 14.62,  change: -0.31, changePct: -2.08, asOf: NOW, spark: spark(14.6, 30, 0.02) },

  // Commodities
  { symbol: "CL",    name: "WTI Crude",     group: "commodity", price: 71.84,  change: +0.62, changePct: +0.87, unit: "$/bbl", asOf: NOW, spark: spark(71.8, 30, 0.008) },
  { symbol: "BZ",    name: "Brent Crude",   group: "commodity", price: 75.42,  change: +0.58, changePct: +0.78, unit: "$/bbl", asOf: NOW, spark: spark(75.4, 30, 0.008) },
  { symbol: "NG",    name: "Natural Gas",   group: "commodity", price: 3.142,  change: -0.075, changePct: -2.33, unit: "$/MMBtu", asOf: NOW, spark: spark(3.14, 30, 0.02) },
  { symbol: "GC",    name: "Gold",          group: "commodity", price: 2664.30, change: +12.40, changePct: +0.47, unit: "$/oz", asOf: NOW, spark: spark(2664, 30, 0.005) },
  { symbol: "HG",    name: "Copper",        group: "commodity", price: 4.214,  change: -0.018, changePct: -0.42, unit: "$/lb", asOf: NOW, spark: spark(4.21, 30, 0.006) },

  // FX
  { symbol: "DXY",   name: "Dollar Index",  group: "fx",        price: 106.84, change: +0.18, changePct: +0.17, asOf: NOW, spark: spark(106.8, 30, 0.002) },
  { symbol: "EURUSD",name: "EUR / USD",     group: "fx",        price: 1.0512, change: -0.0024, changePct: -0.23, asOf: NOW, spark: spark(1.05, 30, 0.0025) },
  { symbol: "USDJPY",name: "USD / JPY",     group: "fx",        price: 154.62, change: +0.42, changePct: +0.27, asOf: NOW, spark: spark(154.6, 30, 0.0025) },
  { symbol: "USDCNY",name: "USD / CNY",     group: "fx",        price: 7.2484, change: +0.0084, changePct: +0.12, asOf: NOW, spark: spark(7.25, 30, 0.0015) },

  // Rates
  { symbol: "US10Y", name: "10Y Treasury",  group: "rates",     price: 4.428,  change: +0.034, changePct: +0.77, unit: "%", asOf: NOW, spark: spark(4.43, 30, 0.004) },
  { symbol: "US2Y",  name: "2Y Treasury",   group: "rates",     price: 4.298,  change: +0.018, changePct: +0.42, unit: "%", asOf: NOW, spark: spark(4.30, 30, 0.003) },
  { symbol: "US30Y", name: "30Y Treasury",  group: "rates",     price: 4.622,  change: +0.026, changePct: +0.57, unit: "%", asOf: NOW, spark: spark(4.62, 30, 0.004) },
];

export function quoteJitter(q: Quote): Quote {
  // Lightweight bounded drift so the dashboard "lives" without being misleading.
  const drift = (Math.random() - 0.5) * 0.0015;
  const newPrice = +(q.price * (1 + drift)).toFixed(q.price < 10 ? 4 : 2);
  return {
    ...q,
    price: newPrice,
    change: +(q.change + newPrice - q.price).toFixed(2),
    changePct: +(((newPrice - (q.price - q.change)) / (q.price - q.change)) * 100).toFixed(2),
    asOf: new Date().toISOString(),
  };
}

/* PROVIDER: Anthropic Claude — sonnet synthesis over EDGAR + news feeds */
export const MACRO_BRIEF_SEED: MacroBrief = {
  generatedAt: NOW,
  model: "claude-sonnet-4.5 (demo)",
  sections: [
    {
      heading: "Global Markets",
      body:
        "Risk assets opened bid as US equity futures pushed higher overnight on continued optimism around the holiday consumer print and softening implied volatility. The S&P 500 is testing the upper edge of its three-week range, with breadth narrow — semiconductors and large-cap tech are doing the heavy lifting while small caps have lagged. European indices were mixed; the DAX held a small gain on German factory orders, while the CAC slipped on softer luxury demand commentary. In Asia, the Nikkei pushed higher on a weaker yen, while mainland Chinese indices were flat-to-down as investors continued to price in the impact of incoming US tariff threats.",
      citations: [
        { title: "S&P 500 narrow leadership", source: "Bloomberg",       url: "https://www.bloomberg.com/markets" },
        { title: "Asia overnight wrap",       source: "Reuters Markets", url: "https://www.reuters.com/markets/asia/" },
      ],
    },
    {
      heading: "US Economy",
      body:
        "The data tape is leaning slightly higher-for-longer. Last week's PCE print came in firm, with core PCE running at a 2.8% annualized pace and services ex-housing sticky. Initial claims continue to trend at the lower end of the post-pandemic range, suggesting the labor market is normalizing rather than cracking. Fed funds futures now imply roughly 35 bps of cuts through year-end, down from over 60 bps a month ago. Watch this week's ISM Services print and the Friday payrolls report — a strong household-survey print would likely push the curve to bear-flatten further.",
      citations: [
        { title: "Core PCE 2.8% YoY", source: "BEA",                       url: "https://www.bea.gov/data/personal-consumption-expenditures-price-index" },
        { title: "CME FedWatch tool", source: "CME Group",                  url: "https://www.cmegroup.com/markets/interest-rates/cme-fedwatch-tool.html" },
      ],
    },
    {
      heading: "Geopolitics",
      body:
        "Tariff headline risk continues to dominate cross-asset positioning. Reporting suggests the incoming administration is preparing day-one executive orders targeting selected Chinese imports, with carve-outs under negotiation for advanced semiconductors and certain pharmaceutical inputs. In Europe, Eastern European energy markets are watching for a winter cold snap with storage levels somewhat below the five-year average. Middle East tensions remain elevated; shipping diversions through the Red Sea continue to add roughly 10-14 days to Asia-Europe routes, with container rates ~38% above the year-ago baseline.",
      citations: [
        { title: "Tariff EO drafts circulating", source: "WSJ",         url: "https://www.wsj.com/politics/policy" },
        { title: "Red Sea shipping diversions",  source: "FT",          url: "https://www.ft.com/shipping" },
      ],
    },
    {
      heading: "Commodities",
      body:
        "Crude is grinding higher on tighter near-term supply expectations and the threat of expanded sanctions enforcement on Russian crude flows. WTI is mid-range at $71-72; the spec community remains net long but well off summer highs. Natural gas has given back some of last week's cold-weather pop. Gold continues its slow grind higher against a backdrop of central bank buying and rotational hedging — the metal is now within 2% of its all-time high despite a firmer dollar. Copper, by contrast, is rangebound as Chinese demand signals stay mixed.",
      citations: [
        { title: "EIA weekly petroleum",     source: "EIA",       url: "https://www.eia.gov/petroleum/weekly/" },
        { title: "LBMA gold market commentary", source: "LBMA",   url: "https://www.lbma.org.uk/" },
      ],
    },
  ],
};

/* PROVIDER: whitehouse.gov RSS, USTR.gov, Fed press releases */
export const POLICY_ITEMS_SEED: PolicyItem[] = [
  {
    id: "wh-001",
    date: new Date(Date.now() - 6 * 3600_000).toISOString(),
    source: "White House",
    headline: "Press secretary signals 10% additional China tariff under review",
    summary: "Daily briefing referenced a draft executive order authorizing an additional 10% across-the-board tariff on Chinese imports, with national-security carve-outs.",
    category: "Tariff",
    impact: "high",
  },
  {
    id: "ustr-014",
    date: new Date(Date.now() - 22 * 3600_000).toISOString(),
    source: "USTR",
    headline: "Section 301 review opened on advanced packaging substrates",
    summary: "USTR opened a Section 301 review covering ABF substrate and CoWoS-class packaging inputs from selected non-allied jurisdictions. Comment window: 60 days.",
    category: "Trade",
    impact: "high",
  },
  {
    id: "fed-007",
    date: new Date(Date.now() - 32 * 3600_000).toISOString(),
    source: "Federal Reserve",
    headline: "Williams: 'modestly restrictive' stance appropriate near-term",
    summary: "NY Fed President characterized current policy as 'modestly restrictive' and said the disinflation path remains 'bumpy but intact'.",
    category: "Fed",
    impact: "medium",
  },
  {
    id: "wh-002",
    date: new Date(Date.now() - 56 * 3600_000).toISOString(),
    source: "White House",
    headline: "Executive order extends BIS export controls on HBM3E to additional entities",
    summary: "Two additional Chinese fabless entities added to the BIS Entity List; license-required for HBM3E and successor stacks.",
    category: "Executive Order",
    impact: "high",
  },
  {
    id: "wh-003",
    date: new Date(Date.now() - 80 * 3600_000).toISOString(),
    source: "White House",
    headline: "Statement on Mexico/Canada tariff timeline",
    summary: "President reiterated intent to impose 25% tariff on Mexico and Canada goods 'on day one' absent negotiated remediation on fentanyl flows.",
    category: "Statement",
    impact: "medium",
  },
];

/* PROVIDER: CME FedWatch + Fed press calendar */
export const FED_WATCH_SEED: FedWatch = {
  currentRate: "4.25 – 4.50%",
  nextMeeting: new Date(Date.now() + 31 * 86_400_000).toISOString(),
  probabilities: [
    { outcome: "Hold @ 4.25–4.50%",     pct: 62 },
    { outcome: "Cut 25 bps to 4.00–4.25%", pct: 33 },
    { outcome: "Cut 50 bps to 3.75–4.00%", pct: 4 },
    { outcome: "Hike 25 bps",            pct: 1 },
  ],
};

/* PROVIDER: GDELT, ACLED, Geopolitical Risk Index */
export const GEO_RISK_SEED: GeoRisk[] = [
  { region: "Red Sea / Bab-el-Mandeb", level: "elevated", summary: "Shipping diversions continue; box rates +38% YoY", delta: +12 },
  { region: "Taiwan Strait",            level: "elevated", summary: "PLA exercises persistent; chip-supply tail risk", delta: +4 },
  { region: "Eastern Europe",           level: "high",     summary: "Winter campaign intensifies; energy stress moderate", delta: +6 },
  { region: "Korean Peninsula",         level: "moderate", summary: "Heightened DPRK rhetoric; markets discount", delta: +2 },
  { region: "South China Sea",          level: "moderate", summary: "Standoff at Second Thomas Shoal continues", delta: -1 },
  { region: "Iran / Levant",            level: "high",     summary: "Proxy operations active; oil risk premium ~$4", delta: +3 },
];

/* PROVIDER: NASDAQ/NYSE IPO calendar */
export const IPO_EVENTS_SEED: IpoEvent[] = [
  { ticker: "VENA", name: "Venator Logistics",   date: new Date(Date.now() + 3 * 86_400_000).toISOString(),  priceRange: "$18–$21", expectedRaise: "$420M", exchange: "NYSE",  status: "upcoming" },
  { ticker: "QSEM", name: "QuantSemi Inc.",       date: new Date(Date.now() + 8 * 86_400_000).toISOString(),  priceRange: "$24–$28", expectedRaise: "$1.1B", exchange: "NASDAQ", status: "upcoming" },
  { ticker: "ARBO", name: "Arboreal Bio",         date: new Date(Date.now() + 14 * 86_400_000).toISOString(), priceRange: "$15–$17", expectedRaise: "$280M", exchange: "NASDAQ", status: "upcoming" },
  { ticker: "HLIO", name: "Helios Energy Storage",date: new Date(Date.now() + 22 * 86_400_000).toISOString(), priceRange: "$22–$26", expectedRaise: "$640M", exchange: "NYSE",  status: "upcoming" },
  { ticker: "NMBL", name: "Nimble Health AI",     date: new Date(Date.now() + 26 * 86_400_000).toISOString(), priceRange: "$11–$13", expectedRaise: "$190M", exchange: "NASDAQ", status: "upcoming" },
  // Recent
  { ticker: "STRT", name: "Stratos Robotics",     date: new Date(Date.now() - 5 * 86_400_000).toISOString(),  priceRange: "$20",     expectedRaise: "$540M", exchange: "NASDAQ", status: "priced" },
  { ticker: "VRDA", name: "Verdant Materials",    date: new Date(Date.now() - 12 * 86_400_000).toISOString(), priceRange: "$17",     expectedRaise: "$310M", exchange: "NYSE",  status: "recent" },
  { ticker: "ION",  name: "Ionic Power",          date: new Date(Date.now() - 21 * 86_400_000).toISOString(), priceRange: "$15",     expectedRaise: "$220M", exchange: "NYSE",  status: "recent" },
];

/* PROVIDER: NewsAPI / Bloomberg / Reuters + Claude synthesis */
export const AI_NEWS_BRIEF_SEED: AiNewsBriefItem[] = [
  {
    headline: "OpenAI is reportedly close to a deal that values it at ~$340B",
    summary:
      "Reporting suggests a tender offer at a $340B valuation, up from $157B in October. Demand is said to be heavily oversubscribed despite governance overhang.",
    citations: [
      { source: "WSJ",       url: "https://www.wsj.com/tech/ai" },
      { source: "Bloomberg", url: "https://www.bloomberg.com/news" },
    ],
  },
  {
    headline: "NVIDIA's Blackwell ramp on track; HBM remains the constraint",
    summary:
      "Channel checks suggest Blackwell B200 module yields are stabilizing; HBM3E allocation, not GPU silicon, is the active 2025 bottleneck. SK hynix maintains a structural lead on HBM3E shipments.",
    citations: [
      { source: "Reuters",   url: "https://www.reuters.com/technology" },
      { source: "Nikkei",    url: "https://asia.nikkei.com/Business/Tech" },
    ],
  },
  {
    headline: "Anthropic ships Claude 4.5 Sonnet with extended-thinking by default",
    summary:
      "Anthropic released Claude 4.5 Sonnet, surfacing the extended-thinking mode previously gated behind a flag. Pricing held flat. Coding and agentic-task benchmarks lead the field.",
    citations: [
      { source: "Anthropic", url: "https://www.anthropic.com/news" },
    ],
  },
  {
    headline: "BIS broadens HBM export-control net, exempts allied fabs",
    summary:
      "The Bureau of Industry and Security expanded the HBM control regime; allied-jurisdiction fabs (Korea, Taiwan, Japan) retain license-exception eligibility. Mainland Chinese fabless entities face new sub-license requirements.",
    citations: [
      { source: "BIS",       url: "https://www.bis.doc.gov/" },
      { source: "FT",        url: "https://www.ft.com/semiconductors" },
    ],
  },
  {
    headline: "TSMC raises 2nm capex guide; Arizona N2 production slips to late-2026",
    summary:
      "TSMC's analyst day signaled accelerated 2nm capex, with Arizona N2 mass production now targeting late-2026 — a roughly two-quarter slip from prior guidance.",
    citations: [
      { source: "TSMC IR",   url: "https://investor.tsmc.com/english" },
    ],
  },
];

/* PROVIDER: IR feeds + analyst consensus aggregator */
export const SEMI_TRACKER_SEED: SemiCompanyCard[] = [
  { ticker: "NVDA", name: "NVIDIA",   price: 142.18, changePct: +1.84, marketCap: "$3.49T", consensus: { rating: "Buy",  pt: 175 }, earningsNote: "DC revenue +112% YoY",       milestone: "Blackwell B200 GA",        exportExposure: "high" },
  { ticker: "AMD",  name: "AMD",      price: 122.40, changePct: +0.74, marketCap: "$198B",  consensus: { rating: "Buy",  pt: 165 }, earningsNote: "MI300X bookings ramp",     milestone: "MI325X sampling",          exportExposure: "high" },
  { ticker: "INTC", name: "Intel",    price: 21.84,  changePct: -1.24, marketCap: "$94B",   consensus: { rating: "Hold", pt: 25  }, earningsNote: "Foundry losses widening",   milestone: "18A pilot wafers",          exportExposure: "medium" },
  { ticker: "TSM",  name: "TSMC",     price: 184.20, changePct: +0.42, marketCap: "$955B",  consensus: { rating: "Buy",  pt: 215 }, earningsNote: "3nm utilization full",      milestone: "Arizona N4 yields parity",  exportExposure: "high" },
  { ticker: "ASML", name: "ASML",     price: 692.30, changePct: -0.18, marketCap: "$272B",  consensus: { rating: "Buy",  pt: 830 }, earningsNote: "Order book +35% QoQ",      milestone: "High-NA EUV at 2 customers", exportExposure: "high" },
  { ticker: "AVGO", name: "Broadcom", price: 224.80, changePct: +1.10, marketCap: "$1.05T", consensus: { rating: "Buy",  pt: 250 }, earningsNote: "AI custom-silicon $12B run-rate", milestone: "3.5D packaging at hyperscaler", exportExposure: "medium" },
  { ticker: "MRVL", name: "Marvell",  price: 118.40, changePct: +0.92, marketCap: "$102B",  consensus: { rating: "Buy",  pt: 130 }, earningsNote: "ASIC pipeline reaccelerating", milestone: "Custom AI ASIC ramp at AWS", exportExposure: "medium" },
  { ticker: "QCOM", name: "Qualcomm", price: 158.20, changePct: +0.15, marketCap: "$175B",  consensus: { rating: "Hold", pt: 170 }, earningsNote: "Auto +68% YoY",            milestone: "PC Snapdragon X attach",   exportExposure: "medium" },
  { ticker: "005930.KS", name: "Samsung", price: 53400, changePct: -0.34, marketCap: "$310B", consensus: { rating: "Hold", pt: 70000 }, earningsNote: "HBM3E qualification lag at NVDA", milestone: "HBM3E 12-Hi sampling", exportExposure: "medium" },
];

/* PROVIDER: industry research + manual curation */
export const CHOKE_POINTS_SEED: ChokePoint[] = [
  { area: "EUV Lithography (incl. High-NA)", controllingPlayer: "ASML",         share: 100, risk: "extreme", note: "Monopoly. High-NA shipments gating ≤2nm." },
  { area: "Advanced HBM (HBM3E, HBM4)",       controllingPlayer: "SK hynix",     share: 52,  risk: "high",    note: "Samsung trailing on NVIDIA qualifications." },
  { area: "Leading-edge logic (≤3nm)",         controllingPlayer: "TSMC",         share: 92,  risk: "extreme", note: "Single-region concentration; Arizona ramp gradual." },
  { area: "Advanced packaging (CoWoS)",        controllingPlayer: "TSMC",         share: 65,  risk: "high",    note: "Capacity has tripled YoY; still oversubscribed." },
  { area: "Photoresist / ArF immersion",       controllingPlayer: "JSR / TOK",    share: 70,  risk: "moderate",note: "Japan-concentrated; multi-source progressing." },
  { area: "Substrates (ABF)",                  controllingPlayer: "Ibiden / UMTC",share: 75,  risk: "moderate",note: "AI accelerator demand structurally elevated." },
];

/* PROVIDER: model lab IR pages / press releases */
export const MODEL_LABS_SEED: ModelLab[] = [
  { name: "OpenAI",         flagship: "GPT-5 / o-series",    releaseCadence: "Quarterly",  recent: "o3 release; agentic mode public",  focus: "Reasoning, agents, multimodal" },
  { name: "Anthropic",      flagship: "Claude 4.5 Sonnet",   releaseCadence: "Quarterly",  recent: "Extended thinking GA",            focus: "Coding, safety, enterprise" },
  { name: "Google DeepMind",flagship: "Gemini 2.5 Pro",      releaseCadence: "Bi-monthly", recent: "Native 1M context everywhere",    focus: "Long-context, multimodal, scientific" },
  { name: "Meta AI",        flagship: "Llama 4",             releaseCadence: "Semi-annual",recent: "Llama 4 Behemoth previewed",      focus: "Open weights, on-device" },
  { name: "xAI",            flagship: "Grok 3",              releaseCadence: "Quarterly",  recent: "Colossus 200k H100 cluster live", focus: "Realtime + X integration" },
  { name: "Mistral",        flagship: "Mistral Large 2",     releaseCadence: "Bi-monthly", recent: "Codestral 2 release",             focus: "Open weights, European sovereignty" },
];

/* Value capture / stack overview — used in AI tab persistent panel */
export const AI_STACK = [
  { layer: "Data",        margin: "Variable",    concentration: "Fragmenting",   compressionRisk: "low",    note: "Scarce high-quality data → leverage shifts to data-labelers, licensing deals (Reddit, FT, AP, Stack)." },
  { layer: "Compute",     margin: "75%+ gross",  concentration: "Extreme",       compressionRisk: "low",    note: "NVIDIA + TSMC + ASML extracting almost all rent. HBM is the second-order bottleneck." },
  { layer: "Cloud Infra", margin: "30-40% op",   concentration: "High",          compressionRisk: "medium", note: "AWS/Azure/GCP differentiating on custom silicon (Trainium, MAIA, TPU); margin pressure rising." },
  { layer: "Models",      margin: "Negative→neutral", concentration: "Oligopoly", compressionRisk: "high",  note: "Frontier model economics still poor at inference scale; cost-per-token falling 5-10x/yr." },
  { layer: "Applications",margin: "Wide range",  concentration: "Fragmenting",   compressionRisk: "medium", note: "Distribution + workflow lock-in matters more than model choice. Vertical wedges are real." },
] as const;

export type AiStackLayer = (typeof AI_STACK)[number];
