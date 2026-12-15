// Stand-in for the two MCP servers the Studio was built against:
//   "RealMLS"         -> the team MLS relay (worker/relay/), signed in with the agent's own Flexmls
//                        login; or, as a fallback, the agent's own Spark proxy (worker/), which holds their Spark key
//   "Parallel Search" -> Anthropic's server-side web_search / web_fetch tools, on the agent's own key
// callTool resolves to { payload } like the Claude runtime does.
import { MLS_RELAY_URL } from "../config.js";

const MLS = "RealMLS";
const WEB = "Parallel Search";
export const MLS_TOOLS = [
  "ListingsListingSearch",
  "ListingsListPhotos",
  "ListingsShowPhoto",
  "MarketStatisticsPrice",
  "MarketStatisticsAbsorption",
  "MarketStatisticsDaysOnMarket",
  "MarketStatisticsRatio",
  "MarketStatisticsInventory",
];
const WEB_TOOLS = {
  web_search: { type: "web_search_20260209", name: "web_search", max_uses: 5 },
  web_fetch: { type: "web_fetch_20260209", name: "web_fetch", max_uses: 5 },
};

export function createMcp(settings, sample) {
  // What the last MLS call did, for the Connections report an agent can copy to Elliot.
  const note = (ok, tool, err) => {
    window.__mlsDiag = {
      ok,
      tool,
      code: ok ? "ok" : (err && err.code) || "error",
      message: ok ? "" : String((err && err.message) || "").slice(0, 300),
      at: new Date().toISOString(),
    };
  };

  // Relay path: the agent signed in with their own Flexmls login (Connect my MLS).
  async function refreshMlsAuth(auth) {
    if (!auth || !auth.refresh_token) {
      await settings.set("mlsAuth", null);
      throw { code: "needs_reauth", message: "Your MLS sign in expired. Click Connect my MLS in Connections." };
    }
    let res = null;
    try {
      res = await fetch(`${MLS_RELAY_URL.replace(/\/$/, "")}/auth/refresh`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ refresh_token: auth.refresh_token, client_id: auth.client_id }),
      });
    } catch {}
    const body = res && (await res.json().catch(() => null));
    if (res && res.ok && body && body.access_token) {
      const next = {
        access_token: body.access_token,
        refresh_token: body.refresh_token || auth.refresh_token,
        client_id: auth.client_id,
        expires_at: Date.now() + (Number(body.expires_in) || 3600) * 1000,
      };
      await settings.set("mlsAuth", next);
      return next;
    }
    // Only a clear refusal ends the sign in. A dropped connection or a busy sign in service
    // keeps it, so one bad moment never signs an agent out.
    if (res && res.status === 401) {
      await settings.set("mlsAuth", null);
      throw { code: "needs_reauth", message: "Your MLS sign in expired. Click Connect my MLS in Connections." };
    }
    throw { code: "server_unavailable", message: (body && body.error) || "Could not reach the MLS sign in service. Try again in a minute.", retryable: true };
  }

  async function callMlsRelay(tool, args, signal, auth) {
    const send = async (token) => {
      try {
        return await fetch(`${MLS_RELAY_URL.replace(/\/$/, "")}/tool/${encodeURIComponent(tool)}`, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
          body: JSON.stringify(args || {}),
          signal,
        });
      } catch (err) {
        if (signal?.aborted) throw { code: "cancelled" };
        throw { code: "server_unavailable", message: "Could not reach the MLS relay. Check your internet connection.", retryable: true };
      }
    };
    if (auth.expires_at && Date.now() > auth.expires_at - 60000 && auth.refresh_token) {
      try { auth = await refreshMlsAuth(auth); } catch {}
    }
    let res = await send(auth.access_token);
    if (res.status === 401) {
      auth = await refreshMlsAuth(auth); // throws needs_reauth only when Flexmls refuses the refresh
      res = await send(auth.access_token);
    }
    const body = await res.json().catch(() => ({}));
    if (res.status === 401) {
      await settings.set("mlsAuth", null);
      throw { code: "needs_reauth", message: body.error || "Your MLS sign in expired. Click Connect my MLS in Connections." };
    }
    // Signed in, but Flexmls will not serve this login: signing in again does not help.
    if (res.status === 403) throw { code: "forbidden", message: body.error || "Flexmls refused AI access for your login. Turn on the MCP server under Preferences, AI Settings in Flexmls." };
    if (res.status === 429) throw { code: "rate_limited", retryable: true, retryAfterMs: 2000 };
    if (!res.ok) throw { code: body.code === "unavailable" ? "server_unavailable" : body.code || "error", message: body.error || `MLS relay error ${res.status}`, retryable: res.status >= 500 && body.code !== "tool_error" };
    return body.content ? { payload: body.payload, content: body.content } : { payload: body.payload };
  }

  async function callMls(tool, args, signal) {
    if (MLS_RELAY_URL) {
      const auth = await settings.get("mlsAuth");
      if (auth && auth.access_token) return callMlsRelay(tool, args, signal, auth);
    }
    const base = await settings.get("mlsProxyUrl");
    const passcode = await settings.get("mlsPasscode");
    if (!base) {
      throw {
        code: "server_not_connected",
        message: MLS_RELAY_URL ? "Click Connect my MLS in Connections and sign in with your Flexmls login." : "Add your MLS proxy in Connections.",
      };
    }
    let res;
    try {
      res = await fetch(`${base.replace(/\/$/, "")}/tool/${encodeURIComponent(tool)}`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-studio-passcode": passcode || "" },
        body: JSON.stringify(args || {}),
        signal,
      });
    } catch (err) {
      if (signal?.aborted) throw { code: "cancelled" };
      throw { code: "unsupported", message: "Could not reach your MLS proxy.", retryable: true };
    }
    const body = await res.json().catch(() => ({}));
    if (res.status === 401) throw { code: "needs_reauth", message: body.error || "Proxy passcode or Spark key rejected." };
    if (res.status === 429) throw { code: "rate_limited", retryable: true, retryAfterMs: 2000 };
    if (!res.ok) throw { code: body.code || "error", message: body.error || `Proxy error ${res.status}`, retryable: res.status >= 500 };
    // content carries image blocks (ListingsShowPhoto), as the Claude runtime's results do.
    return body.content ? { payload: body.payload, content: body.content } : { payload: body.payload };
  }

  // Runs one Claude request with the matching server tool and returns its text.
  async function callWeb(tool, args, signal) {
    const queries = [].concat(args.search_queries || args.queries || args.query || []);
    const urls = [].concat(args.urls || args.url || []);
    const ask = tool === "web_fetch"
      ? `Fetch these pages and return their main text, each under its URL:\n${urls.join("\n")}`
      : `Search the web for each query and list every useful result as title, URL and a short excerpt:\n${queries.join("\n")}`;
    const model = await sample.modelFor("default");
    const messages = [{ role: "user", content: ask }];
    for (let turn = 0; turn < 4; turn++) {
      const res = await sample.create(
        { model, max_tokens: 8000, tools: [WEB_TOOLS[tool]], messages, output_config: { effort: "low" } },
        signal,
      );
      if (res.stop_reason === "pause_turn") {
        messages.push({ role: "assistant", content: res.content });
        continue;
      }
      return { payload: res.content.filter((b) => b.type === "text").map((b) => b.text).join("\n") };
    }
    throw { code: "error", message: "Web lookup did not finish." };
  }

  return {
    async callTool(server, tool, args, opts = {}) {
      if (server === MLS && MLS_TOOLS.includes(tool)) {
        try {
          const out = await callMls(tool, args, opts.signal);
          note(true, tool);
          return out;
        } catch (err) {
          if (!err || err.code !== "cancelled") note(false, tool, err);
          throw err;
        }
      }
      if (server === WEB && WEB_TOOLS[tool]) return callWeb(tool, args || {}, opts.signal);
      throw { code: "server_not_found", message: `${server} / ${tool} is not available in this build.` };
    },
    async listTools() {
      const hasMls = !!((MLS_RELAY_URL && (await settings.get("mlsAuth"))) || (await settings.get("mlsProxyUrl")));
      const hasAi = !!(await settings.get("aiKey"));
      return {
        servers: [
          // "connected" is the status the Studio's setup wizard checks for.
          { server: MLS, authStatus: hasMls ? "connected" : null, tools: hasMls ? MLS_TOOLS.map((name) => ({ name, inputSchema: null })) : [] },
          { server: WEB, authStatus: hasAi ? "connected" : null, tools: hasAi ? Object.keys(WEB_TOOLS).map((name) => ({ name, inputSchema: null })) : [] },
        ],
      };
    },
  };
}
