"""Hyperion DCF under HYPERION_RULES R39 (every input sourced).
Prices: CRH at the Nov 13, 2026 close; VMC, MLM and MBGL at the Nov 16, 2026 close (refreshed Nov 17, 2026 PT
after TCI's Q3-2026 13F). Per-company rf/kd overrides are noted on each entry.
Sources (all accessed Nov 15, 2026 PT):
 RF  10-yr Treasury 5.15% on Nov 13, 2026 (CME Group, 'yields top 5.15%'); FRED DGS10 = 5.10% on Nov 12.
 ERP Damodaran implied ERP Nov 1, 2026: 4.41% (T12m adj. payout, base); range 3.79% (cash yield) to 5.81% (avg CF yield 10y).
 KD  ICE BofA BBB US Corporate effective yield (FRED BAMLC0A4CBBBEY) 6.18% on Nov 12, 2026; all three rated BBB+ by S&P
     (VMC affirmed Mar 13 2026, MLM May 19 2026, CRH Nov 5 2026).
 BETA 5-yr beta, S&P Global via StockAnalysis (Nov 15-16, 2026): VMC 1.00, MLM 1.03, CRH 1.22.
 WEIGHTS market cap and debt from StockAnalysis/S&P (Nov 13 close); CRH debt adds the $8.5B Arcosa EV (closed Oct 23, 2026; CRH 10-Q).
 TG  terminal growth 4.0% = Fed SEP Sep 16 2026 longer-run median real GDP 2.0% + PCE inflation 2.0%.
 RF2 10-yr Treasury par yield 5.12% on Nov 16, 2026 (US Treasury daily yield curve) -> used for VMC, MLM, MBGL.
 MBGL (Mobility Global, CARFAX; spun from S&P Global Jul 1, 2026; no 5-yr beta exists):
     beta 0.93 = Damodaran Jan 2026 US 'Information Services' unlevered beta corrected for cash 0.76,
       relevered at D/E 2.05/7.09 and 21% tax: 0.76*(1+0.79*0.289).
     Kd 5.53% = coupon-weighted 5.05% 2029 / 5.45% 2031 / 6.05% 2036 senior notes ($650M/$650M/$700M; Q3-26 10-Q).
     EBITDA 730 = FY26 adj. EBITDA guidance midpoint $755M (Q3-26 8-K, Nov 12) less stock comp ~$25M [est: 9M $18M annualised].
     D&A 311, capex 39 (LTM, S&P via StockAnalysis); tax 31.5% = 9M-26 provision 69 / pretax 219 (10-Q).
     Debt 2,050, cash 351 (S&P/10-Q); shares 294.84M; price $24.04 (Nov 16 close).
     Growth: yr1 7.69% = consensus FY27 revenue $2.02B vs FY26 $1.88B; yrs2-3 7.68% = 3-yr consensus revenue CAGR
       (S&P via StockAnalysis, Nov 16). Yrs4-5 price x volume from the 10-Q: bear 4.5% = pricing actions only
       ($59M on $1,304M 9M-25 revenue), base 7.1% = pricing 4.5% + net new business 2.6% (9M), bull 7.6% = Q3 organic cc.
 VOL USGS MCS 2026 crushed stone: 1,510 Mt (2021) -> 1,500 Mt (2025) = ~0%/yr volume.
"""
RF, ERP, ERP_LO, ERP_HI, KD, TG = 0.0515, 0.0441, 0.0379, 0.0581, 0.0618, 0.040
def wacc(beta, tax, E, D, erp=ERP, rf=None, kdp=None):
    rf = RF if rf is None else rf; kdp = KD if kdp is None else kdp
    ke = rf + beta*erp; kd = kdp*(1-tax); w = D/(D+E)
    return (1-w)*ke + w*kd, ke, kd, w
def dcf(u0, path, r, tg=TG, wc=0.0, rev0=0.0):
    """path = growth for years 1..5; years 6-10 fade linearly from yr5 growth to tg.
    wc/rev0 (optional, e.g. homebuilders): each year also reinvests wc x (revenue increase) in land and homes,
    so FCF_t = UFCF0 x growth - wc x rev_{t-1} x g_t (a shrinking business releases that capital)."""
    pv = 0; f = u0; rev = rev0; g5 = path[-1]
    gs = list(path) + [g5 + (tg-g5)*k/5 for k in range(1,6)]
    for t,g in enumerate(gs,1):
        f *= 1+g; inv = wc*rev*g; rev *= 1+g; pv += (f-inv)/(1+r)**t
    return pv + (f*(1+tg) - wc*rev*tg)/(r-tg)/(1+r)**10
