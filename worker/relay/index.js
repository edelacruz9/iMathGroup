// iMath MLS relay. One copy, deployed to Elliot's free Cloudflare account, serves the whole team.
//
// Why it exists: the Flexmls MCP server (mcp.flexmls.com; it moved from mcp.fbsdata.com in late 2026)
// only answers approved apps like Claude, never a web page, so the GitHub Pages Studio cannot
// reach it directly. This relay does two jobs:
//   1. /auth/*  Signs an agent in with their OWN Flexmls login (standard OAuth with PKCE against
//      mcp.flexmls.com). The Studio page keeps the PKCE secret; the relay only starts the sign in,
//      hands the one time code back to the page, and swaps it for tokens when the page asks.
//      Nothing depends on cookies or on the sign in window still knowing which window opened it.
//   2. /tool/*  Turns the Studio's simple tool calls into MCP calls to mcp.flexmls.com, sending
//      the agent's own token. Results come back in the same shape the Claude runtime returns.
//
// The relay stores and logs NOTHING: no tokens, no passwords, no searches. Passwords are typed
// only on the Flexmls sign in page. Vars: ALLOWED_ORIGINS (comma separated page origins).
// Optional var UPSTREAM overrides the MCP server address (used only by the local tests).

const DEFAULT_UPSTREAM = "https://mcp.flexmls.com";
const SCOPE = "openid RESO FBS";
const PROTOCOL = "2025-06-18";

// The read-only tools the Studio uses. Nothing else is forwarded.
const TOOLS = new Set([
  "ListingsListingSearch",
  "ListingsListPhotos",
  "ListingsShowPhoto",
  "MarketStatisticsPrice",
  "MarketStatisticsAbsorption",
  "MarketStatisticsDaysOnMarket",
  "MarketStatisticsRatio",
  "MarketStatisticsInventory",
]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    try {
      if (url.pathname === "/auth/start" && request.method === "GET") return await authStart(url, env);
      if (url.pathname === "/auth/callback" && request.method === "GET") return authCallback(url, env);
      if (url.pathname === "/auth/token" && request.method === "POST") return await authToken(request, url, env, cors);
      if (url.pathname === "/auth/refresh" && request.method === "POST") return await authRefresh(request, env, cors);
      const m = /^\/tool\/([A-Za-z]+)$/.exec(url.pathname);
      if (m && request.method === "POST") return await toolCall(request, m[1], env, cors);
      if (url.pathname === "/") {
        return new Response("iMath MLS relay. It signs agents in with their own Flexmls login and forwards the iMath Marketing Studio's read-only MLS requests. It stores nothing.", { headers: { "content-type": "text/plain" } });
      }
      return reply({ error: "Not found" }, 404, cors);
    } catch (err) {
      return reply({ error: err.message || "Relay error", code: err.code || "error" }, err.status || 502, cors);
    }
  },
};

// ---------- OAuth: sign in with the agent's own Flexmls login ----------

