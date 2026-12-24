/*! (c) 2026 Elliot De la Cruz and iMath Group. All rights reserved. Proprietary and confidential. Licensed for use only; copying, modification, reverse engineering, redistribution or use as a template is prohibited without written permission. */
// Ad records for loan officer posts. Florida (F.S. 494.00165) has mortgage advertisers keep a sample of every
// ad for two years, so each loan officer download also leaves a small dated copy here: what it looked like,
// the caption, and who it was for. Kept in this browser only; zip() hands everything over as one file.
(function (W) {
  "use strict";
  const LASTKEY = "imath_ads_saved"; const mem = []; let opening = null;
  const open = () => opening || (opening = new Promise(res => {
    try {
      const r = indexedDB.open("imath_ads", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("ads", { keyPath: "id" });
      r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null);
      setTimeout(() => res(null), 4000);
    } catch (e) { res(null); }
  }));
  const ask = (db, mode, fn) => new Promise((res, rej) => { const tx = db.transaction("ads", mode), q = fn(tx.objectStore("ads")); tx.oncomplete = () => res(q && q.result); tx.onerror = tx.onabort = () => rej(tx.error); });

  // A small JPEG of a canvas is plenty for a sample. Kept as bytes, which every browser can store.
  function shot(cv) {
    return new Promise(res => {
      const k = Math.min(1, 760 / Math.max(cv.width, cv.height)), c = document.createElement("canvas");
      c.width = Math.round(cv.width * k); c.height = Math.round(cv.height * k); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(cv, 0, 0, c.width, c.height);
      c.toBlob(b => b ? b.arrayBuffer().then(res, () => res(null)) : res(null), "image/jpeg", 0.82);
    });
  }
  // rec: { who, nmls, post, kind, size, lang, file, caption, shots: [canvas] }
  async function add(rec) {
    const shots = (await Promise.all((rec.shots || []).map(shot))).filter(Boolean); const now = new Date();
    const row = Object.assign({}, rec, { shots, at: now.toISOString(), id: now.toISOString() + "_" + Math.random().toString(36).slice(2, 7) });
    const db = await open(); if (db) { try { await ask(db, "readwrite", s => s.put(row)); return row; } catch (e) { } }
    mem.push(row); return row;
  }
  async function all() { const db = await open(); let list = []; if (db) { try { list = await ask(db, "readonly", s => s.getAll()) || []; } catch (e) { } } return list.concat(mem).sort((a, b) => a.at < b.at ? -1 : 1); }
  const last = () => { try { return localStorage.getItem(LASTKEY) || ""; } catch (e) { return ""; } };
  async function info() { const l = await all(), s = last(); return { count: l.length, first: l[0] && l[0].at, unsaved: l.filter(r => r.at > s).length, saved: s, temporary: mem.length > 0 }; }
  const cell = v => "\"" + String(v == null ? "" : v).replace(/"/g, "\"\"").replace(/^([=+\-@])/, "'$1") + "\"";
  const safe = s => String(s || "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");
  async function zip() {
    const list = await all(); if (!list.length || !W.JSZip) return null; const z = new W.JSZip(), pad = String(list.length).length;
    const rows = [["Number", "Date", "Time", "Loan officer", "NMLS", "Post", "Type", "Size", "Language", "File downloaded", "Caption"]];
    list.forEach((r, i) => {
      const d = new Date(r.at), n = String(i + 1).padStart(pad, "0"), day = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      rows.push([i + 1, day, d.toLocaleTimeString("en-US"), r.who, r.nmls, r.post, r.kind, r.size, r.lang, r.file, r.caption]);
      const base = n + "_" + day + "_" + safe(r.who) + "_" + safe(r.post);
      (r.shots || []).forEach((b, j) => z.file("ads/" + base + (r.shots.length > 1 ? "_" + (j + 1) : "") + ".jpg", b));
      z.file("captions/" + base + ".txt", String(r.caption || ""));
    });
    z.file("ad_record_list.csv", "\ufeff" + rows.map(r => r.map(cell).join(",")).join("\r\n"));
    return z.generateAsync({ type: "blob" });
  }
  W.iMathAds = { add, all, info, zip, saved() { try { localStorage.setItem(LASTKEY, new Date().toISOString()); } catch (e) { } } };
})(typeof window != "undefined" ? window : globalThis);
