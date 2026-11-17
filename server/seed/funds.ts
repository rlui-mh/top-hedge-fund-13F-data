import type { Fund, Filing } from "@shared/schema";

/* ----------------------------------------------------------------------
 * Seeded 13F fund directory and filings for Project Hyperion.
 *
 * PROVIDER: data.sec.gov submissions polling +
 *           https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=...&type=13F
 *           parse via the standard infotable.xml schema.
 * ---------------------------------------------------------------------- */

export const FUNDS_SEED: Fund[] = [
  { id: "tci",           name: "TCI Fund Management",     manager: "Christopher Hohn",                cik: "0001647251", aum: "$45B",  style: "Concentrated Quality" },
  { id: "pershing",      name: "Pershing Square Capital",manager: "Bill Ackman",                    cik: "0001336528", aum: "$18B",  style: "Concentrated Activist" },
  { id: "berkshire",     name: "Berkshire Hathaway",      manager: "Warren Buffett",                 cik: "0001067983", aum: "$1.05T",style: "Value / Long-term Compounder" },
];

interface SeedPosition {
  ticker: string;
  cusip?: string;
  name: string;
  value: number;        // $M
  shares: number;       // shares (M for big positions)
  weight: number;       // % of book
  change: number;       // QoQ % change in position value
  action: "new" | "increased" | "decreased" | "exited" | "unchanged";
}

// Helper to produce a filing record from a positions array
function filing(
  fundId: string,
  period: string,
  filedAt: string,
  positions: SeedPosition[],
): Omit<Filing, "id"> {
  const totalValue = positions.reduce((s, p) => s + p.value, 0) * 1_000_000;
  return {
    fundId,
    period,
    filedAt,
    totalValue,
    numPositions: positions.length,
    positions: JSON.stringify(positions),
  };
}

