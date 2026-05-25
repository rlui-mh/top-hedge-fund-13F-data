import type { Company } from "@shared/schema";

/* ----------------------------------------------------------------------
 * Company fundamentals seed.
 * PROVIDER: SEC EDGAR (10-K Section 1, Section 1A, MD&A) +
 *           yfinance/Polygon quotes + analyst consensus aggregator +
 *           Claude synthesis for bear/bull, competitive landscape.
 * ---------------------------------------------------------------------- */

export interface CompanyPayload {
  marketCap: string;
  pe: string;
  evEbitda: string;
  ttmRevenue: string;
  grossMargin: string;
  operatingMargin: string;
  netMargin: string;
  high52w: number;
  low52w: number;
  price: number;
  changePct: number;
  analystConsensus: {
    rating: "Strong Buy" | "Buy" | "Hold" | "Sell";
    pt: number;
    upside: number;          // %
    coverage: number;        // # analysts
  };
  industryBrief: string;     // 10-K-language grounded
  competitiveLandscape: string;
  competitors: {
    ticker: string;
    name: string;
    marketCap: string;
    revenue: string;
    grossMargin: string;
    pe: string;
  }[];
  positionAssessment: string;
  moat: { dimension: string; rating: "Strong" | "Moderate" | "Limited"; note: string }[];
  risks: { title: string; severity: "high" | "medium" | "low"; note: string }[];
  strategicMoves: { quarter: string; headline: string; detail: string }[];
  revenueTrend: { period: string; revenue: number; netIncome: number }[];
  marginTrend: { period: string; gross: number; operating: number; net: number }[];
  bearCase: string[];
  bullCase: string[];
}