// Step 1. The Studio page sends the agent here (in a new window, or in the same tab when
// pop ups are blocked) with: return = the page to come back to, challenge = the PKCE challenge
// it made, nonce = its own random marker. The relay registers a public OAuth client and sends
// the agent on to the Flexmls sign in page.
async function authStart(url, env) {
  const ret = safeReturn(url.searchParams.get("return"), env);
  const challenge = url.searchParams.get("challenge") || "";
  const nonce = url.searchParams.get("nonce") || "";
  if (!ret) {
    // A copy of the Studio from before the sign in changed (it sent "origin" and no "return").
    const stale = !url.searchParams.get("return") && allowedOrigins(env).includes(url.searchParams.get("origin") || "");
    return stale
      ? plain("The iMath Marketing Studio was updated. Close this window, reload the Studio page, and click Connect my MLS again.", 400)
      : plain("This page is not allowed to use the relay.", 403);
  }
  if (!/^[A-Za-z0-9_-]{43,128}$/.test(challenge) || !/^[A-Za-z0-9_-]{16,64}$/.test(nonce)) {
    return plain("This sign in link is out of date. Reload the iMath Marketing Studio and click Connect my MLS again.", 400);
  }
  const redirectUri = `${url.protocol}//${url.host}/auth/callback`;

  // The server offers open registration with token_endpoint_auth_method "none", like the
  // Claude connector uses.
  let reg;
  try {
    reg = await fetch(upstream(env) + "/oauth2/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        client_name: "iMath Marketing Studio",
        redirect_uris: [redirectUri],
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
        scope: SCOPE,
      }),
    });
  } catch {
    return back(ret, { mls_error: "The Flexmls sign in service did not answer. Try again in a minute.", mls_state: nonce });
  }
  const regText = await reg.text().catch(() => "");
  let regBody = {};
  try { regBody = JSON.parse(regText); } catch {}
  if (!reg.ok || !regBody.client_id) {
    return back(ret, { mls_error: `The Flexmls sign in service refused the relay (answered ${reg.status}${detail(regText) ? ": " + detail(regText) : ""}).`, mls_state: nonce });
  }

  const q = new URLSearchParams({
    response_type: "code",
    client_id: regBody.client_id,
    redirect_uri: redirectUri,
    scope: SCOPE,
    state: b64url(new TextEncoder().encode(JSON.stringify({ n: nonce, r: ret, c: regBody.client_id }))),
    code_challenge: challenge,
    code_challenge_method: "S256",
    resource: upstream(env),
  });
  return new Response(null, { status: 302, headers: { location: upstream(env) + "/oauth2/authorize?" + q, "cache-control": "no-store" } });
}

// Step 2. Flexmls sends the agent back here. The relay passes the one time code on to the
// Studio page in the address fragment, which browsers never send to any server. The code is
// useless without the PKCE secret that never left the agent's browser.
function authCallback(url, env) {
  let st = null;
  try { st = JSON.parse(new TextDecoder().decode(unb64url(url.searchParams.get("state") || ""))); } catch {}
  const ret = st && safeReturn(st.r, env);
  if (!ret) return plain("This sign in could not be matched to the iMath Marketing Studio. Close this window, open the Studio and click Connect my MLS again.", 400);
  const err = url.searchParams.get("error");
  if (err) return back(ret, { mls_error: clean(url.searchParams.get("error_description") || err), mls_state: st.n });
  const code = url.searchParams.get("code");
  if (!code) return back(ret, { mls_error: "Flexmls sent no sign in code.", mls_state: st.n });
  return back(ret, { mls_code: code, mls_state: st.n, mls_client: st.c });
}

// Step 3. The Studio page swaps the code for tokens, proving itself with the PKCE secret.
async function authToken(request, url, env, cors) {
  if (!cors["access-control-allow-origin"]) return reply({ error: "Origin not allowed", code: "error" }, 403, cors);
  const { code, code_verifier, client_id } = await request.json().catch(() => ({}));
  if (!code || !code_verifier || !client_id) return reply({ error: "Missing sign in details.", code: "auth_failed" }, 400, cors);
  let res;
  try {
    res = await fetch(upstream(env) + "/oauth2/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: `${url.protocol}//${url.host}/auth/callback`,
        client_id,
        code_verifier,
        resource: upstream(env),
      }),
    });
  } catch {
    return reply({ error: "The Flexmls sign in service did not answer. Try again in a minute.", code: "unavailable" }, 502, cors);
  }
  const text = await res.text().catch(() => "");
  let body = {};
  try { body = JSON.parse(text); } catch {}
  if (!res.ok || !body.access_token) {
    return reply({ error: `Flexmls refused the sign in code (answered ${res.status}${detail(text) ? ": " + detail(text) : ""}).`, code: "auth_failed" }, 400, cors);
  }
  return reply({
    access_token: body.access_token,
    refresh_token: body.refresh_token || null,
    client_id,
    expires_in: Number(body.expires_in) || 3600,
  }, 200, cors);
}