export const FILINGS_SEED: Omit<Filing, "id">[] = [
  // ---------- TCI Fund Management (2026-Q3, filed 2026-11-16, accession 0001647251-26-000011) ----------
  filing("tci", "2026-Q3", "2026-11-16", [
    { ticker: "GE",    cusip: "369604301", name: "GE AEROSPACE",                  value: 14793, shares: 47368233,  weight: 29.8, change: -0.1,  action: "decreased" },
    { ticker: "V",     cusip: "92826C839", name: "VISA INC",                      value: 10918, shares: 30384133,  weight: 22.0, change: -0.4,  action: "decreased" },
    { ticker: "MCO",   cusip: "615369105", name: "MOODYS CORP",                   value: 6485,  shares: 14279021,  weight: 13.1, change: -0.4,  action: "decreased" },
    { ticker: "SPGI",  cusip: "78409V104", name: "S&P GLOBAL INC",                value: 5555,  shares: 14081957,  weight: 11.2, change: 0,     action: "unchanged" },
    { ticker: "CP",    cusip: "13646K108", name: "CANADIAN PACIFIC KANSAS CITY",  value: 3787,  shares: 44469458,  weight: 7.6,  change: -1.9,  action: "decreased" },
    { ticker: "GOOG",  cusip: "02079K107", name: "ALPHABET INC",                  value: 3430,  shares: 10067338,  weight: 6.9,  change: +1.3,  action: "increased" },
    { ticker: "FER",   cusip: "N3168P101", name: "FERROVIAL NV",                  value: 1127,  shares: 20940441,  weight: 2.3,  change: 0,     action: "unchanged" },
    { ticker: "CNI",   cusip: "136375102", name: "CANADIAN NATL RY CO",           value: 1123,  shares: 9433422,   weight: 2.3,  change: 0,     action: "unchanged" },
    { ticker: "MLM",   cusip: "573284106", name: "MARTIN MARIETTA MATLS INC",     value: 864,   shares: 1800889,   weight: 1.7,  change: +36.9, action: "increased" },
    { ticker: "GOOGL", cusip: "02079K305", name: "ALPHABET INC",                  value: 812,   shares: 2361288,   weight: 1.6,  change: -3.9,  action: "decreased" },
    { ticker: "VMC",   cusip: "929160109", name: "VULCAN MATLS CO",               value: 679,   shares: 2776873,   weight: 1.4,  change: +13.5, action: "increased" },
    { ticker: "MBGL",  cusip: "60744M106", name: "MOBILITY GLOBAL INC",           value: 11,    shares: 623651,    weight: 0.0,  change: +100,  action: "new" },
  ]),

  // ---------- Berkshire Hathaway (2026-Q3, filed 2026-11-16, accession 0001193125-26-463399) ----------
  filing("berkshire", "2026-Q3", "2026-11-16", [
    { ticker: "AAPL",  cusip: "037833100", name: "APPLE INC",                     value: 75901, shares: 227917808, weight: 25.0, change: 0,     action: "unchanged" },
    { ticker: "AXP",   cusip: "025816109", name: "AMERICAN EXPRESS CO",           value: 46105, shares: 151610700, weight: 15.2, change: 0,     action: "unchanged" },
    { ticker: "KO",    cusip: "191216100", name: "COCA-COLA CO",                  value: 34432, shares: 400000000, weight: 11.3, change: 0,     action: "unchanged" },
    { ticker: "GOOGL", cusip: "02079K305", name: "ALPHABET INC",                  value: 27110, shares: 78791167,  weight: 8.9,  change: 0,     action: "unchanged" },
    { ticker: "BAC",   cusip: "060505104", name: "BANK OF AMERICA CORP",          value: 24813, shares: 455860908, weight: 8.2,  change: -5.7,  action: "decreased" },
    { ticker: "CVX",   cusip: "166764100", name: "CHEVRON CORP",                  value: 17230, shares: 84375856,  weight: 5.7,  change: 0,     action: "unchanged" },
    { ticker: "OXY",   cusip: "674599105", name: "OCCIDENTAL PETROLEUM CORP",     value: 14657, shares: 264941431, weight: 4.8,  change: 0,     action: "unchanged" },
    { ticker: "MCO",   cusip: "615369105", name: "MOODYS CORP",                   value: 11203, shares: 24669778,  weight: 3.7,  change: 0,     action: "unchanged" },
    { ticker: "CB",    cusip: "H1467J104", name: "CHUBB LTD",                     value: 11140, shares: 34249183,  weight: 3.7,  change: 0,     action: "unchanged" },
    { ticker: "GOOG",  cusip: "02079K107", name: "ALPHABET INC",                  value: 9264,  shares: 27188433,  weight: 3.0,  change: 0,     action: "unchanged" },
    { ticker: "KHC",   cusip: "500754106", name: "KRAFT HEINZ CO",                value: 7398,  shares: 325634818, weight: 2.4,  change: 0,     action: "unchanged" },
    { ticker: "DAL",   cusip: "247361702", name: "DELTA AIR LINES INC",           value: 5379,  shares: 64450000,  weight: 1.8,  change: +12.4, action: "increased" },
    { ticker: "DVA",   cusip: "23918K108", name: "DAVITA INC",                    value: 5020,  shares: 28697229,  weight: 1.7,  change: -0.6,  action: "decreased" },
    { ticker: "SIRI",  cusip: "829933100", name: "SIRIUSXM HOLDINGS INC",         value: 3230,  shares: 124807117, weight: 1.1,  change: 0,     action: "unchanged" },
    { ticker: "LEN",   cusip: "526057104", name: "LENNAR CORP",                   value: 2124,  shares: 26034436,  weight: 0.7,  change: +98.6, action: "increased" },
    { ticker: "KR",    cusip: "501044101", name: "KROGER CO",                     value: 2052,  shares: 35000000,  weight: 0.7,  change: -10.3, action: "decreased" },
    { ticker: "VRSN",  cusip: "92343E102", name: "VERISIGN INC",                  value: 1670,  shares: 5922136,   weight: 0.5,  change: -34.1, action: "decreased" },
    { ticker: "LLYVA", cusip: "530909308", name: "LIBERTY LIVE HOLDINGS INC",     value: 1030,  shares: 10587143,  weight: 0.3,  change: 0,     action: "unchanged" },
    { ticker: "ALLY",  cusip: "02005N100", name: "ALLY FINANCIAL INC",            value: 1016,  shares: 27000000,  weight: 0.3,  change: 0,     action: "unchanged" },
    { ticker: "NYT",   cusip: "650111107", name: "NEW YORK TIMES CO",             value: 1000,  shares: 15700000,  weight: 0.3,  change: 0,     action: "unchanged" },
    { ticker: "BSP",   cusip: "T19377109", name: "BENDING SPOONS SPA",            value: 689,   shares: 20689655,  weight: 0.2,  change: +100,  action: "new" },
    { ticker: "LLYVK", cusip: "530909100", name: "LIBERTY LIVE HOLDINGS INC",     value: 472,   shares: 4986588,   weight: 0.2,  change: 0,     action: "unchanged" },
    { ticker: "NUE",   cusip: "670346105", name: "NUCOR CORP",                    value: 370,   shares: 1580776,   weight: 0.1,  change: -14.9, action: "decreased" },
    { ticker: "LPX",   cusip: "546347105", name: "LOUISIANA-PACIFIC CORP",        value: 366,   shares: 5664793,   weight: 0.1,  change: 0,     action: "unchanged" },
    { ticker: "COF",   cusip: "14040H105", name: "CAPITAL ONE FINANCIAL CORP",    value: 222,   shares: 1150000,   weight: 0.1,  change: -61.7, action: "decreased" },
    { ticker: "M",     cusip: "55616P104", name: "MACY'S INC",                    value: 172,   shares: 7538800,   weight: 0.1,  change: +2.6,  action: "increased" },
    { ticker: "NVR",   cusip: "62944T105", name: "NVR INC",                       value: 68,    shares: 11112,     weight: 0.0,  change: 0,     action: "unchanged" },
    { ticker: "LEN.B", cusip: "526057302", name: "LENNAR CORP",                   value: 44,    shares: 553000,    weight: 0.0,  change: +85.5, action: "increased" },
    { ticker: "JEF",   cusip: "47233W109", name: "JEFFERIES FINANCIAL GROUP INC", value: 20,    shares: 433558,    weight: 0.0,  change: 0,     action: "unchanged" },
    { ticker: "DHI",   cusip: "23331A109", name: "D.R. HORTON INC",               value: 0,     shares: 3564,      weight: 0.0,  change: 0,     action: "unchanged" },
  ]),
  // Pershing Square: a 13F-NT (no holdings; reported by another manager or late) was filed
  // 2026-11-16 for Q3 2026 (accession 0001172661-26-005462). Its latest holdings remain 2026-Q1.

  // ---------- TCI Fund Management (2026-Q2, filed 2026-08-14, accession 0001647251-26-000007) ----------
  filing("tci", "2026-Q2", "2026-08-14", [
    { ticker: "GE",    cusip: "369604301", name: "GE AEROSPACE",                  value: 17725, shares: 47428233, weight: 33.6, change: -0.2,  action: "decreased" },
    { ticker: "V",     cusip: "92826C839", name: "VISA INC",                      value: 10462, shares: 30494133, weight: 19.8, change: +0.1,  action: "increased" },
    { ticker: "MCO",   cusip: "615369105", name: "MOODYS CORP",                   value: 6492,  shares: 14334027, weight: 12.3, change: 0,     action: "unchanged" },
    { ticker: "SPGI",  cusip: "78409V104", name: "S&P GLOBAL INC",                value: 5735,  shares: 14081957, weight: 10.9, change: +0.3,  action: "increased" },
    { ticker: "CP",    cusip: "13646K108", name: "CANADIAN PACIFIC KANSAS CITY",  value: 3926,  shares: 45325726, weight: 7.4,  change: -2.6,  action: "decreased" },
    { ticker: "GOOG",  cusip: "02079K107", name: "ALPHABET INC",                  value: 3512,  shares: 9938819,  weight: 6.7,  change: +12.3, action: "increased" },
    { ticker: "FER",   cusip: "N3168P101", name: "FERROVIAL NV",                  value: 1435,  shares: 20940441, weight: 2.7,  change: +1.0,  action: "increased" },
    { ticker: "CNI",   cusip: "136375102", name: "CANADIAN NATL RY CO",           value: 1125,  shares: 9433422,  weight: 2.1,  change: -4.2,  action: "decreased" },
    { ticker: "GOOGL", cusip: "02079K305", name: "ALPHABET INC",                  value: 878,   shares: 2457000,  weight: 1.7,  change: 0,     action: "unchanged" },
    { ticker: "MLM",   cusip: "573284106", name: "MARTIN MARIETTA MATLS INC",     value: 758,   shares: 1315109,  weight: 1.4,  change: +100,  action: "new" },
    { ticker: "VMC",   cusip: "929160109", name: "VULCAN MATLS CO",               value: 722,   shares: 2447004,  weight: 1.4,  change: +100,  action: "new" },
    // MSFT (594918104) fully exited this quarter — dropped from the information table entirely.
  ]),

  // ---------- Berkshire Hathaway (2026-Q2, filed 2026-08-14, accession 0001193125-26-352200) ----------
  filing("berkshire", "2026-Q2", "2026-08-14", [
    { ticker: "AAPL",  cusip: "037833100", name: "APPLE INC",                     value: 65950, shares: 227917808, weight: 22.0, change: -24.0, action: "decreased" },
    { ticker: "AXP",   cusip: "025816109", name: "AMERICAN EXPRESS CO",           value: 51282, shares: 151610700, weight: 17.1, change: 0,     action: "unchanged" },
    { ticker: "KO",    cusip: "191216100", name: "COCA-COLA CO",                  value: 32508, shares: 400000000, weight: 10.9, change: 0,     action: "unchanged" },
    { ticker: "GOOGL", cusip: "02079K305", name: "ALPHABET INC",                  value: 28158, shares: 78791167,  weight: 9.4,  change: +100,  action: "new" },
    { ticker: "BAC",   cusip: "060505104", name: "BANK OF AMERICA CORP",          value: 27544, shares: 483394015, weight: 9.2,  change: -23.5, action: "decreased" },
    { ticker: "CVX",   cusip: "166764100", name: "CHEVRON CORP",                  value: 13986, shares: 84375856,  weight: 4.7,  change: -28.9, action: "decreased" },
    { ticker: "OXY",   cusip: "674599105", name: "OCCIDENTAL PETROLEUM CORP",     value: 12868, shares: 264941431, weight: 4.3,  change: +0.3,  action: "increased" },
    { ticker: "CB",    cusip: "H1467J104", name: "CHUBB LTD",                     value: 11670, shares: 34249183,  weight: 3.9,  change: +26.7, action: "increased" },
    { ticker: "MCO",   cusip: "615369105", name: "MOODYS CORP",                   value: 11173, shares: 24669778,  weight: 3.7,  change: 0,     action: "unchanged" },
    { ticker: "GOOG",  cusip: "02079K107", name: "ALPHABET INC",                  value: 9606,  shares: 27188433,  weight: 3.2,  change: +100,  action: "new" },
    { ticker: "KHC",   cusip: "500754106", name: "KRAFT HEINZ CO",                value: 7691,  shares: 325634818, weight: 2.6,  change: 0,     action: "unchanged" },
    { ticker: "DVA",   cusip: "23918K108", name: "DAVITA INC",                    value: 6425,  shares: 28880209,  weight: 2.1,  change: -20.0, action: "decreased" },
    { ticker: "DAL",   cusip: "247361702", name: "DELTA AIR LINES INC",           value: 5369,  shares: 57320000,  weight: 1.8,  change: +100,  action: "new" },
    { ticker: "SIRI",  cusip: "829933100", name: "SIRIUSXM HOLDINGS INC",         value: 3687,  shares: 124807117, weight: 1.2,  change: +100,  action: "new" },
    { ticker: "VRSN",  cusip: "92343E102", name: "VERISIGN INC",                  value: 2261,  shares: 8989880,   weight: 0.8,  change: -32.4, action: "decreased" },
    { ticker: "KR",    cusip: "501044101", name: "KROGER CO",                     value: 2166,  shares: 39000000,  weight: 0.7,  change: +100,  action: "new" },
    { ticker: "ALLY",  cusip: "02005N100", name: "ALLY FINANCIAL INC",            value: 1241,  shares: 27000000,  weight: 0.4,  change: +100,  action: "new" },
    { ticker: "LEN",   cusip: "526057104", name: "LENNAR CORP",                   value: 1186,  shares: 13111741,  weight: 0.4,  change: +29.8, action: "increased" },
    { ticker: "LLYVA", cusip: "530909308", name: "LIBERTY LIVE HOLDINGS INC",     value: 1118,  shares: 10587143,  weight: 0.4,  change: +100,  action: "new" },
    { ticker: "NYT",   cusip: "650111107", name: "NEW YORK TIMES CO",             value: 1099,  shares: 15700000,  weight: 0.4,  change: +100,  action: "new" },
    { ticker: "COF",   cusip: "14040H105", name: "CAPITAL ONE FINANCIAL CORP",    value: 602,   shares: 3000000,   weight: 0.2,  change: +100,  action: "new" },
    { ticker: "LLYVK", cusip: "530909100", name: "LIBERTY LIVE HOLDINGS INC",     value: 505,   shares: 4986588,   weight: 0.2,  change: +100,  action: "new" },
    { ticker: "LPX",   cusip: "546347105", name: "LOUISIANA-PACIFIC CORP",        value: 446,   shares: 5664793,   weight: 0.1,  change: +100,  action: "new" },
    { ticker: "NUE",   cusip: "670346105", name: "NUCOR CORP",                    value: 414,   shares: 1857752,   weight: 0.1,  change: +100,  action: "new" },
    { ticker: "M",     cusip: "55616P104", name: "MACY'S INC",                    value: 173,   shares: 7347426,   weight: 0.1,  change: +100,  action: "new" },
    { ticker: "NVR",   cusip: "62944T105", name: "NVR INC",                       value: 76,    shares: 11112,     weight: 0.0,  change: +100,  action: "new" },
    { ticker: "LEN.B", cusip: "526057302", name: "LENNAR CORP",                   value: 26,    shares: 298117,    weight: 0.0,  change: +25.4, action: "increased" },
    { ticker: "JEF",   cusip: "47233W109", name: "JEFFERIES FINANCIAL GROUP INC", value: 22,    shares: 433558,    weight: 0.0,  change: +100,  action: "new" },
    { ticker: "DHI",   cusip: "23331A109", name: "D.R. HORTON INC",               value: 1,     shares: 3564,      weight: 0.0,  change: +100,  action: "new" },
  ]),

  // Pershing Square: no new 13F-HR available yet — a 13F-NT (notice of non-timely
  // filing) was filed 2026-08-14 for Q2 2026; the actual holdings filing is still pending.
  // The existing 2026-Q1 filing below remains the latest available data.

  // ---------- TCI Fund Management ----------
  filing("tci", "2026-Q1", "2026-05-15", [
    { ticker: "GOOG",  cusip: "02079K107", name: "ALPHABET INC",                  value: 2540,  shares: 8854019,  weight: 5.6,  change: +16.5, action: "increased" },
    { ticker: "GOOGL", cusip: "02079K305", name: "ALPHABET INC",                  value: 707,   shares: 2457000,  weight: 1.6,  change: +100,  action: "new" },
    { ticker: "CNI",   cusip: "136375102", name: "CANADIAN NATL RY CO",           value: 1013,  shares: 9849934,  weight: 2.2,  change: 0,     action: "unchanged" },
    { ticker: "CP",    cusip: "13646K108", name: "CANADIAN PACIFIC KANSAS CITY",  value: 3660,  shares: 46521923, weight: 8.1,  change: -2.4,  action: "decreased" },
    { ticker: "GE",    cusip: "369604301", name: "GE AEROSPACE",                  value: 13482, shares: 47510431, weight: 29.8, change: 0,     action: "unchanged" },
    { ticker: "MSFT",  cusip: "594918104", name: "MICROSOFT CORP",                value: 1010,  shares: 2728412,  weight: 2.2,  change: -83.7, action: "decreased" },
    { ticker: "MCO",   cusip: "615369105", name: "MOODYS CORP",                   value: 6253,  shares: 14334027, weight: 13.8, change: +7.7,  action: "increased" },
    { ticker: "SPGI",  cusip: "78409V104", name: "S&P GLOBAL INC",                value: 5970,  shares: 14035310, weight: 13.2, change: +19.0, action: "increased" },
    { ticker: "V",     cusip: "92826C839", name: "VISA INC",                      value: 9209,  shares: 30468133, weight: 20.4, change: +9.9,  action: "increased" },
    { ticker: "FER",   cusip: "N3168P101", name: "FERROVIAL SE",                  value: 1328,  shares: 20740214, weight: 2.9,  change: 0,     action: "unchanged" },
  ]),

  // ---------- Berkshire Hathaway ----------
  filing("berkshire", "2026-Q1", "2026-05-15", [
    { ticker: "AAPL", cusip: "037833100", name: "APPLE INC",                value: 75200, shares: 300000000, weight: 28.4, change: 0,     action: "unchanged" },
    { ticker: "AXP",  cusip: "025816109", name: "AMERICAN EXPRESS CO",      value: 42100, shares: 151610700, weight: 15.9, change: 0,     action: "unchanged" },
    { ticker: "BAC",  cusip: "060505104", name: "BANK OF AMERICA CORP",     value: 28400, shares: 631573531, weight: 10.7, change: -22.0, action: "decreased" },
    { ticker: "KO",   cusip: "191216100", name: "COCA-COLA CO",             value: 26800, shares: 400000000, weight: 10.1, change: 0,     action: "unchanged" },
    { ticker: "CVX",  cusip: "166764100", name: "CHEVRON CORP",             value: 18200, shares: 118610534, weight:  6.9, change: -3.5,  action: "decreased" },
    { ticker: "OXY",  cusip: "674599105", name: "OCCIDENTAL PETROLEUM CORP",value: 13500, shares: 264178414, weight:  5.1, change: +2.1,  action: "increased" },
    { ticker: "KHC",  cusip: "500754106", name: "KRAFT HEINZ CO",           value: 10800, shares: 325634818, weight:  4.1, change: 0,     action: "unchanged" },
    { ticker: "MCO",  cusip: "615369105", name: "MOODYS CORP",              value:  9600, shares:  24669778, weight:  3.6, change: 0,     action: "unchanged" },
    { ticker: "CB",   cusip: "H1467J104", name: "CHUBB LTD",                value:  7200, shares:  27033750, weight:  2.7, change: 0,     action: "unchanged" },
    { ticker: "DVA",  cusip: "23918K108", name: "DAVITA INC",               value:  5400, shares:  36095570, weight:  2.0, change: 0,     action: "unchanged" },
    { ticker: "VRSN", cusip: "92343E102", name: "VERISIGN INC",             value:  3200, shares:  13289880, weight:  1.2, change: 0,     action: "unchanged" },
  ]),

  // ---------- Pershing Square ----------
  filing("pershing", "2026-Q1", "2026-05-15", [
    { ticker: "GOOGL", cusip: "02079K305", name: "ALPHABET INC",                 value: 9,    shares: 32376,    weight: 0.1,  change: -95.2, action: "decreased" },
    { ticker: "GOOG",  cusip: "02079K107", name: "ALPHABET INC",                 value: 89,   shares: 311726,   weight: 0.6,  change: -94.9, action: "decreased" },
    { ticker: "AMZN",  cusip: "023135106", name: "AMAZON COM INC",               value: 2385, shares: 11451981, weight: 15.2, change: +19.2, action: "increased" },
    { ticker: "BN",    cusip: "11271J107", name: "BROOKFIELD CORP",              value: 2416, shares: 59697208, weight: 15.4, change: -2.8,  action: "decreased" },
    { ticker: "HTZ",   cusip: "42806J700", name: "HERTZ GLOBAL HLDGS INC",       value: 70,   shares: 15241127, weight: 0.4,  change: 0,     action: "unchanged" },
    { ticker: "HHH",   cusip: "44267T102", name: "HOWARD HUGHES HOLDINGS INC",   value: 1193, shares: 18852064, weight: 7.6,  change: 0,     action: "unchanged" },
    { ticker: "META",  cusip: "30303M102", name: "META PLATFORMS INC",           value: 1522, shares: 2660861,  weight: 9.7,  change: -0.5,  action: "unchanged" },
    { ticker: "MSFT",  cusip: "594918104", name: "MICROSOFT CORP",               value: 2093, shares: 5654078,  weight: 13.3, change: +100,  action: "new" },
    { ticker: "QSR",   cusip: "76131D103", name: "RESTAURANT BRANDS INTL INC",   value: 1674, shares: 22645483, weight: 10.7, change: -1.0,  action: "decreased" },
    { ticker: "SEAT",  cusip: "812215200", name: "SEAPORT ENTMT GROUP INC",      value: 108,  shares: 5023780,  weight: 0.7,  change: 0,     action: "unchanged" },
    { ticker: "UBER",  cusip: "90353T100", name: "UBER TECHNOLOGIES INC",         value: 2155, shares: 29958771, weight: 13.7, change: -0.8,  action: "decreased" },
  ]),
];