co = {
 # VMC: EBITDA $2.4B = 2026 guidance (Q3-26 release); D&A $714M, capex $733M LTM (S&P/StockAnalysis); tax 21.57% LTM (same).
 # Y1 +5.1% = consensus 2027 revenue $8.43B vs $8.02B (S&P via StockAnalysis, Nov 9 2026); Y2-3 4.1% = consensus 3-yr revenue CAGR.
 # Y4-5 = 0% volume (USGS) x price: bear 3.8% (Q3-26 freight-adj price +3.8%, Q3 release), bull 7.5% (2018-25 CAGR $13.25->$21.98, 10-Ks), base = midpoint.
 'VMC': dict(ebitda=2400, da=714, capex=733, tax=0.2157, E=35580, D=5320, nd=5215, sh=128.34, px=277.26, beta=1.00, rf=0.0512,
             bear=[0.051,0.041,0.041,0.038,0.038], base=[0.051,0.041,0.041,0.0565,0.0565], bull=[0.051,0.041,0.041,0.075,0.075]),
 # MLM: pro forma EBITDA = 2026 guidance midpoint $2.48B (Q3-26 release) + ~64% of LNA's $786M (Aug 21 close) + $85M synergies [est: timing split].
 # D&A ~$1.0B, capex ~$740M [est: LTM $774M/$650M (S&P) grossed up for LNA]; tax 21.0% (2026 guidance).
 # Y1 +4.5% = consensus 2027 revenue $9.35B vs pro forma 2026 $8.95B ($7.80B guidance + 64% of LNA $1.8B) [est pro forma base].
 # Y2-3: no organic consensus public -> 0% volume x 2027 pricing guidance 'mid- to high-single digit' (bear 5%, base 6.5%, bull 8%).
 # Y4-5: 0% volume x price: bear 2.7% (Q3-26 organic mix-adj ASP), bull 7.8% (2018-25 ASP CAGR $13.75->$23.30), base midpoint.
 'MLM': dict(ebitda=3068, da=1000, capex=740, tax=0.21, E=36300, D=13250, nd=13110, sh=71.12, px=510.39, beta=1.03, rf=0.0512,
             bear=[0.045,0.05,0.05,0.027,0.027], base=[0.045,0.065,0.065,0.0525,0.0525], bull=[0.045,0.08,0.08,0.078,0.078]),
 # CRH: EBITDA = FY26 guidance midpoint $7.9B (Q3-26 release) + ~10/12 of Arcosa 2025 adj. EBITDA $583M [est: closing timing] = $8.39B.
 # D&A ~$2.45B (9M-26 $1.68B annualised + Arcosa) [est]; capex ~$2.8B (2025 $2.7B + Arcosa) [est]; tax 21.5% (2025 10-K: 1,041/4,831).
 # Net debt $15.04B (Sep 30 2026, 10-Q) + $8.5B Arcosa EV. Y1 +4.0% = consensus 2027 revenue $43.18B vs $39.51B less ~$2.1B Arcosa annualisation [est].
 # Y2-3 4.7% = consensus 3-yr revenue CAGR 6.66% stripped of Arcosa (~$2.5B rev) [derived]. Y4-5: 0% volume x price: bear 3.25%
 # (average Q3-26 Americas price change: aggs +5, asphalt +7, cement -2, RMC +3), bull 9.3% (Americas aggs 2023-25: +14/+10/+4%), base midpoint.
 'CRH': dict(ebitda=8390, da=2450, capex=2800, tax=0.215, E=61970, D=30080, nd=23540, sh=665.23, px=93.16, beta=1.22,
             bear=[0.04,0.047,0.047,0.0325,0.0325], base=[0.04,0.047,0.047,0.0628,0.0628], bull=[0.04,0.047,0.047,0.093,0.093]),
 # LEN (Lennar; FY ends Nov 30; price $83.79 Nov 16, 2026 close; sources accessed Nov 15-16, 2026):
 #  EBITDA 1,980, EBIT 1,840, D&A 140, capex 126, tax 25.81% = LTM to Aug 31, 2026 (S&P Global via StockAnalysis).
 #  Debt 4,297 = homebuilding senior notes, cash 1,150 = homebuilding cash (Q3-26 10-Q, Aug 31 2026); financial-services
 #    warehouse debt funds mortgages held for sale and is excluded. Shares 237.90M (A+B, S&P); E = shares x price.
 #  Beta 1.38 (5-yr, S&P via StockAnalysis). Kd 6.18% = ICE BofA BBB yield (S&P BBB, Moody's Baa2; Fitch BBB+ outlook
 #    negative Oct 13 2026). rf 5.12% (RF2).
 #  wc 0.59 = (inventory owned $11.54B + land deposits $7.33B, 10-Q) / LTM revenue $31.97B: capital tied up per $ of growth.
 #  rev0 31,470 = consensus FY26 revenue. Y1 +1.1% = consensus FY27 revenue $31.82B vs $31.47B; Y2 +4.8% = FY28 implied by
 #    consensus 3-yr revenue CAGR -0.81% from FY25 $34.19B [derived]; (S&P via StockAnalysis, updated Nov 3 2026).
 #  Y3-5 volume x price: bear -5.4% = deliveries -2.5% (FY26 guide 80.5k vs FY25 82,583; Q3-26 8-K) x ASP -3%
 #    (Q3-26 $372k vs $383k); bull +8.4% = deliveries +6.3%/yr (73,087 FY23 -> 82,583 FY25; 10-K) x price +2.0%
 #    (Fed SEP longer-run PCE inflation); base = midpoint 1.5%.
 'LEN': dict(ebitda=1980, da=140, capex=126, tax=0.2581, E=19934, D=4297, nd=3147, sh=237.90, px=83.79, beta=1.38,
             rf=0.0512, wc=0.59, rev0=31470,
             bear=[0.011,0.048,-0.054,-0.054,-0.054], base=[0.011,0.048,0.015,0.015,0.015], bull=[0.011,0.048,0.084,0.084,0.084]),
 # LEN-MC (scenario, not the base case): operating income averaged over FY21-FY25 = $5,114M (2,858/5,095/5,486/6,791/5,339;
 #   S&P via StockAnalysis) -> EBITDA 5,254 with the same D&A, capex, tax, balance sheet and paths. Pre-2025 years predate the
 #   Millrose land-bank spin (Feb 2025), whose option costs now sit in gross margin, so this overstates today's mid-cycle.
 'LEN-MC': dict(ebitda=5254, da=140, capex=126, tax=0.2581, E=19934, D=4297, nd=3147, sh=237.90, px=83.79, beta=1.38,
             rf=0.0512, wc=0.59, rev0=31470,
             bear=[0.011,0.048,-0.054,-0.054,-0.054], base=[0.011,0.048,0.015,0.015,0.015], bull=[0.011,0.048,0.084,0.084,0.084]),
 'MBGL': dict(ebitda=730, da=311, capex=39, tax=0.315, kdtax=0.21, E=7088, D=2050, nd=1699, sh=294.84, px=24.04, beta=0.93,
             rf=0.0512, kd=0.0553,
             bear=[0.0769,0.0768,0.0768,0.045,0.045], base=[0.0769,0.0768,0.0768,0.071,0.071], bull=[0.0769,0.0768,0.0768,0.076,0.076]),
}
out={}
for k,c in co.items():
    u = c['ebitda'] - c['capex'] - (c['ebitda']-c['da'])*c['tax']
    kt = c.get('kdtax', c['tax'])
    w, ke, kd, wt = wacc(c['beta'], kt, c['E'], c['D'], rf=c.get('rf'), kdp=c.get('kd'))
    ws = [wacc(c['beta'],kt,c['E'],c['D'],e,rf=c.get('rf'),kdp=c.get('kd'))[0] for e in (ERP_LO,ERP,ERP_HI)]
    print(f"{k}: UFCF0 {u:.0f}  Ke {ke:.2%} Kd(after tax) {kd:.2%} D/(D+E) {wt:.1%}  WACC {w:.2%}  (ERP lo/hi -> {ws[0]:.2%}/{ws[2]:.2%})")
    grid={}
    for lab,r in zip(('ERP 3.79%','ERP 4.41%','ERP 5.81%'),ws):
        row=[round((dcf(u,c[s],r,wc=c.get('wc',0),rev0=c.get('rev0',0))-c['nd'])/c['sh']) for s in ('bear','base','bull')]
        grid[lab]=row; print('  ',lab,f'WACC {r:.2%}',row)
    base=(dcf(u,c['base'],w,wc=c.get('wc',0),rev0=c.get('rev0',0))-c['nd'])/c['sh']
    lo,hi=-0.3,0.3
    for _ in range(80):
        m=(lo+hi)/2
        if (dcf(u,[m]*5,w,wc=c.get('wc',0),rev0=c.get('rev0',0))-c['nd'])/c['sh']<c['px']: lo=m
        else: hi=m
    kw = dict(wc=c.get('wc',0), rev0=c.get('rev0',0))
    if (dcf(u,[0.3]*5,w,**kw)-c['nd'])/c['sh'] < c['px']:
        # growth cannot reach the price (reinvestment eats the cash): solve for the starting cash flow the price implies
        lo2,hi2=0.0,20.0
        for _ in range(80):
            k2=(lo2+hi2)/2
            if (dcf(u*k2,c['base'],w,**kw)-c['nd'])/c['sh']<c['px']: lo2=k2
            else: hi2=k2
        ebit_impl=(u*k2-c['da']+c['capex'])/(1-c['tax'])
        print(f"   base value {base:.0f} vs price {c['px']} ({base/c['px']-1:+.0%}); no yr1-5 growth up to 30% reaches the price;"
              f" price implies starting UFCF {u*k2:.0f} (x{k2:.2f}), i.e. EBIT ~{ebit_impl:.0f} on the base path")
    else:
        print(f"   base value {base:.0f} vs price {c['px']} ({base/c['px']-1:+.0%}); reverse DCF implied yr1-5 growth {m:.1%}")