async function authRefresh(request, env, cors) {
  if (!cors["access-control-allow-origin"]) return reply({ error: "Origin not allowed", code: "error" }, 403, cors);
  const { refresh_token, client_id } = await request.json().catch(() => ({}));
  if (!refresh_token || !client_id) return reply({ error: "Missing refresh token.", code: "needs_reauth" }, 401, cors);
  let res;
  try {
    res = await fetch(upstream(env) + "/oauth2/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token, client_id, resource: upstream(env) }),
    });
  } catch {
    // Not a refusal: the page keeps the sign in and tries again later.
    return reply({ error: "The Flexmls sign in service did not answer. Try again in a minute.", code: "unavailable" }, 502, cors);
  }
  const text = await res.text().catch(() => "");
  let body = {};
  try { body = JSON.parse(text); } catch {}
  if (res.status >= 500) return reply({ error: "The Flexmls sign in service is having trouble. Try again in a minute.", code: "unavailable" }, 502, cors);
  if (!res.ok || !body.access_token) return reply({ error: "Your MLS sign in expired. Click Connect my MLS and sign in again.", code: "needs_reauth" }, 401, cors);
  return reply({ access_token: body.access_token, refresh_token: body.refresh_token || null, expires_in: Number(body.expires_in) || 3600 }, 200, cors);
}

// ---------- MCP: forward one tool call with the agent's token ----------

async function toolCall(request, tool, env, cors) {
  if (!cors["access-control-allow-origin"]) return reply({ error: "Origin not allowed" }, 403, cors);
  if (!TOOLS.has(tool)) return reply({ error: `Unknown tool ${tool}`, code: "server_not_found" }, 404, cors);
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return reply({ error: "Sign in with Connect my MLS first.", code: "needs_reauth" }, 401, cors);
  let args = await request.json().catch(() => ({}));
  if (tool === "ListingsListingSearch") args = completeSearch(args);

  const mcpUrl = upstream(env) + "/mcp";
  const headers = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    authorization: `Bearer ${token}`,
    "mcp-protocol-version": PROTOCOL,
  };

  const init = await rpc(mcpUrl, headers, {
    jsonrpc: "2.0", id: 1, method: "initialize",
    params: { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: "iMath Marketing Studio", version: "1.0" } },
  }, "The MLS would not open a session");
  if (init.sessionId) headers["mcp-session-id"] = init.sessionId;
  if (init.result && init.result.protocolVersion) headers["mcp-protocol-version"] = init.result.protocolVersion;
  // Some servers require the initialized notice before tool calls; a refusal here is not fatal.
  await fetch(mcpUrl, { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) }).catch(() => {});

  const call = await rpc(mcpUrl, headers, { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: tool, arguments: args || {} } }, "The MLS could not run this request");
  const r = call.result;
  if (r && r.isError) {
    // The MLS answered, so the sign in is good. Pass its own words on; never treat them as a sign out.
    return reply({ error: clean(firstText(r.content) || "The MLS reported an error.", 500), code: "tool_error" }, 502, cors);
  }
  let payload = r ? r.structuredContent : undefined;
  if (payload === undefined) {
    const text = firstText(r && r.content);
    if (text != null) { try { payload = JSON.parse(text); } catch { payload = text; } }
  }
  const content = (r && r.content) || [];
  const hasBlocks = content.some((b) => b && b.type !== "text");
  return reply(hasBlocks ? { payload, content } : { payload }, 200, cors);
}

// Flexmls needs both property_type_codes and status_values on every listing search, and takes neither the
// status nor the property type inside _filter. When something is missing it only answers "Internal error".
// Pages saved in a browser before Dec 19 2026 still send such a test search, so it is completed here.
function completeSearch(input) {
  const args = input && typeof input === "object" && !Array.isArray(input) ? { ...input } : {};
  if (/^\s*MlsStatus\s+Eq\s+'Closed'\s*$/i.test(args._filter || "")) {
    args._filter = "CloseDate Ge days(-7)";
    args.status_values = ["Closed"];
  }
  if (!Array.isArray(args.property_type_codes) || !args.property_type_codes.length) args.property_type_codes = ["A"];
  if (!Array.isArray(args.status_values) || !args.status_values.length) args.status_values = ["Active"];
  return args;
}