/* Prior quarter (Q3) for select funds — used to show holdings-over-time */
export const FILINGS_PRIOR: Omit<Filing, "id">[] = [
  filing("tci", "2025-Q4", "2026-02-17", [
    { ticker: "GOOG",  cusip: "02079K107", name: "ALPHABET INC",                  value: 2384, shares: 7596819,  weight: 4.4,  change: 0, action: "unchanged" },
    { ticker: "CNI",   cusip: "136375102", name: "CANADIAN NATL RY CO",           value: 974,  shares: 9849934,  weight: 1.8,  change: 0, action: "unchanged" },
    { ticker: "CP",    cusip: "13646K108", name: "CANADIAN PACIFIC KANSAS CITY",  value: 3509, shares: 47654423, weight: 6.5,  change: 0, action: "unchanged" },
    { ticker: "FER",   cusip: "N3168P101", name: "FERROVIAL SE",                  value: 1348, shares: 20740214, weight: 2.5,  change: 0, action: "unchanged" },
    { ticker: "GE",    cusip: "369604301", name: "GE AEROSPACE",                  value: 14635,shares: 47510431, weight: 27.3, change: 0, action: "unchanged" },
    { ticker: "MSFT",  cusip: "594918104", name: "MICROSOFT CORP",                value: 8116, shares: 16781953, weight: 15.1, change: 0, action: "unchanged" },
    { ticker: "MCO",   cusip: "615369105", name: "MOODYS CORP",                   value: 6799, shares: 13308479, weight: 12.7, change: 0, action: "unchanged" },
    { ticker: "SPGI",  cusip: "78409V104", name: "S&P GLOBAL INC",                value: 6161, shares: 11790310, weight: 11.5, change: 0, action: "unchanged" },
    { ticker: "V",     cusip: "92826C839", name: "VISA INC",                      value: 9723, shares: 27724233, weight: 18.1, change: 0, action: "unchanged" },
  ]),

  filing("berkshire", "2025-Q4", "2026-02-14", [
    { ticker: "AAPL", cusip: "037833100", name: "APPLE INC",                value: 74100, shares: 300000000, weight: 28.1, change: 0, action: "unchanged" },
    { ticker: "AXP",  cusip: "025816109", name: "AMERICAN EXPRESS CO",      value: 41200, shares: 151610700, weight: 15.6, change: 0, action: "unchanged" },
    { ticker: "BAC",  cusip: "060505104", name: "BANK OF AMERICA CORP",     value: 36400, shares: 810000000, weight: 13.8, change: 0, action: "unchanged" },
    { ticker: "KO",   cusip: "191216100", name: "COCA-COLA CO",             value: 26500, shares: 400000000, weight: 10.0, change: 0, action: "unchanged" },
    { ticker: "CVX",  cusip: "166764100", name: "CHEVRON CORP",             value: 18900, shares: 122892088, weight:  7.2, change: 0, action: "unchanged" },
    { ticker: "OXY",  cusip: "674599105", name: "OCCIDENTAL PETROLEUM CORP",value: 13200, shares: 258739050, weight:  5.0, change: 0, action: "unchanged" },
    { ticker: "KHC",  cusip: "500754106", name: "KRAFT HEINZ CO",           value: 10700, shares: 325634818, weight:  4.1, change: 0, action: "unchanged" },
    { ticker: "MCO",  cusip: "615369105", name: "MOODYS CORP",              value:  9500, shares:  24669778, weight:  3.6, change: 0, action: "unchanged" },
    { ticker: "CB",   cusip: "H1467J104", name: "CHUBB LTD",                value:  7100, shares:  27033750, weight:  2.7, change: 0, action: "unchanged" },
    { ticker: "DVA",  cusip: "23918K108", name: "DAVITA INC",               value:  5300, shares:  36095570, weight:  2.0, change: 0, action: "unchanged" },
    { ticker: "VRSN", cusip: "92343E102", name: "VERISIGN INC",             value:  3100, shares:  13289880, weight:  1.2, change: 0, action: "unchanged" },
  ]),

  filing("pershing", "2025-Q4", "2025-11-14", [
    { ticker: "GOOGL", cusip: "02079K305", name: "ALPHABET INC",                 value: 678,  shares: 678297,   weight: 4.2,  change: 0, action: "unchanged" },
    { ticker: "GOOG",  cusip: "02079K107", name: "ALPHABET INC",                 value: 6164, shares: 6163871,  weight: 37.8, change: 0, action: "unchanged" },
    { ticker: "AMZN",  cusip: "023135106", name: "AMAZON COM INC",               value: 1997, shares: 9607824,  weight: 12.2, change: 0, action: "unchanged" },
    { ticker: "BN",    cusip: "11271J107", name: "BROOKFIELD CORP",              value: 2485, shares: 61403089, weight: 15.2, change: 0, action: "unchanged" },
    { ticker: "HTZ",   cusip: "42806J700", name: "HERTZ GLOBAL HLDGS INC",       value: 70,   shares: 15241127, weight: 0.4,  change: 0, action: "unchanged" },
    { ticker: "HLT",   cusip: "43300A203", name: "HILTON WORLDWIDE HLDGS INC",   value: 750,  shares: 3028664,  weight: 4.6,  change: 0, action: "unchanged" },
    { ticker: "HHH",   cusip: "44267T102", name: "HOWARD HUGHES HOLDINGS INC",   value: 1193, shares: 18852064, weight: 7.3,  change: 0, action: "unchanged" },
    { ticker: "QSR",   cusip: "76131D103", name: "RESTAURANT BRANDS INTL INC",   value: 1690, shares: 22866773, weight: 10.4, change: 0, action: "unchanged" },
    { ticker: "SEAT",  cusip: "812215200", name: "SEAPORT ENTMT GROUP INC",      value: 108,  shares: 5023780,  weight: 0.7,  change: 0, action: "unchanged" },
    { ticker: "UBER",  cusip: "90353T100", name: "UBER TECHNOLOGIES INC",         value: 2173, shares: 30207734, weight: 13.3, change: 0, action: "unchanged" },
    { ticker: "META",  cusip: "30303M102", name: "META PLATFORMS INC",           value: 1529, shares: 2673569,  weight: 9.4,  change: 0, action: "unchanged" },
  ]),
];
