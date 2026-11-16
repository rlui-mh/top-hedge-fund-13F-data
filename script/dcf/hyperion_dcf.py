"""Hyperion DCF under HYPERION_RULES R39 (every input sourced). Prices: Nov 13, 2026 close.
Sources (all accessed Nov 15, 2026 PT):
 RF  10-yr Treasury 5.15% on Nov 13, 2026 (CME Group, 'yields top 5.15%'); FRED DGS10 = 5.10% on Nov 12.
 ERP Damodaran implied ERP Nov 1, 2026: 4.41% (T12m adj. payout, base); range 3.79% (cash yield) to 5.81% (avg CF yield 10y).
 KD  ICE BofA BBB US Corporate effective yield (FRED BAMLC0A4CBBBEY) 6.18% on Nov 12, 2026; all three rated BBB+ by S&P
     (VMC affirmed Mar 13 2026, MLM May 19 2026, CRH Nov 5 2026).
 BETA 5-yr beta, S&P Global via StockAnalysis (Nov 15-16, 2026): VMC 1.00, MLM 1.03, CRH 1.22.
 WEIGHTS market cap and debt from StockAnalysis/S&P (Nov 13 close); CRH debt adds the $8.5B Arcosa EV (closed Oct 23, 2026; CRH 10-Q).
 TG  terminal growth 4.0% = Fed SEP Sep 16 2026 longer-run median real GDP 2.0% + PCE inflation 2.0%.
 VOL USGS MCS 2026 crushed stone: 1,510 Mt (2021) -> 1,500 Mt (2025) = ~0%/yr volume.
"""
RF, ERP, ERP_LO, ERP_HI, KD, TG = 0.0515, 0.0441, 0.0379, 0.0581, 0.0618, 0.040
def wacc(beta, tax, E, D, erp=ERP):
    ke = RF + beta*erp; kd = KD*(1-tax); w = D/(D+E)
    return (1-w)*ke + w*kd, ke, kd, w
def dcf(u0, path, r, tg=TG):
    """path = growth for years 1..5; years 6-10 fade linearly from yr5 growth to tg."""
    pv = 0; f = u0; g5 = path[-1]
    gs = list(path) + [g5 + (tg-g5)*k/5 for k in range(1,6)]
    for t,g in enumerate(gs,1):
        f *= 1+g; pv += f/(1+r)**t
    return pv + f*(1+tg)/(r-tg)/(1+r)**10
co = {
 # VMC: EBITDA $2.4B = 2026 guidance (Q3-26 release); D&A $714M, capex $733M LTM (S&P/StockAnalysis); tax 21.57% LTM (same).
 # Y1 +5.1% = consensus 2027 revenue $8.43B vs $8.02B (S&P via StockAnalysis, Nov 9 2026); Y2-3 4.1% = consensus 3-yr revenue CAGR.
 # Y4-5 = 0% volume (USGS) x price: bear 3.8% (Q3-26 freight-adj price +3.8%, Q3 release), bull 7.5% (2018-25 CAGR $13.25->$21.98, 10-Ks), base = midpoint.
 'VMC': dict(ebitda=2400, da=714, capex=733, tax=0.2157, E=35760, D=5320, nd=5215, sh=128.34, px=278.63, beta=1.00,
             bear=[0.051,0.041,0.041,0.038,0.038], base=[0.051,0.041,0.041,0.0565,0.0565], bull=[0.051,0.041,0.041,0.075,0.075]),
 # MLM: pro forma EBITDA = 2026 guidance midpoint $2.48B (Q3-26 release) + ~64% of LNA's $786M (Aug 21 close) + $85M synergies [est: timing split].
 # D&A ~$1.0B, capex ~$740M [est: LTM $774M/$650M (S&P) grossed up for LNA]; tax 21.0% (2026 guidance).
 # Y1 +4.5% = consensus 2027 revenue $9.35B vs pro forma 2026 $8.95B ($7.80B guidance + 64% of LNA $1.8B) [est pro forma base].
 # Y2-3: no organic consensus public -> 0% volume x 2027 pricing guidance 'mid- to high-single digit' (bear 5%, base 6.5%, bull 8%).
 # Y4-5: 0% volume x price: bear 2.7% (Q3-26 organic mix-adj ASP), bull 7.8% (2018-25 ASP CAGR $13.75->$23.30), base midpoint.
 'MLM': dict(ebitda=3068, da=1000, capex=740, tax=0.21, E=36530, D=13250, nd=13110, sh=71.12, px=513.61, beta=1.03,
             bear=[0.045,0.05,0.05,0.027,0.027], base=[0.045,0.065,0.065,0.0525,0.0525], bull=[0.045,0.08,0.08,0.078,0.078]),
 # CRH: EBITDA = FY26 guidance midpoint $7.9B (Q3-26 release) + ~10/12 of Arcosa 2025 adj. EBITDA $583M [est: closing timing] = $8.39B.
 # D&A ~$2.45B (9M-26 $1.68B annualised + Arcosa) [est]; capex ~$2.8B (2025 $2.7B + Arcosa) [est]; tax 21.5% (2025 10-K: 1,041/4,831).
 # Net debt $15.04B (Sep 30 2026, 10-Q) + $8.5B Arcosa EV. Y1 +4.0% = consensus 2027 revenue $43.18B vs $39.51B less ~$2.1B Arcosa annualisation [est].
 # Y2-3 4.7% = consensus 3-yr revenue CAGR 6.66% stripped of Arcosa (~$2.5B rev) [derived]. Y4-5: 0% volume x price: bear 3.25%
 # (average Q3-26 Americas price change: aggs +5, asphalt +7, cement -2, RMC +3), bull 9.3% (Americas aggs 2023-25: +14/+10/+4%), base midpoint.
 'CRH': dict(ebitda=8390, da=2450, capex=2800, tax=0.215, E=61970, D=30080, nd=23540, sh=665.23, px=93.16, beta=1.22,
             bear=[0.04,0.047,0.047,0.0325,0.0325], base=[0.04,0.047,0.047,0.0628,0.0628], bull=[0.04,0.047,0.047,0.093,0.093]),
}
out={}
for k,c in co.items():
    u = c['ebitda'] - c['capex'] - (c['ebitda']-c['da'])*c['tax']
    w, ke, kd, wt = wacc(c['beta'], c['tax'], c['E'], c['D'])
    ws = [wacc(c['beta'],c['tax'],c['E'],c['D'],e)[0] for e in (ERP_LO,ERP,ERP_HI)]
    print(f"{k}: UFCF0 {u:.0f}  Ke {ke:.2%} Kd(after tax) {kd:.2%} D/(D+E) {wt:.1%}  WACC {w:.2%}  (ERP lo/hi -> {ws[0]:.2%}/{ws[2]:.2%})")
    grid={}
    for lab,r in zip(('ERP 3.79%','ERP 4.41%','ERP 5.81%'),ws):
        row=[round((dcf(u,c[s],r)-c['nd'])/c['sh']) for s in ('bear','base','bull')]
        grid[lab]=row; print('  ',lab,f'WACC {r:.2%}',row)
    base=(dcf(u,c['base'],w)-c['nd'])/c['sh']
    lo,hi=-0.1,0.3
    for _ in range(80):
        m=(lo+hi)/2
        if (dcf(u,[m]*5,w)-c['nd'])/c['sh']<c['px']: lo=m
        else: hi=m
    print(f"   base value {base:.0f} vs price {c['px']} ({base/c['px']-1:+.0%}); reverse DCF implied yr1-5 growth {m:.1%}")
