/*! (c) 2026 Elliot De la Cruz and iMath Group. All rights reserved. Proprietary and confidential. Licensed for use only; copying, modification, reverse engineering, redistribution or use as a template is prohibited without written permission. */
// Turns any post into a kinetic video: opening line, the post building itself piece by piece, closing card.
// It records everything the post draws (record), decides how each piece enters (plan), then can paint any
// moment in time (scene.draw). The name, NMLS or brokerage and license area never leaves the screen.
(function (W) {
  "use strict";
  const KIT = W.iMathKit, E = W.iMathPostKit;
  if (!KIT || !E) return;
  const { N, LOOK, T, G, P, flow, head, circlePhoto, bar } = E;
  const PATH = ["moveTo", "lineTo", "arc", "arcTo", "rect", "roundRect", "closePath", "quadraticCurveTo", "bezierCurveTo", "ellipse"];
  const STATE = ["fillStyle", "strokeStyle", "lineWidth", "lineCap", "lineJoin", "font", "textAlign", "textBaseline", "globalAlpha", "shadowColor", "shadowBlur", "shadowOffsetX", "shadowOffsetY", "letterSpacing"];

  // ---------- record ----------
  function record(w, h, draw) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const real = cv.getContext("2d", { willReadFrequently: true }); const ops = []; let path = [], clips = [], stack = [], hint = null; const theme = W.iMathTheme;
    const snap = () => { const s = {}; STATE.forEach(k => { if (k in real) s[k] = real[k]; }); return s; };
    const push = (type, args, extra) => { ops.push(Object.assign({ type, args, st: snap(), tf: real.getTransform(), clips: clips.slice(), hint }, extra)); };
    const wrap = {
      save() { stack.push(clips.slice()); real.save(); }, restore() { if (stack.length) clips = stack.pop(); real.restore(); },
      beginPath() { path = []; real.beginPath(); },
      clip(...a) { clips = clips.concat({ path: path.slice(), tf: real.getTransform() }); real.clip(...a); },
      fill(...a) { push("fill", a, { path: path.slice() }); real.fill(...a); }, stroke(...a) { push("stroke", a, { path: path.slice() }); real.stroke(...a); },
      fillRect(...a) { push("fillRect", a); real.fillRect(...a); }, strokeRect(...a) { push("strokeRect", a); real.strokeRect(...a); }, drawImage(...a) { push("drawImage", a); real.drawImage(...a); },
      fillText(t, x, y) { const c = theme && theme.readable ? theme.readable(real, t, x, y) : real.fillStyle; push("fillText", [String(t), x, y], { color: c }); real.fillText(t, x, y); }
    };
    PATH.forEach(k => wrap[k] = (...a) => { path.push([k, a]); real[k](...a); });
    const px = new Proxy(real, {
      get(t, k) { if (k === "__fx") return hint; if (k === "__record") return fn => push("amb", [fn]); if (k === "canvas") return cv; if (wrap[k]) return wrap[k]; const v = t[k]; return typeof v === "function" ? v.bind(t) : v; },
      set(t, k, v) { if (k === "__fx") hint = v; else t[k] = v; return true; }
    });
    draw({ get width() { return cv.width; }, set width(v) { cv.width = v; }, get height() { return cv.height; }, set height(v) { cv.height = v; }, getContext: () => px }, px);
    return { cv, ops, real };
  }
  function box(op, real) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const m = op.tf, add = (x, y) => { const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }; const a = op.args;
    if (op.type === "fillRect" || op.type === "strokeRect") { add(a[0], a[1]); add(a[0] + a[2], a[1] + a[3]); }
    else if (op.type === "drawImage") { const i = a.length >= 9 ? 5 : 1; add(a[i], a[i + 1]); add(a[i] + (a[i + 2] || a[0].width), a[i + 1] + (a[i + 3] || a[0].height)); }
    else if (op.type === "fillText") { real.save(); real.font = op.st.font; if (op.st.letterSpacing && "letterSpacing" in real) real.letterSpacing = op.st.letterSpacing; const w = real.measureText(a[0]).width; real.restore(); const s = size(op); const l = op.st.textAlign === "center" ? a[1] - w / 2 : op.st.textAlign === "right" ? a[1] - w : a[1]; const y = op.st.textBaseline === "middle" ? a[2] + s * 0.35 : a[2]; add(l, y - s * 0.86); add(l + w, y + s * 0.24); }
    else if (a[0] instanceof Path2D) { add(0, 0); add(24, 24); }
    else if (op.path) op.path.forEach(([k, q]) => { if (k === "moveTo" || k === "lineTo") add(q[0], q[1]); else if (k === "arc") { add(q[0] - q[2], q[1] - q[2]); add(q[0] + q[2], q[1] + q[2]); } else if (k === "rect" || k === "roundRect") { add(q[0], q[1]); add(q[0] + q[2], q[1] + q[3]); } else if (k !== "closePath") for (let i = 0; i + 1 < q.length; i += 2) add(q[i], q[i + 1]); });
    const pad = op.type === "stroke" ? (op.st.lineWidth || 1) / 2 * Math.hypot(m.a, m.b) : 0;
    return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
  }
  const size = op => parseFloat((op.st.font.match(/([\d.]+)px/) || [0, 16])[1]);

  // Posts drawn before the kinetic engine carry no marks, so work out what each piece is.
  function guess(ops, w, h, foot, real) {
    const out = []; let id = 1e6, prevText = null;
    ops.forEach(op => {
      if (op.hint) { out.push(op); prevText = null; return; }
      const b = op.b = box(op, real), bw = b[2] - b[0], bh = b[3] - b[1], area = bw * bh / (w * h);
      const as = (k, o) => { op.hint = Object.assign({ g: ++id, k }, o); out.push(op); };
      if (op.type === "fillText") {
        const a = op.args, s = size(op);
        // letters set one at a time for spacing belong together
        if (prevText && a[0].length <= 2 && Math.abs(prevText.y - a[2]) < 0.5 && prevText.font === op.st.font && a[1] >= prevText.x && a[1] - prevText.x < s * 2.4) { op.hint = prevText.hint; prevText.x = a[1]; out.push(op); return; }
        if (s >= 52 && op.st.textAlign === "left" && /\s/.test(a[0].trim())) {
          real.save(); real.font = op.st.font; let done = ""; a[0].split(/(\s+)/).forEach(wd => { if (wd.trim()) { const q = Object.assign({}, op, { args: [wd, a[1] + real.measureText(done).width, a[2]], hint: { g: ++id, k: "word" } }); q.b = box(q, real); out.push(q); } done += wd; }); real.restore(); prevText = null; return;
        }
        as(s >= 52 ? "word" : "rise"); prevText = a[0].length <= 2 ? { y: a[2], x: a[1], font: op.st.font, hint: op.hint } : null; return;
      }
      prevText = null;
      if (op.type === "drawImage") return as(area > 0.12 ? "photo" : "pop");
      if (op.clips.length && (op.type !== "fill" || area > 0.004)) return as("photo");
      if (op.type === "stroke" || op.type === "strokeRect") return as(bw > w * 0.2 ? "slash" : "pop");
      if (area > 0.8) return as("bg");
      if (area > 0.18) return as(b[1] > h * 0.12 ? "panel" : "still");
      if (bw > w * 0.35 && bh > 40) return as("slideL");
      as(bw > bh * 6 ? "wipe" : "pop");
    });
    return out;
  }

  // ---------- plan: when each piece enters ----------
  const DUR = { word: 0.34, rise: 0.42, slideL: 0.5, slideR: 0.5, slideU: 0.52, pop: 0.42, stamp: 0.3, strike: 0.28, mark: 0.3, wipe: 0.4, slash: 0.5, panel: 0.6, count: 1.0, flap: 0.75 };
  const GAP = { word: 0.085, rise: 0.12, slideL: 0.2, slideR: 0.2, slideU: 0.24, pop: 0.16, stamp: 0.55, strike: 0.2, mark: 0.12, wipe: 0.12, slash: 0.07, panel: 0.22, count: 0.45, flap: 0.055 };
  const STAY = { bg: 1, still: 1, photo: 1, progress: 1 };
  function plan(rec, w, h, foot, lead) {
    const ops = guess(rec.ops, w, h, foot, rec.real); const units = []; const by = new Map(); let t = lead || 0.15, n = 0;
    ops.forEach(op => {
      if (!op.b) op.b = op.type === "amb" ? [0, 0, w, h] : box(op, rec.real);
      if (op.type === "amb") { units.push({ k: "amb", ops: [op], s: 0, d: 0, b: op.b }); return; }
      // the name and license area is painted from the finished still, so it is always there
      if (op.b[1] >= foot - 16) return;
      let u = by.get(op.hint.g); if (!u) { u = { k: op.hint.k, hint: op.hint, ops: [], b: op.b.slice() }; by.set(op.hint.g, u); units.push(u); }
      u.ops.push(op); u.b = [Math.min(u.b[0], op.b[0]), Math.min(u.b[1], op.b[1]), Math.max(u.b[2], op.b[2]), Math.max(u.b[3], op.b[3])]; if (op.type === "fillText") n += op.args[0].split(/\s+/).length;
    });
    const cues = [];
    units.forEach(u => { if (u.k === "amb" || STAY[u.k]) { u.s = 0; u.d = 0; return; } t += u.hint.wait || 0; u.s = t; u.d = DUR[u.k] || 0.4; t += GAP[u.k] || 0.12; if (u.k === "stamp") cues.push([u.s + u.d, "hit"]); else if (/slide|pop|panel/.test(u.k)) cues.push([u.s, "pop"]); else if (u.k === "word") cues.push([u.s, "tick"]); else if (u.k === "flap") cues.push([u.s, "flap"]); });
    const last = units.reduce((a, u) => Math.max(a, u.s + u.d), 0);
    return { units, last, words: n, cues };
  }

  // ---------- paint ----------
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, out3 = p => 1 - Math.pow(1 - p, 3), out5 = p => 1 - Math.pow(1 - p, 5), back = p => 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);
  const run = (c, path) => { c.beginPath(); path.forEach(([k, a]) => c[k] ? c[k](...a) : c.rect(a[0], a[1], a[2], a[3])); };
  function paint(c, op, mod) {
    c.save();
    const base = c.getTransform();
    op.clips.forEach(q => { c.transform(q.tf.a, q.tf.b, q.tf.c, q.tf.d, q.tf.e, q.tf.f); run(c, q.path); c.setTransform(base); c.clip(); });
    if (mod && mod.inner) mod.inner(c);
    const m = op.tf, s = op.st; c.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    const ga = c.globalAlpha; c.lineWidth = s.lineWidth; c.lineCap = s.lineCap; c.lineJoin = s.lineJoin; c.globalAlpha = ga * s.globalAlpha;
    if (s.shadowBlur) { c.shadowColor = s.shadowColor; c.shadowBlur = s.shadowBlur * Math.hypot(base.a, base.b); c.shadowOffsetY = s.shadowOffsetY * base.d; }
    const a = op.args; c.fillStyle = op.color || s.fillStyle; c.strokeStyle = s.strokeStyle;
    if (op.type === "fillText") { c.font = s.font; c.textAlign = s.textAlign; c.textBaseline = s.textBaseline; if (s.letterSpacing && "letterSpacing" in c) c.letterSpacing = s.letterSpacing; c.fillText(mod && mod.text != null ? mod.text : a[0], a[1], a[2]); if ("letterSpacing" in c) c.letterSpacing = "0px"; }
    else if (op.type === "fillRect") c.fillRect(...a); else if (op.type === "strokeRect") c.strokeRect(...a); else if (op.type === "drawImage") c.drawImage(...a);
    else if (a[0] instanceof Path2D) c[op.type](...a); else { run(c, op.path); c[op.type](...a); }
    c.restore();
  }
  const FL = "ABCDEFGHJKLMNPRSTUVXYZ0123456789";
  function unit(c, u, t, X) {
    const { w, h } = X;
    if (u.k === "amb") { c.save(); u.ops[0].args[0](c, X.clock); c.restore(); return; }
    if (u.k === "progress") { u.ops.forEach(op => { const a = op.args; paint(c, Object.assign({}, op, { args: [a[0], a[1], a[2] / 0.22 * cl(X.total), a[3]] })); }); return; }
    if (u.k === "photo") { const z = 1.13 - 0.11 * cl(t / Math.max(1, X.len)); const mod = { inner: q => { q.translate(w / 2, h * 0.28); q.scale(z, z); q.translate(-w / 2, -h * 0.28); } }; u.ops.forEach(op => paint(c, op, op.type === "drawImage" ? mod : null)); return; }
    if (STAY[u.k]) { u.ops.forEach(op => paint(c, op)); return; }
    const p = cl((t - u.s) / u.d);
    if (u.k === "flap") { flap(c, u, t, X); return; }
    if (p <= 0) return;
    const b = u.b, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; c.save();
    const zoom = (z, a) => { c.globalAlpha *= a; c.translate(cx, cy); c.scale(z, z); c.translate(-cx, -cy); };
    if (p < 1) switch (u.k) {
      case "word": zoom(1.55 - 0.55 * back(p), cl(p * 2.6)); c.translate(0, (1 - out3(p)) * 26); break;
      case "rise": c.globalAlpha *= cl(p * 1.6); c.translate(0, (1 - out3(p)) * 46); break;
      case "slideL": c.globalAlpha *= cl(p * 2.2); c.translate((back(p) - 1) * w * 0.42, 0); break;
      case "slideR": c.globalAlpha *= cl(p * 2.2); c.translate((1 - back(p)) * w * 0.42, 0); break;
      case "slideU": c.globalAlpha *= cl(p * 2.2); c.translate(0, (1 - back(p)) * h * 0.14); break;
      case "pop": zoom(0.35 + 0.65 * back(p), cl(p * 2.4)); break;
      case "stamp": zoom(3.1 - 2.1 * Math.pow(p, 2.2), cl(p * 1.8)); break;
      case "panel": if (u.hint.wide) c.translate((1 - out5(p)) * w * 0.55, 0); else c.translate(0, (1 - out5(p)) * h * 0.55); break;
      case "strike": case "mark": case "wipe": case "slash": { c.beginPath(); c.rect(b[0] - 12, b[1] - 12, (b[2] - b[0] + 24) * out3(p), b[3] - b[1] + 24); c.clip(); break; }
    }
    // a small pulse on the big words once everything has landed
    else if (u.k === "word" && u.accent && t > X.pulse && t < X.pulse + 0.5) { const q = Math.sin((t - X.pulse) / 0.5 * Math.PI); zoom(1 + 0.07 * q, 1); }
    else if (u.k === "stamp" && t > X.pulse && t < X.pulse + 0.45) { const q = Math.sin((t - X.pulse) / 0.45 * Math.PI); zoom(1 + 0.05 * q, 1); }
    if (u.k === "count" && p < 1) { const e = out5(p); u.ops.forEach(op => { if (op.type !== "fillText") return paint(c, op); const s = op.args[0]; paint(c, op, { text: s.replace(/\d[\d,]*(\.\d+)?/, m => { const dec = (m.split(".")[1] || "").length, v = parseFloat(m.replace(/,/g, "")) * e; return /,/.test(m) || !dec ? Math.round(v).toLocaleString("en-US") : v.toFixed(dec); }) }); }); }
    else u.ops.forEach(op => paint(c, op));
    c.restore();
  }
  function flap(c, u, t, X) {
    const p = cl((t - u.s) / u.d); const done = p >= 1, step = Math.floor(t / 0.055), ch = u.hint.ch; const flat = done ? 1 : Math.abs(Math.sin(t / 0.055 * Math.PI)) * 0.6 + 0.4;
    u.ops.forEach(op => {
      if (op.type !== "fillText") return paint(c, op);
      if (p <= 0 || /[ ,.:$|]/.test(ch) && !done && p < 0.5) return;
      if (/[ ,.:$|]/.test(ch) || done) return paint(c, op);
      const set = /\d/.test(ch) ? "0123456789" : FL; const y = op.args[2] - size(op) * 0.33; c.save(); c.translate(0, y); c.scale(1, flat); c.translate(0, -y); paint(c, op, { text: set[(step * 7 + u.ops[0].b[0] * 3 | 0) % set.length] }); c.restore();
    });
  }

  // ---------- the three beats ----------
  const fill = (s, d) => String(s || "").replace(/\{cityShort\}/g, String(d.city || "").split(",")[0]).replace(/\{(\w+)\}/g, (m, k) => d[k] !== undefined ? d[k] : "");
  function hookText(t, data, lang) { const l = lang === "es" ? "es" : "en"; const own = data[t.id + "_hook_" + l]; const d = Object.assign({}, KIT.SAMPLE, data); return fill(own !== undefined && own !== "" ? own : t.hook ? t.hook[l] : "", d); }
  function build(o) {
    const t = KIT.TEMPLATES.find(x => x.id === o.template), F = KIT.FORMATS[o.format], w = F.w, h = F.h, foot = KIT.footTop(o.format); const lang = o.lang || "en", lo = o.brand === "mortgage", data = Object.assign({}, KIT.SAMPLE, o.data || {}), assets = o.assets || {};
    const mainRec = record(w, h, cv => KIT.draw(cv, o)); const main = plan(mainRec, w, h, foot, 0.3);
    const footImg = document.createElement("canvas"); footImg.width = w; footImg.height = h - foot; footImg.getContext("2d").drawImage(mainRec.cv, 0, -foot);
    const lookName = t.look || { Listings: "navy", "Buyer Side": "duo", "Agent Brand": "duo", Education: "paper", "Brand and Seasonal": "duo" }[t.cat] || "navy"; const look = LOOK[lookName];
    const S = (c, look2, name) => ({ c, W: w, H: h, u: w > h ? 0.8 : 1, pad: w > h ? 52 : o.format === "square" ? 56 : o.format === "story" ? 72 : 64, format: o.format, bottom: foot - 6, look: look2, lookName: name, lang, data, assets });
    const label = (t.scene ? t.head : t.head && t.head.en ? t.head : { en: "iMATH GROUP", es: "iMATH GROUP" })[lang === "es" ? "es" : "en"];
    const hk = hookText(t, data, lang);
    const hookRec = record(w, h, (cv, c) => { const s = S(c, look, lookName); look.bg(s); const y = head(s, label); const area = [s.pad, y, w - s.pad * 2, foot - y - 40];
      flow(s, [T(hk, { size: 118, w: 900, al: "c", lh: 1.1, caps: true }), lang === "both" ? T(E.plain(hookText(t, data, "es")), { size: 50, w: 700, al: "c", color: look.sub, fx: "rise", wait: 0.2 }) : null], ...area, { kmax: 1.2, mid: 0.48 }); });
    const hook = plan(hookRec, w, h, foot, -0.3); // the first words are already up on frame one
    const endRec = record(w, h, (cv, c) => { const s = S(c, LOOK.duo, "duo"); LOOK.duo.bg(s); const logo = lo ? assets.mortReverse : assets.lockupReverse; const es = lang === "es"; const first = String(data.agentName || "");
      const L = { m: (q, W2, k) => logo ? Math.min(W2 * (lo ? 0.62 : 0.86), (lo ? 640 : 860) * k) * logo.height / logo.width : 0, d(q, x, y, W2, k) { if (!logo) return; const lw = Math.min(W2 * (lo ? 0.62 : 0.86), (lo ? 640 : 860) * k); E.fx(q, { k: "pop" }, () => q.drawImage(logo, x + (W2 - lw) / 2, y, lw, lw * logo.height / logo.width)); } };
      flow(s, [L, G(10), T(es ? "Preguntas? *Escríbame.*" : "Questions? *Message me.*", { size: 86, w: 900, al: "c", max: 2, wait: 0.1 }), lang === "both" ? T("Preguntas? Escríbame.", { size: 42, w: 700, al: "c", color: LOOK.duo.sub, fx: "rise" }) : null, data.phone ? P(data.phone, { al: "c", ic: "phone", size: 40, bg: N.green, fg: N.deep }) : null, T([first, data.handle && data.handle !== KIT.SAMPLE.handle ? data.handle : ""].filter(Boolean).join("  |  "), { size: 38, w: 700, al: "c", color: LOOK.duo.sub, fx: "rise" })], s.pad, s.pad * 0.8, w - s.pad * 2, foot - s.pad * 1.6, { kmax: 1.15 }); });
    const end = plan(endRec, w, h, foot, 0.12);
    // mark accent colored words so they can pulse
    [hook, main, end].forEach(b => b.units.forEach(u => { if (u.k === "word") { const c0 = u.ops[0].color; u.accent = !["#ffffff", E.themed(N.navy), E.themed(N.deep)].includes(String(c0).toLowerCase()); } }));
    const hookLen = Math.max(1.9, hook.last + 0.95), read = Math.min(6.5, Math.max(2.6, main.words * 0.2)), mainLen = Math.min(13, main.last + Math.max(1.8, read - main.last * 0.35)), endLen = Math.max(2.6, end.last + 1.5);
    const T1 = hookLen, T2 = T1 + mainLen, total = T2 + endLen; const beats = [[hook, 0, hookLen], [main, T1, mainLen], [end, T2, endLen]];
    const cues = [[0.02, "whoosh"], [T1 - 0.22, "whoosh"], [T2 - 0.22, "whoosh"]].concat(...beats.map(([b, s]) => b.cues.map(([q, k]) => [q + s, k])));
    const cA = E.themed(N.green), cB = E.themed(N.deep), cC = "#ffffff";
    function wipe(c, p) { // two slanted bands crossing the screen
      const sl = foot * 0.36, W2 = w + sl * 2; const band = (a, b, col) => { const x0 = -sl + a * W2, x1 = -sl + b * W2; if (x1 <= x0) return; c.fillStyle = col; c.beginPath(); c.moveTo(x0 + sl, 0); c.lineTo(x1 + sl, 0); c.lineTo(x1 - sl * 0.2, foot); c.lineTo(x0 - sl * 0.2, foot); c.closePath(); c.fill(); };
      const f = q => q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; const lead = f(cl(p * 1.25)) * 1.5, tail = f(cl(p * 1.25 - 0.25)) * 1.5; band(tail - 0.3, lead - 0.18, cA); band(tail - 0.24, lead - 0.24, cB); band(lead - 0.2, lead - 0.18, cC);
    }
    const scene = { w, h, dur: total, foot, cues, cover: hookLen - 0.35, name: t.name, marks: { hook: hookLen, main: T2 },
      draw(c, time) {
        const tt = Math.max(0, Math.min(total - 0.001, time)); let i = tt < T1 ? 0 : tt < T2 ? 1 : 2; const [b, s, len] = beats[i], t0 = tt - s; const keep = c.__noGuard; c.__noGuard = true; c.save(); c.beginPath(); c.rect(0, 0, w, foot); c.clip();
        const X = { w, h: foot, len, clock: tt, total: tt / total, pulse: b.last + Math.min(1.1, (len - b.last) * 0.35) };
        // a stamp landing shakes the frame
        let sh = 0; b.units.forEach(u => { if (u.k === "stamp") { const q = t0 - u.s - u.d; if (q > 0 && q < 0.32) sh = (1 - q / 0.32) * 16; } }); if (sh) c.translate(Math.sin(t0 * 91) * sh, Math.cos(t0 * 77) * sh);
        b.units.forEach(u => unit(c, u, t0, X)); if (sh) c.translate(-Math.sin(t0 * 91) * sh, -Math.cos(t0 * 77) * sh);
        [T1, T2].forEach(q => { const p = (tt - (q - 0.3)) / 0.62; if (p > 0 && p < 1) wipe(c, p); });
        c.restore(); c.drawImage(footImg, 0, foot); c.__noGuard = keep;
      } };
    return scene;
  }

  // ---------- sound: the studio's own music plus small effects, all generated here ----------
  async function track(scene, kind) {
    if (!kind || kind === "none") return null; const AC = W.OfflineAudioContext || W.webkitOfflineAudioContext; if (!AC) return null; const sr = 44100, dur = scene.dur, ac = new AC(2, Math.ceil(dur * sr), sr);
    const out = ac.createGain(); out.gain.value = 0.95; const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
    if (W.iMathLV && W.iMathLV.makeMusic) { try { const buf = await W.iMathLV.makeMusic(kind, dur); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = 0.62; s.connect(g); g.connect(out); s.start(0); } catch (e) { } }
    const noise = ac.createBuffer(1, sr, sr), nd = noise.getChannelData(0); for (let i = 0; i < sr; i++) nd[i] = Math.random() * 2 - 1;
    const hiss = (t, d, f0, f1, v, q) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = "bandpass"; f.Q.value = q || 1.1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + d * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t, 0, d + 0.02); };
    const tone = (t, d, f0, f1, v, type) => { const s = ac.createOscillator(), g = ac.createGain(); s.type = type || "sine"; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(g); g.connect(out); s.start(t); s.stop(t + d + 0.02); };
    let lastPop = -1; scene.cues.slice().sort((a, b) => a[0] - b[0]).forEach(([t, k]) => { t = Math.max(0, t); if (t > dur - 0.6) return; if (k === "whoosh") hiss(t, 0.5, 300, 3800, 0.34, 0.8); else if (k === "hit") { tone(t, 0.32, 150, 44, 0.75); hiss(t, 0.14, 1800, 300, 0.4, 0.6); } else if (k === "flap") hiss(t, 0.05, 2600, 1500, 0.16, 3); else if (k === "pop") { if (t - lastPop < 0.12) return; lastPop = t; tone(t, 0.09, 520, 980, 0.1); } else tone(t, 0.045, 1500, 900, 0.03, "triangle"); });
    return ac.startRendering();
  }

  // ---------- export ----------
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const LIVE = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  const canAac = async () => { try { return !!(W.AudioEncoder && W.AudioData && (await W.AudioEncoder.isConfigSupported({ codec: "mp4a.40.2", sampleRate: 44100, numberOfChannels: 2, bitrate: 160000 })).supported); } catch (e) { return false; } };
  async function support(w, h, sound) {
    // Some browsers can make the picture but not the sound. If they can record an MP4 with sound live, do that.
    if (sound && !W.__motionTestCodec && W.MediaRecorder && HTMLCanvasElement.prototype.captureStream && !(await canAac()) && MediaRecorder.isTypeSupported(LIVE[0])) return { way: "live", type: LIVE[0] };
    if (W.VideoEncoder && W.VideoFrame && W.Mp4Muxer) for (const codec of ["avc1.640028", "avc1.4d0028", "avc1.42e028", "avc1.42002a"]) { const cfg = { codec, width: w, height: h, bitrate: 10e6, framerate: 30, avc: { format: "avc" } }; try { const r = await W.VideoEncoder.isConfigSupported(cfg); if (r.supported) return { way: "mp4", cfg, mux: "avc" }; } catch (e) { } }
    if (W.__motionTestCodec && W.VideoEncoder) { const cfg = { codec: W.__motionTestCodec, width: w, height: h, bitrate: 6e6, framerate: 30 }; try { if ((await W.VideoEncoder.isConfigSupported(cfg)).supported) return { way: "mp4", cfg, mux: "vp9" }; } catch (e) { } }
    if (W.MediaRecorder && HTMLCanvasElement.prototype.captureStream) { const type = LIVE.find(x => MediaRecorder.isTypeSupported(x)); if (type) return { way: "live", type }; }
    return { way: "none" };
  }
  async function exportVideo(scene, opt) {
    opt = opt || {}; const { w, h } = scene, fps = 30, say = opt.progress || (() => { }); const how = await support(w, h, opt.sound && opt.sound !== "none"); if (how.way === "none") throw new Error("This browser cannot make videos. Use Chrome, Edge or Safari.");
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d"); const audio = await track(scene, opt.sound).catch(() => null);
    if (how.way === "mp4") {
      const M = W.Mp4Muxer, target = new M.ArrayBufferTarget(); let fail = null; let aCfg = null;
      if (audio && W.AudioEncoder && W.AudioData) { const q = { codec: "mp4a.40.2", sampleRate: audio.sampleRate, numberOfChannels: 2, bitrate: 160000 }; try { if ((await W.AudioEncoder.isConfigSupported(q)).supported) aCfg = q; } catch (e) { } }
      const mux = new M.Muxer(Object.assign({ target, video: { codec: how.mux, width: w, height: h, frameRate: fps }, fastStart: "in-memory", firstTimestampBehavior: "offset" }, aCfg ? { audio: { codec: "aac", numberOfChannels: 2, sampleRate: audio.sampleRate } } : {}));
      const enc = new W.VideoEncoder({ output: (k, m) => mux.addVideoChunk(k, m), error: e => fail = e }); enc.configure(how.cfg); const n = Math.round(scene.dur * fps);
      for (let i = 0; i < n; i++) {
        if (fail) throw fail; if (opt.canceled && opt.canceled()) { enc.close(); return null; }
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; scene.draw(c, i / fps); const f = new W.VideoFrame(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % 60 === 0 }); f.close();
        if (i % 6 === 0) { say(i / n * 0.96); await sleep(0); } while (enc.encodeQueueSize > 10) await sleep(6);
      }
      await enc.flush(); if (fail) throw fail; enc.close();
      if (aCfg) { const ae = new W.AudioEncoder({ output: (k, m) => mux.addAudioChunk(k, m), error: e => fail = e }); ae.configure(aCfg); const L = audio.getChannelData(0), R = audio.getChannelData(1), len = Math.min(L.length, Math.floor(scene.dur * audio.sampleRate)), step = 4096; for (let i = 0; i < len; i += step) { const q = Math.min(step, len - i), d = new Float32Array(q * 2); d.set(L.subarray(i, i + q), 0); d.set(R.subarray(i, i + q), q); const a = new W.AudioData({ format: "f32-planar", sampleRate: audio.sampleRate, numberOfFrames: q, numberOfChannels: 2, timestamp: Math.round(i / audio.sampleRate * 1e6), data: d }); ae.encode(a); a.close(); } await ae.flush(); ae.close(); }
      mux.finalize(); say(1); return { blob: new Blob([target.buffer], { type: "video/mp4" }), ext: "mp4", sound: !!aCfg, wantedSound: !!audio };
    }
    // older browsers: record it live
    const stream = cv.captureStream(fps); let ac = null, src = null; if (audio) { try { ac = new (W.AudioContext || W.webkitAudioContext)(); await ac.resume(); const dest = ac.createMediaStreamDestination(); src = ac.createBufferSource(); src.buffer = audio; src.connect(dest); stream.addTrack(dest.stream.getAudioTracks()[0]); } catch (e) { src = null; } }
    const rec = new MediaRecorder(stream, { mimeType: how.type, videoBitsPerSecond: 9e6 }), parts = []; rec.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); }; const done = new Promise(r => rec.onstop = r); scene.draw(c, 0); rec.start(250); if (src) src.start(); const t0 = performance.now();
    await new Promise(r => { const f = () => { const t = (performance.now() - t0) / 1000; if (t >= scene.dur || opt.canceled && opt.canceled()) return r(); scene.draw(c, t); say(t / scene.dur); requestAnimationFrame(f); }; f(); });
    rec.stop(); await done; if (ac) ac.close(); if (opt.canceled && opt.canceled()) return null; const type = how.type.split(";")[0]; return { blob: new Blob(parts, { type }), ext: type.includes("mp4") ? "mp4" : "webm", sound: !!src, wantedSound: !!audio, live: true };
  }
  W.iMathMotion = { build, track, exportVideo, support, hookText, SOUNDS: [["modern", "Modern pulse"], ["bright", "Bright and upbeat"], ["calm", "Calm and warm"], ["none", "No sound"]] };
})(typeof window != "undefined" ? window : globalThis);
