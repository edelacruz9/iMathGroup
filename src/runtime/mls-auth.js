// Connect my MLS: signs an agent in with their own Flexmls login through the team relay.
//
// The flow never depends on cookies, or on the sign in window remembering which window opened
// it (both break in some browsers). The Studio page makes the PKCE secret and keeps it in this
// browser. The relay sends the agent to Flexmls and brings the one time code back to this page
// in the address fragment; this page then swaps the code for tokens and saves them here.
// It works in a small sign in window, and in the same tab when the browser blocks pop ups.
import { MLS_RELAY_URL } from "../config.js";

const PENDING = "imath_mls_pending"; // the sign in in progress: shared by the Studio tab and its sign in window
const PING = "imath_mls_ping"; // tells the Studio tab the sign in window finished
const MAX_AGE = 20 * 60 * 1000;

const relay = () => MLS_RELAY_URL.replace(/\/$/, "");
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const rand = (n) => b64(crypto.getRandomValues(new Uint8Array(n)));

function put(store, key, value) {
  try {
    store.setItem(key, value);
    return store.getItem(key) === value;
  } catch {
    return false;
  }
}
function take(key) {
  for (const store of [() => localStorage, () => sessionStorage]) {
    try {
      const v = store().getItem(key);
      if (v) return v;
    } catch {}
  }
  return null;
}
function drop(key) {
  for (const store of [() => localStorage, () => sessionStorage]) {
    try { store().removeItem(key); } catch {}
  }
}

// The secret and its challenge are made ahead of time, so the click that opens the sign in
// window has nothing to wait for (browsers block windows that open after a wait).
let ready = null;
export async function prepareSignIn() {
  const verifier = rand(48);
  const challenge = b64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  ready = { verifier, challenge, nonce: rand(24) };
}

// Call straight from a click. Returns "popup", "tab" (this page is leaving for Flexmls),
// "unready" (the page had not finished getting ready; the caller asks for one more click) or
// "blocked" (this browser allows neither pop ups nor storage). opts.sameTab skips the window.
export function beginSignIn(opts = {}) {
  if (!MLS_RELAY_URL || !ready) {
    prepareSignIn().catch(() => {});
    return "unready";
  }
  const p = ready;
  ready = null;
  prepareSignIn().catch(() => {});
  const back = location.origin + location.pathname;
  const url = `${relay()}/auth/start?return=${encodeURIComponent(back)}&challenge=${p.challenge}&nonce=${p.nonce}`;
  const rec = { v: p.verifier, n: p.nonce, at: Date.now(), mode: "popup" };
  let w = null;
  if (!opts.sameTab && put(localStorage, PENDING, JSON.stringify(rec))) {
    try { w = window.open(url, "imathmls", "width=520,height=760"); } catch {}
  }
  if (w) return "popup";
  // No shared storage or no pop ups: sign in right here and come back to this page.
  rec.mode = "tab";
  const text = JSON.stringify(rec);
  const kept = put(localStorage, PENDING, text);
  if (!put(sessionStorage, PENDING, text) && !kept) return "blocked";
  location.assign(url);
  return "tab";
}

