/*! (c) 2026 Elliot De la Cruz and iMath Group. All rights reserved. Proprietary and confidential. Licensed for use only; copying, modification, reverse engineering, redistribution or use as a template is prohibited without written permission. */
// Layout engine for the kinetic posts: looks (navy, paper, green, board, duo, slate), text that wraps and
// highlights, cards, lists, photo heroes, and automatic scaling so every post fits every size and language.
// Colors are always written as the classic brand colors; 04-theme.js maps them to the chosen palette.
// Every piece is wrapped in fx(ctx, {k: effect}, draw). On a normal canvas that changes nothing. The motion
// engine (13-post-motion.js) records the same drawing and uses those marks to animate it.
(function (W) {
  "use strict";
  const HF = "Montserrat, \"Arial Black\", Arial, sans-serif", BF = "\"Open Sans\", Arial, sans-serif";
  const N = { navy: "#002e5e", deep: "#001f40", ink: "#0b2340", green: "#6bc063", gi: "#3f8f39", gray: "#62666a", mist: "#f2f5f9", white: "#ffffff", red: "#e5484d", soft: "#c9d6e4" };
  const themed = h => { const T = W.iMathTheme; return T && T.active ? T.mapColor(h) : h; };
  const rgb = h => { h = themed(h); if (h[0] === "#") return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const m = h.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [0, 0, 0]; };
  const mix = (a, b, p, al) => { const x = Array.isArray(a) ? a : rgb(a), y = Array.isArray(b) ? b : rgb(b); const c = x.map((v, i) => Math.round(v + (y[i] - v) * p)); return al == null ? "rgb(" + c.join(",") + ")" : "rgba(" + c.join(",") + "," + al + ")"; };
  // Ink that stays readable on a background in every palette: the one asked for, or navy or white if it would fade.
  const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const solid = h => typeof h === "string" && (h[0] === "#" || /^rgb\(/.test(h));
  const on = (bg, fg) => !solid(bg) || !solid(fg) || ratio(bg, fg) >= 3.2 ? fg : ratio(bg, N.white) >= ratio(bg, N.deep) ? N.white : N.deep;
  const font = (c, w, s, f) => { c.font = w + " " + Math.max(1, s).toFixed(1) + "px " + (f === "O" ? BF : HF); };
  let uid = 0;
  function fx(c, h, fn) {
    const prev = c.__fx;
    if (prev && prev.lock) return fn();
    c.__fx = Object.assign({ g: ++uid }, h);
    try { fn(); } finally { c.__fx = prev; }
  }
  // Something that moves on its own (particles, confetti). Static posts draw it at one good moment.
  function ambient(c, fn, still) {
    if (c.__record) c.__record(fn); else { c.save(); fn(c, still || 0); c.restore(); }
  }
  const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = s * 1664525 + 1013904223 >>> 0) / 4294967296; };

  // ---------- icons, 24 x 24 grid ----------
  const IC = {
    check: "M4.5 12.5l5 5L19.5 7", x: "M6 6l12 12M18 6L6 18", flag: "M5 21V4M5 4h13l-3 4.5 3 4.5H5",
    home: "M3.5 11.5L12 4l8.5 7.5M6 10v10h12V10M10 20v-6h4v6", key: "M14.5 9.5a4.5 4.5 0 1 0-4 4.5L12 15.5h2V18h2.5v2.5H21V17l-6.7-6.6",
    shield: "M12 3l7.5 3v5.5c0 4.6-3.1 8-7.5 9.5-4.4-1.5-7.5-4.9-7.5-9.5V6z", star: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.700l5.900-.8z",
    doc: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6", cal: "M4 6h16v14H4zM4 10.500h16M8.500 3.500V8M15.500 3.500V8", clock: "M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 7.500V12l3 2",
    pin: "M12 21c4.500-4.700 6.500-8 6.500-11A6.500 6.500 0 0 0 5.500 10c0 3 2 6.300 6.500 11zM12 12.300a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600z",
    chat: "M4 5h16v11H10l-5 4v-4H4z", chart: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6", users: "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c.4-3.800 3-6 6.500-6s6.100 2.200 6.500 6M16 4.500a3.200 3.200 0 0 1 0 6M18 14.500c2 .8 3.200 2.700 3.500 5.500",
    brief: "M3.500 8h17v11h-17zM9 8V5h6v3M3.500 13h17", build: "M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3", refresh: "M20 11a8 8 0 0 0-14.500-3.500M4 4v4.500h4.500M4 13a8 8 0 0 0 14.500 3.500M20 20v-4.500h-4.500",
    heart: "M12 20s-7.500-4.700-7.500-10.300A4.200 4.200 0 0 1 12 7.200a4.200 4.200 0 0 1 7.500 2.500C19.500 15.300 12 20 12 20z", bulb: "M9 17.500h6M10 20.500h4M12 3.500a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0 0 12 3.500z",
    book: "M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20", percent: "M12 4v16M4 12h16", gradcap: "M2.500 9L12 4.500 21.500 9 12 13.500zM6.500 11v5c3.300 2.500 7.700 2.500 11 0v-5M21.500 9v5",
    coins: "M9 11.500c3 0 5.500-1.300 5.500-3S12 5.500 9 5.500 3.500 6.800 3.500 8.500s2.500 3 5.500 3zM3.500 8.500v4c0 1.700 2.500 3 5.500 3s5.500-1.300 5.500-3v-4M9.500 15.500v1c0 1.700 2.500 3 5.500 3s5.500-1.300 5.500-3v-4c0-1.500-2-2.800-5-3",
    trophy: "M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4.500 3.300 4.800M17 6h3c0 3-1 4.500-3.300 4.800M12 14v3.500M8.500 20.500h7M10 17.500h4", phone: "M6 3.500h4l1.500 5-2.500 1.500a11 11 0 0 0 5 5l1.500-2.500 5 1.500v4c-9 1-16-6.500-14.500-14.500z",
    send: "M21 3L3 10.500l7 3.500 3.500 7zM10 14l5-5"
  };
  function icon(c, name, x, y, s, color, lw) {
    const p = IC[name]; if (!p) return;
    c.save(); c.translate(x, y); c.scale(s / 24, s / 24); c.strokeStyle = color; c.lineWidth = lw || 2.1; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(new Path2D(p)); c.restore();
  }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  // The plus from the iMath mark.
  function plus(c, x, y, s, a) { c.save(); c.translate(x, y); c.rotate(a || 0); const t = s * 0.36, r = s * 0.06; rr(c, -t / 2, -s / 2, t, s, r); c.fill(); rr(c, -s / 2, -t / 2, s, t, r); c.fill(); c.restore(); }

  // ---------- looks ----------
  const particles = (S, color, n, alpha) => {
    const { W: w, bottom: h } = S;
    ambient(S.c, (c, t) => {
      const r = rnd(97 + n);
      for (let i = 0; i < n; i++) {
        const x = r() * w, y0 = r() * h, s = (14 + r() * 34) * S.u, sp = 6 + r() * 16, a0 = r() * 6.28, al = alpha * (0.35 + r() * 0.65), dir = r() > 0.5 ? 1 : -1;
        const y = ((y0 - t * sp * S.u) % (h + 60) + h + 60) % (h + 60) - 30;
        const edge = Math.min(1, Math.abs(x - w / 2) / (w * 0.32));
        c.globalAlpha = al * (0.25 + 0.75 * edge * edge); c.fillStyle = color; plus(c, x + Math.sin(t * 0.5 + a0) * 10 * S.u, y, s, a0 * 0.12 + dir * t * 0.12);
      }
      c.globalAlpha = 1;
    });
  };
  const wash = (S, stops, glow) => fx(S.c, { k: "bg" }, () => {
    const { c, W: w, H: h, bottom } = S; const H = bottom + 40;
    const g = c.createLinearGradient(0, 0, w * 0.25, H); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); c.fillStyle = g; c.fillRect(0, 0, w, h);
    (glow || []).forEach(([x, y, r, col]) => { const R = Math.max(w, H) * r; const q = c.createRadialGradient(x * w, y * H, 0, x * w, y * H, R); q.addColorStop(0, col); q.addColorStop(1, col.replace(/,[\d.]+\)$/, ",0)")); c.fillStyle = q; c.fillRect(0, 0, w, h); });
  });
  const LOOK = {
    navy: { dark: true, fg: N.white, sub: "#c9d6e4", ac: N.green, hl: "color", pill: [N.green, N.deep], card: "rgba(255,255,255,0.09)", edge: "rgba(255,255,255,0.18)", cfg: N.white, csub: "#c9d6e4", icon: "iconReverse",
      bg: S => { wash(S, [mix(N.navy, N.deep, 0.25), themed(N.navy), mix(N.deep, [0, 0, 0], 0.18)], [[0.2, 0.05, 0.75, mix(N.navy, [70, 140, 220], 0.42, 0.55)], [0.95, 0.85, 0.6, mix(N.green, N.navy, 0.35, 0.28)]]); particles(S, mix(N.white, N.navy, 0.35), 16, 0.16); } },
    duo: { dark: true, fg: N.white, sub: "#dbe5ef", ac: N.green, hl: "color", pill: [N.white, N.deep], card: "rgba(255,255,255,0.12)", edge: "rgba(255,255,255,0.22)", cfg: N.white, csub: "#dbe5ef", icon: "iconReverse",
      bg: S => { wash(S, [themed(N.deep), themed(N.navy), mix(N.navy, N.green, 0.42)], [[0.95, 0.98, 0.85, mix(N.green, N.navy, 0.12, 0.5)], [0.1, 0.1, 0.6, mix(N.navy, [80, 150, 225], 0.35, 0.45)]]); particles(S, mix(N.green, N.white, 0.25), 18, 0.2); } },
    paper: { dark: false, fg: N.navy, sub: "#4c5866", ac: N.gi, hl: "mark", pill: [N.navy, N.white], card: N.white, edge: "rgba(11,35,64,0.10)", cfg: N.navy, csub: "#4c5866", icon: "iconColor", shadow: true,
      bg: S => { wash(S, ["#f5f2e9", "#efebdf", "#dfdac9"], [[0.5, 0.4, 0.65, "rgba(255,255,255,0.65)"]]); particles(S, mix(N.navy, [239, 235, 223], 0.55), 11, 0.14); } },
    green: { dark: false, get fg() { return on(N.green, N.deep); }, get sub() { return on(N.green, N.deep) === N.white ? "#ffffff" : "#12314f"; }, get ac() { return on(N.green, N.deep) === N.white ? "#ffe9b8" : N.white; }, hl: "color", pill: [N.deep, N.white], card: "rgba(255,255,255,0.9)", edge: "rgba(0,31,64,0.08)", cfg: N.navy, csub: "#4c5866", icon: "iconColor",
      bg: S => { wash(S, [mix(N.green, N.white, 0.12), themed(N.green), mix(N.green, N.gi, 0.55)], [[0.2, 0.1, 0.6, "rgba(255,255,255,0.22)"]]); particles(S, N.white, 16, 0.22); } },
    board: { dark: true, fg: N.white, sub: "#b9c3cc", ac: N.green, hl: "color", pill: ["#1f4229", "#a9e6a2"], card: "#14191d", edge: "rgba(255,255,255,0.10)", cfg: N.white, csub: "#b9c3cc", icon: "iconReverse",
      bg: S => { wash(S, ["#0a0f12", "#0b1013", "#050708"], [[0.85, 0.1, 0.7, mix(N.green, [0, 0, 0], 0.55, 0.35)], [0.1, 0.9, 0.6, mix(N.navy, [0, 0, 0], 0.3, 0.45)]]); } },
    slate: { dark: true, fg: N.white, sub: "#e3e6e8", ac: N.green, hl: "color", pill: [N.white, N.deep], card: "rgba(255,255,255,0.12)", edge: "rgba(255,255,255,0.20)", cfg: N.white, csub: "#e3e6e8", icon: "iconReverse",
      bg: S => { wash(S, [mix(N.gray, N.white, 0.06), themed(N.gray), mix(N.gray, [20, 24, 28], 0.62)], [[0.95, 0.95, 0.7, mix(N.navy, N.gray, 0.2, 0.55)], [0.12, 0.05, 0.6, "rgba(255,255,255,0.14)"]]); particles(S, N.white, 13, 0.12); } }
  };

  // ---------- text ----------
  const plain = s => String(s == null ? "" : s).replace(/\*/g, "");
  function words(s) {
    const out = []; let hl = false, glue = false;
    String(s == null ? "" : s).split(/(\*)/).forEach(part => {
      if (part === "*") { hl = !hl; return; }
      part.split(/(\s+)/).forEach(w => {
        if (!w) return;
        if (/^\s+$/.test(w)) { glue = false; if (/\n/.test(w) && out.length) out[out.length - 1].br = true; return; }
        if (glue && out.length) out[out.length - 1].p.push({ t: w, hl }); else out.push({ p: [{ t: w, hl }] });
        glue = true;
      });
    });
    return out;
  }
  function layout(c, s, w, size, weight, f) {
    const ws = words(s); font(c, weight, size, f); const sp = c.measureText(" ").width;
    ws.forEach(k => { k.w = k.p.reduce((a, q) => a + (q.w = c.measureText(q.t).width), 0); });
    const lines = []; let cur = null;
    ws.forEach(k => { if (!cur || cur.w + sp + k.w > w) { cur = { w: k.w, k: [k] }; lines.push(cur); } else { cur.w += sp + k.w; cur.k.push(k); } if (k.br) cur = null; });
    return { lines, sp, widest: ws.reduce((a, k) => Math.max(a, k.w), 0) };
  }
  // Text block. o: size, w(eight), f("O"), color, hl, al("c"), lh, max lines, strike, fx, caps, min
  function T(s, o) {
    o = Object.assign({ size: 40, w: 800, lh: 1.16, al: "l" }, o);
    const str = o.caps ? String(s == null ? "" : s).toUpperCase().replace(/IMATH/g, "iMATH") : s;
    let L, sz;
    const prep = (c, w, k) => {
      sz = o.size * k; L = layout(c, str, w, sz, o.w, o.f);
      while (sz > 8 && (L.widest > w || o.max && L.lines.length > o.max && sz > o.size * k * 0.55)) { sz *= 0.96; L = layout(c, str, w, sz, o.w, o.f); }
      return L.lines.length * sz * o.lh;
    };
    return {
      empty: !plain(str).trim(),
      m: prep,
      width: (c, w, k) => { prep(c, w, k); return Math.max(0, ...L.lines.map(l => l.w)); },
      d(c, x, y, w, k, S) {
        prep(c, w, k); const lk = S.look, ink = v => lk.on ? on(lk.on, v) : v, col = ink(o.color || lk.fg), hc = ink(o.hlColor || lk.ac); const big = o.fx ? o.fx === "word" : sz >= 40 * S.u && o.f !== "O";
        c.textBaseline = "alphabetic"; c.textAlign = "left";
        L.lines.forEach((ln, i) => {
          const by = y + i * sz * o.lh + sz * (o.lh - 1) / 2 + sz * 0.8; let cx = o.al === "c" ? x + (w - ln.w) / 2 : o.al === "r" ? x + w - ln.w : x; const x0 = cx;
          // marker highlight behind runs of highlighted words
          if (lk.hl === "mark" && !o.noMark && !o.hlColor) {
            let run = null; const runs = []; let px = cx;
            ln.k.forEach((wd, n) => { wd.p.forEach(q => { if (q.hl) { if (run) run.x1 = px + q.w; else runs.push(run = { x0: px, x1: px + q.w }); } else run = null; px += q.w; }); px += L.sp; });
            runs.forEach(r => fx(c, { k: "mark" }, () => { c.fillStyle = N.green; const a = by - sz * 0.8, b = by + sz * 0.16, p = sz * 0.12; c.beginPath(); c.moveTo(r.x0 - p, a + sz * 0.05); c.lineTo(r.x1 + p * 1.4, a); c.lineTo(r.x1 + p * 0.8, b); c.lineTo(r.x0 - p * 1.5, b - sz * 0.02); c.closePath(); c.fill(); }));
          }
          const paint = wd => { let qx = cx; font(c, o.w, sz, o.f); wd.p.forEach(q => { c.fillStyle = q.hl ? (lk.hl === "mark" && !o.hlColor ? (o.noMark ? col : on(N.green, col)) : hc) : col; c.fillText(q.t, qx, by); qx += q.w; }); cx += wd.w + L.sp; };
          if (big) ln.k.forEach(wd => fx(c, { k: o.fx || "word", wait: o.wait }, () => paint(wd)));
          else fx(c, { k: o.fx || "rise", wait: i ? 0 : o.wait }, () => ln.k.forEach(paint));
          if (o.strike) fx(c, { k: "strike", wait: i ? 0 : 0.35 }, () => { c.strokeStyle = N.red; c.lineWidth = Math.max(3, sz * 0.11); c.lineCap = "round"; c.beginPath(); c.moveTo(x0 - sz * 0.12, by - sz * 0.25); c.lineTo(x0 + ln.w + sz * 0.12, by - sz * 0.31); c.stroke(); });
        });
      }
    };
  }
  const G = h => ({ gap: true, m: (c, w, k) => h * k, d() { } });
  // Several blocks as one.
  function V(list, gap) {
    list = list.filter(b => b && !b.empty);
    return { empty: !list.length, m: (c, w, k) => list.reduce((a, b, i) => a + b.m(c, w, k) + (i ? (gap || 0) * k : 0), 0), d(c, x, y, w, k, S) { list.forEach((b, i) => { if (i) y += (gap || 0) * k; const h = b.m(c, w, k); b.d(c, x, y, w, k, S); y += h; }); } };
  }
  // Pill label with an optional icon.
  function P(s, o) {
    o = Object.assign({ size: 26, al: "l", k: "pop" }, o);
    let tw, fs, pw, ph;
    const prep = (c, w, k) => { fs = o.size * k; font(c, 800, fs); tw = c.measureText(s).width + s.length * fs * 0.05; ph = fs * 2; pw = tw + fs * 1.7 + (o.ic ? fs * 1.25 : 0); while (pw > w && fs > 8) { fs *= 0.95; font(c, 800, fs); tw = c.measureText(s).width + s.length * fs * 0.05; ph = fs * 2; pw = tw + fs * 1.7 + (o.ic ? fs * 1.25 : 0); } return ph; };
    return { m: prep, width: (c, w, k) => { prep(c, w, k); return pw; }, d(c, x, y, w, k, S) {
      prep(c, w, k); const px = o.al === "c" ? x + (w - pw) / 2 : x; const bg = o.bg || S.look.pill[0], fg = on(bg, o.fg || S.look.pill[1]);
      fx(c, { k: o.k, wait: o.wait }, () => { c.fillStyle = bg; rr(c, px, y, pw, ph, ph / 2); c.fill(); let tx = px + fs * 0.85; if (o.ic) { icon(c, o.ic, tx - fs * 0.1, y + ph / 2 - fs * 0.56, fs * 1.12, fg, 3.2); tx += fs * 1.25; } spaced(c, s, tx, y + ph / 2 + fs * 0.36, fs, 800, fs * 0.05, fg); });
    } };
  }
  function spaced(c, s, x, y, size, w, ls, color) { font(c, w, size); c.fillStyle = color; c.textAlign = "left"; c.textBaseline = "alphabetic"; if ("letterSpacing" in c) { c.letterSpacing = ls.toFixed(2) + "px"; c.fillText(s, x, y); c.letterSpacing = "0px"; } else { for (const ch of s) { c.fillText(ch, x, y); x += c.measureText(ch).width + ls; } } }
  // Card around blocks. o: bg, fg, sub, bar color, k(ind of entrance), pad, r
  function C(list, o) {
    o = Object.assign({ pad: 34, r: 22, k: "slideU", gap: 12 }, o); const inner = V(list, o.gap);
    return { empty: inner.empty, m: (c, w, k) => Math.max((o.minH || 0) * k, inner.m(c, w - o.pad * 2 * k - (o.bar ? 10 * k : 0), k) + o.pad * 2 * k), d(c, x, y, w, k, S, hh) {
      const p = o.pad * k, bw = o.bar ? 10 * k : 0, ih = inner.m(c, w - p * 2 - bw, k), h = Math.max(hh || 0, (o.minH || 0) * k, ih + p * 2);
      const look = Object.assign({}, S.look, { fg: o.fg || S.look.cfg, sub: o.sub || S.look.csub, ac: o.ac || (S.look.dark ? S.look.ac : N.gi), hl: "color", on: solid(o.bg || S.look.card) ? o.bg || S.look.card : null });
      fx(c, { k: o.k, wait: o.wait, lock: true }, () => {
        c.save(); if (S.look.shadow || o.shadow) { c.shadowColor = "rgba(11,35,64,0.16)"; c.shadowBlur = 26 * k; c.shadowOffsetY = 8 * k; } c.fillStyle = o.bg || S.look.card; rr(c, x, y, w, h, o.r * k); c.fill(); c.restore();
        if (!o.bg && S.look.edge) { c.strokeStyle = S.look.edge; c.lineWidth = 1.5; rr(c, x, y, w, h, o.r * k); c.stroke(); }
        if (o.bar) { c.fillStyle = o.bar; c.save(); rr(c, x, y, w, h, o.r * k); c.clip(); c.fillRect(x, y, bw, h); c.restore(); }
        inner.d(c, x + p + bw, y + (o.mid === false ? p : (h - ih) / 2), w - p * 2 - bw, k, Object.assign({}, S, { look }));
      });
    } };
  }
  // Side by side. cols: [weight, block]
  function R(cols, gap, o) {
    gap = gap == null ? 24 : gap; o = o || {}; const tot = cols.reduce((a, q) => a + q[0], 0); let hs;
    const ws = (w, k) => cols.map(q => (w - gap * k * (cols.length - 1)) * q[0] / tot);
    return { m: (c, w, k) => { const cw = ws(w, k); hs = cols.map((q, i) => q[1].m(c, cw[i], k)); return Math.max(...hs); }, d(c, x, y, w, k, S) { const cw = ws(w, k); hs = cols.map((q, i) => q[1].m(c, cw[i], k)); const H = Math.max(...hs); cols.forEach((q, i) => { q[1].d(c, x, o.top || q[1].stretch !== false && o.stretch ? y : y + (H - hs[i]) / 2, cw[i], k, S, o.stretch ? H : undefined); x += cw[i] + gap * k; }); } };
  }
  // Icon (or number) followed by a block, vertically centered.
  function I(ic, block, o) {
    o = Object.assign({ s: 50, gap: 22, k: "slideL" }, o);
    return { empty: block.empty, m: (c, w, k) => Math.max(o.s * k, block.m(c, w - (o.s + o.gap) * k, k)), d(c, x, y, w, k, S) {
      const bw = w - (o.s + o.gap) * k, bh = block.m(c, bw, k), h = Math.max(o.s * k, bh), s = o.s * k, cy = y + (o.top ? s / 2 : h / 2);
      fx(c, { k: o.k, wait: o.wait, lock: true }, () => {
        if (o.shape !== "none") { c.fillStyle = o.bg || S.look.ac; if (o.shape === "box") rr(c, x, cy - s / 2, s, s, s * 0.24); else { c.beginPath(); c.arc(x + s / 2, cy, s / 2, 0, 6.2832); } c.fill(); }
        const fg = on(o.bg || S.look.ac, o.fg || (S.look.dark || S.look.ac === N.white ? N.deep : N.white));
        if (typeof ic === "number") { font(c, 900, s * 0.56); c.fillStyle = fg; c.textAlign = "center"; c.fillText(String(ic), x + s / 2, cy + s * 0.2); c.textAlign = "left"; }
        else icon(c, ic, x + s * 0.2, cy - s * 0.3, s * 0.6, fg, 2.8);
        block.d(c, x + s + o.gap * k, y + (h - bh) / 2, bw, k, S);
      });
    } };
  }
  const bar = (w, color, o) => ({ m: (c, W2, k) => 8 * k, d(c, x, y, W2, k, S) { const bw = w * k; fx(c, { k: "wipe" }, () => { c.fillStyle = color || S.look.ac; c.fillRect(o && o.al === "c" ? x + (W2 - bw) / 2 : x, y, bw, 8 * k); }); } });
  // Big number that counts up in the animated version.
  function Num(s, o) {
    o = Object.assign({ size: 170, al: "c" }, o); let fs;
    const prep = (c, w, k) => { fs = o.size * k; font(c, 900, fs); const mw = c.measureText(s).width; if (mw > w) fs *= w / mw; return fs * 1.02; };
    return { m: prep, d(c, x, y, w, k, S) { prep(c, w, k); fx(c, { k: "count", wait: o.wait }, () => { font(c, 900, fs); c.fillStyle = o.color || S.look.ac; c.textBaseline = "alphabetic"; const tw = c.measureText(s).width; c.textAlign = "left"; c.fillText(s, o.al === "c" ? x + (w - tw) / 2 : x, y + fs * 0.86); }); } };
  }
  // Split flap tiles, like a departures board.
  function Flap(s, o) {
    o = Object.assign({ size: 88, al: "c", gap: 6 }, o); const ch = [...String(s).toUpperCase()]; let fs, tw, g;
    const prep = (c, w, k) => { fs = o.size * k; g = o.gap * k; const f = () => ch.reduce((a, q) => a + (/[ ,.:$|]/.test(q) ? fs * 0.34 : fs * 0.78) + g, -g); tw = f(); if (tw > w) { const r = w / tw; fs *= r; g *= r; tw = f(); } return fs * 1.26; };
    return { m: prep, d(c, x, y, w, k, S) {
      prep(c, w, k); let cx = o.al === "c" ? x + (w - tw) / 2 : o.al === "r" ? x + w - tw : x; const h = fs * 1.26;
      ch.forEach(q => {
        const thin = /[ ,.:$|]/.test(q), cw = thin ? fs * 0.34 : fs * 0.78;
        if (q !== " ") fx(c, { k: "flap", ch: q, lock: true }, () => {
          if (!thin) { c.fillStyle = o.tile || "#1d242a"; rr(c, cx, y, cw, h, fs * 0.1); c.fill(); }
          font(c, 800, fs * (thin ? 0.8 : 0.92)); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = o.color || N.white; c.fillText(q, cx + cw / 2, y + h / 2 + fs * 0.33); c.textAlign = "left";
          if (!thin) { c.fillStyle = "rgba(0,0,0,0.55)"; c.fillRect(cx, y + h / 2 - 1, cw, Math.max(2, fs * 0.025)); }
        });
        cx += cw + g;
      });
    } };
  }
  function circlePhoto(img, o) {
    o = Object.assign({ s: 260, al: "c", initials: "iM" }, o);
    return { m: (c, w, k) => o.s * k, d(c, x, y, w, k, S) {
      const s = o.s * k, cx = o.al === "c" ? x + w / 2 : x + s / 2, cy = y + s / 2;
      fx(c, { k: "pop", lock: true }, () => {
        c.fillStyle = N.green; c.beginPath(); c.arc(cx, cy, s / 2, 0, 6.2832); c.fill();
        c.save(); c.beginPath(); c.arc(cx, cy, s / 2 - 7 * k, 0, 6.2832); c.clip(); c.fillStyle = N.navy; c.fillRect(cx - s / 2, cy - s / 2, s, s);
        if (img) cover(c, img, cx - s / 2, cy - s / 2, s, s, 0.3); else { font(c, 900, s * 0.34); c.fillStyle = N.white; c.textAlign = "center"; c.fillText(o.initials, cx, cy + s * 0.12); c.textAlign = "left"; }
        c.restore();
      });
    } };
  }
  function cover(c, img, x, y, w, h, fy) { const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height; const k = Math.max(w / iw, h / ih); c.drawImage(img, x + (w - iw * k) / 2, y + (h - ih * k) * (fy == null ? 0.5 : fy), iw * k, ih * k); }

  // ---------- page pieces ----------
  function head(S, label) {
    const { c, u, pad, W: w, look } = S; const tall = S.format === "story", wide = w > S.H; const y = tall ? 128 : wide ? 34 : S.format === "square" ? 42 : 58; const ih = (tall ? 58 : wide ? 44 : 50) * 1;
    const img = S.assets[look.icon]; let x = pad;
    fx(c, { k: "still" }, () => {
      if (img) { const iw = img.width * ih / img.height; c.drawImage(img, x, y, iw, ih); x += iw + 20; }
      const fs = ih * 0.38; font(c, 800, fs); const tw = c.measureText(label).width + label.length * fs * 0.07; const ph = ih * 0.8; c.fillStyle = look.pill[0]; rr(c, x, y + (ih - ph) / 2 + 2, tw + fs * 1.7, ph, ph / 2); c.fill(); spaced(c, label, x + fs * 0.85, y + ih / 2 + 2 + fs * 0.36, fs, 800, fs * 0.07, look.pill[1]);
      c.fillStyle = look.dark ? "rgba(255,255,255,0.22)" : "rgba(11,35,64,0.16)"; c.fillRect(pad, y + ih + 18, w - pad * 2, 4);
    });
    fx(c, { k: "progress" }, () => { c.fillStyle = look.dark ? N.green : S.lookName === "green" ? N.deep : N.green; c.fillRect(pad, y + ih + 18, (w - pad * 2) * 0.22, 4); });
    return y + ih + 40;
  }
  // Stack blocks in an area, scaling everything together so it always fits, then spreading the leftover space.
  function flow(S, blocks, x, y, w, h, o) {
    o = Object.assign({ kmax: 1.25, gap: 26, mid: 0.46 }, o); const c = S.c; blocks = blocks.filter(b => b && !b.empty); const u = S.u;
    const total = k => blocks.reduce((a, b, i) => a + b.m(c, w, k) + (i && !b.gap ? o.gap * k : 0), 0);
    let k = o.kmax * u; while (k > 0.28 * u && total(k) > h) k *= 0.975;
    const left = Math.max(0, h - total(k)); const n = Math.max(1, blocks.length - 1); const add = Math.min(left * 0.35 / n, o.gap * k * 0.9); let cy = y + (left - add * n) * o.mid;
    blocks.forEach((b, i) => { if (i) cy += (!b.gap ? o.gap * k : 0) + add; const bh = b.m(c, w, k); b.d(c, x, cy, w, k, S); cy += bh; });
    return cy;
  }
  // Full bleed photo with the iMath diagonal. Returns the area left for the words.
  // Where the person is in a cutout headshot (transparent background). Null for a regular photo.
  const FOUND = new WeakMap();
  function subject(img) {
    if (!img) return null; if (FOUND.has(img)) return FOUND.get(img);
    let r = null; const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    try {
      const n = 96, q = document.createElement("canvas"); q.width = q.height = n; const x = q.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, n, n); const D = x.getImageData(0, 0, n, n).data;
      let clear = 0, y0 = n, y1 = 0; const L = Array(n).fill(n), R0 = Array(n).fill(-1);
      for (let i = 0; i < n * n; i++) { const a = D[i * 4 + 3], X = i % n, Y = i / n | 0; if (a < 30) clear++; if (a > 128) { y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); L[Y] = Math.min(L[Y], X); R0[Y] = Math.max(R0[Y], X); } }
      if (clear > n * n * 0.12 && y1 > y0 + 10) { let a = 0, m = 0; for (let Y = y0; Y < y0 + (y1 - y0) * 0.35; Y++) if (R0[Y] >= 0) { a += (L[Y] + R0[Y] + 1) / 2; m++; } r = { x: a / m / n * iw, y0: y0 / n * ih, y1: (y1 + 1) / n * ih }; }
    } catch (e) { }
    FOUND.set(img, r); return r;
  }
  function hero(S, img, o) {
    o = Object.assign({ frac: 0.5 }, o); const { c, W: w, H: h, u, pad } = S; const wide = w > h; const by = S.bottom + 30;
    const T0 = (o.person ? { en: "ADD YOUR HEADSHOT", es: "AGREGUE SU RETRATO" } : { en: "ADD YOUR PHOTO", es: "AGREGUE SU FOTO" })[S.lang === "es" ? "es" : "en"];
    const pw = wide ? w * 0.52 : w, ph = wide ? by : S.bottom * o.frac + 50 * u;
    fx(c, { k: "photo" }, () => {
      c.save(); c.beginPath(); c.rect(0, 0, pw, ph + 30); c.clip();
      const who = o.person && subject(img);
      if (who) { // the whole head below the header, shoulders running into the panel
        const top = (S.format === "story" ? 210 : 118) * u, z = (ph - top) / (who.y1 - who.y0) * 1.16; const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, cx = wide ? pw * 0.46 : pw / 2;
        const g = c.createRadialGradient(cx, ph * 0.52, 0, cx, ph * 0.52, pw * 0.55); g.addColorStop(0, "rgba(255,255,255,0.20)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, pw, ph + 30);
        c.drawImage(img, cx - who.x * z, top - who.y0 * z, iw * z, ih * z);
      } else if (img) cover(c, img, 0, 0, pw, ph + 30, o.fy); else {
        const g = c.createLinearGradient(0, 0, pw, ph); g.addColorStop(0, "#8fa3b8"); g.addColorStop(1, "#4b6582"); c.fillStyle = g; c.fillRect(0, 0, pw, ph + 30);
        icon(c, o.person ? "users" : "home", pw / 2 - 70 * u, ph * 0.42 - 70 * u, 140 * u, "rgba(255,255,255,0.85)", 1.4); font(c, 700, 26 * u); c.fillStyle = "rgba(255,255,255,0.92)"; c.textAlign = "center"; c.fillText(T0, pw / 2, ph * 0.42 + 112 * u); c.textAlign = "left";
      }
      c.restore();
    });
    // a soft shade so the header reads on any photo
    fx(c, { k: "still" }, () => { const g = c.createLinearGradient(0, 0, 0, 230 * u); g.addColorStop(0, "rgba(0,20,42,0.72)"); g.addColorStop(1, "rgba(0,20,42,0)"); c.fillStyle = g; c.fillRect(0, 0, w, 230 * u); });
    const d1 = mix(N.navy, N.deep, 0.35), d2 = themed(N.deep);
    fx(c, { k: "panel", wide }, () => {
      const g = c.createLinearGradient(0, wide ? 0 : ph, 0, by); g.addColorStop(0, d1); g.addColorStop(1, d2); c.fillStyle = g; c.beginPath();
      if (wide) { c.moveTo(pw + 34, 0); c.lineTo(w, 0); c.lineTo(w, by); c.lineTo(pw - 74, by); } else { c.moveTo(0, ph); c.lineTo(w, ph - 84 * u); c.lineTo(w, by); c.lineTo(0, by); }
      c.closePath(); c.fill();
    });
    fx(c, { k: "slash", wide }, () => { c.strokeStyle = N.green; c.lineWidth = 10 * u; c.beginPath(); if (wide) { c.moveTo(pw + 18, -6); c.lineTo(pw - 92, by); } else { c.moveTo(-6, ph - 14 * u); c.lineTo(w + 6, ph - 98 * u); } c.stroke(); });
    fx(c, { k: "slash", wide }, () => { c.strokeStyle = N.gray; c.lineWidth = 7 * u; c.beginPath(); if (wide) { c.moveTo(pw + 2, -6); c.lineTo(pw - 108, by); } else { c.moveTo(-6, ph - 31 * u); c.lineTo(w + 6, ph - 115 * u); } c.stroke(); });
    return wide ? { x: pw + 46, y: 28, w: w - pw - 46 - pad, h: S.bottom - 40 } : { x: pad, y: ph - 6 * u, w: w - pad * 2, h: S.bottom - ph - 22 * u };
  }
  // Rubber stamp, slightly turned.
  function Stamp(s, o) {
    o = Object.assign({ size: 118, rot: -0.07 }, o); let fs, tw;
    const prep = (c, w, k) => { fs = o.size * k; font(c, 900, fs); const lines = String(s).split("\n"); tw = Math.max(...lines.map(l => c.measureText(l).width)); const mx = w * 0.88; if (tw + fs * 0.9 > mx) { fs *= mx / (tw + fs * 0.9); font(c, 900, fs); tw = Math.max(...lines.map(l => c.measureText(l).width)); } return fs * (lines.length * 1.02 + 0.85) + w * Math.abs(Math.sin(o.rot)) * 0.5; };
    return { m: prep, d(c, x, y, w, k, S) {
      const H = prep(c, w, k), lines = String(s).split("\n"), bw = tw + fs * 0.8, bh = fs * (lines.length * 1.02 + 0.6), col = o.color || S.look.ac;
      fx(c, { k: "stamp", wait: o.wait, lock: true }, () => { c.save(); c.translate(x + w / 2, y + H / 2); c.rotate(o.rot); c.strokeStyle = col; c.lineWidth = fs * 0.085; rr(c, -bw / 2, -bh / 2, bw, bh, fs * 0.2); c.stroke(); c.lineWidth = fs * 0.025; rr(c, -bw / 2 + fs * 0.12, -bh / 2 + fs * 0.12, bw - fs * 0.24, bh - fs * 0.24, fs * 0.13); c.stroke(); font(c, 900, fs); c.fillStyle = col; c.textAlign = "center"; c.textBaseline = "alphabetic"; lines.forEach((l, i) => c.fillText(l, 0, -bh / 2 + fs * (1.03 + i * 1.02))); c.textAlign = "left"; c.restore(); });
    } };
  }
  const confetti = (S, n) => ambient(S.c, (c, t) => {
    const r = rnd(41), cols = [N.green, N.white, mix(N.green, N.white, 0.45), mix(N.navy, [120, 180, 240], 0.5), "#f2c14e"]; const h = S.bottom;
    for (let i = 0; i < (n || 70); i++) {
      const x0 = r() * S.W, sp = 90 + r() * 190, s = (9 + r() * 15) * S.u, a = r() * 6.28, y = ((r() * (h + 200) + t * sp * S.u) % (h + 200)) - 100, x = x0 + Math.sin(t * 1.6 + a) * 26 * S.u;
      const mid = Math.abs(x - S.W / 2) < S.W * 0.36 && y > h * 0.3; c.globalAlpha = mid ? 0.13 : 0.85; c.fillStyle = cols[i % 5]; c.save(); c.translate(x, y); c.rotate(a + t * (1 + r() * 2)); if (i % 4 === 0) plus(c, 0, 0, s * 1.5, 0); else c.fillRect(-s / 2, -s * 0.28, s, s * 0.56 * Math.abs(Math.cos(t * 3 + a)) + 2); c.restore();
    }
    c.globalAlpha = 1;
  }, 1.4);

  W.iMathPostKit = { N, LOOK, T, G, V, P, C, R, I, Num, Flap, Stamp, bar, circlePhoto, head, flow, hero, confetti, icon, IC, fx, ambient, mix, themed, font, rr, plus, plain, cover, spaced, particles, wash };
})(typeof window != "undefined" ? window : globalThis);