// One JSON-RPC request; understands both plain JSON and SSE answers. what names the step in an error.
async function rpc(url, headers, body, what) {
  let res;
  try {
    res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
  } catch {
    throw Object.assign(new Error("Could not reach the MLS."), { status: 502, code: "error" });
  }
  if (res.status === 401) throw Object.assign(new Error("Your MLS sign in expired."), { status: 401, code: "needs_reauth" });
  if (res.status === 403) {
    // Signed in, but Flexmls will not let this login use AI access. Signing in again does not fix it.
    const why = detail(await res.text().catch(() => ""));
    throw Object.assign(new Error("Flexmls signed you in but refused AI access for your login" + (why ? " (" + why + ")" : "") + ". In Flexmls open Preferences, AI Settings, turn on the MCP server and click I Agree, then test again. If AI Settings is missing, ask realMLS member support to enable it for you."), { status: 403, code: "forbidden" });
  }
  if (res.status === 429) throw Object.assign(new Error("The MLS asks for a short pause."), { status: 429, code: "rate_limited" });
  const sessionId = res.headers.get("mcp-session-id") || undefined;
  const type = (res.headers.get("content-type") || "").toLowerCase();
  const raw = await res.text();
  let msg = null;
  if (type.includes("text/event-stream")) {
    for (const block of raw.split(/\n\n/)) {
      const data = block.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("");
      if (!data) continue;
      try {
        const parsed = JSON.parse(data);
        if (parsed.id === body.id) { msg = parsed; break; }
      } catch {}
    }
  } else {
    try { msg = JSON.parse(raw); } catch {}
  }
  if (!res.ok && !msg) throw Object.assign(new Error(`The MLS answered ${res.status}${detail(raw) ? ": " + detail(raw) : ""}.`), { status: 502, code: res.status >= 500 ? "unavailable" : "error" });
  if (!msg) throw Object.assign(new Error("The MLS sent an answer the relay could not read."), { status: 502, code: "error" });
  if (msg.error) throw Object.assign(new Error(`${what || "The MLS reported an error"}: ${clean(msg.error.message || "MLS error", 300)}${msg.error.code != null ? ` (code ${msg.error.code})` : ""}`), { status: 502, code: "error" });
  return { result: msg.result, sessionId };
}

// ---------- small helpers ----------

const upstream = (env) => (env.UPSTREAM || DEFAULT_UPSTREAM).replace(/\/$/, "");
const allowedOrigins = (env) => (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);

function corsHeaders(request, env) {
  const origin = request.headers.get("origin") || "";
  const h = { "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type, authorization", vary: "origin" };
  if (allowedOrigins(env).includes(origin)) h["access-control-allow-origin"] = origin;
  return h;
}

function reply(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, "content-type": "application/json", "cache-control": "no-store" } });
}

function firstText(content) {
  const b = (content || []).find((x) => x && x.type === "text" && typeof x.text === "string");
  return b ? b.text : null;
}

function b64url(buf) {
  const bytes = new Uint8Array(buf.buffer || buf);
  let bin = "";
  for (const x of bytes) bin += String.fromCharCode(x);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unb64url(text) {
  const pad = String(text).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(pad), (ch) => ch.charCodeAt(0));
}

// The page to send the agent back to: only an https page on an allowed origin, never anything else.
function safeReturn(value, env) {
  let u;
  try { u = new URL(String(value || "")); } catch { return null; }
  if (u.protocol !== "https:" && u.hostname !== "localhost" && u.hostname !== "127.0.0.1") return null;
  if (!allowedOrigins(env).includes(u.origin)) return null;
  u.hash = "";
  u.username = "";
  u.password = "";
  return u.toString();
}

function back(ret, params) {
  const u = new URL(ret);
  u.hash = new URLSearchParams(params).toString();
  return new Response(null, { status: 302, headers: { location: u.toString(), "cache-control": "no-store", "referrer-policy": "no-referrer" } });
}

function plain(text, status) {
  return new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}

// Plain words only, short, from whatever the MLS answered.
function clean(text, max = 200) {
  return String(text == null ? "" : text).replace(/<[^>]*>/g, " ").replace(/[\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function detail(text) {
  if (!text) return "";
  try {
    const j = JSON.parse(text);
    const e = j && (j.error_description || (j.error && j.error.message) || (typeof j.error === "string" ? j.error : "") || j.message || j.detail);
    if (e) return clean(e);
  } catch {}
  return /<html|<!doctype/i.test(text) ? "" : clean(text);
}