// Runs first thing when the page loads. Resolves null on a normal visit, or the outcome of a
// sign in that just came back: { ok, mode: "popup" | "tab", error? }.
export async function finishSignIn(settings) {
  if (!MLS_RELAY_URL || !/(^|[#&])mls_state=/.test(location.hash)) return null;
  const h = new URLSearchParams(location.hash.slice(1));
  // Take the one time code out of the address bar and the history straight away.
  try { history.replaceState(null, "", location.pathname + location.search); } catch {}
  let rec = null;
  try { rec = JSON.parse(take(PENDING) || "null"); } catch {}
  const mine = rec && rec.n === h.get("mls_state") && Date.now() - rec.at < MAX_AGE;
  const mode = mine ? rec.mode : window.opener ? "popup" : "unknown";
  const done = (out) => {
    if (mine) drop(PENDING);
    const result = Object.assign({ mode }, out);
    announce(result);
    return result;
  };
  if (!mine) {
    return done({ ok: false, error: "This sign in was not started from this browser window, or it took too long. Open the Studio and click Connect my MLS again." });
  }
  if (h.get("mls_error")) return done({ ok: false, error: String(h.get("mls_error")).slice(0, 300) });
  let res = null;
  let body = null;
  try {
    res = await fetch(`${relay()}/auth/token`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: h.get("mls_code"), code_verifier: rec.v, client_id: h.get("mls_client") }),
    });
    body = await res.json().catch(() => null);
  } catch {}
  if (!res || !res.ok || !body || !body.access_token) {
    return done({ ok: false, error: (body && body.error) || "The sign in could not be finished. Check your internet connection and try Connect my MLS again." });
  }
  await settings.set("mlsAuth", {
    access_token: body.access_token,
    refresh_token: body.refresh_token || null,
    client_id: body.client_id,
    expires_at: Date.now() + (Number(body.expires_in) || 3600) * 1000,
  });
  return done({ ok: true });
}

// Sign in window -> Studio tab. Carries only the outcome, never a token.
function announce(result) {
  const note = JSON.stringify({ ok: !!result.ok, error: result.error || "", at: Date.now() });
  try { localStorage.setItem(PING, note); } catch {}
  try {
    const ch = new BroadcastChannel("imath-mls");
    ch.postMessage(note);
    setTimeout(() => ch.close(), 500);
  } catch {}
}

// The Studio tab listens here for its sign in window to finish.
export function onSignInFinished(handler) {
  let last = 0;
  const hear = (text) => {
    let note = null;
    try { note = JSON.parse(text); } catch {}
    if (!note || !note.at || note.at <= last || Date.now() - note.at > 60000) return;
    last = note.at;
    handler(note);
  };
  window.addEventListener("storage", (e) => { if (e.key === PING && e.newValue) hear(e.newValue); });
  try { new BroadcastChannel("imath-mls").onmessage = (e) => hear(e.data); } catch {}
}

// What the small sign in window shows when it is done, in place of a second copy of the Studio.
export function showSignInWindowResult(result) {
  const ok = !!result.ok;
  const box = document.createElement("div");
  box.setAttribute("role", "status");
  box.style.cssText = "position:fixed;inset:0;z-index:9999;background:#f2f5f9;display:grid;place-items:center;padding:24px;font:16px/1.5 'Open Sans',Arial,sans-serif;color:#0b2340";
  const card = document.createElement("div");
  card.style.cssText = "max-width:420px;background:#fff;border-radius:14px;padding:28px 26px;box-shadow:0 8px 30px rgba(0,30,70,.14);text-align:center;border-top:6px solid " + (ok ? "#6bc063" : "#c2463b");
  const h = document.createElement("h1");
  h.style.cssText = "margin:0 0 10px;font:800 22px/1.2 Montserrat,Arial,sans-serif;color:#002e5e";
  h.textContent = ok ? "Your MLS is connected" : "The sign in did not finish";
  const p = document.createElement("p");
  p.style.cssText = "margin:0 0 18px";
  p.textContent = ok
    ? "You can close this window. The Marketing Studio in your other window is updating by itself."
    : result.error || "Close this window and click Connect my MLS again.";
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "Close this window";
  close.style.cssText = "font:700 14px Montserrat,Arial,sans-serif;border:0;border-radius:8px;padding:11px 18px;background:#002e5e;color:#fff;cursor:pointer";
  const stay = document.createElement("a");
  stay.href = location.pathname;
  stay.textContent = "Or open the Studio in this window";
  stay.style.cssText = "display:block;margin-top:14px;font-size:13px;color:#5d6873";
  close.onclick = () => {
    window.close();
    // Some browsers will not let a page close its own window: then just carry on here.
    setTimeout(() => { p.textContent = "This browser would not close the window. Close it yourself, or use the link below."; }, 400);
  };
  card.append(h, p, close, stay);
  box.append(card);
  document.body.append(box);
  if (ok) setTimeout(() => { try { window.close(); } catch {} }, 1200);
}
