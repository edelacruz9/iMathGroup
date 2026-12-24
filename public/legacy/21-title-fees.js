/*! (c) 2026 Elliot De la Cruz and iMath Group. All rights reserved. Proprietary and confidential. Licensed for use only; copying, modification, reverse engineering, redistribution or use as a template is prohibited without written permission. */
// Florida title, recording and transfer tax math for every county, plus the four Tool Library
// calculators built on it. Rates are statewide by law; two things change by county: the deed stamp
// rate (Miami-Dade only) and the custom for who pays the owner's title policy.
// Sources, checked December 2026:
//   Title premiums, reissue, simultaneous issue: Fla. Admin. Code 69O-186.003
//   Form 9 endorsement, 10 percent of the owner's plus loan policy premium: 69O-186.005
//   Recording, $10.00 first page and $8.50 each added page: section 28.24, Florida Statutes
//   Deed stamps $0.70 per $100, Miami-Dade $0.60 plus $0.45 surtax except single family: 201.02, 201.031
//   Note stamps $0.35 per $100: 201.08. Intangible tax 2 mills: 199.133
//   Owner's policy custom by county: local practice, not law. The contract decides.
(function (W) {
  "use strict";
  const BUYER = ["Broward", "Collier", "Gadsden", "Jefferson", "Leon", "Miami-Dade", "Santa Rosa", "Sarasota", "Wakulla"];
  const VARIES = ["Columbia", "Dixie", "Escambia", "Hamilton", "Lafayette", "Liberty", "Madison", "Martin", "Monroe", "Suwannee", "Taylor", "Walton"];
  const ALL = ["Alachua", "Baker", "Bay", "Bradford", "Brevard", "Broward", "Calhoun", "Charlotte", "Citrus", "Clay", "Collier", "Columbia", "DeSoto", "Dixie", "Duval", "Escambia", "Flagler", "Franklin", "Gadsden", "Gilchrist", "Glades", "Gulf", "Hamilton", "Hardee", "Hendry", "Hernando", "Highlands", "Hillsborough", "Holmes", "Indian River", "Jackson", "Jefferson", "Lafayette", "Lake", "Lee", "Leon", "Levy", "Liberty", "Madison", "Manatee", "Marion", "Martin", "Miami-Dade", "Monroe", "Nassau", "Okaloosa", "Okeechobee", "Orange", "Osceola", "Palm Beach", "Pasco", "Pinellas", "Polk", "Putnam", "Santa Rosa", "Sarasota", "Seminole", "St. Johns", "St. Lucie", "Sumter", "Suwannee", "Taylor", "Union", "Volusia", "Wakulla", "Walton", "Washington"];
  const HOME = ["Duval", "St. Johns", "Clay", "Nassau", "Baker"];
  const FULL = [[100000, 5.75], [1000000, 5], [5000000, 2.5], [10000000, 2.25], [Infinity, 2]];
  const REISSUE = [[100000, 3.3], [1000000, 3], [10000000, 2], [Infinity, 1.5]];
  const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
  const pos = n => Math.max(0, +n || 0);

  // Premium on the slice of coverage between two amounts, at the tiered rate per $1,000.
  function slice(from, to, tiers) {
    let total = 0, lo = 0;
    for (const [hi, rate] of tiers) {
      const a = Math.max(lo, from), b = Math.min(hi, to);
      if (b > a) total += (b - a) / 1000 * rate;
      lo = hi;
    }
    return total;
  }
  const premium = amt => amt > 0 ? Math.max(100, r2(slice(0, amt, FULL))) : 0;
  // Reissue rates up to the prior policy amount, original rates on anything above it.
  const reissued = (amt, prior) => {
    const cap = Math.min(amt, pos(prior));
    return amt > 0 ? Math.max(100, r2(slice(0, cap, REISSUE) + slice(cap, amt, FULL))) : 0;
  };
  const recording = pages => pages > 0 ? r2(10 + (Math.ceil(pages) - 1) * 8.5) : 0;
  // Stamps are due on each $100 "or fraction thereof". The tiny offset keeps 250000/100 from rounding up.
  const hundreds = amt => Math.ceil(r2(pos(amt)) / 100 - 1e-9);
  const custom = county => BUYER.includes(county) ? "buyer" : VARIES.includes(county) ? "varies" : "seller";
  const deedRate = (county, single) => county === "Miami-Dade" ? (single ? 0.6 : 1.05) : 0.7;

  function fees(o) {
    const purchase = o.purchase !== false;
    const county = ALL.includes(o.county) ? o.county : "Duval";
    const price = purchase ? pos(o.price) : 0;
    const loan = pos(o.loan);
    const single = o.single !== false;
    const cust = custom(county);
    const payer = o.payer === "buyer" || o.payer === "seller" ? o.payer : cust === "buyer" ? "buyer" : "seller";
    const rate = o.reissue ? amt => reissued(amt, o.prior) : premium;
    const owner = purchase ? rate(price) : 0;
    const loanFull = loan ? rate(loan) : 0;
    // With an owner's policy, the loan policy costs the flat simultaneous rate, plus original rates on any part above the price.
    const sim = loan ? (purchase ? r2(pos(o.sim == null ? 25 : o.sim) + slice(price, Math.max(price, loan), FULL)) : loanFull) : 0;
    const totalPolicies = purchase ? r2(owner + sim) : loanFull;
    // Loan Estimate method: the loan policy shows at its full rate, the owner's policy absorbs the difference.
    const lenderLE = !loan ? 0 : !purchase || o.simple ? sim : loanFull;
    const ownerLE = purchase ? Math.max(0, r2(totalPolicies - lenderLE)) : 0;
    const form9 = loan && o.form9 !== false ? r2(totalPolicies * 0.1) : 0;
    const endorse = loan ? pos(o.endorse) : 0;
    const search = pos(o.search), settle = pos(o.settle);
    const recMtg = loan ? recording(o.mtgPages == null ? 22 : +o.mtgPages) : 0;
    const recDeed = purchase ? recording(o.deedPages == null ? 2 : +o.deedPages) : 0;
    const noteStamps = r2(hundreds(loan) * 0.35);
    const intangible = r2(loan * 0.002);
    const perHundred = deedRate(county, single);
    const deedStamps = purchase ? r2(hundreds(price) * perHundred) : 0;
    const buyerPays = payer === "buyer";
    const secBC = r2(search + settle + lenderLE + form9 + endorse);
    const secE = r2(recMtg + recDeed + noteStamps + intangible);
    const secH = purchase && buyerPays ? ownerLE : 0;
    const seller = purchase ? r2(deedStamps + (buyerPays ? 0 : ownerLE)) : 0;
    return { purchase, county, custom: cust, payer, price, loan, single, owner, loanFull, sim, totalPolicies, lenderLE, ownerLE, form9, endorse, search, settle, recMtg, recDeed, noteStamps, intangible, deedPer100: perHundred, deedStamps, secBC, secE, secH, buyer: r2(secBC + secE + secH), seller, insurance: r2(totalPolicies + form9 + endorse) };
  }
  function customText(county) {
    const c = custom(county);
    if (county === "Monroe") return "Varies in the Keys: buyer in the Upper Keys, seller in Marathon, mixed in Key West";
    if (c === "varies") return "No settled custom in " + county + " County, check the contract";
    return (c === "buyer" ? "Buyer" : "Seller") + " usually pays in " + county + " County";
  }
  W.iMathTitle = { fees, premium, reissued, recording, custom, customText, deedRate, COUNTIES: ALL, r2 };

  // ---------- Tool Library calculators ----------
  const M = W.iMathCreate && W.iMathCreate.MODELS;
  if (!M) return;
  const PAYER = { 1: "seller", 2: "buyer" };
  const read = z => ({
    purchase: +z.deal !== 2, price: z.price, loan: z.loan, county: z.county, single: +z.prop !== 2,
    payer: PAYER[+z.payer], reissue: +z.reissue === 1, prior: z.prior, sim: z.sim, form9: z.form9 == null ? true : +z.form9 === 1,
    endorse: z.endorse, search: z.search, settle: z.settle, mtgPages: z.mtgPages, deedPages: z.deedPages, simple: !!z.simple || +z.method === 2
  });
  const pick = f => ({
    lenderLE: f.lenderLE, ownerLE: f.ownerLE, form9Amt: f.form9, endorseAmt: f.endorse, recMtg: f.recMtg, recDeed: f.recDeed,
    noteStamps: f.noteStamps, intangible: f.intangible, deedStamps: f.deedStamps, secBC: f.secBC, secE: f.secE, secH: f.secH,
    buyerTotal: f.buyer, sellerTotal: f.seller, insurance: f.insurance, ownerPremium: f.owner, simPremium: f.sim,
    customNote: customText(f.county), payerName: f.purchase ? (f.payer === "buyer" ? "Buyer" : "Seller") : "Not needed on a refinance",
    payerBuyer: f.payer === "buyer" ? 1 : 0, isPurchase: f.purchase ? 1 : 0, deedPer100: f.deedPer100
  });
  M.flTitle = z => {
    const f = fees(read(z));
    const rows = [];
    const add = (sec, label, how, amt, who) => { if (amt > 0) rows.push({ sec, label, how, amt, who }); };
    add("B/C", "Title services (search, exam)", "Title company", f.search, "Buyer");
    add("B/C", "Settlement or closing fee", "Title company", f.settle, "Buyer");
    add("B/C", "Lender's title policy", !f.purchase ? (+z.reissue === 1 ? "Reissue rate" : "State rate on loan") : +z.method === 2 ? "Simultaneous rate" : "Full state rate", f.lenderLE, "Buyer");
    add("B/C", "Florida Form 9 endorsement", "10% of premiums", f.form9, "Buyer");
    add("B/C", "Other endorsements", "As entered", f.endorse, "Buyer");
    add("E", "Recording, mortgage", Math.ceil(+z.mtgPages || 0) + " pages", f.recMtg, "Buyer");
    add("E", "Recording, deed", Math.ceil(+z.deedPages || 0) + " pages", f.recDeed, "Buyer");
    add("E", "Doc stamps on the note", "$0.35 per $100", f.noteStamps, "Buyer");
    add("E", "Intangible tax", "0.2% of loan", f.intangible, "Buyer");
    if (f.payer === "buyer") add("H", "Owner's title policy (optional)", "State rate", f.ownerLE, "Buyer");
    else add("Seller", "Owner's title policy", "State rate", f.ownerLE, "Seller");
    add("Seller", "Doc stamps on the deed", "$" + f.deedPer100.toFixed(2) + " per $100", f.deedStamps, "Seller");
    if (!f.purchase) rows.forEach(r => (r.who = "Borrower"));
    const quote = pos(z.quote);
    return { vars: Object.assign(pick(f), { quoteDiff: quote ? r2(quote - f.search - f.settle) : 0, hasQuote: quote ? 1 : 0 }), series: { le: rows } };
  };
  M.flSellerNet = z => {
    const f = fees(Object.assign(read(z), { purchase: true, loan: 0 }));
    const listing = r2(f.price * pos(z.listPct)), buyerAgent = r2(f.price * pos(z.buyPct));
    // Florida property tax is paid in arrears, so the seller credits the buyer from January 1 to closing.
    const months = Math.min(12, Math.max(0, +z.closeMonth || 0));
    const tax = +z.taxPaid === 1 ? 0 : r2(pos(z.taxesYr) * (months - 0.5 > 0 ? months - 0.5 : 0) / 12);
    const rows = [];
    const add = (label, how, amt) => { if (amt > 0) rows.push({ label, how, amt }); };
    add("Listing side commission", "Percent of price", listing);
    add("Buyer side commission", "Percent of price", buyerAgent);
    add("Doc stamps on the deed", "$" + f.deedPer100.toFixed(2) + " per $100", f.deedStamps);
    if (f.payer === "seller") add("Owner's title policy", +z.reissue === 1 ? "Reissue rate" : "State rate", f.owner);
    add("Closing, search and lien fees", "Title company", pos(z.settle));
    add("Property tax credit to the buyer", "January 1 to closing", tax);
    add("Credit to the buyer", "As agreed", pos(z.credit));
    add("HOA, warranty, repairs, other", "As entered", pos(z.other));
    const costs = r2(rows.reduce((a, r) => a + r.amt, 0));
    const net = r2(f.price - costs - pos(z.payoff));
    return { vars: { costs, net, beforePayoff: r2(f.price - costs), deedStamps: f.deedStamps, ownerPolicy: f.payer === "seller" ? f.owner : 0, commissions: r2(listing + buyerAgent), taxCredit: tax, customNote: customText(f.county), payerName: f.payer === "buyer" ? "Buyer" : "Seller", costPct: f.price ? costs / f.price : 0 }, series: { items: rows } };
  };
  M.flBuyerCash = z => {
    const loan = Math.max(0, pos(z.price) - pos(z.down));
    const f = fees(Object.assign(read(z), { purchase: true, loan, simple: true }));
    const rows = [];
    const add = (group, label, amt) => { if (amt > 0) rows.push({ group, label, amt }); };
    add("Down payment", "Down payment", pos(z.down));
    add("Lender", "Lender fees, appraisal and credit report", pos(z.lender));
    add("Title", "Title search and closing fee", r2(f.search + f.settle));
    add("Title", "Lender's title policy and endorsements", r2(f.lenderLE + f.form9 + f.endorse));
    if (f.payer === "buyer") add("Title", "Owner's title policy", f.ownerLE);
    add("Government", "Recording", r2(f.recMtg + f.recDeed));
    add("Government", "Doc stamps and intangible tax on the loan", r2(f.noteStamps + f.intangible));
    add("Prepaids", "First year of homeowners insurance", pos(z.insYr));
    add("Prepaids", "Tax and insurance escrow", r2((pos(z.taxesYr) + pos(z.insYr)) / 12 * pos(z.escrowMo)));
    const total = r2(rows.reduce((a, r) => a + r.amt, 0));
    const closing = r2(total - pos(z.down));
    const paid = r2(pos(z.deposit) + pos(z.credit));
    return { vars: { loanAmt: loan, total, closing, paid, cash: r2(total - paid), customNote: customText(f.county), payerName: f.payer === "buyer" ? "Buyer" : "Seller" }, series: { items: rows } };
  };

  const countyOpts = [...HOME, ...ALL.filter(c => !HOME.includes(c))].map(c => ({ label: c, value: c }));
  const IN = {
    price: { id: "price", label: "Purchase price", type: "currency", default: 350000 },
    loan: { id: "loan", label: "Loan amount", type: "currency", default: 332500 },
    county: { id: "county", label: "County", type: "select", default: "Duval", options: countyOpts, help: "All 67 Florida counties. Northeast Florida is listed first." },
    payer: { id: "payer", label: "Owner's title policy paid by", type: "select", default: 0, options: [{ label: "County custom", value: 0 }, { label: "Seller", value: 1 }, { label: "Buyer", value: 2 }], help: "Custom is not law. The contract decides." },
    prop: { id: "prop", label: "Property type", type: "select", default: 1, options: [{ label: "Single family home or condo unit", value: 1 }, { label: "Duplex, multi unit, land or other", value: 2 }], help: "Changes the deed stamps in Miami-Dade only." },
    reissue: { id: "reissue", label: "Reissue rate", type: "select", default: 0, options: [{ label: "No prior policy", value: 0 }, { label: "Yes, prior owner's policy on file", value: 1 }] },
    prior: { id: "prior", label: "Prior policy amount", type: "currency", default: 300000, help: "Used only with the reissue rate." }
  };
  const mk = (base, over) => Object.assign({}, base, over);
  const DISC = "Estimate for planning only. Not a Loan Estimate, a Closing Disclosure, a title commitment or a commitment to lend. The title company or settlement agent sets the final figures.";
  const SRC = "Title premiums follow Florida Administrative Code 69O-186.003. Recording follows section 28.24, Florida Statutes: $10.00 for the first page and $8.50 for each added page, in every county. Stamps and intangible tax follow chapters 201 and 199.";
  const CUSTOM = "Who pays for the owner's title policy is local custom, not law, and either side can agree to pay it. Always follow the signed contract.";
  const leCols = [{ id: "s", label: "Section", expr: "sec", w: 0.8 }, { id: "l", label: "Line", expr: "label", w: 2.3, align: "left" }, { id: "h", label: "How it is figured", expr: "how", w: 1.6, align: "left" }, { id: "a", label: "Amount", expr: "amt", format: "currency2", w: 1 }, { id: "w", label: "Paid by", expr: "who", w: 0.8 }];
  const lib = W.__IMATH_LIB = W.__IMATH_LIB || [];
  const put = (id, name, desc, spec) => { if (!lib.some(t => t.id === id)) lib.push({ id, name, desc, by: "Elliot De la Cruz", approved: "2026-12-23", kind: "tool", spec: Object.assign({ name }, spec) }); };

  put("lib_title_le", "Florida Title Fee Calculator", "State title premiums, stamps, recording and closing fees for all 67 counties, laid out the way they land on the Loan Estimate.", {
    subtitle: "Title, recording and tax figures by Loan Estimate section, for every Florida county",
    category: "Title and government fees",
    model: "flTitle",
    inputs: [
      { id: "deal", label: "Transaction", type: "select", default: 1, options: [{ label: "Purchase", value: 1 }, { label: "Refinance", value: 2 }] },
      IN.county, mk(IN.price, { help: "Not used on a refinance." }), IN.loan, IN.payer, IN.prop,
      { id: "method", label: "Lender's policy shown as", type: "select", default: 1, options: [{ label: "Full rate (Loan Estimate method)", value: 1 }, { label: "Simultaneous rate (actual cost)", value: 2 }], help: "The Loan Estimate shows the full rate. The total title insurance is the same either way." },
      { id: "sim", label: "Simultaneous issue premium", type: "currency", default: 25, help: "State minimum with an owner's policy." },
      mk(IN.reissue, { help: "Purchase: the seller's policy is under 3 years old. Refinance: an owner's policy insured the borrower." }), IN.prior,
      { id: "form9", label: "Florida Form 9 endorsement", type: "select", default: 1, options: [{ label: "Include", value: 1 }, { label: "Leave out", value: 0 }] },
      { id: "endorse", label: "Other endorsements", type: "currency", default: 25, help: "ALTA 8.1 is $25. Add $25 each for PUD, condo or adjustable rate." },
      { id: "search", label: "Title services", type: "currency", default: 250, help: "Search, exam and lien search." },
      { id: "settle", label: "Settlement or closing fee", type: "currency", default: 750 },
      { id: "quote", label: "Fee quote to compare", type: "currency", default: 0, help: "Optional. A quote for those two fees together." },
      { id: "mtgPages", label: "Mortgage pages", type: "number", default: 22, step: 1 },
      { id: "deedPages", label: "Deed pages", type: "number", default: 2, step: 1 }
    ],
    outputs: [
      { id: "o1", label: "Buyer title and government", expr: "buyerTotal", format: "currency2", highlight: true },
      { id: "o2", label: "Seller side", expr: "sellerTotal", format: "currency2", highlight: true },
      { id: "o3", label: "Total title insurance", expr: "insurance", format: "currency2", highlight: true },
      { id: "o4", label: "Owner's policy paid by", expr: "payerName", highlight: true },
      { id: "o5", label: "Section B and C, title services", expr: "secBC", format: "currency2", group: "Loan Estimate sections" },
      { id: "o6", label: "Section E, taxes and government fees", expr: "secE", format: "currency2", group: "Loan Estimate sections" },
      { id: "o7", label: "Section H, owner's title policy", expr: "secH", format: "currency2", group: "Loan Estimate sections" },
      { id: "o8", label: "County custom", expr: "customNote", group: "Good to know" },
      { id: "o9", label: "Buyer's change if the other side pays the owner's policy", expr: "ownerLE", format: "currency2", group: "Good to know" },
      { id: "o10", label: "Quote minus your title and closing fees", expr: "quoteDiff", format: "currency2", group: "Good to know" }
    ],
    tables: [{ title: "Loan Estimate worksheet", series: "le", columns: leCols }],
    notes: [SRC, "Florida Form 9 is 10 percent of the owner's and loan policy premiums together (69O-186.005).", CUSTOM, "Miami-Dade deed stamps are $0.60 per $100, plus a $0.45 surtax on anything other than one single family home or condo unit. Every other county is $0.70 per $100."],
    disclaimer: DISC,
    copyLines: true,
    datasheet: { title: "Title and government fees", eyebrow: "Title and government fees", sections: [
      { type: "summary", label: "Your scenario", items: [{ label: "Transaction", input: "deal" }, { label: "County", input: "county" }, { label: "Purchase price", input: "price" }, { label: "Loan amount", input: "loan" }] },
      { type: "tiles", items: [{ label: "Buyer title and government", expr: "buyerTotal", format: "currency2" }, { label: "Seller side", expr: "sellerTotal", format: "currency2" }, { label: "Total title insurance", expr: "insurance", format: "currency2" }, { label: "Owner's policy paid by", expr: "payerName" }] },
      { type: "table", table: 0, title: "Loan Estimate worksheet" }] }
  });

  put("lib_title_quote", "Florida Title Quote", "A simple title and closing cost quote for agents and clients: who pays what, in plain words, for any Florida county.", {
    subtitle: "What title, recording and state taxes will run, and who usually pays",
    category: "Title quote",
    model: "flTitle",
    inputs: [
      { id: "deal", label: "Transaction", type: "select", default: 1, options: [{ label: "Purchase", value: 1 }, { label: "Refinance", value: 2 }] },
      IN.county, mk(IN.price, { help: "Not used on a refinance." }), mk(IN.loan, { help: "Enter 0 for a cash purchase." }), IN.payer, IN.prop,
      { id: "method", label: "Lender's policy shown as", type: "select", default: 2, options: [{ label: "Actual cost with an owner's policy", value: 2 }, { label: "Full rate, as on a Loan Estimate", value: 1 }] },
      { id: "search", label: "Title search and lien search", type: "currency", default: 250 },
      { id: "settle", label: "Closing fee", type: "currency", default: 750 },
      { id: "sim", label: "Simultaneous issue premium", type: "currency", default: 25 },
      { id: "endorse", label: "Other endorsements", type: "currency", default: 25 },
      { id: "mtgPages", label: "Mortgage pages", type: "number", default: 22, step: 1 },
      { id: "deedPages", label: "Deed pages", type: "number", default: 2, step: 1 }
    ],
    outputs: [
      { id: "o1", label: "Buyer's title and government costs", expr: "buyerTotal", format: "currency2", highlight: true },
      { id: "o2", label: "Seller's stamps and title", expr: "sellerTotal", format: "currency2", highlight: true },
      { id: "o3", label: "Owner's title policy", expr: "ownerLE", format: "currency2", highlight: true },
      { id: "o4", label: "Owner's policy paid by", expr: "payerName", highlight: true },
      { id: "o5", label: "Title company fees and policies", expr: "secBC", format: "currency2", group: "Buyer" },
      { id: "o6", label: "Recording and state taxes on the loan", expr: "secE", format: "currency2", group: "Buyer" },
      { id: "o7", label: "Doc stamps on the deed", expr: "deedStamps", format: "currency2", group: "Seller" },
      { id: "o8", label: "County custom", expr: "customNote", group: "Seller" }
    ],
    tables: [{ title: "Line by line", series: "le", columns: leCols.slice(1) }],
    notes: [CUSTOM, SRC, "The Loan Estimate shows the lender's policy at its full rate and lowers the owner's policy by the same amount, so those two lines can look different there. The total does not change."],
    disclaimer: DISC,
    datasheet: { title: "Florida title quote", eyebrow: "Title quote", sections: [
      { type: "summary", label: "Your scenario", items: [{ label: "Transaction", input: "deal" }, { label: "County", input: "county" }, { label: "Purchase price", input: "price" }, { label: "Loan amount", input: "loan" }] },
      { type: "tiles", items: [{ label: "Buyer's costs", expr: "buyerTotal", format: "currency2" }, { label: "Seller's stamps and title", expr: "sellerTotal", format: "currency2" }, { label: "Owner's title policy", expr: "ownerLE", format: "currency2" }, { label: "Owner's policy paid by", expr: "payerName" }] },
      { type: "table", table: 0, title: "Line by line" }] }
  });

  put("lib_seller_net", "Seller Net Sheet", "What a seller could walk away with after commissions, stamps, title and payoff, for any Florida county.", {
    subtitle: "Estimated proceeds after every seller cost",
    category: "Seller net sheet",
    model: "flSellerNet",
    inputs: [
      mk(IN.price, { label: "Sale price", default: 425000 }), IN.county,
      { id: "payoff", label: "Mortgage payoff", type: "currency", default: 240000, help: "All loans and liens on the home." },
      { id: "listPct", label: "Listing side commission", type: "percent", default: 3, step: 0.25, help: "Always negotiable. Enter the agreement." },
      { id: "buyPct", label: "Buyer side commission", type: "percent", default: 2.5, step: 0.25, help: "Always negotiable. Enter 0 if the seller is not paying it." },
      IN.payer, IN.prop,
      mk(IN.reissue, { help: "The seller's own owner's policy is under 3 years old." }), IN.prior,
      { id: "settle", label: "Closing, search and lien fees", type: "currency", default: 850 },
      { id: "taxesYr", label: "Property taxes, full year", type: "currency", default: 4200 },
      { id: "closeMonth", label: "Closing month", type: "select", default: 6, options: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((m, i) => ({ label: m, value: i + 1 })), help: "Figured to the middle of the month." },
      { id: "taxPaid", label: "This year's tax bill", type: "select", default: 0, options: [{ label: "Not paid yet", value: 0 }, { label: "Already paid by the seller", value: 1 }] },
      { id: "credit", label: "Credit to the buyer", type: "currency", default: 0 },
      { id: "other", label: "HOA, warranty, repairs, other", type: "currency", default: 0 }
    ],
    outputs: [
      { id: "o1", label: "Estimated net to seller", expr: "net", format: "currency", highlight: true, help: "After the payoff." },
      { id: "o2", label: "Total selling costs", expr: "costs", format: "currency", highlight: true },
      { id: "o3", label: "Proceeds before payoff", expr: "beforePayoff", format: "currency", highlight: true },
      { id: "o4", label: "Costs as a share of price", expr: "costPct", format: "percent1", highlight: true },
      { id: "o5", label: "Commissions", expr: "commissions", format: "currency", group: "Biggest pieces" },
      { id: "o6", label: "Doc stamps on the deed", expr: "deedStamps", format: "currency", group: "Biggest pieces" },
      { id: "o7", label: "Owner's title policy", expr: "ownerPolicy", format: "currency", group: "Biggest pieces" },
      { id: "o8", label: "Owner's policy paid by", expr: "payerName", group: "Good to know" },
      { id: "o9", label: "County custom", expr: "customNote", group: "Good to know" }
    ],
    tables: [{ title: "Seller costs line by line", series: "items", columns: [{ id: "l", label: "Cost", expr: "label", w: 2.4 }, { id: "h", label: "How it is figured", expr: "how", w: 1.6, align: "left" }, { id: "a", label: "Amount", expr: "amt", format: "currency2", w: 1 }] }],
    notes: ["Commissions are negotiable and are not set by law or by any board.", "Florida property taxes are paid at the end of the year, so the seller usually credits the buyer for January 1 to closing.", CUSTOM],
    disclaimer: "Estimate for planning only, not a closing statement. The title company or settlement agent sets the final figures.",
    datasheet: { title: "Seller net sheet", eyebrow: "Seller net sheet", sections: [
      { type: "summary", label: "Your sale", items: [{ label: "Sale price", input: "price" }, { label: "County", input: "county" }, { label: "Mortgage payoff", input: "payoff" }, { label: "Closing month", input: "closeMonth" }] },
      { type: "tiles", items: [{ label: "Estimated net to seller", expr: "net", format: "currency" }, { label: "Total selling costs", expr: "costs", format: "currency" }, { label: "Proceeds before payoff", expr: "beforePayoff", format: "currency" }, { label: "Costs as a share of price", expr: "costPct", format: "percent1" }] },
      { type: "table", table: 0, title: "Seller costs line by line" }] }
  });

  put("lib_buyer_cash", "Buyer Cash to Close", "Down payment, closing costs and prepaids in one number, with the deposit and credits taken off, for any Florida county.", {
    subtitle: "How much a buyer should plan to bring to the closing table",
    category: "Cash to close",
    model: "flBuyerCash",
    inputs: [
      mk(IN.price, { default: 350000 }),
      { id: "down", label: "Down payment", type: "amountpct", base: "price", baseLabel: "the purchase price", mode: "pct", default: 5, help: "Tap $ or % to enter it either way." },
      IN.county, IN.payer,
      { id: "lender", label: "Lender fees, appraisal, credit report", type: "currency", default: 2400 },
      { id: "search", label: "Title search and lien search", type: "currency", default: 250 },
      { id: "settle", label: "Closing fee", type: "currency", default: 750 },
      { id: "endorse", label: "Other endorsements", type: "currency", default: 25 },
      { id: "insYr", label: "Homeowners insurance, first year", type: "currency", default: 2400 },
      { id: "taxesYr", label: "Property taxes, full year", type: "currency", default: 4200 },
      { id: "escrowMo", label: "Months of escrow collected", type: "number", default: 3, step: 1 },
      { id: "deposit", label: "Deposit already paid", type: "currency", default: 3500 },
      { id: "credit", label: "Seller and lender credits", type: "currency", default: 0 }
    ],
    outputs: [
      { id: "o1", label: "Estimated cash to close", expr: "cash", format: "currency", highlight: true, help: "After the deposit and credits." },
      { id: "o2", label: "Down payment", expr: "down", format: "currency", highlight: true },
      { id: "o3", label: "Closing costs and prepaids", expr: "closing", format: "currency", highlight: true },
      { id: "o4", label: "Loan amount", expr: "loanAmt", format: "currency", highlight: true },
      { id: "o5", label: "Everything due", expr: "total", format: "currency", group: "How it adds up" },
      { id: "o6", label: "Deposit and credits", expr: "paid", format: "currency", group: "How it adds up" },
      { id: "o7", label: "Owner's policy paid by", expr: "payerName", group: "Good to know" },
      { id: "o8", label: "County custom", expr: "customNote", group: "Good to know" }
    ],
    tables: [{ title: "Line by line", series: "items", columns: [{ id: "g", label: "Type", expr: "group", w: 1.1 }, { id: "l", label: "Item", expr: "label", w: 2.6, align: "left" }, { id: "a", label: "Amount", expr: "amt", format: "currency2", w: 1 }] }],
    notes: ["Prepaid interest, HOA dues, inspections, discount points and mortgage insurance paid at closing are not included. Add them to lender fees if you know them.", CUSTOM],
    disclaimer: "Estimate for planning only. Not a Loan Estimate or a commitment to lend. Your loan officer will give you a Loan Estimate for your own numbers.",
    datasheet: { title: "Cash to close", eyebrow: "Cash to close", sections: [
      { type: "summary", label: "Your purchase", items: [{ label: "Purchase price", input: "price" }, { label: "Down payment", input: "down" }, { label: "County", input: "county" }, { label: "Deposit paid", input: "deposit" }] },
      { type: "tiles", items: [{ label: "Estimated cash to close", expr: "cash", format: "currency" }, { label: "Down payment", expr: "down", format: "currency" }, { label: "Closing costs and prepaids", expr: "closing", format: "currency" }, { label: "Loan amount", expr: "loanAmt", format: "currency" }] },
      { type: "table", table: 0, title: "Line by line" }] }
  });
})(typeof window != "undefined" ? window : globalThis);
