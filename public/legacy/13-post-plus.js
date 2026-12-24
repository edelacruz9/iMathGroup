/*! (c) 2026 Elliot De la Cruz and iMath Group. All rights reserved. Proprietary and confidential. Licensed for use only; copying, modification, reverse engineering, redistribution or use as a template is prohibited without written permission. */
// The loan officer posts and the added realtor posts, drawn with 13-post-engine.js.
// To add one: post({ id, role, cat, name, look, pill, hook, f, build, cap, remind }).
//   f     fields: { name: [label, english, spanish, "area" | "one"] }. "one" means the same text in both languages.
//   build (S) returns the blocks to stack, or draws a photo first and returns { area, blocks }.
//   cap   captions. {@name} becomes the field, in the caption's own language.
// Words between *stars* are highlighted. Loan officer posts never carry rates, payments or down payment figures.
(function (W) {
  "use strict";
  const KIT = W.iMathKit, CAP = W.iMathCaptions, E = W.iMathPostKit;
  if (!KIT || !CAP || !E) return;
  const { N, LOOK, T, G, V, P, C, R, I, Num, Flap, Stamp, bar, circlePhoto, head, flow, hero, confetti } = E;
  // What was there before belongs to the real estate side; these five work for both.
  const BOTH = ["values", "holiday", "profile_cover"];
  KIT.TEMPLATES.forEach(t => { t.roles = BOTH.includes(t.id) ? ["re", "lo"] : ["re"]; });

  // The Holiday Greeting opens on the season we are in.
  const now = new Date(), md = (now.getMonth() + 1) * 100 + now.getDate();
  if (md >= 1201 && md <= 1226) Object.assign(KIT.SAMPLE, { greeting_en: "HAPPY HOLIDAYS", greeting_es: "FELICES FIESTAS", message_en: "Wishing you a home full of light, laughter and good food this season.", message_es: "Le deseamos una casa llena de luz, risas y buena comida en estas fiestas." });
  if (md >= 1227 || md <= 115) Object.assign(KIT.SAMPLE, { greeting_en: "HAPPY NEW YEAR", greeting_es: "FELIZ AÑO NUEVO", message_en: "Thank you for trusting us with your next chapter. Here is to a great year.", message_es: "Gracias por confiarnos su próximo capítulo. Que sea un gran año." });

  const lines = s => String(s || "").split(/\n|;/).map(x => x.trim()).filter(Boolean);
  const LEGAL = { en: "Subject to credit approval and program guidelines. Not a commitment to lend.", es: "Sujeto a aprobación de crédito y a las reglas del programa. No es un compromiso de préstamo." };
  const REFI = { en: LEGAL.en + " Refinancing may increase the total finance charges over the life of the loan.", es: LEGAL.es + " Refinanciar puede aumentar el costo total de financiamiento durante la vida del préstamo." };

  function post(p) {
    const defs = {}, S0 = KIT.SAMPLE, fields = [];
    if (p.photo) fields.push("photo");
    (p.shared || []).forEach(k => fields.push(k));
    Object.entries(p.f || {}).forEach(([k, [label, en, es, kind]]) => {
      const id = p.id + "_" + k; fields.push(id);
      if (kind === "one") { defs[id] = { label }; S0[id] = en; } else { defs[id] = { label, bil: true, area: kind === "area", full: kind === "area" }; S0[id + "_en"] = en; S0[id + "_es"] = es; }
    });
    const look = LOOK[p.look];
    const t = { id: p.id, cat: p.cat, name: p.name, kind: p.kind || "plus", roles: [p.role], head: p.head || p.pill, hook: p.hook, fields, defs, photoName: p.photoName, va: p.va, legal: p.legal, look: p.look, darkFoot: look.dark, footBg: p.look === "paper" ? "#fbfaf5" : p.look === "green" ? N.white : undefined, remind: p.remind, okPct: p.okPct,
      scene(c, o) {
        const es = o.lang === "es", both = o.lang === "both"; const L = es ? "es" : "en";
        const S = Object.assign({}, o, { c, look, lookName: p.look, u: o.W > o.H ? 0.8 : 1, L, both, es });
        S.raw = (k, l) => { const id = p.id + "_" + k; const d = p.f[k]; return d && d[3] === "one" ? o.data[id] : KIT.tf(o.data, id, l || L); };
        // A field as text. In bilingual posts the Spanish sits right under it, smaller.
        S.tx = (k, q) => S.two(S.raw(k, "en"), S.raw(k, "es"), q, p.f[k] && p.f[k][3] === "one");
        S.two = (en, esT, q, one) => {
          q = q || {}; if (!both || one || E.plain(en) === E.plain(esT)) return T(es && !one ? esT : en, q);
          const s2 = Object.assign({}, q, { size: Math.max(22, q.size * (q.size > 60 ? 0.42 : 0.68)), w: q.w >= 800 ? 700 : 400, color: q.color2 || q.color || undefined, sub2: true, max: 0, wait: 0, fx: "rise", noMark: true });
          return V([T(en, q), { ...T(E.plain(esT), s2), d(cc, x, y, w, k, Q) { T(E.plain(esT), Object.assign({}, s2, { color: q.color2 || Q.look.sub })).d(cc, x, y, w, k, Q); } }], 6);
        };
        S.lab = (en, esT) => es ? esT : en;
        S.sub = (en, esT, q) => S.two(en, esT, Object.assign({ size: 32, w: 400, f: "O", color: look.sub }, q));
        S.legal = p.legal ? () => T((both ? ["en", "es"] : [L]).map(l => (p.legal === "refi" ? REFI : LEGAL)[l]).join(" "), { size: 19, w: 400, f: "O", color: look.sub, al: "c", lh: 1.35 }) : () => null;
        S.items = k => { const a = lines(S.raw(k, L)), b = both ? lines(S.raw(k, "es")) : []; return a.map((x, i) => [x, b[i]]); };
        S.item = ([a, b], q) => both && b ? V([T(a, q), T(b, Object.assign({}, q, { size: q.size * 0.66, w: 400, f: "O", color: q.color2 || undefined }))], 3) : T(a, q);
        if (!p.photo) look.bg(S); else { S.c.fillStyle = N.navy; S.c.fillRect(0, 0, o.W, o.H); }
        const label = both ? p.pill.en : p.pill[L];
        const r = p.build(S);
        const blocks = Array.isArray(r) ? r : r.blocks; const opt = r.opt || {};
        let area = r.area;
        const y0 = p.photo ? 0 : head(S, label);
        if (p.photo) { const keep = S.look; S.look = Object.assign({}, look, { pill: [N.green, N.deep] }); head(S, label); S.look = keep; }
        if (!area) area = { x: o.pad, y: y0 + 6, w: o.W - o.pad * 2, h: o.bottom - y0 - 40 };
        if (area.x !== o.pad || p.photo && o.W > o.H) area = { x: area.x, y: area.y + 70, w: area.w, h: area.h - 90 };
        flow(S, blocks, area.x, area.y, area.w, area.h, opt);
        if (r.after) r.after();
      }
    };
    KIT.TEMPLATES.push(t);
    const cap = l => p.cap[l].replace(/\{@(\w+)\}/g, (m, k) => { const d = p.f[k]; return "{" + p.id + "_" + k + (d && d[3] !== "one" ? "_" + l : "") + "}"; });
    CAP.CAPTIONS[p.id] = { en: cap("en"), es: cap("es") };
  }

  // ---------- layouts shared by several posts ----------
  const myth = S => [
    P(S.lab("MYTH", "MITO"), { ic: "x", bg: N.gray, fg: N.white, al: "c", size: 28 }),
    S.tx("myth", { size: 58, w: 800, al: "c", strike: true, color: S.look.dark ? "#aebccb" : "#5d6b7b" }), G(14),
    P(S.lab("FACT", "REALIDAD"), { ic: "check", bg: N.green, fg: N.deep, al: "c", size: 28, wait: 0.5 }),
    S.tx("fact", { size: 54, w: 800, al: "c" })
  ];
  const tip = (ic) => S => [
    I(ic, S.tx("title", { size: 66, w: 900, max: 4 }), { s: 104, gap: 30, k: "pop", shape: "box" }), bar(130),
    S.tx("body", { size: 40, w: 400, f: "O", lh: 1.36, color: S.look.dark ? "#e8eff6" : "#2b3a4b" })
  ];
  const versus = S => {
    const wide = S.W > S.H, col = (k, bg, fg, sub, tick, kind) => C([S.tx(k + "t", { size: 42, w: 900, color: fg, color2: sub, max: 2 }), ...S.items(k).map(x => I(tick, S.item(x, { size: 28, w: 600, f: "O", color: fg, color2: sub, lh: 1.26 }), { s: 34, gap: 12, bg: k === "a" ? N.white : N.deep, fg: k === "a" ? N.navy : N.white, top: false }))], { bg, fg, sub, k: kind, gap: 20, mid: false, pad: 30 });
    return [S.tx("title", { size: 62, w: 900, al: "c", max: 3 }), R([[1, col("a", N.gi, N.white, "#e4f3e2", "check", "slideL")], [1, col("b", N.white, N.navy, "#4c5866", "check", "slideR")]], wide ? 30 : 22, { stretch: true })];
  };
  const ama = S => {
    const q = S.items("q").slice(0, 3);
    return { blocks: [S.tx("title", { size: 82, w: 900, al: "c", max: 3 }), S.tx("sub", { size: 34, w: 400, f: "O", al: "c", color: S.look.sub }), G(6),
      ...q.map((x, i) => R(i % 2 ? [[1, G(1)], [5, bubble(S, x, i)]] : [[5, bubble(S, x, i)], [1, G(1)]], 0)),
      C([I("send", T(S.lab("Type your question...", "Escriba su pregunta..."), { size: 28, w: 400, f: "O", color: "#5d6b7b" }), { s: 46, bg: N.green, fg: N.deep })], { bg: N.white, pad: 18, r: 40, k: "slideU" })], opt: { gap: 20 } };
  };
  const bubble = (S, x, i) => C([S.item(x, { size: 32, w: 700, color: i % 2 ? N.deep : N.white, color2: i % 2 ? "#23402a" : "#c9d6e4", lh: 1.24 })], { bg: i % 2 ? N.green : "rgba(255,255,255,0.16)", pad: 24, r: 30, k: i % 2 ? "slideR" : "slideL", wait: 0.18 });
  const program = ic => S => [
    I(ic, S.tx("name", { size: 88, w: 900, max: 2, lh: 1.04 }), { s: 132, gap: 32, k: "pop", shape: "box" }),
    S.tx("line", { size: 42, w: 700, lh: 1.24, color: S.look.dark ? "#e8eff6" : N.navy, fx: "rise" }),
    ...S.items("pts").slice(0, 4).map(x => C([I("check", S.item(x, { size: 33, w: 600, f: "O", color: S.look.cfg, color2: S.look.csub, lh: 1.24 }), { s: 44, bg: N.green, fg: N.deep })], { pad: 20, r: 18, k: "slideL" })),
    S.legal()
  ];
  const photoTop = (S, frac, o) => hero(S, S.assets.photo, Object.assign({ frac }, o));
  const fact3 = S => S.items("pts").slice(0, 3).map((x, i) => I(["pin", "star", "heart"][i], S.item(x, { size: 31, w: 600, f: "O", color: N.white, color2: "#c9d6e4", lh: 1.22 }), { s: 46, bg: N.green, fg: N.deep }));
  const bedsRow = S => { const l = S.es ? ["Hab.", "Baños", "Pies²"] : ["Beds", "Baths", "Sq Ft"]; const d = S.data; const a = [d.beds, d.baths, d.sqft].map((v, i) => v ? "*" + v + "* " + l[i] : "").filter(Boolean); return T(a.join("   |   "), { size: 36, w: 800, fx: "rise", max: 1 }); };

  const LO = "lo", RE = "re";
  const TEACH = "Teach", LOANS = "Loan Options", WINS = "Wins", PART = "Realtor Partners", LOCAL = "Local and Personal";
  const noFig = "No rates, payments or down payment figures. Ask people to message you for numbers.";

  // ==================== LOAN OFFICER ====================
  post({ id: "lo_myth", role: LO, cat: TEACH, name: "Myth vs Fact", look: "paper", pill: { en: "MYTH VS FACT", es: "MITO O REALIDAD" },
    hook: { en: "Jax buyers, stop believing *this myth*", es: "Compradores de Jax, no crean *este mito*" },
    f: { myth: ["The myth", "Pre-qualified means I am approved.", "Pre-calificado quiere decir aprobado.", "area"], fact: ["The fact", "Pre-qualified is an *early look*. Pre-approved means your documents were *reviewed*.", "Pre-calificado es un *primer vistazo*. Pre-aprobado es con sus documentos *revisados*.", "area"] },
    build: myth, remind: ["One myth per post. Save the rest for next week.", noFig],
    cap: { en: "Did you believe this one? {@myth} Here is the truth: {@fact} Send this to someone who is house hunting in Northeast Florida.", es: "Usted también lo creía? {@myth} La realidad: {@fact} Compártalo con alguien que está buscando casa en el noreste de Florida." } });

  post({ id: "lo_tip", role: LO, cat: TEACH, name: "Mortgage Tip", look: "navy", pill: { en: "MORTGAGE TIP", es: "CONSEJO HIPOTECARIO" },
    hook: { en: "Do *this* before you shop for a home", es: "Haga *esto* antes de buscar casa" },
    f: { title: ["Tip title", "Get your *documents* ready first", "Tenga listos sus *documentos*"], body: ["The tip", "When your paperwork is ready, your pre-approval moves faster and your offer looks stronger. Start with pay stubs, tax forms, bank statements and your ID.", "Con los papeles listos, su pre-aprobación avanza más rápido y su oferta se ve más fuerte. Empiece con talones de pago, impuestos, estados de cuenta y su identificación.", "area"] },
    build: tip("bulb"), remind: ["Keep it general. Every borrower is different.", noFig],
    cap: { en: "Mortgage tip: {@title}. {@body} Save this for later, and message me when you want a checklist.", es: "Consejo hipotecario: {@title}. {@body} Guárdelo para después y escríbame si quiere la lista completa." } });

  post({ id: "lo_word", role: LO, cat: TEACH, name: "Word of the Day", look: "paper", pill: { en: "WORD OF THE DAY", es: "PALABRA DEL DÍA" },
    hook: { en: "What is *escrow* in 10 seconds", es: "Qué es *escrow* en 10 segundos" },
    f: { word: ["The word", "Escrow", "Escrow"], kind: ["Kind of word", "noun, mortgage term", "término hipotecario"], def: ["Plain meaning", "A neutral account that holds money until everyone does what the contract says.", "Una cuenta neutral que guarda el dinero hasta que todos cumplan con el contrato.", "area"], ex: ["In real life", "After closing, it is also the account that pays your property taxes and homeowners insurance.", "Después del cierre, también es la cuenta que paga sus impuestos y el seguro de la casa.", "area"] },
    build: S => [S.tx("kind", { size: 30, w: 600, f: "O", color: S.look.sub, al: "l" }), V([T("*" + E.plain(S.raw("word")) + "*", { size: 156, w: 900, max: 2, lh: 1.02 }), S.both && E.plain(S.raw("word", "es")) !== E.plain(S.raw("word", "en")) ? T(E.plain(S.raw("word", "es")), { size: 44, w: 700, color: S.look.sub }) : null], 8), G(6), S.tx("def", { size: 50, w: 800, lh: 1.24, fx: "rise" }), C([P(S.lab("IN REAL LIFE", "EN LA VIDA REAL"), { size: 19, bg: N.navy, fg: N.white }), S.tx("ex", { size: 34, w: 400, f: "O", lh: 1.34, color: "#2b3a4b", color2: "#5d6b7b" })], { bar: N.green, pad: 32, gap: 16 })],
    remind: ["Good words to teach: escrow, underwriting, appraisal, title, contingency, points."],
    cap: { en: "Word of the day: {@word}. {@def} {@ex} What mortgage word should I explain next?", es: "Palabra del día: {@word}. {@def} {@ex} Qué palabra le explico la próxima vez?" } });

  post({ id: "lo_versus", role: LO, cat: TEACH, name: "This or That", look: "navy", pill: { en: "THIS OR THAT", es: "ESTO O ESO" },
    hook: { en: "FHA or conventional? *Know the difference*", es: "FHA o convencional? *Conozca la diferencia*" },
    f: { title: ["Headline", "FHA or *conventional*?", "FHA o *convencional*?"], at: ["Left title", "FHA", "FHA"], a: ["Left points, one per line", "Backed by the Federal Housing Administration\nMore room for past credit bumps\nFor homes you will live in", "Respaldado por la Administración Federal de Vivienda\nMás flexible con el historial de crédito\nPara la casa donde vivirá", "area"], bt: ["Right title", "Conventional", "Convencional"], b: ["Right points, one per line", "Follows Fannie Mae and Freddie Mac rules\nRewards stronger credit\nHomes, second homes and rentals", "Sigue las reglas de Fannie Mae y Freddie Mac\nPremia un crédito más fuerte\nCasa propia, segunda casa y renta", "area"] },
    build: versus, remind: ["Compare fairly. Neither side is always better.", noFig],
    cap: { en: "{@title} It depends on your credit, your plans and the home. Tell me a little about your goal and I will walk you through both.", es: "{@title} Depende de su crédito, sus planes y la casa. Cuénteme su meta y le explico las dos opciones." } });

  post({ id: "lo_check", role: LO, cat: TEACH, name: "Checklist", look: "green", pill: { en: "BUYER PREP", es: "PREPÁRESE" },
    hook: { en: "Buying in 2027? Your lender will ask for *these 5*", es: "Compra en 2027? Le pedirán *estos 5*" },
    f: { title: ["Headline", "5 things to gather *before you apply*", "5 cosas que reunir *antes de aplicar*"], list: ["Checklist, one per line", "Two years of W-2s or tax returns\nYour latest month of pay stubs\nTwo months of bank statements\nA government photo ID\nYour landlord or lender contact", "Dos años de W-2 o de impuestos\nTalones de pago del último mes\nDos meses de estados de cuenta\nIdentificación oficial con foto\nContacto de su arrendador o banco", "area"] },
    build: S => ({ blocks: [S.tx("title", { size: 66, w: 900, max: 4 }), G(4), ...S.items("list").slice(0, 7).map(x => C([I("check", S.item(x, { size: 35, w: 700, f: "O", color: N.navy, color2: "#4c5866", lh: 1.2 }), { s: 50, shape: "box", bg: N.navy, fg: N.white })], { bg: N.white, pad: 19, r: 18, k: "slideL", shadow: true }))], opt: { gap: 16 } }),
    remind: ["Never ask people to send documents by direct message. Use your secure upload link.", "Say that some files need more. Self-employed buyers usually do."],
    cap: { en: "Thinking about buying? Get these together first. Your file moves faster when everything is ready. Comment READY and I will send you my full checklist.", es: "Piensa comprar? Reúna esto primero. Su expediente avanza más rápido con todo listo. Comente APROBADO y le mando mi lista completa." } });

  post({ id: "lo_steps", role: LO, cat: TEACH, name: "Steps to Closing", look: "duo", pill: { en: "THE ROAD HOME", es: "EL CAMINO A CASA" },
    hook: { en: "From first call to *keys in hand*", es: "De la primera llamada a *las llaves*" },
    f: { title: ["Headline", "5 steps to *your keys*", "5 pasos hacia *sus llaves*"], list: ["Steps, one per line", "We talk and you apply\nI review your documents\nYou find the home and sign\nAppraisal and underwriting\nClear to close, then keys", "Hablamos y llena su solicitud\nReviso sus documentos\nEncuentra la casa y firma\nAvalúo y evaluación del préstamo\nLuz verde para cerrar, y las llaves", "area"] },
    build: S => { const it = S.items("list").slice(0, 6); return { blocks: [S.tx("title", { size: 80, w: 900, max: 3 }), G(4), ...it.map((x, i) => I(i + 1, S.item(x, { size: 40, w: 700, color: N.white, color2: "#c9d6e4", lh: 1.16 }), { s: 78, gap: 28, bg: i === it.length - 1 ? N.green : N.white, fg: N.deep, wait: 0.15 }))], opt: { gap: 24 } }; },
    remind: ["Do not promise a closing date or approval."],
    cap: { en: "Buying a home feels big until you see the steps. Here is how it goes with us. Which step are you on?", es: "Comprar casa parece mucho hasta que ve los pasos. Así es el proceso con nosotros. En qué paso está usted?" } });

  post({ id: "lo_credit", role: LO, cat: TEACH, name: "Credit 101", look: "navy", pill: { en: "CREDIT 101", es: "CRÉDITO 101" },
    hook: { en: "3 habits that *help your credit* before you buy", es: "3 hábitos que *ayudan a su crédito* antes de comprar" },
    f: { title: ["Headline", "3 habits that *help your credit*", "3 hábitos que *ayudan a su crédito*"], list: ["Three points, one per line", "Pay every bill on time\nKeep card balances low\nHold off on new accounts", "Pague todo a tiempo\nMantenga saldos bajos en sus tarjetas\nEspere para abrir cuentas nuevas", "area"], src: ["Source", "myFICO", "myFICO", "one"] },
    build: S => [S.tx("title", { size: 72, w: 900, max: 3 }), ...S.items("list").slice(0, 3).map((x, i) => C([R([[1, T(String(i + 1), { size: 110, w: 900, color: N.green, al: "c", lh: 0.95, fx: "word" })], [4.6, S.item(x, { size: 42, w: 800, color: N.white, color2: "#c9d6e4", lh: 1.18 })]], 14)], { pad: 24, k: "slideL" })), T(S.lab("Source: ", "Fuente: ") + S.raw("src"), { size: 20, w: 400, f: "O", color: S.look.sub })],
    remind: ["Teach habits. Do not promise a score or a number of points.", "Never call yourself a credit counselor."],
    cap: { en: "Credit 101. {@title} Small steps now can make a big difference when you apply. Want me to look at where you stand? Send me a message.", es: "Crédito 101. {@title} Pequeños pasos hoy pueden hacer una gran diferencia al aplicar. Quiere saber dónde está parado? Envíeme un mensaje." } });

  post({ id: "lo_ama", role: LO, cat: TEACH, name: "Ask Me Anything", look: "duo", pill: { en: "ASK YOUR LENDER", es: "PREGÚNTEME" },
    hook: { en: "Your home loan questions, *answered*", es: "Sus preguntas de hipoteca, *respondidas*" },
    f: { title: ["Headline", "Ask me *anything*", "Pregúnteme *lo que quiera*"], sub: ["Second line", "Home loan questions, plain answers.", "Preguntas de hipotecas, respuestas claras."], q: ["Sample questions, one per line", "Can I buy if I am self-employed?\nDo I need perfect credit?\nHow long does it all take?", "Puedo comprar si trabajo por mi cuenta?\nNecesito crédito perfecto?\nCuánto tiempo toma todo?", "area"] },
    build: ama, remind: ["Answer in general terms in public. Take personal details to a private call.", noFig],
    cap: { en: "Ask me anything about buying, refinancing or getting ready. Drop your question below and I will answer it. No question is too small.", es: "Pregúnteme lo que quiera sobre comprar, refinanciar o prepararse. Deje su pregunta abajo y se la respondo. Ninguna pregunta es pequeña." } });

  // ---------- loan options ----------
  const PROG = (id, name, look, ic, legal, hook, f, cap, extra) => post(Object.assign({ id, role: LO, cat: LOANS, name, look, legal, pill: { en: "KNOW YOUR OPTIONS", es: "CONOZCA SUS OPCIONES" }, hook,
    f: { name: ["Program name", f[0][0], f[0][1]], line: ["One line", f[1][0], f[1][1], "area"], pts: ["Points, one per line", f[2][0], f[2][1], "area"] }, build: program(ic), cap, remind: ["Only describe programs you can really offer today.", noFig] }, extra));
  PROG("lo_first", "First Time Buyer", "duo", "key", true, { en: "Buying your *first home*?", es: "Va a comprar su *primera casa*?" },
    [["*First-time* buyers", "Su *primera* casa"], ["You do not have to figure this out alone.", "No tiene que hacerlo por su cuenta."], ["Programs made for first-time buyers\nHelp may be available for upfront costs\nA plan built around your budget", "Programas para quienes compran por primera vez\nPuede haber ayuda con los gastos iniciales\nUn plan hecho para su presupuesto"]],
    { en: "First-time buyer in Northeast Florida? There may be more help out there than you think. Message me and let's see which programs fit you.", es: "Va a comprar su primera casa en el noreste de Florida? Puede haber más ayuda de la que piensa. Escríbame y vemos qué programas le quedan." }, { remind: ["Check that a program is open and funded before you name it.", "Program funds run out. Say the date you checked if you mention one.", noFig] });
  PROG("lo_va", "VA Loan", "navy", "shield", true, { en: "You served. *Let us serve you*", es: "Usted sirvió. *Permítanos servirle*" },
    [["*VA* home loans", "Préstamos *VA*"], ["You served our country. Now let us serve you.", "Usted sirvió a nuestro país. Ahora permítanos servirle a usted."], ["For eligible veterans, service members and surviving spouses\nNo monthly mortgage insurance\nA benefit you can use more than once", "Para veteranos, militares y cónyuges sobrevivientes elegibles\nSin seguro hipotecario mensual\nUn beneficio que puede usar más de una vez"]],
    { en: "To everyone who served in Northeast Florida: thank you. Your VA home loan benefit is something you earned. Message me and I will explain how it works, step by step. Not affiliated with or endorsed by the U.S. Department of Veterans Affairs.", es: "A todos los que sirvieron en el noreste de Florida: gracias. Su beneficio de préstamo VA es algo que usted se ganó. Escríbame y le explico cómo funciona, paso a paso. No está afiliado ni respaldado por el Departamento de Asuntos de Veteranos de EE. UU." }, { va: true, remind: ["Use the Patriotic palette on this one: Colors for this tab, Patriotic.", "The VA disclaimer prints on the post by itself.", noFig] });
  PROG("lo_fha", "FHA Loan", "paper", "home", true, { en: "Credit not perfect? *Look at FHA*", es: "Su crédito no es perfecto? *Mire FHA*" },
    [["*FHA* loans", "Préstamos *FHA*"], ["Built to open the door for more buyers.", "Hecho para abrirle la puerta a más compradores."], ["More flexible on past credit\nGift funds from family may be allowed\nFor the home you will live in", "Más flexible con el historial de crédito\nSe pueden permitir regalos de la familia\nPara la casa donde vivirá"]],
    { en: "FHA loans were built to open the door for more buyers. If someone told you no before, it may be worth a second look. Message me.", es: "Los préstamos FHA se crearon para abrirle la puerta a más compradores. Si antes le dijeron que no, vale la pena revisar otra vez. Escríbame." });
  PROG("lo_conv", "Conventional Loan", "slate", "build", true, { en: "The loan that *fits most homes*", es: "El préstamo que *va con casi toda casa*" },
    [["*Conventional* loans", "Préstamo *convencional*"], ["Strong credit works in your favor.", "Un buen crédito trabaja a su favor."], ["Primary homes, second homes and rentals\nMortgage insurance can come off as equity grows\nTerms to match your plans", "Casa propia, segunda casa o para renta\nEl seguro hipotecario se puede quitar al crecer su capital\nPlazos según sus planes"]],
    { en: "Conventional loans reward strong credit and work for homes, second homes and rentals. Curious if it is your best fit? Let's compare it side by side with your other options.", es: "Los préstamos convencionales premian el buen crédito y sirven para casa propia, segunda casa o renta. Quiere saber si es lo mejor para usted? Comparemos sus opciones." });
  PROG("lo_self", "Self Employed", "board", "brief", true, { en: "You run your own business. *You can buy too*", es: "Trabaja por su cuenta? *También puede comprar*" },
    [["*Self-employed*? Yes.", "*Por su cuenta*? Sí."], ["Your tax return does not tell the whole story.", "Sus impuestos no cuentan toda la historia."], ["Bank statement and profit and loss options\nFor owners, freelancers and 1099 earners\nWe look at how your business really earns", "Opciones con estados de cuenta o de ganancias\nPara dueños, independientes y 1099\nVemos cómo gana de verdad su negocio"]],
    { en: "Business owners, this one is for you. If your tax return does not show what you really earn, there are other ways to document income. Let's talk about your numbers.", es: "Dueños de negocio, esto es para ustedes. Si sus impuestos no muestran lo que gana de verdad, hay otras formas de comprobar ingresos. Hablemos de sus números." });
  PROG("lo_invest", "Investor Loan", "slate", "chart", true, { en: "Let the *rent* qualify the property", es: "Que la *renta* califique la propiedad" },
    [["*Investor* loans", "Préstamos para *invertir*"], ["Grow your rentals without the usual paper chase.", "Haga crecer sus rentas con menos papeleo."], ["Qualify on the property's rental income\nLong term, short term and small multi-unit\nClose in your name or your company's", "Califique con la renta de la propiedad\nRenta larga, corta o multifamiliar pequeña\nCierre a su nombre o al de su empresa"]],
    { en: "Investors: some loans look at the property's rent instead of your personal income. If you are building a portfolio in Northeast Florida, let's map out the next one.", es: "Inversionistas: algunos préstamos miran la renta de la propiedad en lugar de su ingreso personal. Si está creciendo su portafolio en el noreste de Florida, planeemos la próxima." });
  PROG("lo_refi", "Refinance Checkup", "green", "refresh", "refi", { en: "When did you last *check your mortgage*?", es: "Cuándo fue la última vez que *revisó su hipoteca*?" },
    [["Mortgage *checkup*", "Revise su *hipoteca*"], ["Your life changed. Does your loan still fit?", "Su vida cambió. Su préstamo todavía le queda?"], ["See if a shorter term makes sense\nFind out if mortgage insurance can come off\nUse equity for the home projects you planned", "Vea si le conviene un plazo más corto\nSepa si puede quitar el seguro hipotecario\nUse su capital para los proyectos de la casa"]],
    { en: "You check your car, your phone and your health. When did you last check your mortgage? Send me a message for a quick, no pressure review.", es: "Revisa su carro, su teléfono y su salud. Cuándo revisó su hipoteca? Envíeme un mensaje para una revisión rápida y sin presión." }, { remind: ["Never promise savings. Say you will take a look.", "Do not name the client's current lender or look like you are writing for them.", noFig] });
  PROG("lo_equity", "Home Equity", "duo", "coins", true, { en: "Your home may have *more to give*", es: "Su casa puede *dar más*" },
    [["Home *equity* options", "Use su *capital*"], ["Keep the first mortgage you have. Use the equity you built.", "Conserve su primera hipoteca. Use el capital que ya construyó."], ["Renovate, invest or cover a big expense\nBorrow only what you need\nSee your options before you decide", "Renueve, invierta o cubra un gasto grande\nPida solo lo que necesita\nVea sus opciones antes de decidir"]],
    { en: "Many homeowners have equity they have never looked at. If a project or a big expense is coming, let's review your options before you decide.", es: "Muchos dueños tienen capital que nunca han revisado. Si viene un proyecto o un gasto grande, veamos sus opciones antes de decidir." }, { remind: ["Your home secures this loan. Never call it free money or say it erases debt.", noFig] });

  post({ id: "lo_limits", role: LO, cat: LOANS, name: "2027 Loan Limits", look: "board", legal: true, pill: { en: "NEW FOR 2027", es: "NUEVO EN 2027" },
    hook: { en: "The 2027 loan limit just *went up*", es: "El límite de préstamo 2027 *subió*" },
    f: { title: ["Headline", "2027 conforming loan limit", "Límite de préstamo conforme 2027"], num: ["The limit", "$855,400", "$855,400", "one"], line: ["What it covers", "One-unit homes in 66 of Florida's 67 counties, including Duval, St. Johns, Clay, Nassau and Baker.", "Casas de una unidad en 66 de los 67 condados de Florida, incluidos Duval, St. Johns, Clay, Nassau y Baker.", "area"], up: ["The change", "Up *$22,650* from 2026", "*$22,650* más que en 2026"], src: ["Source", "Federal Housing Finance Agency, November 24, 2026", "Federal Housing Finance Agency, 24 de noviembre de 2026"] },
    build: S => [S.tx("title", { size: 52, w: 800, al: "c", fx: "rise" }), Flap(S.raw("num"), { size: 150, color: N.green }), S.tx("up", { size: 46, w: 800, al: "c" }), S.tx("line", { size: 34, w: 400, f: "O", al: "c", lh: 1.36, color: S.look.sub }), T(S.lab("Source: ", "Fuente: ") + S.raw("src"), { size: 21, w: 400, f: "O", al: "c", color: "#8d98a3" }), S.legal()],
    remind: ["This is a loan size limit, not a price and not a promise. Monroe County is higher.", "Update the number every November when FHFA announces the next year."],
    cap: { en: "The 2027 conforming loan limit is {@num} for a one-unit home in most of Florida. {@line} What does that mean for you? More homes may fit a conventional loan. Message me and let's look at yours. Source: {@src}.", es: "El límite de préstamo conforme para 2027 es {@num} para una casa de una unidad en casi toda Florida. {@line} Qué significa para usted? Más casas pueden entrar en un préstamo convencional. Escríbame y lo revisamos. Fuente: {@src}." } });

  // ---------- wins ----------
  const perm = "Get written permission before you post a client's name, face or home.";
  post({ id: "lo_preapp", role: LO, cat: WINS, name: "Pre-Approved", look: "duo", pill: { en: "CLIENT WIN", es: "LOGRO DE CLIENTE" }, head: { en: "PRE-APPROVED", es: "PRE-APROBADOS" },
    hook: { en: "Officially *pre-approved*", es: "Ya están *pre-aprobados*" },
    f: { top: ["Small line", "Officially", "Oficialmente"], stamp: ["Stamp", "PRE-APPROVED", "PRE-APROBADOS"], who: ["Client (with permission)", "The Martinez Family", "La Familia Martínez"], note: ["Note", "Documents reviewed. Ready to shop with confidence.", "Documentos revisados. Listos para buscar con confianza.", "area"] },
    build: S => { confetti(S, 60); return { blocks: [S.tx("top", { size: 54, w: 800, al: "c" }), Stamp(S.lab(S.raw("stamp", "en"), S.raw("stamp", "es")), { size: 128, wait: 0.2 }), S.tx("who", { size: 56, w: 900, al: "c", caps: true }), S.tx("note", { size: 38, w: 400, f: "O", al: "c", color: S.look.sub, lh: 1.34 })], opt: { gap: 30 } }; },
    remind: [perm, "Only say pre-approved after you reviewed the documents. If not, say pre-qualified.", "Do not share the amount."],
    cap: { en: "Officially pre-approved! {@note} Congratulations to {@who}. Now the fun part starts. Thinking about your own plan? Let's get you there.", es: "Oficialmente pre-aprobados! {@note} Felicidades a {@who}. Ahora empieza lo divertido. Piensa en su propio plan? Vamos paso a paso." } });

  post({ id: "lo_ctc", role: LO, cat: WINS, name: "Clear to Close", look: "navy", pill: { en: "CLIENT WIN", es: "LOGRO DE CLIENTE" }, head: { en: "CLEAR TO CLOSE", es: "LISTOS PARA CERRAR" },
    hook: { en: "The *3 best words* in home buying", es: "Las palabras *que todos esperan*" },
    f: { top: ["Small line", "The words everyone waits for", "Lo que todos esperan oír"], stamp: ["Stamp", "CLEAR\nTO CLOSE", "LISTOS\nPARA CERRAR"], city: ["City or area", "Orange Park, FL", "Orange Park, FL", "one"], note: ["Note", "Every condition is done. Next stop, the closing table.", "Todo completo. La próxima parada es la mesa de cierre.", "area"] },
    build: S => { confetti(S, 70); return { blocks: [S.tx("top", { size: 46, w: 700, al: "c", fx: "rise" }), Stamp(S.lab(S.raw("stamp", "en"), S.raw("stamp", "es")), { size: 150, wait: 0.2 }), P(S.raw("city"), { al: "c", ic: "pin", size: 34, bg: N.green, fg: N.deep }), S.tx("note", { size: 38, w: 400, f: "O", al: "c", color: S.look.sub, lh: 1.34 })], opt: { gap: 30 } }; },
    remind: [perm, "City only. No street address before closing.", "Post it only when the file is truly clear to close."],
    cap: { en: "Clear to close in {@city}! {@note} A big thank you to everyone who worked on this file. Who is next?", es: "Luz verde para cerrar en {@city}! {@note} Gracias a todos los que trabajaron en este préstamo. Quién sigue?" } });

  const winPhoto = (S, title) => { const a = photoTop(S, 0.5); return { area: a, blocks: [title, S.tx("where", { size: 40, w: 700, fx: "rise" }), S.tx("note", { size: 34, w: 400, f: "O", color: "#dbe5ef", lh: 1.34 }), S.raw("team") ? I("users", T(S.raw("team"), { size: 29, w: 600, f: "O", color: "#dbe5ef", lh: 1.25 }), { s: 44, bg: N.green, fg: N.deep }) : null], opt: { mid: 0.4, gap: 20, kmax: 1.15 } }; };
  post({ id: "lo_funded", role: LO, cat: WINS, name: "Just Funded", look: "navy", photo: true, pill: { en: "JUST FUNDED", es: "PRÉSTAMO CERRADO" },
    hook: { en: "Another one *funded* in the 904", es: "Otro préstamo *cerrado* en el 904" },
    f: { title: ["Headline", "Just *funded*", "Ya *cerramos*"], where: ["City or area", "St. Johns County, FL", "St. Johns County, FL", "one"], note: ["Note", "From first call to funding, with updates all the way.", "De la primera llamada al cierre, siempre informados.", "area"], team: ["Realtor to thank (optional)", "With Realtor: Your Partner, Their Brokerage", "", "one"] },
    build: S => winPhoto(S, S.tx("title", { size: 116, w: 900, max: 2, lh: 1 })),
    remind: [perm, "Use your own photo or one you have rights to. Listing photos belong to the listing side.", "Ask the Realtor before you name them."],
    cap: { en: "Just funded in {@where}! {@note} Congratulations to the new homeowners, and thank you to the whole team that got us here.", es: "Préstamo cerrado en {@where}! {@note} Felicidades a los nuevos dueños y gracias a todo el equipo que nos trajo hasta aquí." } });

  post({ id: "lo_firsthome", role: LO, cat: WINS, name: "First Home", look: "navy", photo: true, pill: { en: "FIRST HOME", es: "PRIMER HOGAR" },
    hook: { en: "From renting to *owning*", es: "De rentar a *ser dueños*" },
    f: { title: ["Headline", "First home. *First keys.*", "Primera casa. *Primeras llaves.*"], where: ["Client or area (with permission)", "The Martinez Family", "The Martinez Family", "one"], note: ["Note", "From renting to owning. This is why we do it.", "De rentar a ser dueños. Por esto lo hacemos.", "area"], team: ["Realtor to thank (optional)", "", "", "one"] },
    build: S => winPhoto(S, S.tx("title", { size: 88, w: 900, max: 3, lh: 1.04 })),
    remind: [perm, "Celebrate the win, not who they are. Nothing about family status, origin, age or anything else protected."],
    cap: { en: "First home, first keys! Congratulations to {@where}. {@note} If owning feels far away, let's talk. There may be more ways to get there than you think.", es: "Primera casa, primeras llaves! Felicidades a {@where}. {@note} Si ser dueño le parece lejano, hablemos. Puede haber más caminos de los que piensa." } });

  const quote = S => [T("“", { size: 230, w: 900, color: S.look.ac, lh: 0.52, fx: "pop" }), S.tx("quote", { size: 50, w: 700, lh: 1.3, fx: "rise" }), bar(90), S.tx("who", { size: 36, w: 800, caps: true, fx: "rise" })];
  post({ id: "lo_story", role: LO, cat: WINS, name: "Client Story", look: "paper", pill: { en: "CLIENT STORY", es: "HISTORIA DE CLIENTE" },
    hook: { en: "What our clients *really say*", es: "Lo que *dicen* nuestros clientes" },
    f: { quote: ["Their words", "They answered every question before we even asked it. We always knew *what came next*.", "Respondieron cada pregunta antes de que la hiciéramos. Siempre supimos *qué seguía*.", "area"], who: ["Client (with permission)", "The Martinez Family", "La Familia Martínez"] },
    build: quote, remind: ["Use real words from a real client, with written permission. Never edit the meaning.", "Leave out rates, savings and dollar amounts, even if the client mentioned them."],
    cap: { en: "Nothing beats hearing it from the people we serve. Thank you, {@who}, for trusting us with your home loan. Ready to write your own story? Send me a message.", es: "Nada como escucharlo de las personas que servimos. Gracias, {@who}, por confiarnos su préstamo. Listo para escribir su propia historia? Envíeme un mensaje." } });

  // ---------- realtor partners ----------
  const respa = "Nothing of value in exchange for referrals (RESPA). If you share the cost of an ad, each side pays its own share.";
  post({ id: "lo_partner", role: LO, cat: PART, name: "Partner Spotlight", look: "slate", photo: false, extraPhoto: true, shared: ["photo"], photoName: "Partner photo: use one they sent you", pill: { en: "PARTNER SPOTLIGHT", es: "ALIADO DESTACADO" },
    hook: { en: "A Realtor *you should know*", es: "Un Realtor *que debe conocer*" },
    f: { name: ["Partner name", "Your Partner", "Your Partner", "one"], co: ["Their brokerage", "Their Brokerage, as licensed", "Their Brokerage, as licensed", "one"], why: ["Why you like working with them", "Always prepared, always reachable, and puts *the client first*.", "Siempre listo, siempre disponible y con *el cliente primero*.", "area"], area: ["Area they serve", "Serving Clay County", "Sirviendo al condado de Clay"] },
    build: S => [circlePhoto(S.assets.photo, { s: 330, initials: String(S.raw("name") || "").split(/\s+/).map(x => x[0]).slice(0, 2).join("").toUpperCase() }), T(S.raw("name"), { size: 70, w: 900, al: "c", max: 2 }), T(S.raw("co"), { size: 32, w: 600, f: "O", al: "c", color: S.look.sub }), P(S.raw("area"), { al: "c", ic: "pin", size: 26, bg: N.green, fg: N.deep }), S.tx("why", { size: 44, w: 700, al: "c", lh: 1.26, fx: "rise" })],
    remind: ["Ask first, use their name and brokerage exactly as licensed, and use a photo they sent you.", respa],
    cap: { en: "Partner spotlight: {@name}, {@co}. {@why} {@area}. Tag them below and say hello.", es: "Aliado destacado: {@name}, {@co}. {@why} Etiquételo abajo y salúdelo." } });

  post({ id: "lo_playbook", role: LO, cat: PART, name: "Realtor Playbook", look: "board", pill: { en: "REALTOR PLAYBOOK", es: "PARA REALTORS" },
    hook: { en: "Jax Realtors: this *delays closings*", es: "Realtors de Jax: esto *atrasa cierres*" },
    f: { title: ["Headline", "This *delays closings*", "Esto *atrasa cierres*"], flag: ["The red flag", "Your buyer opens new credit before closing.", "Su comprador abre crédito nuevo antes del cierre.", "area"], fix: ["Your fix", "Every buyer hears \"no new credit until we close\" from me on day one.", "Desde el primer día le digo a cada comprador: nada de crédito nuevo hasta cerrar.", "area"] },
    build: S => [S.tx("title", { size: 80, w: 900, al: "c", max: 3 }), C([P(S.lab("RED FLAG", "ALERTA"), { ic: "flag", bg: "rgba(255,255,255,0.22)", fg: N.white, size: 23 }), S.tx("flag", { size: 44, w: 800, color: N.white, color2: "#ffe1e2", lh: 1.2 })], { bg: N.red, k: "slideL", pad: 36, gap: 18 }), C([P(S.lab("MY FIX", "MI SOLUCIÓN"), { ic: "check", bg: N.deep, fg: N.white, size: 23 }), S.tx("fix", { size: 44, w: 800, color: N.deep, color2: "#1d3a24", lh: 1.2 })], { bg: N.green, k: "slideR", pad: 36, gap: 18, wait: 0.4 })],
    remind: ["One problem and one fix. Agents save posts they can use today.", "Only promise what you do on every file."],
    cap: { en: "Realtors, this one can cost you a closing date. {@flag} How I handle it: {@fix} Send this to an agent you work with.", es: "Realtors, esto puede costarles la fecha de cierre. {@flag} Así lo manejo: {@fix} Compártalo con un agente con quien trabaja." } });

  post({ id: "lo_weekend", role: LO, cat: PART, name: "Available This Weekend", look: "board", pill: { en: "ON CALL", es: "DISPONIBLE" },
    hook: { en: "Writing offers *this weekend*?", es: "Ofertas *este fin de semana*?" },
    f: { title: ["Headline", "Writing offers *this weekend*?", "Ofertas *este fin de semana*?"], d1: ["Day 1", "SAT", "SÁB"], h1: ["Hours 1", "9 TO 5", "9 A 5"], d2: ["Day 2", "SUN", "DOM"], h2: ["Hours 2", "12 TO 5", "12 A 5"], note: ["Note", "Need a letter updated or a buyer to talk to a lender? Text me during these hours.", "Necesita actualizar una carta o que su comprador hable conmigo? Mándeme un texto en este horario.", "area"] },
    build: S => { const row = (d, h) => R([[3, Flap(S.raw(d), { size: 92, color: N.green, al: "l" })], [6, Flap(S.raw(h), { size: 92, al: "r" })]], 14); return [S.tx("title", { size: 76, w: 900, al: "c", max: 3 }), G(6), row("d1", "h1"), row("d2", "h2"), G(4), S.tx("note", { size: 38, w: 400, f: "O", al: "c", color: S.look.sub, lh: 1.36 })]; },
    remind: ["Post hours you will really answer.", "Do not promise a same-day pre-approval. Pre-approval comes after the documents are reviewed."],
    cap: { en: "Realtors, writing offers this weekend? I am around. {@note} Save this post and share it with your team.", es: "Realtors, van a hacer ofertas este fin de semana? Aquí estoy. {@note} Guarde esta publicación y compártala con su equipo." } });

  post({ id: "lo_together", role: LO, cat: PART, name: "Closed Together", look: "navy", photo: true, pill: { en: "CLOSED TOGETHER", es: "CERRAMOS JUNTOS" },
    hook: { en: "Great agents make *great closings*", es: "Grandes agentes, *grandes cierres*" },
    f: { title: ["Headline", "Another one, *together*", "Otro cierre, *juntos*"], where: ["City or area", "Fleming Island, FL", "Fleming Island, FL", "one"], note: ["Note", "Clear communication from contract to closing. That is how it should feel.", "Comunicación clara desde el contrato hasta el cierre. Así debe sentirse.", "area"], team: ["Realtor and brokerage", "With Realtor: Your Partner, Their Brokerage", "", "one"] },
    build: S => winPhoto(S, S.tx("title", { size: 92, w: 900, max: 2, lh: 1.02 })),
    remind: ["Get the Realtor's okay and the client's written permission first.", respa],
    cap: { en: "Another one closed together in {@where}. {@note} {@team}, it is always a pleasure. Congratulations to the new homeowners!", es: "Otro cierre juntos en {@where}. {@note} {@team}, siempre es un gusto. Felicidades a los nuevos dueños!" } });

  const ticket = ic => S => [
    S.tx("title", { size: 80, w: 900, max: 3 }), S.tx("sub", { size: 38, w: 400, f: "O", color: S.look.dark ? "#e8eff6" : "#2b3a4b", lh: 1.32 }),
    C([R([[1, I("cal", S.tx("date", { size: 36, w: 800, max: 1, color: N.navy, color2: "#4c5866" }), { s: 60, bg: N.navy, fg: N.white })], [1, I("clock", S.tx("time", { size: 36, w: 800, max: 1, color: N.navy, color2: "#4c5866" }), { s: 60, bg: N.navy, fg: N.white })]], 18), I("pin", T(S.raw("place"), { size: 34, w: 700, f: "O", color: N.navy, lh: 1.24 }), { s: 60, bg: N.green, fg: N.deep })], { bg: N.white, bar: N.green, pad: 32, gap: 26, k: "slideU", shadow: true }),
    ...S.items("pts").slice(0, 3).map(x => I("check", S.item(x, { size: 33, w: 600, f: "O", color: S.look.fg, color2: S.look.sub, lh: 1.24 }), { s: 44, bg: S.look.dark ? N.green : N.navy, fg: S.look.dark ? N.deep : N.white }))
  ];
  const evF = (t, s, d, h, pl, pt) => ({ title: ["Event name", ...t], sub: ["One line", ...s, "area"], date: ["Date", ...d], time: ["Time", ...h], place: ["Place", pl, pl, "one"], pts: ["What they will learn, one per line", ...pt, "area"] });
  post({ id: "lo_class", role: LO, cat: PART, name: "Class Invite", look: "slate", pill: { en: "FOR REALTORS", es: "PARA REALTORS" },
    hook: { en: "Realtors, *you are invited*", es: "Realtors, *están invitados*" },
    f: evF(["Lunch and *learn*", "Almuerzo y *aprendizaje*"], ["Financing made simple, for agents who want smoother closings.", "Financiamiento explicado fácil, para agentes que quieren cierres sin sorpresas."], ["Thursday, Jan 14", "Jueves 14 de enero"], ["12 to 1 PM", "12 a 1 PM"], "1000 Riverside Ave. Ste 550, Jacksonville", ["What a strong pre-approval looks like\nHow to spot financing trouble early\nPrograms your buyers have not heard of", "Cómo se ve una pre-aprobación fuerte\nCómo ver problemas a tiempo\nProgramas que sus compradores no conocen"]),
    build: ticket(), remind: ["Change the date, time and place. The ones shown are samples.", "Education open to all agents is fine. " + respa],
    cap: { en: "Realtors, you are invited! {@title} on {@date}, {@time}, at {@place}. {@sub} Seats are limited. Comment CLASS and I will save yours.", es: "Realtors, están invitados! {@title}, {@date}, {@time}, en {@place}. {@sub} Cupo limitado. Comente CLASE y le aparto su lugar." } });

  // ---------- local and personal ----------
  const portrait = (S, o) => { return hero(S, S.assets.headshot, { frac: o || 0.56, fy: 0.18, person: true }); };
  post({ id: "lo_meet", role: LO, cat: LOCAL, name: "Meet Your Loan Officer", kind: "agent", look: "navy", photo: false, portrait: true, pill: { en: "MEET YOUR LENDER", es: "CONOZCA A SU PRESTAMISTA" },
    hook: { en: "The person *behind your loan*", es: "La persona *detrás de su préstamo*" },
    f: { title: ["Headline", "Meet *{first}*", "Conozca a *{first}*"], bio: ["Two sentences about you", "I explain every step in plain words, so you always know what comes next.", "Le explico cada paso con palabras sencillas, para que siempre sepa qué sigue.", "area"], pts: ["What you help with, one per line", "First-time buyers\nSelf-employed\nVeterans", "Primera casa\nTrabajo propio\nVeteranos", "area"] },
    build: S => { const a = portrait(S, 0.54); const first = String(S.data.agentName || "").split(/\s+/)[0]; const nm = l => String(S.raw("title", l)).replace(/\{first\}/g, first); return { area: a, hero: true, blocks: [S.two(nm("en"), nm("es"), { size: 104, w: 900, max: 2, lh: 1.02 }), S.tx("bio", { size: 36, w: 400, f: "O", color: "#dbe5ef", lh: 1.34 }), tags(S, S.items("pts").map(x => x[0]))], opt: { mid: 0.42, kmax: 1.15 } }; },
    remind: ["Your headshot is the photo on this one. A clean, bright picture works best."],
    cap: { en: "Hi, I am {agentName}, your loan officer with iMath Group. {@bio} Say hello in the comments or send me a message.", es: "Hola, soy {agentName}, su oficial de préstamos en iMath Group. {@bio} Salúdeme en los comentarios o envíeme un mensaje." } });
  function tags(S, list) {
    let rows, fs, ph;
    const prep = (c, w, k) => { fs = 25 * k; ph = fs * 2.1; E.font(c, 700, fs); rows = [[]]; let x = 0; list.forEach(s => { const pw = c.measureText(s.toUpperCase()).width + fs * 1.7; if (x + pw > w && rows[rows.length - 1].length) { rows.push([]); x = 0; } rows[rows.length - 1].push([s.toUpperCase(), x, pw]); x += pw + fs * 0.6; }); return rows.length * ph + (rows.length - 1) * fs * 0.5; };
    return { empty: !list.length, m: prep, d(c, x, y, w, k) { prep(c, w, k); rows.forEach((r, i) => r.forEach(([s, dx, pw]) => E.fx(c, { k: "pop", lock: true }, () => { c.strokeStyle = N.green; c.lineWidth = 2.5; E.rr(c, x + dx, y + i * (ph + fs * 0.5), pw, ph, ph / 2); c.stroke(); E.font(c, 700, fs); c.fillStyle = N.white; c.fillText(s, x + dx + fs * 0.85, y + i * (ph + fs * 0.5) + ph / 2 + fs * 0.36); }))); } };
  }
  post({ id: "lo_why", role: LO, cat: LOCAL, name: "Why I Do This", look: "duo", pill: { en: "WHY I DO THIS", es: "POR QUÉ LO HAGO" },
    hook: { en: "Why I *really* do this job", es: "La *verdadera* razón de mi trabajo" },
    f: { quote: ["Your reason, in your words", "Behind every loan is someone who was told *not yet*. I love the day we turn that into *keys*.", "Detrás de cada préstamo hay alguien a quien le dijeron *todavía no*. Me encanta el día que eso se vuelve *llaves*.", "area"] },
    build: S => [circlePhoto(S.assets.headshot, { s: 280, initials: String(S.data.agentName || "iM").split(/\s+/).map(x => x[0]).slice(0, 2).join("").toUpperCase() }), S.tx("quote", { size: 58, w: 800, al: "c", lh: 1.2, max: 9 }), bar(110, null, { al: "c" })],
    remind: ["Write it the way you would say it. Personal posts get the most replies."],
    cap: { en: "People ask why I do this. {@quote} That is the math behind iMath. What is your reason for wanting a home?", es: "Me preguntan por qué hago esto. {@quote} Esa es la fórmula de iMath. Cuál es su razón para querer una casa?" } });

  const community = (id, role, cat, name, hook) => post({ id, role, cat, name, look: "navy", photo: true, pill: { en: "COMMUNITY SPOTLIGHT", es: "COMUNIDAD EN FOCO" }, hook,
    f: { place: ["Place or business", "Riverside Arts Market", "Riverside Arts Market", "one"], blurb: ["Why you love it", "Every Saturday under the Fuller Warren Bridge: local artists, food and music right on the St. Johns River.", "Cada sábado bajo el puente Fuller Warren: artistas locales, comida y música junto al río St. Johns.", "area"], where: ["Where", "Riverside, Jacksonville", "Riverside, Jacksonville", "one"] },
    build: S => { const a = photoTop(S, 0.54); return { area: a, blocks: [T(S.raw("place"), { size: 82, w: 900, max: 3, lh: 1.04 }), I("pin", T(S.raw("where"), { size: 32, w: 700, f: "O", color: N.white }), { s: 46, bg: N.green, fg: N.deep }), S.tx("blurb", { size: 34, w: 400, f: "O", color: "#dbe5ef", lh: 1.34 })], opt: { mid: 0.4, gap: 20, kmax: 1.15 } }; },
    remind: ["Tag the business in your post. They often share it.", "Describe the place, not the kind of people who live there."],
    cap: { en: "Community spotlight: {@place}! {@blurb} Supporting the places that make Northeast Florida home is part of who we are. Tag someone you would bring here.", es: "Comunidad en foco: {@place}. {@blurb} Apoyar los lugares que hacen del noreste de Florida un hogar es parte de quiénes somos. Etiquete a alguien que traería aquí." } });
  community("lo_community", LO, LOCAL, "Community Spotlight", { en: "A local spot *worth your Saturday*", es: "Un lugar local *para su sábado*" });

  post({ id: "lo_board", role: LO, cat: LOCAL, name: "904 Market Board", look: "board", okPct: true, pill: { en: "904 MARKET BOARD", es: "LOS NÚMEROS DEL 904" },
    hook: { en: "The 904, *by the numbers*", es: "El 904, *en números*" },
    f: { title: ["Headline", "November in the *904*", "Noviembre en el *904*"], c1: ["Column 1", "NEW", "NUEVAS"], c2: ["Column 2", "SOLD", "VENDIDAS"], r1: ["Row 1: place, value, value", "Duval, 1241, 817", "Duval, 1241, 817", "one"], r2: ["Row 2", "St. Johns, 481, 378", "St. Johns, 481, 378", "one"], r3: ["Row 3", "Clay, 323, 225", "Clay, 323, 225", "one"], src: ["Source and month", "Northeast Florida MLS, residential, November 2026", "Northeast Florida MLS, residencial, noviembre de 2026"] },
    build: S => { const row = k => { const p = String(S.raw(k) || "").split(",").map(x => x.trim()); if (!p[0]) return null; return R([[3.4, T(p[0], { size: 42, w: 800, max: 2, fx: "rise" })], [3.2, Flap(p[1] || "", { size: 70, al: "r" })], [3.2, Flap(p[2] || "", { size: 70, al: "r", color: N.green })]], 20); }; const hd = R([[3.4, G(1)], [3.2, T(S.raw("c1"), { size: 27, w: 800, al: "r", color: S.look.sub, fx: "rise" })], [3.2, T(S.raw("c2"), { size: 27, w: 800, al: "r", color: N.green, fx: "rise" })]], 20); return [S.tx("title", { size: 80, w: 900, max: 2 }), V([hd, row("r1"), row("r2"), row("r3")], 26), T(S.lab("Source: ", "Fuente: ") + S.raw("src"), { size: 21, w: 400, f: "O", color: "#8d98a3" })]; },
    remind: ["The numbers shown are for November 2026. Pull new ones from the MLS every month before you post.", "Always name the source and the month.", "Describe areas by the numbers, never by who lives there. No price predictions."],
    cap: { en: "{@title}, by the numbers. Which county surprised you? Message me for your area. Source: {@src}.", es: "{@title}, en números. Qué condado le sorprendió? Escríbame para ver los de su zona. Fuente: {@src}." } });

  post({ id: "lo_event", role: LO, cat: LOCAL, name: "Homebuyer Class", look: "duo", pill: { en: "YOU ARE INVITED", es: "ESTÁ INVITADO" },
    hook: { en: "Free *homebuyer class* in Jax", es: "Clase gratis *para compradores* en Jax" },
    f: evF(["Homebuyer *class*", "Clase para *compradores*"], ["Everything about buying a home, in plain words. Bring your questions.", "Todo sobre comprar casa, con palabras sencillas. Traiga sus preguntas."], ["Saturday, Jan 23", "Sábado 23 de enero"], ["10 to 11:30 AM", "10 a 11:30 AM"], "1000 Riverside Ave. Ste 550, Jacksonville", ["How to get ready\nWhich programs may help\nWhat happens step by step", "Cómo prepararse\nQué programas pueden ayudar\nQué pasa paso a paso"]),
    build: ticket(), remind: ["Change the date, time and place. The ones shown are samples.", "Open to everyone. No purchase or application needed to attend."],
    cap: { en: "You are invited! {@title} on {@date}, {@time}, at {@place}. {@sub} Comment CLASS and I will save you a seat.", es: "Está invitado! {@title}, {@date}, {@time}, en {@place}. {@sub} Comente CLASE y le aparto un lugar." } });

  // ==================== REALTOR ====================
  const list = "Use only photos you have rights to.", fair = "Describe the home, not the ideal buyer (Fair Housing).";
  const listing = (id, name, pill, hook, build, f, cap, remind) => post({ id, role: RE, cat: "Listings", name, look: "navy", photo: true, shared: f.shared, pill, hook, f: f.own, build, cap, remind });
  const where = S => V([S.data.address && S.t.fields.includes("address") ? T(S.data.address, { size: 40, w: 700, f: "O", fx: "rise" }) : null, S.data.city ? T(S.data.city, { size: 32, w: 400, f: "O", color: "#c7d5e4" }) : null], 6);
  listing("re_soon", "Coming Soon", { en: "COMING SOON", es: "MUY PRONTO" }, { en: "*Coming soon* in {cityShort}", es: "*Muy pronto* en {cityShort}" },
    S => { const a = photoTop(S, 0.54); return { area: a, blocks: [S.tx("title", { size: 108, w: 900, max: 2, lh: 1 }), where(S), bedsRow(S), S.tx("note", { size: 32, w: 400, f: "O", color: "#dbe5ef", lh: 1.34 })], opt: { mid: 0.4, gap: 20, kmax: 1.15 } }; },
    { shared: ["city", "beds", "baths", "sqft"], own: { title: ["Headline", "Coming *soon*", "Muy *pronto*"], note: ["Note", "Be the first to know when it hits the market.", "Sea el primero en saber cuándo sale al mercado.", "area"] } },
    { en: "Coming soon to {cityShort}: {beds} bedrooms, {baths} baths and {sqft} square feet. {@note} Message me for details.", es: "Muy pronto en {cityShort}: {beds} habitaciones, {baths} baños y {sqft} pies cuadrados. {@note} Escríbame para más detalles." },
    ["Have a signed listing agreement first, and enter it as Coming Soon in the MLS before any public post.", "No showings while a listing is Coming Soon. Check the current MLS rule.", list, fair]);
  listing("re_price", "Price Improvement", { en: "PRICE IMPROVEMENT", es: "NUEVO PRECIO" }, { en: "*New price* in {cityShort}", es: "*Nuevo precio* en {cityShort}" },
    S => { const a = photoTop(S, 0.48); return { area: a, blocks: [S.tx("title", { size: 84, w: 900, max: 2, lh: 1.02 }), R([[2, T(S.raw("old"), { size: 52, w: 700, color: "#9fb4c9", strike: true, fx: "rise" })], [3.2, Num(S.data.price, { size: 104, al: "l", wait: 0.4 })]], 16), where(S), bedsRow(S)], opt: { mid: 0.42, gap: 20, kmax: 1.15 } }; },
    { shared: ["address", "city", "price", "beds", "baths", "sqft"], own: { title: ["Headline", "Price *improvement*", "Precio *mejorado*"], old: ["Previous price", "$440,000", "$440,000", "one"] } },
    { en: "New price! {address} in {cityShort} is now {price}. {beds} bedrooms, {baths} baths, {sqft} square feet. Want to see it this week? Send me a message.", es: "Nuevo precio! {address} en {cityShort} ahora está en {price}. {beds} habitaciones, {baths} baños, {sqft} pies cuadrados. Quiere verla esta semana? Envíeme un mensaje." },
    ["Both prices must match the MLS.", list, fair]);
  listing("re_back", "Back on Market", { en: "BACK ON MARKET", es: "DE NUEVO DISPONIBLE" }, { en: "Your *second chance* in {cityShort}", es: "Su *segunda oportunidad* en {cityShort}" },
    S => { const a = photoTop(S, 0.5); return { area: a, blocks: [S.tx("title", { size: 96, w: 900, max: 2, lh: 1.02 }), where(S), T(S.data.price, { size: 60, w: 900, color: N.green }), bedsRow(S), S.tx("note", { size: 32, w: 400, f: "O", color: "#dbe5ef", lh: 1.34 })], opt: { mid: 0.42, gap: 18, kmax: 1.15 } }; },
    { shared: ["address", "city", "price", "beds", "baths", "sqft"], own: { title: ["Headline", "Back on the *market*", "De nuevo *disponible*"], note: ["Note", "Missed it the first time? Here is your second chance.", "Se le fue la primera vez? Esta es su segunda oportunidad.", "area"] } },
    { en: "Back on the market! {address} in {cityShort} is available again at {price}. {@note} Message me to schedule a tour.", es: "De nuevo en el mercado! {address} en {cityShort} está disponible otra vez por {price}. {@note} Escríbame para agendar una visita." },
    ["Never explain why the last contract ended without the seller's okay.", list, fair]);

  post({ id: "re_value", role: RE, cat: "Seller Side", name: "Home Value Offer", look: "duo", pill: { en: "HOME VALUE", es: "VALOR DE SU CASA" },
    hook: { en: "What is *your home* worth today?", es: "Cuánto vale *su casa* hoy?" },
    f: { title: ["Headline", "What is *your home* worth today?", "Cuánto vale *su casa* hoy?"], body: ["What they get", "Get a free home value report built from real sales near you, not a guess from a website.", "Reciba un reporte gratis con ventas reales cerca de usted, no un cálculo de internet.", "area"], cta: ["Ask", "Comment VALUE or send me a message", "Comente VALOR o envíeme un mensaje"] },
    build: S => [S.tx("title", { size: 82, w: 900, al: "c", max: 3 }), Flap("$???,???", { size: 128, color: N.green, tile: "#0b2340" }), S.tx("body", { size: 38, w: 400, f: "O", al: "c", color: S.look.sub, lh: 1.36 }), P(S.lab(S.raw("cta", "en"), S.raw("cta", "es")), { al: "c", ic: "chat", size: 30, bg: N.green, fg: N.deep })],
    remind: ["The CMA tab builds the report you are offering.", "Call it a market analysis, never an appraisal.", "Do not solicit owners who already have a signed listing with someone else."],
    cap: { en: "{@title} {@body} {@cta} and I will put yours together.", es: "{@title} {@body} {@cta} y le preparo el suyo." } });
  post({ id: "re_sellertip", role: RE, cat: "Seller Side", name: "Seller Tip", look: "green", pill: { en: "SELLER TIP", es: "CONSEJO PARA VENDER" },
    hook: { en: "Selling soon? *Start here*", es: "Va a vender? *Empiece aquí*" },
    f: { title: ["Tip title", "Fix the *small stuff* first", "Arregle *lo pequeño* primero"], body: ["The tip", "Loose handles, dead bulbs and scuffed paint make buyers wonder what else is wrong. One weekend of small repairs can change how your home feels.", "Manijas flojas, focos fundidos y pintura gastada hacen dudar al comprador. Un fin de semana de arreglos pequeños puede cambiar cómo se siente su casa.", "area"] },
    build: tip("home"), remind: ["Keep tips general. No loan or rate advice on real estate posts."],
    cap: { en: "Seller tip: {@title}. {@body} Thinking about selling this year? Let's make your list together.", es: "Consejo para vender: {@title}. {@body} Piensa vender este año? Hagamos su lista juntos." } });
  post({ id: "re_anniv", role: RE, cat: "Agent Brand", name: "Home Anniversary", look: "duo", pill: { en: "HOME ANNIVERSARY", es: "ANIVERSARIO DE CASA" },
    hook: { en: "Happy *home anniversary*", es: "Feliz *aniversario de casa*" },
    f: { num: ["Years", "1", "1", "one"], unit: ["Word after the number", "year home", "año en casa"], who: ["Client (with permission)", "The Martinez Family", "La Familia Martínez"], note: ["Note", "Here is to every memory made since the day you got your keys.", "Por cada recuerdo desde el día que recibió sus llaves.", "area"] },
    build: S => { confetti(S, 60); return { blocks: [Num(S.raw("num"), { size: 330 }), S.tx("unit", { size: 78, w: 900, al: "c", caps: true }), S.tx("who", { size: 46, w: 800, al: "c", color: N.green }), S.tx("note", { size: 37, w: 400, f: "O", al: "c", color: S.look.sub, lh: 1.36 })], opt: { gap: 16 } }; },
    remind: ["Get written permission before posting a client name.", "Send it to them privately too. It is a great reason to check in."],
    cap: { en: "Happy home anniversary to {@who}! {@note} How long have you been in your home? Tell me below.", es: "Feliz aniversario de casa a {@who}! {@note} Cuánto tiempo lleva en su casa? Cuénteme abajo." } });
  post({ id: "re_myth", role: RE, cat: "Education", name: "Myth vs Fact", look: "paper", pill: { en: "MYTH VS FACT", es: "MITO O REALIDAD" },
    hook: { en: "Jax sellers, stop believing *this myth*", es: "Vendedores de Jax, no crean *este mito*" },
    f: { myth: ["The myth", "I should wait for spring to sell.", "Debo esperar la primavera para vender.", "area"], fact: ["The fact", "Homes sell in Northeast Florida *every month of the year*. Price and preparation matter more than the season.", "En el noreste de Florida se venden casas *todos los meses del año*. El precio y la preparación pesan más que la temporada.", "area"] },
    build: myth, remind: ["Back it up. Be ready to show the numbers if someone asks.", "Keep it about real estate. Send loan questions to your loan officer."],
    cap: { en: "True or false? {@myth} The fact: {@fact} Curious about your own timing? Message me.", es: "Verdadero o falso? {@myth} La realidad: {@fact} Quiere ver cuál es su mejor momento? Escríbame." } });
  post({ id: "re_versus", role: RE, cat: "Education", name: "This or That", look: "navy", pill: { en: "THIS OR THAT", es: "ESTO O ESO" },
    hook: { en: "Townhome or house? *Pick a side*", es: "Townhome o casa? *Elija*" },
    f: { title: ["Headline", "Townhome or *house*?", "Townhome o *casa*?"], at: ["Left title", "Townhome", "Townhome"], a: ["Left points, one per line", "Less yard work\nShared amenities in many communities\nHOA rules and dues", "Menos trabajo de patio\nAmenidades compartidas en muchas comunidades\nReglas y cuotas de HOA", "area"], bt: ["Right title", "House", "Casa"], b: ["Right points, one per line", "A yard of your own\nMore freedom to change things\nYou handle the upkeep", "Patio propio\nMás libertad para hacer cambios\nEl mantenimiento va por su cuenta", "area"] },
    build: versus, remind: ["Compare the homes, never the kind of people who live in them.", "Ask people to vote in the comments."],
    cap: { en: "{@title} Vote in the comments. If you are not sure which fits you, let's go see one of each.", es: "{@title} Vote en los comentarios. Si no sabe cuál le conviene, vamos a ver una de cada una." } });
  post({ id: "re_ama", role: RE, cat: "Education", name: "Ask Me Anything", look: "duo", pill: { en: "ASK YOUR REALTOR", es: "PREGÚNTEME" },
    hook: { en: "Your real estate questions, *answered*", es: "Sus preguntas de bienes raíces, *respondidas*" },
    f: { title: ["Headline", "Ask me *anything*", "Pregúnteme *lo que quiera*"], sub: ["Second line", "Buying, selling or just curious.", "Comprar, vender o solo curiosidad."], q: ["Sample questions, one per line", "How do I start looking?\nWhat should I fix before I sell?\nWhat happens at an inspection?", "Cómo empiezo a buscar?\nQué arreglo antes de vender?\nQué pasa en una inspección?", "area"] },
    build: ama, remind: ["Answer in general terms in public. Take personal details to a private call.", "Send loan questions to your loan officer."],
    cap: { en: "Ask me anything about buying or selling in Northeast Florida. Drop your question below and I will answer it.", es: "Pregúnteme lo que quiera sobre comprar o vender en el noreste de Florida. Deje su pregunta abajo y se la respondo." } });
  post({ id: "re_hood", role: RE, cat: "Education", name: "Neighborhood Guide", look: "navy", photo: true, pill: { en: "NEIGHBORHOOD GUIDE", es: "GUÍA DEL VECINDARIO" },
    hook: { en: "3 things to know about *Riverside*", es: "3 cosas que saber de *Riverside*" },
    f: { place: ["Neighborhood", "Riverside", "Riverside", "one"], pts: ["Three facts, one per line", "Historic homes near the St. Johns River\nCoffee shops, parks and a Saturday market\nMinutes from downtown", "Casas históricas cerca del río St. Johns\nCafés, parques y mercado los sábados\nA minutos del centro", "area"] },
    build: S => { const a = photoTop(S, 0.48); return { area: a, blocks: [T(S.raw("place"), { size: 104, w: 900, max: 2, lh: 1 }), ...fact3(S)], opt: { mid: 0.42, gap: 22, kmax: 1.15 } }; },
    remind: ["Facts about places, parks and homes only. Never who lives there, schools as good or bad, or safe and unsafe (Fair Housing).", "Update the video opening line with your neighborhood's name.", list],
    cap: { en: "Neighborhood guide: {@place}. Homes, parks and places worth knowing. Which area should I cover next?", es: "Guía del vecindario: {@place}. Casas, parques y lugares que vale la pena conocer. Qué zona quiere ver después?" } });

  // ---------- carousel slides, ready to post ----------
  // Three slides that follow slide 1. Each line is [title, text]. Written to match the sample on slide 1.
  const SLIDES = {
    lo_myth: { en: [["Pre-qualified", "You tell a lender about your income, debts and savings. It is a quick early look."], ["Pre-approved", "A lender reviews your pay stubs, tax forms, bank statements and credit. Sellers take it more seriously."], ["What to do now", "Gather your documents before you tour. You will know your range and your offer will be ready."]],
      es: [["Pre-calificado", "Usted le cuenta al prestamista sus ingresos, deudas y ahorros. Es una primera mirada rápida."], ["Pre-aprobado", "Se revisan sus talones de pago, impuestos, estados de cuenta y crédito. Los vendedores lo toman más en serio."], ["Qué hacer ahora", "Reúna sus documentos antes de ver casas. Sabrá su rango y su oferta estará lista."]] },
    lo_tip: { en: [["Income", "Recent pay stubs and your last two years of W-2s or tax returns."], ["Savings", "Two months of statements for every account you plan to use."], ["You", "A government photo ID and your addresses for the last two years."]],
      es: [["Ingresos", "Talones de pago recientes y sus últimos dos años de W-2 o de impuestos."], ["Ahorros", "Dos meses de estados de cuenta de cada cuenta que piensa usar."], ["Usted", "Identificación oficial con foto y sus direcciones de los últimos dos años."]] },
    lo_word: { en: [["During the purchase", "Your earnest money deposit sits in escrow until closing, so neither side holds it."], ["After you move in", "An escrow account can collect a little each month and pay your property taxes and home insurance for you."], ["Good question to ask", "Will my loan have an escrow account? Ask before closing, not after."]],
      es: [["Durante la compra", "Su depósito queda en escrow hasta el cierre, así ninguna de las partes lo tiene."], ["Después de mudarse", "Una cuenta escrow puede juntar un poco cada mes y pagar por usted los impuestos y el seguro de la casa."], ["Una buena pregunta", "Mi préstamo tendrá cuenta escrow? Pregunte antes del cierre, no después."]] },
    lo_versus: { en: [["FHA may fit when", "Your credit has a few bumps and you will live in the home."], ["Conventional may fit when", "Your credit is strong, or you are buying a second home or a rental."], ["The right way to choose", "Compare both side by side with your real numbers. We do that together."]],
      es: [["FHA puede convenirle si", "Su crédito tiene algunos tropiezos y va a vivir en la casa."], ["Convencional puede convenirle si", "Su crédito es fuerte, o compra una segunda casa o una propiedad para rentar."], ["La mejor forma de elegir", "Compare las dos opciones con sus números reales. Lo hacemos juntos."]] },
    lo_check: { en: [["Send every page", "Clear PDFs or photos of all pages. Yes, even the blank ones."], ["Self-employed?", "Add your business tax returns and a profit and loss statement for this year."], ["Keep it safe", "Use a secure upload link. Never email your Social Security number."]],
      es: [["Envíe todas las páginas", "PDF o fotos claras de cada página. Sí, hasta las que están en blanco."], ["Trabaja por su cuenta?", "Agregue los impuestos del negocio y un estado de ganancias y pérdidas de este año."], ["Cuide su información", "Use un enlace seguro. Nunca envíe su Seguro Social por correo electrónico."]] },
    lo_steps: { en: [["Before you shop", "We talk, you apply and I review your documents. Now you know your range."], ["Under contract", "The appraisal is ordered, title work starts and underwriting reviews the file."], ["The finish line", "Clear to close means the final review is done. You sign, and the keys are yours."]],
      es: [["Antes de buscar", "Hablamos, llena su solicitud y reviso sus documentos. Ya sabe su rango."], ["Bajo contrato", "Se pide el avalúo, empieza el trabajo de título y se evalúa su expediente."], ["La recta final", "Luz verde quiere decir que terminó la última revisión. Usted firma y recibe sus llaves."]] },
    lo_credit: { en: [["On time, every time", "Payment history counts the most. Autopay keeps one busy week from costing you."], ["Keep balances low", "Pay cards down before the statement date, not only the due date."], ["Hold off on new accounts", "No new cards, cars or furniture loans until you have your keys."]],
      es: [["A tiempo, siempre", "Su historial de pagos es lo que más cuenta. Los pagos automáticos le evitan un descuido."], ["Saldos bajos", "Baje el saldo antes de la fecha de corte, no solo antes del vencimiento."], ["Espere para abrir cuentas", "Nada de tarjetas, carros o muebles a crédito hasta tener sus llaves."]] },
    lo_ama: { en: [["Self-employed?", "Many people who work for themselves buy homes. We look at your tax returns or, with some programs, your bank statements."], ["Perfect credit?", "You do not need it. Different programs have different rules. Let's see where you stand."], ["How long?", "It depends on the contract, the appraisal and how fast documents come in. Early documents help the most."]],
      es: [["Trabaja por su cuenta?", "Muchas personas con negocio propio compran casa. Vemos sus impuestos o, con algunos programas, sus estados de cuenta."], ["Crédito perfecto?", "No lo necesita. Cada programa tiene sus reglas. Veamos dónde está usted."], ["Cuánto toma?", "Depende del contrato, del avalúo y de qué tan rápido lleguen los documentos. Entregarlos temprano ayuda mucho."]] },
    lo_first: { en: [["You may count", "Many programs call you a first-time buyer if you have not owned a home in the last three years."], ["Help may be available", "State and local programs may help with upfront costs if you qualify."], ["Start here", "Set up a call time with me before you tour. We build the plan around your budget."]],
      es: [["Quizás usted califica", "Muchos programas lo consideran primer comprador si no ha tenido casa en los últimos tres años."], ["Puede haber ayuda", "Programas estatales y locales pueden ayudar con los gastos iniciales si califica."], ["Empiece aquí", "Haga una cita conmigo antes de ver casas. Armamos el plan según su presupuesto."]] },
    lo_va: { en: [["Who may be eligible", "Veterans, active duty, many Guard and Reserve members, and some surviving spouses."], ["Good to know", "There is no monthly mortgage insurance. Many borrowers pay a one-time funding fee, and some are exempt."], ["First step", "I can help you request your Certificate of Eligibility."]],
      es: [["Quién puede ser elegible", "Veteranos, militares activos, muchos miembros de la Guardia y la Reserva, y algunos cónyuges sobrevivientes."], ["Bueno saberlo", "No lleva seguro hipotecario mensual. Muchos pagan un cargo único al VA, y algunos están exentos."], ["Primer paso", "Le ayudo a pedir su Certificado de Elegibilidad."]] },
    lo_fha: { en: [["Who it fits", "Buyers with past credit bumps or a shorter credit history who will live in the home."], ["What to know", "FHA loans carry mortgage insurance, and the home has to meet FHA property standards."], ["Family can help", "Gift money from family may be allowed when it is documented the right way."]],
      es: [["Para quién es", "Compradores con tropiezos de crédito o poco historial que van a vivir en la casa."], ["Lo que debe saber", "Los préstamos FHA llevan seguro hipotecario y la casa debe cumplir las normas de FHA."], ["La familia puede ayudar", "Se puede permitir dinero regalado por familiares si se documenta bien."]] },
    lo_conv: { en: [["Who it fits", "Buyers with stronger credit, including second homes and rentals."], ["Mortgage insurance can end", "If your loan has it, you can ask to remove it once you build enough equity."], ["Ask me about", "Programs for buyers under certain income limits."]],
      es: [["Para quién es", "Compradores con mejor crédito, incluso para segunda casa o para rentar."], ["El seguro puede terminar", "Si su préstamo lleva seguro hipotecario, puede pedir quitarlo cuando tenga suficiente capital."], ["Pregúnteme por", "Programas para compradores con ciertos límites de ingresos."]] },
    lo_self: { en: [["Tax returns", "The usual path. Items like depreciation can be added back, so your income may be higher than you think."], ["Bank statements", "Some programs look at your deposits instead of your tax returns."], ["Plan ahead", "Talk with me and your tax pro before you file. Write-offs can change what you qualify for."]],
      es: [["Impuestos", "El camino usual. La depreciación se puede sumar de nuevo, así que su ingreso puede ser mayor de lo que cree."], ["Estados de cuenta", "Algunos programas miran sus depósitos en lugar de sus impuestos."], ["Planee con tiempo", "Hable conmigo y con su contador antes de declarar. Las deducciones pueden cambiar cuánto califica."]] },
    lo_invest: { en: [["The home's income", "Some programs look at the rent the home can bring in instead of your personal income."], ["What to have ready", "A lease or a market rent estimate, an insurance quote and your reserves."], ["Before you offer", "Send me the address and I will tell you what the file would need."]],
      es: [["El ingreso de la casa", "Algunos programas miran la renta que puede generar la casa en lugar de su ingreso personal."], ["Qué tener listo", "Un contrato de renta o un estimado de renta, una cotización de seguro y sus reservas."], ["Antes de ofertar", "Envíeme la dirección y le digo qué necesitaría el expediente."]] },
    lo_refi: { en: [["Why people refinance", "To change the loan type, take cash out, or remove someone from the loan."], ["What to weigh", "A refinance has closing costs and may increase the total finance charges over the life of the loan."], ["The full picture", "I will show you all of it, including when it does not make sense."]],
      es: [["Por qué refinanciar", "Para cambiar el tipo de préstamo, sacar efectivo o quitar a alguien del préstamo."], ["Qué considerar", "Refinanciar tiene gastos de cierre y puede aumentar el costo total de financiamiento durante la vida del préstamo."], ["El panorama completo", "Le muestro todo, incluso cuando no conviene."]] },
    lo_equity: { en: [["What people use it for", "Repairs, a new roof, an addition, or combining other debts."], ["Two common ways", "A home equity line you draw from, or a new mortgage that pays you cash."], ["Remember", "Your home secures the loan. Borrow for things that last."]],
      es: [["Para qué se usa", "Reparaciones, techo nuevo, una ampliación o juntar otras deudas."], ["Dos formas comunes", "Una línea de crédito sobre su casa, o una hipoteca nueva que le da efectivo."], ["Recuerde", "Su casa garantiza el préstamo. Úselo para cosas que duran."]] },
    lo_limits: { en: [["What it means", "It is the largest loan Fannie Mae and Freddie Mac will buy. It is not a limit on home prices."], ["Need more than that?", "Jumbo loans pick up from there, with their own rules."], ["Were you just over the line?", "A loan that was jumbo in 2026 may be conforming in 2027. Let's take another look."]],
      es: [["Qué significa", "Es el préstamo más grande que compran Fannie Mae y Freddie Mac. No limita el precio de la casa."], ["Necesita más?", "Los préstamos jumbo siguen desde ahí, con sus propias reglas."], ["Estaba cerca del límite?", "Un préstamo que era jumbo en 2026 puede ser conforme en 2027. Volvamos a verlo."]] },
    lo_playbook: { en: [["Day one", "I ask your buyer in writing: no new credit, no surprise deposits, no job changes without calling me first."], ["Before final approval", "Credit gets checked again, so we look early and leave no surprises."], ["Your part", "Hear them talk about new furniture or a truck? Text me right away."]],
      es: [["El primer día", "Le pido a su comprador por escrito: nada de crédito nuevo, depósitos sorpresa ni cambios de trabajo sin avisarme."], ["Antes de la aprobación final", "El crédito se revisa otra vez, así que lo vemos temprano y sin sorpresas."], ["Su parte", "Los oye hablar de muebles o de una camioneta? Mándeme un texto enseguida."]] },
    re_myth: { en: [["Less competition", "Fewer homes for sale can mean more eyes on yours."], ["Buyers still move", "Military orders, new jobs and ending leases bring buyers all year."], ["What matters most", "The right price, a clean home and great photos."]],
      es: [["Menos competencia", "Con menos casas en venta, más personas pueden fijarse en la suya."], ["Siempre hay compradores", "Traslados militares, trabajos nuevos y contratos de renta que vencen traen compradores todo el año."], ["Lo que más importa", "El precio correcto, una casa limpia y buenas fotos."]] },
    re_sellertip: { en: [["Start outside", "Fresh mulch, a clean front door and a porch light that works."], ["Then the quick fixes", "Tighten handles, replace bulbs and touch up paint."], ["Then the photos", "Clear the counters and open the blinds before the photographer arrives."]],
      es: [["Empiece afuera", "Mantillo fresco, una puerta limpia y una luz de entrada que funcione."], ["Luego lo pequeño", "Apriete manijas, cambie bombillos y retoque la pintura."], ["Después las fotos", "Despeje las superficies y abra las persianas antes de que llegue el fotógrafo."]] },
    re_versus: { en: [["Townhome", "Less yard to care for and shared amenities in many communities. Read the HOA rules and dues first."], ["House", "More space and more say over your yard, and more of the upkeep is yours."], ["How to decide", "Walk through one of each. You will know quickly."]],
      es: [["Townhome", "Menos patio que cuidar y áreas compartidas en muchas comunidades. Lea primero las reglas y cuotas del HOA."], ["Casa", "Más espacio y más libertad con su patio, y más mantenimiento a su cargo."], ["Cómo decidir", "Visite una de cada una. Lo sabrá muy pronto."]] },
    re_ama: { en: [["How do I start?", "Talk with a loan officer first, then tell me your must haves. We tour with a plan."], ["What should I fix?", "Start with what buyers notice in the first minute: the entry, the smell, the light."], ["What is an inspection?", "A licensed inspector checks the home and gives you a report. Then we decide what to ask for."]],
      es: [["Cómo empiezo?", "Hable primero con un oficial de préstamos y luego dígame qué necesita. Buscamos con un plan."], ["Qué arreglo?", "Empiece por lo que se nota en el primer minuto: la entrada, el olor, la luz."], ["Qué es una inspección?", "Un inspector con licencia revisa la casa y le da un reporte. Luego decidimos qué pedir."]] },
    re_value: { en: [["Real sales near you", "Homes like yours that sold nearby, not a formula from a website."], ["What is for sale now", "The homes yours would compete with today."], ["Your range", "A price range that makes sense, and what could move it up."]],
      es: [["Ventas reales cerca", "Casas como la suya que se vendieron cerca, no una fórmula de internet."], ["Lo que está en venta", "Las casas con las que competiría la suya hoy."], ["Su rango", "Un rango de precio que tiene sentido, y qué podría subirlo."]] }
  };
  KIT.TEMPLATES.forEach(t => { if (SLIDES[t.id]) t.slides = SLIDES[t.id]; });

  // ---------- order, hashtags, signature ----------
  const RANK = ["Listings", "Buyer Side", "Seller Side", "Agent Brand", "Education", TEACH, LOANS, WINS, PART, LOCAL, "Brand and Seasonal", "Profile"];
  KIT.TEMPLATES.sort((a, b) => RANK.indexOf(a.cat) - RANK.indexOf(b.cat));
  // Opening line of the animated version for the posts that were here before.
  const HOOK = { just_listed: ["*Just listed* in {cityShort}", "*Nueva* en {cityShort}"], open_house: ["You are *invited*", "Está *invitado*"], under_contract: ["*Under contract* in {cityShort}", "*Bajo contrato* en {cityShort}"], just_sold: ["*Just sold* in {cityShort}", "*Vendida* en {cityShort}"], buyer_closed: ["Another buyer, *home at last*", "Otro comprador, *por fin en casa*"], buyer_contract: ["*Offer accepted* in {cityShort}", "*Oferta aceptada* en {cityShort}"], buyer_first: ["From renting to *owning*", "De rentar a *ser dueños*"], buyer_need: ["My buyers *need this home*", "Mis compradores *buscan esta casa*"], meet_agent: ["Meet *your agent*", "Conozca *a su agente*"], testimonial: ["What our clients *really say*", "Lo que *dicen* nuestros clientes"], new_keys: ["*Keys* in hand", "*Llaves* en mano"], home_tip: ["A home tip *worth saving*", "Un consejo *para guardar*"], market_update: ["Your market, *by the numbers*", "Su mercado, *en números*"], community: ["A local spot *worth your Saturday*", "Un lugar local *para su sábado*"], values: ["The math *behind iMath*", "La fórmula *de iMath*"], holiday: ["From our family *to yours*", "De nuestra familia *a la suya*"] };
  KIT.TEMPLATES.forEach(t => { if (!t.hook && HOOK[t.id]) t.hook = { en: HOOK[t.id][0], es: HOOK[t.id][1] }; });
  KIT.forRole = r => KIT.TEMPLATES.filter(t => (t.roles || ["re"]).includes(r));

  CAP.SIGNATURES = {
    re: CAP.SIGNATURE,
    lo: {
      en: "{agentName}, {agentTitle}, NMLS {nmls}  |  {phone}\niMath Group, powered by Cornerstone First Mortgage, NMLS 173855, FL MLD1510. Equal Housing Lender.",
      es: "{agentName}, {agentTitle}, NMLS {nmls}  |  {phone}\niMath Group, powered by Cornerstone First Mortgage, NMLS 173855, FL MLD1510. Prestamista de igualdad de vivienda."
    }
  };
  // The shared posts need their own wording on the loan officer side.
  CAP.LO_CAPTIONS = { profile_cover: { en: "Profile covers do not need a caption. Update your bio to read: {agentTitle}, NMLS {nmls}. iMath Group, powered by Cornerstone First Mortgage, NMLS 173855. Serving {serviceArea_en}. {phone}", es: "Las portadas no necesitan texto. Actualice su biografía: {agentTitle}, NMLS {nmls}. iMath Group, powered by Cornerstone First Mortgage, NMLS 173855. Sirviendo a {serviceArea_es}. {phone}" } };
  Object.assign(CAP.HASHTAGS, {
    core_lo: ["#iMathGroup", "#TheMathBehindiMath", "#JacksonvilleFL", "#NortheastFlorida"],
    es_lo: ["#Hipotecas", "#CasasEnFlorida", "#SeHablaEspanol"],
    "Seller Side": ["#HomeSeller", "#JaxHomes", "#SellingYourHome"],
    [TEACH]: ["#HomeBuyingTips", "#MortgageTips", "#FirstTimeHomeBuyer"],
    [LOANS]: ["#HomeLoans", "#JaxHomeLoans", "#LoanOfficer"],
    [WINS]: ["#ClearToClose", "#JaxHomes", "#NewHomeowner"],
    [PART]: ["#JaxRealtors", "#RealtorPartner", "#LoanOfficer"],
    [LOCAL]: ["#904", "#ShopLocalJax", "#JaxLife"]
  });

  // ---------- the "no figures" check on loan officer posts ----------
  // Regulation Z (12 CFR 1026.24) asks for a full set of disclosures once an ad states a rate, a payment, a
  // finance charge, a number of payments or a down payment. These posts stay clear of all of them.
  const RULES = [
    [/\d+(?:[.,]\d+)?\s*(?:%|percent\b|por ciento\b)/i, "a percentage"],
    [/\bAPR\b|\bAPY\b/i, "APR"],
    [/\$\s?\d[\d,.]*\s*k?\s*(?:\/|a |per |al |por )\s*(?:mo\b|month|mes\b)/i, "a monthly payment"],
    [/(?:monthly payment|payments?|pago mensual|pagos?)\D{0,24}\$\s?\d/i, "a payment amount"],
    [/\$\s?\d[\d,.]*\s*k?\D{0,14}(?:down\b|down payment|de enganche|de inicial|de entrada|de pronto)/i, "a down payment amount"],
    [/\b(?:zero|no|0)\s+(?:money\s+)?down\b|\bsin\s+(?:enganche|inicial|pago inicial|entrada)\b/i, "a down payment claim"],
    [/(?:down payment|enganche|pago inicial)\D{0,24}(?:\$\s?\d|\d)/i, "a down payment amount"],
    [/\b(?:rates?|tasas?|interest|interés)\b\D{0,24}\d/i, "a rate"],
    [/\b\d{2,3}\s*(?:payments|monthly payments|pagos)\b/i, "a number of payments"],
    [/\b(?:10|15|20|25|30|40)[\s-]*(?:year|yr|años?)[\s-]*(?:fixed|fija?|term|loan|mortgage|plazo|préstamo)/i, "a loan term"],
    [/\bguaranteed?\b|\bgarantizad[oa]s?\b/i, "a guarantee"],
    [/\bcounselor\b|\bconsejer[oa] (?:de crédito|hipotecari)/i, "the word counselor"]
  ];
  KIT.figures = (t, data, role, extra) => {
    if (role !== "lo") return [];
    const found = []; const seen = new Set();
    const keys = []; (t.fields || []).forEach(f => { const d = (t.defs || {})[f]; if (d && !d.bil) keys.push([f, d.label]); else ["", "_en", "_es"].forEach(x => { if (data[f + x] !== undefined) keys.push([f + x, (d && d.label || f) + (x === "_es" ? " (Spanish)" : "")]); }); });
    keys.push([t.id + "_hook_en", "Video opening line"], [t.id + "_hook_es", "Video opening line (Spanish)"]);
    keys.forEach(([k, label]) => { const v = E.plain(data[k]); if (!v) return; RULES.forEach(([re, what], i) => { if (i === 0 && t.okPct) return; const m = v.match(re); if (m && !seen.has(k)) { seen.add(k); found.push({ label, what, text: m[0].trim() }); } }); });
    (extra || []).forEach(([label, text]) => { const v = E.plain(text); if (!v) return; const r = RULES.find(([re], i) => !(i === 0 && t.okPct) && re.test(v)); if (r) found.push({ label, what: r[1], text: v.match(r[0])[0].trim() }); });
    return found;
  };
})(typeof window != "undefined" ? window : globalThis);