export const COMPANIES_SEED: { meta: Omit<Company, "payload">; payload: CompanyPayload }[] = [
  {
    meta: { ticker: "NVDA", name: "NVIDIA Corporation", exchange: "NASDAQ", sector: "Information Technology", industry: "Semiconductors" },
    payload: {
      marketCap: "$3.49T", pe: "54.8", evEbitda: "42.1", ttmRevenue: "$113.3B",
      grossMargin: "75.0%", operatingMargin: "62.4%", netMargin: "55.7%",
      high52w: 152.89, low52w: 47.32, price: 142.18, changePct: +1.84,
      analystConsensus: { rating: "Strong Buy", pt: 175, upside: +23.1, coverage: 58 },
      industryBrief:
        "NVIDIA designs accelerated-computing platforms — GPUs, networking (post-Mellanox), and a deepening systems-software stack (CUDA, cuDNN, TensorRT, NIM, Dynamo) — that together monetize as a vertically integrated AI compute platform. The Company's 10-K characterizes its strategy as platform-led: hardware accelerated by software, sold increasingly as systems (DGX, HGX, GB200 NVL72) rather than discrete chips. Revenue concentration sits in Data Center (~88% of FY25 LTM), with Gaming, Pro Viz, and Auto as growth-optionality verticals.",
      competitiveLandscape:
        "In its 10-K, NVIDIA explicitly names AMD, Intel, custom silicon programs at Google (TPU), Amazon (Trainium, Inferentia), Microsoft (MAIA), and Meta (MTIA) as competitive threats. The Company further calls out 'export controls' as a material risk to its addressable market in China.",
      competitors: [
        { ticker: "AMD",  name: "AMD",      marketCap: "$198B",  revenue: "$24.3B", grossMargin: "49.4%", pe: "112.4" },
        { ticker: "INTC", name: "Intel",    marketCap: "$94B",   revenue: "$54.2B", grossMargin: "39.2%", pe: "n/m"  },
        { ticker: "AVGO", name: "Broadcom", marketCap: "$1.05T", revenue: "$51.6B", grossMargin: "62.8%", pe: "60.1" },
        { ticker: "MRVL", name: "Marvell",  marketCap: "$102B",  revenue: "$5.5B",  grossMargin: "45.9%", pe: "92.3" },
      ],
      positionAssessment:
        "Dominant. NVIDIA combines a multi-year silicon advantage with an unrivaled software moat (CUDA install base, training/inference toolchain) and is shifting toward systems-level lock-in via NVLink, Spectrum-X, and the NIM microservices stack. Margin durability is real but predicated on (a) HBM supply not catastrophically loosening, (b) hyperscaler ASIC programs taking workload share more slowly than Wall Street fears, and (c) export-control regime stability.",
      moat: [
        { dimension: "Software ecosystem (CUDA)", rating: "Strong",   note: "15+ years of compounding developer adoption; near-zero substitution at scale." },
        { dimension: "Performance per watt",       rating: "Strong",   note: "Blackwell and Rubin roadmap maintains 1+ generation lead at the rack level." },
        { dimension: "Systems integration",         rating: "Strong",   note: "NVLink + Spectrum-X + InfiniBand creates rack-level switching costs." },
        { dimension: "Supply allocation power",     rating: "Strong",   note: "Allocation drives customer behavior; capacity-constrained for foreseeable future." },
        { dimension: "Open-source headroom",        rating: "Moderate", note: "ROCm and Triton/MAX gaining slowly; pressure builds at inference long-tail." },
      ],
      risks: [
        { title: "Hyperscaler ASIC migration",   severity: "high",   note: "Trainium2/MAIA/TPUv5 already taking workload at meaningful scale." },
        { title: "Export-control regime",         severity: "high",   note: "Tighter or sub-export-license regime would impair China addressable market materially." },
        { title: "HBM supply normalization",      severity: "medium", note: "If HBM constraints ease faster than demand grows, GPU ASP power compresses." },
        { title: "Inference cost compression",    severity: "medium", note: "Inference dollar-per-token down 5-10x/yr; long-term unit economics under pressure." },
        { title: "Customer concentration",        severity: "medium", note: "Top 4 customers ~40% of Data Center revenue per 10-K disclosures." },
      ],
      strategicMoves: [
        { quarter: "Q4 FY25 (latest)", headline: "GB200 NVL72 ramp; Blackwell GA",   detail: "Production ramp on schedule; supply allocated through CY25." },
        { quarter: "Q3 FY25",          headline: "Rubin platform pre-disclosed",       detail: "Roadmap accelerated; ~12 month cadence reaffirmed." },
        { quarter: "Q2 FY25",          headline: "Spectrum-X for sovereign AI",        detail: "Sovereign cloud customers announced (FR, IT, JP)." },
        { quarter: "Q1 FY25",          headline: "NIM microservices launch",           detail: "Productizes inference; enterprise pricing established." },
      ],
      revenueTrend: [
        { period: "FY22", revenue: 26.9, netIncome:  9.8 },
        { period: "FY23", revenue: 26.97, netIncome: 4.4 },
        { period: "FY24", revenue: 60.9, netIncome: 29.8 },
        { period: "FY25 LTM", revenue: 113.3, netIncome: 63.1 },
      ],
      marginTrend: [
        { period: "FY22",     gross: 64.9, operating: 37.3, net: 36.2 },
        { period: "FY23",     gross: 56.9, operating: 15.7, net: 16.2 },
        { period: "FY24",     gross: 72.7, operating: 54.1, net: 48.9 },
        { period: "FY25 LTM", gross: 75.0, operating: 62.4, net: 55.7 },
      ],
      bullCase: [
        "AI capex super-cycle has 3+ years of incremental hyperscaler + sovereign demand still to compound.",
        "Blackwell and Rubin maintain a 1+ generation perf/$ lead at the rack level; ASIC programs displace tail workloads, not the frontier.",
        "Software monetization (NIM, Omniverse, enterprise CUDA) is a non-trivial second leg with structurally higher margins.",
        "Spectrum-X networking + NVLink switch are the real moat — increasingly hard to disaggregate the rack.",
        "Sovereign AI is a multi-year, capex-funded TAM that's still nascent.",
      ],
      bearCase: [
        "Inference economics deteriorate faster than training expands; the GPU layer becomes a high-throughput commodity faster than expected.",
        "Hyperscaler ASICs (Trainium, MAIA, TPU) compound at >35%/yr; share at the frontier slips from ~90% to ~70% over 3 years.",
        "Export-control regime tightens further; China data-center demand becomes structurally unavailable.",
        "Power and grid constraints — not silicon — become the binding constraint; revenue growth tracks utility build-out, not chip cycles.",
        "Customer concentration risk crystallizes: any one hyperscaler digesting + slowing capex resets the consensus model.",
      ],
    },
  },

  {
    meta: { ticker: "TSM", name: "Taiwan Semiconductor (ADR)", exchange: "NYSE", sector: "Information Technology", industry: "Semiconductor Foundry" },
    payload: {
      marketCap: "$955B", pe: "32.4", evEbitda: "16.8", ttmRevenue: "$83.4B",
      grossMargin: "55.4%", operatingMargin: "44.9%", netMargin: "40.8%",
      high52w: 212.60, low52w: 116.78, price: 184.20, changePct: +0.42,
      analystConsensus: { rating: "Strong Buy", pt: 215, upside: +16.7, coverage: 41 },
      industryBrief:
        "TSMC operates the world's largest dedicated semiconductor foundry, with leadership at the most advanced process nodes (3nm GA, 2nm risk-production). The 10-K (annual report) describes the Company's strategy as 'open innovation platform' — a pure-play foundry serving fabless customers, with capital-intensity that scales with node complexity (cap-ex ~$30-35B/yr).",
      competitiveLandscape:
        "The annual report names Samsung Foundry, Intel Foundry Services, and SMIC as direct competitors. At the leading edge (≤5nm), competition is effectively limited to Samsung; Intel is several quarters behind. China-based SMIC remains constrained by export controls on EUV.",
      competitors: [
        { ticker: "INTC",      name: "Intel (IFS)",    marketCap: "$94B",  revenue: "$54.2B", grossMargin: "39.2%", pe: "n/m" },
        { ticker: "005930.KS", name: "Samsung Foundry",marketCap: "$310B", revenue: "$22.8B*",grossMargin: "31.4%", pe: "16.4" },
        { ticker: "GFS",       name: "GlobalFoundries",marketCap: "$22B",  revenue: "$6.8B",  grossMargin: "24.4%", pe: "32.8" },
      ],
      positionAssessment:
        "Effective monopoly at the leading edge. Customer concentration (Apple ~25%, NVIDIA growing fast) is a structural feature, not a bug. The principal swing factors are (a) Arizona/Japan/Germany ramp pacing, (b) cross-strait tail risk, and (c) advanced packaging (CoWoS) capacity matching AI accelerator demand.",
      moat: [
        { dimension: "Process leadership",  rating: "Strong",   note: "3nm in GA; 2nm risk production on schedule." },
        { dimension: "Capital scale",        rating: "Strong",   note: "Annual capex multiples of any competitor." },
        { dimension: "Customer ecosystem",   rating: "Strong",   note: "PDK + IP library lock-in for top 50 fabless customers." },
        { dimension: "Advanced packaging",   rating: "Strong",   note: "CoWoS capacity ramp gates the global AI accelerator pipeline." },
        { dimension: "Geographic diversification", rating: "Moderate", note: "AZ/JP/DE fabs progressing; concentration in Taiwan persists." },
      ],
      risks: [
        { title: "Geopolitical (Taiwan Strait)", severity: "high",   note: "Catastrophic but low-probability tail; insurance pricing reflects it." },
        { title: "Arizona ramp execution",        severity: "medium", note: "Yields parity announced; cost competitiveness still being demonstrated." },
        { title: "Advanced-packaging bottleneck", severity: "medium", note: "CoWoS capacity may not scale at the rate AI demand requires." },
        { title: "Customer concentration",        severity: "medium", note: "Top 2 customers ~45% of revenue." },
      ],
      strategicMoves: [
        { quarter: "Q4 2024 (latest)", headline: "2nm risk production confirmed for 2H25", detail: "Apple as lead customer; NVIDIA Rubin candidate." },
        { quarter: "Q3 2024",          headline: "CoWoS capacity 3x YoY",                  detail: "Still oversubscribed; constraint into 2025." },
        { quarter: "Q2 2024",          headline: "Arizona N4 production live",             detail: "Apple first customer; NVDA expected H1 2025." },
        { quarter: "Q1 2024",          headline: "Japan (Kumamoto) fab opens",             detail: "JV with Sony/Denso; mature-node logic + image sensors." },
      ],
      revenueTrend: [
        { period: "2021", revenue: 56.8, netIncome: 21.4 },
        { period: "2022", revenue: 75.9, netIncome: 34.0 },
        { period: "2023", revenue: 69.3, netIncome: 26.9 },
        { period: "2024 LTM", revenue: 83.4, netIncome: 34.0 },
      ],
      marginTrend: [
        { period: "2021", gross: 51.6, operating: 40.9, net: 37.6 },
        { period: "2022", gross: 59.6, operating: 49.5, net: 44.9 },
        { period: "2023", gross: 54.4, operating: 42.6, net: 38.8 },
        { period: "2024 LTM", gross: 55.4, operating: 44.9, net: 40.8 },
      ],
      bullCase: [
        "Effective monopoly at ≤3nm; AI accelerator + advanced-packaging cycle has multi-year visibility.",
        "Geographic diversification (AZ, JP, DE) de-risks the long-tail concentration narrative without compressing economics meaningfully.",
        "Pricing power on N3/N2 is structural; ASP per wafer mathing higher each transition.",
        "CoWoS is now a profit pool of its own — not a cost center.",
      ],
      bearCase: [
        "Geopolitical tail risk is not insurable; equity multiple has a permanent ceiling.",
        "Arizona ramp economics meaningfully worse than Taiwan for the rest of decade; mix-shift hurts gross margin.",
        "AI accelerator capex cycle peaks and decelerates faster than the planned 2nm ramp.",
        "Samsung/Rapidus/Intel foundry catches up at a single node, breaking pricing power.",
      ],
    },
  },

  {
    meta: { ticker: "AAPL", name: "Apple Inc.", exchange: "NASDAQ", sector: "Information Technology", industry: "Consumer Electronics & Services" },
    payload: {
      marketCap: "$3.51T", pe: "36.2", evEbitda: "25.8", ttmRevenue: "$391.0B",
      grossMargin: "46.2%", operatingMargin: "31.5%", netMargin: "23.9%",
      high52w: 237.49, low52w: 164.08, price: 232.30, changePct: +0.21,
      analystConsensus: { rating: "Buy", pt: 245, upside: +5.5, coverage: 47 },
      industryBrief:
        "Apple designs, manufactures, and markets smartphones, personal computers, tablets, wearables, and accessories, and provides a growing portfolio of services (App Store, advertising, AppleCare, iCloud, Apple Pay, Apple TV+, Apple Music, ad-supported search). The 10-K characterizes the business as an integrated hardware + software + services platform, with iPhone the principal revenue driver (~52% of LTM).",
      competitiveLandscape:
        "The 10-K identifies Samsung, Google (Pixel), Huawei/Honor, and Xiaomi as smartphone competitors. In services, Apple competes with Google, Microsoft, Meta, Amazon, Netflix, Spotify across distinct sub-segments.",
      competitors: [
        { ticker: "005930.KS", name: "Samsung Electronics", marketCap: "$310B", revenue: "$210B*", grossMargin: "33.2%", pe: "16.4" },
        { ticker: "GOOGL",     name: "Alphabet",            marketCap: "$2.42T", revenue: "$339.9B", grossMargin: "57.3%", pe: "26.4" },
        { ticker: "MSFT",      name: "Microsoft",           marketCap: "$3.21T", revenue: "$254.2B", grossMargin: "69.4%", pe: "36.8" },
      ],
      positionAssessment:
        "Dominant in premium smartphones with a flywheel from device install base into a high-margin services book. Growth is durable but not exciting; the swing factor is whether on-device AI (Apple Intelligence) durably drives an iPhone upgrade super-cycle in CY25–CY26.",
      moat: [
        { dimension: "Brand / pricing power", rating: "Strong",   note: "Unique ability to command premium ASP at scale." },
        { dimension: "Ecosystem lock-in",     rating: "Strong",   note: "iMessage, Find My, Health, Wallet all increase switching cost." },
        { dimension: "Silicon design",        rating: "Strong",   note: "Apple Silicon (A/M-series) is a real performance advantage." },
        { dimension: "Services monetization", rating: "Moderate", note: "Growing but DOJ/antitrust exposure to App Store rents." },
      ],
      risks: [
        { title: "Regulatory (DOJ, EU DMA)", severity: "high",   note: "App Store and search-deal economics under simultaneous review." },
        { title: "China demand & local competition", severity: "high", note: "Huawei recovery + tariff risk impair Greater China revenue." },
        { title: "Apple Intelligence adoption",      severity: "medium", note: "If on-device AI doesn't drive replacement, growth flatlines." },
        { title: "Foreign exchange",                 severity: "low",    note: "Diversified but USD strength a persistent headwind." },
      ],
      strategicMoves: [
        { quarter: "Q4 FY24 (latest)", headline: "Apple Intelligence rollout",         detail: "Staged release across iPhone 15/16 generation; sets up FY25 cycle." },
        { quarter: "Q3 FY24",          headline: "DOJ complaint filed",                 detail: "Antitrust action targeting iPhone ecosystem economics." },
        { quarter: "Q2 FY24",          headline: "Vision Pro launch (US)",              detail: "$3,500 spatial computer; modest run-rate; learn cycle." },
        { quarter: "Q1 FY24",          headline: "M3 family + Pro/Max/Ultra ramp",      detail: "3nm transition complete on Mac." },
      ],
      revenueTrend: [
        { period: "FY21", revenue: 365.8, netIncome: 94.7 },
        { period: "FY22", revenue: 394.3, netIncome: 99.8 },
        { period: "FY23", revenue: 383.3, netIncome: 97.0 },
        { period: "FY24 LTM", revenue: 391.0, netIncome: 93.7 },
      ],
      marginTrend: [
        { period: "FY21", gross: 41.8, operating: 29.8, net: 25.9 },
        { period: "FY22", gross: 43.3, operating: 30.3, net: 25.3 },
        { period: "FY23", gross: 44.1, operating: 29.8, net: 25.3 },
        { period: "FY24 LTM", gross: 46.2, operating: 31.5, net: 23.9 },
      ],
      bullCase: [
        "Apple Intelligence triggers a multi-year iPhone replacement cycle through CY25-26.",
        "Services run-rate compounds high-teens; mix-shift continues to lift gross margin.",
        "On-device AI moat is real: Apple is the only vendor at scale with proprietary silicon + an OS + a captive distribution channel.",
        "Capital return remains the highest in equities; share count shrinks even at this scale.",
      ],
      bearCase: [
        "DOJ + EU DMA outcomes structurally compress App Store rents and search-deal economics.",
        "China revenue resets lower as Huawei takes premium share back; tariffs add a second hit.",
        "Apple Intelligence proves to be a feature, not a cycle catalyst; iPhone replacement cycle lengthens further.",
        "Vision Pro never escapes a niche; AR/VR optionality is permanently impaired.",
      ],
    },
  },

  {
    meta: { ticker: "MSFT", name: "Microsoft Corporation", exchange: "NASDAQ", sector: "Information Technology", industry: "Software & Cloud" },
    payload: {
      marketCap: "$3.21T", pe: "36.8", evEbitda: "24.2", ttmRevenue: "$254.2B",
      grossMargin: "69.4%", operatingMargin: "44.5%", netMargin: "36.0%",
      high52w: 468.35, low52w: 362.90, price: 432.20, changePct: +0.18,
      analystConsensus: { rating: "Strong Buy", pt: 510, upside: +18.0, coverage: 53 },
      industryBrief:
        "Microsoft operates three segments: Productivity & Business Processes (Microsoft 365, Dynamics, LinkedIn), Intelligent Cloud (Azure, server products, GitHub, Nuance), and More Personal Computing (Windows, Surface, Gaming including Activision, advertising). The 10-K calls out AI infrastructure investment as the dominant capital allocation theme.",
      competitiveLandscape:
        "Microsoft competes with Amazon (AWS) and Google (GCP) in hyperscale cloud; with Google, Slack/Salesforce, Apple, Zoom in productivity; with Sony and Nintendo in gaming.",
      competitors: [
        { ticker: "AMZN",  name: "Amazon",   marketCap: "$2.06T", revenue: "$620.1B", grossMargin: "48.4%", pe: "44.6" },
        { ticker: "GOOGL", name: "Alphabet", marketCap: "$2.42T", revenue: "$339.9B", grossMargin: "57.3%", pe: "26.4" },
        { ticker: "CRM",   name: "Salesforce",marketCap: "$313B",  revenue: "$36.5B",  grossMargin: "76.8%", pe: "57.4" },
      ],
      positionAssessment:
        "Dominant. Azure is the principal swing factor — Capital intensity is at record highs (~$80B FY25e), and the bull/bear debate is whether revenue scales fast enough to keep operating margin from compressing as depreciation steps up.",
      moat: [
        { dimension: "Enterprise distribution", rating: "Strong",   note: "EA renewal flywheel; near-impossible to displace at the F500." },
        { dimension: "Developer ecosystem",      rating: "Strong",   note: "GitHub + VS Code + Copilot is the de-facto stack." },
        { dimension: "OpenAI partnership",       rating: "Moderate", note: "Exclusive Azure compute deal; relationship complexity rising." },
        { dimension: "Cloud breadth",            rating: "Strong",   note: "Only hyperscaler with deep enterprise + productivity + AI stack." },
      ],
      risks: [
        { title: "AI capex digestion risk",     severity: "high",   note: "Capex stepped up 2-3x; margin compresses if Azure AI revenue doesn't keep pace." },
        { title: "OpenAI relationship",          severity: "medium", note: "Governance, dilution, IP-sharing all under renegotiation pressure." },
        { title: "Regulatory (FTC, EU)",         severity: "medium", note: "Activision integration scrutiny continues." },
        { title: "Workload portability",         severity: "low",    note: "Multi-cloud reduces stickiness at margin." },
      ],
      strategicMoves: [
        { quarter: "Q1 FY25 (latest)", headline: "Capex guide raised again",             detail: "FY25e capex ~$80B; majority compute-related." },
        { quarter: "Q4 FY24",          headline: "Copilot SKU consolidation",             detail: "M365 Copilot pricing simplified; enterprise attach climbing." },
        { quarter: "Q3 FY24",          headline: "MAIA + Cobalt custom silicon",          detail: "First-party silicon to reduce NVIDIA dependence at margin." },
        { quarter: "Q2 FY24",          headline: "Activision deal closes",                 detail: "Largest acquisition in company history closes." },
      ],
      revenueTrend: [
        { period: "FY22", revenue: 198.3, netIncome: 72.7 },
        { period: "FY23", revenue: 211.9, netIncome: 72.4 },
        { period: "FY24", revenue: 245.1, netIncome: 88.1 },
        { period: "FY25 LTM", revenue: 254.2, netIncome: 91.4 },
      ],
      marginTrend: [
        { period: "FY22", gross: 68.4, operating: 42.1, net: 36.7 },
        { period: "FY23", gross: 68.9, operating: 41.8, net: 34.2 },
        { period: "FY24", gross: 69.7, operating: 44.6, net: 35.9 },
        { period: "FY25 LTM", gross: 69.4, operating: 44.5, net: 36.0 },
      ],
      bullCase: [
        "AI is durably re-pricing the enterprise stack; Microsoft is the prime beneficiary across infrastructure + productivity + developer.",
        "Copilot attach is in early innings; M365 ARPU expansion is a multi-year flywheel.",
        "Custom silicon (MAIA, Cobalt) reduces NVIDIA dependence and protects long-term operating margin.",
        "Capital allocation discipline + buybacks + dividend growth continue to compound.",
      ],
      bearCase: [
        "Capex digestion overshoots: utilization on the AI fleet underperforms; depreciation step-up structurally compresses margin.",
        "OpenAI relationship deteriorates; substitute providers emerge on Azure (and AWS/GCP) at lower take rates.",
        "Copilot ROI doesn't show up in customer metrics; SKU revenue plateaus.",
        "Regulatory action constrains bundling economics across M365 + Teams + Copilot.",
      ],
    },
  },

  {
    meta: { ticker: "META", name: "Meta Platforms", exchange: "NASDAQ", sector: "Communication Services", industry: "Interactive Media & Services" },
    payload: {
      marketCap: "$1.48T", pe: "27.4", evEbitda: "16.9", ttmRevenue: "$162.4B",
      grossMargin: "81.6%", operatingMargin: "42.8%", netMargin: "35.4%",
      high52w: 602.95, low52w: 414.50, price: 585.40, changePct: +0.78,
      analystConsensus: { rating: "Strong Buy", pt: 700, upside: +19.6, coverage: 56 },
      industryBrief:
        "Meta operates Family of Apps (Facebook, Instagram, WhatsApp, Messenger, Threads) and Reality Labs (AR/VR hardware, Horizon). The 10-K identifies AI as the principal capital-allocation priority — both as a tool to compound advertising performance (Andromeda, Lattice) and as a foundation-model build (Llama).",
      competitiveLandscape:
        "Meta names Alphabet (Google, YouTube), TikTok (ByteDance), Snap, X, Microsoft, Apple as direct competitors across advertising, video, and messaging.",
      competitors: [
        { ticker: "GOOGL", name: "Alphabet", marketCap: "$2.42T", revenue: "$339.9B", grossMargin: "57.3%", pe: "26.4" },
        { ticker: "SNAP",  name: "Snap",     marketCap: "$22B",   revenue: "$5.2B",   grossMargin: "53.8%", pe: "n/m"  },
        { ticker: "PINS",  name: "Pinterest",marketCap: "$22B",   revenue: "$3.5B",   grossMargin: "79.4%", pe: "76.4" },
      ],
      positionAssessment:
        "Dominant across the social/messaging surface. The active debate is Reality Labs — does it eventually pay off as the next computing surface, or is it a permanent $15-20B/yr drag? Andromeda + improved ad models are demonstrably re-accelerating the core ad business.",
      moat: [
        { dimension: "Network effects",         rating: "Strong",   note: "FB + IG + WhatsApp covers ~4B+ DAUs; daily-habit lock-in." },
        { dimension: "Ad attribution & ML",      rating: "Strong",   note: "Andromeda + Advantage+ closing the post-ATT gap." },
        { dimension: "Open-source AI strategy",  rating: "Moderate", note: "Llama lowers compute moat for others but improves Meta talent + infra ROI." },
        { dimension: "Hardware platform",        rating: "Limited",  note: "Reality Labs has no platform breakout yet." },
      ],
      risks: [
        { title: "AI capex over-investment",    severity: "high",   note: "Capex guide $66-72B FY25; ROI not yet self-evident." },
        { title: "Regulatory / antitrust",       severity: "medium", note: "FTC monopoly trial ongoing; remedies uncertain." },
        { title: "TikTok dynamics",              severity: "medium", note: "TikTok ban scenarios are favorable; reversal is the bear case." },
        { title: "Reality Labs path",            severity: "medium", note: "Annual losses persist; no commercial breakout near-term." },
      ],
      strategicMoves: [
        { quarter: "Q3 2024 (latest)", headline: "AI ad ROI inflecting",          detail: "Andromeda + Advantage+ driving conversion lift; ad ASP firm." },
        { quarter: "Q2 2024",          headline: "Llama 3.1 405B open release",    detail: "Frontier-class open weights; ecosystem leverage." },
        { quarter: "Q1 2024",          headline: "First dividend declared",        detail: "Capital-return regime change; $0.50/qtr." },
        { quarter: "Q4 2023",          headline: "Year of Efficiency complete",    detail: "Headcount discipline established; structural margin uplift." },
      ],
      revenueTrend: [
        { period: "FY21", revenue: 117.9, netIncome: 39.4 },
        { period: "FY22", revenue: 116.6, netIncome: 23.2 },
        { period: "FY23", revenue: 134.9, netIncome: 39.1 },
        { period: "FY24 LTM", revenue: 162.4, netIncome: 57.5 },
      ],
      marginTrend: [
        { period: "FY21", gross: 80.8, operating: 39.7, net: 33.4 },
        { period: "FY22", gross: 78.4, operating: 25.0, net: 19.9 },
        { period: "FY23", gross: 80.7, operating: 34.7, net: 29.0 },
        { period: "FY24 LTM", gross: 81.6, operating: 42.8, net: 35.4 },
      ],
      bullCase: [
        "Andromeda + AI-native ad surface drives a multi-year ad-revenue re-acceleration with structurally higher operating leverage.",
        "Open-source Llama strategy compounds talent + infra ROI without surrendering distribution.",
        "Reality Labs eventually monetizes via Ray-Ban / Orion glasses path — optionality is real and underpriced.",
        "Capital return + dividend + buyback emerge as a meaningful component of total return.",
      ],
      bearCase: [
        "AI capex over-runs without proportional ad revenue; FCF margin compresses for multiple quarters.",
        "FTC monopoly trial yields adverse structural remedies (IG/WhatsApp divestiture risk).",
        "TikTok survives in the US; ad ASP growth resets lower.",
        "Reality Labs losses widen; market loses patience with the optionality narrative.",
      ],
    },
  },

  {
    meta: { ticker: "GOOGL", name: "Alphabet Cl A", exchange: "NASDAQ", sector: "Communication Services", industry: "Interactive Media & Services" },
    payload: {
      marketCap: "$2.42T", pe: "26.4", evEbitda: "17.4", ttmRevenue: "$339.9B",
      grossMargin: "57.3%", operatingMargin: "32.4%", netMargin: "27.9%",
      high52w: 201.42, low52w: 130.67, price: 194.10, changePct: +0.32,
      analystConsensus: { rating: "Buy", pt: 220, upside: +13.3, coverage: 52 },
      industryBrief:
        "Alphabet operates Google Services (search, YouTube, Android, Play, Maps), Google Cloud (GCP, Workspace), and Other Bets. The 10-K describes Search as the principal revenue driver, with Cloud the highest-growth segment, and Other Bets (Waymo, Verily, etc.) as long-dated R&D.",
      competitiveLandscape:
        "Direct competitors named in the 10-K include Meta, TikTok, Amazon (ads/cloud), Microsoft (cloud, productivity), Apple (mobile platform, services), and emerging AI-native search interfaces (Perplexity, OpenAI's search).",
      competitors: [
        { ticker: "MSFT", name: "Microsoft", marketCap: "$3.21T", revenue: "$254.2B", grossMargin: "69.4%", pe: "36.8" },
        { ticker: "AMZN", name: "Amazon",   marketCap: "$2.06T", revenue: "$620.1B", grossMargin: "48.4%", pe: "44.6" },
        { ticker: "META", name: "Meta",     marketCap: "$1.48T", revenue: "$162.4B", grossMargin: "81.6%", pe: "27.4" },
      ],
      positionAssessment:
        "Dominant in search and online video, but the multiple reflects market skepticism around AI-driven search disruption + DOJ remedies. Gemini progress + Cloud profitability inflection are the two principal positive swing factors.",
      moat: [
        { dimension: "Search index & quality",   rating: "Strong",   note: "Two decades of compounding signal + crawler scale." },
        { dimension: "YouTube",                   rating: "Strong",   note: "Dominant video platform with content + creator + ad-tech moat." },
        { dimension: "TPU custom silicon",        rating: "Strong",   note: "Only hyperscaler with a vertically integrated AI accelerator at scale." },
        { dimension: "Distribution (Android, Chrome, default deal)", rating: "Moderate", note: "Default-search deals at structural risk post-DOJ." },
      ],
      risks: [
        { title: "DOJ search remedies", severity: "high",   note: "Loss of default deals could materially affect Search revenue trajectory." },
        { title: "AI-native search competitive intensity", severity: "high", note: "Perplexity, ChatGPT search, Apple Intelligence are real surfaces." },
        { title: "Cloud profitability execution", severity: "medium", note: "Cloud op-margin inflecting; sustainability TBD." },
        { title: "EU regulatory enforcement",     severity: "medium", note: "DMA gatekeeper obligations + cookie deprecation effects." },
      ],
      strategicMoves: [
        { quarter: "Q3 2024 (latest)", headline: "Gemini 2.0 + Search AI Mode",   detail: "Native multimodal search; usage metrics inflecting." },
        { quarter: "Q2 2024",          headline: "Cloud crosses $40B/yr run-rate", detail: "Operating margin inflects positive at scale." },
        { quarter: "Q1 2024",          headline: "DOJ Search remedies brief",       detail: "Behavioral + structural remedies on the table." },
        { quarter: "Q4 2023",          headline: "First dividend declared",         detail: "Capital-return regime change." },
      ],
      revenueTrend: [
        { period: "FY21", revenue: 257.6, netIncome: 76.0 },
        { period: "FY22", revenue: 282.8, netIncome: 60.0 },
        { period: "FY23", revenue: 307.4, netIncome: 73.8 },
        { period: "FY24 LTM", revenue: 339.9, netIncome: 94.8 },
      ],
      marginTrend: [
        { period: "FY21", gross: 56.9, operating: 30.6, net: 29.5 },
        { period: "FY22", gross: 55.4, operating: 26.5, net: 21.2 },
        { period: "FY23", gross: 56.9, operating: 27.4, net: 24.0 },
        { period: "FY24 LTM", gross: 57.3, operating: 32.4, net: 27.9 },
      ],
      bullCase: [
        "Gemini + TPU stack is the most underappreciated full-stack AI moat outside NVIDIA.",
        "Cloud profitability inflects; YouTube + Cloud + Other Bets diversifies away from Search dependence.",
        "DOJ remedies prove behavioral, not structural; Search economics resilient.",
        "Waymo achieves a real-world flywheel — long-dated but real.",
      ],
      bearCase: [
        "AI-native search permanently impairs Search query growth and CPC efficiency.",
        "DOJ remedy ends the default-search deal; Search revenue resets lower.",
        "Cloud margin inflection stalls under AI capex over-investment.",
        "Gemini fails to differentiate at the application layer; ChatGPT + Perplexity + Copilot win the surface.",
      ],
    },
  },
];
