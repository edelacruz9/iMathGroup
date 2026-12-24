// Connections dialog: where each agent saves their own Anthropic key and MLS proxy.
// Styled with the Studio's own CSS variables so it matches the rest of the page.
import { CLAUDE_STUDIO_URL, MLS_RELAY_URL, SETUP_GUIDE_URL } from "../config.js";
import { importRoster } from "./roster.js";
import { beginSignIn, onSignInFinished, prepareSignIn } from "./mls-auth.js";

const CSS = `
.cx-open{position:fixed;right:16px;bottom:16px;z-index:60;border:0;border-radius:999px;padding:10px 16px;
  background:var(--navy,#002e5e);color:#fff;font:600 13px Montserrat,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.18);cursor:pointer}
.cx-dlg{border:0;border-radius:14px;padding:0;max-width:520px;width:calc(100% - 32px);
  background:var(--surface,#fff);color:var(--text,#0b2340)}
.cx-dlg::backdrop{background:rgba(0,20,40,.45)}
.cx-body{padding:20px 22px;display:grid;gap:14px;font:14px "Open Sans",sans-serif}
.cx-body h2{margin:0;font:800 20px Montserrat,sans-serif;color:var(--text,#0b2340)}
.cx-body a{color:inherit}
.cx-body fieldset{border:1px solid var(--line,#d3dde8);border-radius:10px;padding:12px 14px;display:grid;gap:8px}
.cx-body legend{font-weight:700;padding:0 4px}
.cx-body label{display:grid;gap:4px;font-size:13px}
.cx-body input{font:inherit;padding:8px 10px;border:1px solid var(--line,#d3dde8);border-radius:8px;
  background:var(--surface-2,#e8eef5);color:var(--text,#0b2340)}
.cx-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.cx-row button{font:600 13px Montserrat,sans-serif;border-radius:8px;padding:8px 12px;cursor:pointer;
  border:1px solid var(--navy,#002e5e);background:#fff;color:var(--navy,#002e5e)}
.cx-row button.primary{background:var(--navy,#002e5e);color:#fff}
.cx-status{font-size:12px;color:var(--muted,#55606b);margin:0}.cx-status:empty{display:none}
.cx-status.ok{color:var(--green-ink,#3f8f39)}.cx-status.bad{color:#c2463b}
.cx-note{font-size:12px;color:var(--muted,#55606b);margin:0}
.cx-body details{border:1px dashed var(--line,#d3dde8);border-radius:8px;padding:8px 10px}
.cx-body details summary{cursor:pointer;font-size:12px;color:var(--muted,#55606b)}
.cx-body details[open] summary{margin-bottom:8px}
`;

const FIELDS = [
  ["aiKey", "Anthropic API key", "password", "sk-ant-..."],
  ["mlsProxyUrl", "Your MLS proxy URL", "url", "https://imath-mls.yourname.workers.dev"],
  ["mlsPasscode", "Proxy passcode", "password", "The passcode you set when deploying"],
];

export function mountConnections(runtime) {
  const { settings, sample, mcp } = runtime;
  document.head.appendChild(Object.assign(document.createElement("style"), { textContent: CSS }));

  const open = Object.assign(document.createElement("button"), { className: "cx-open", type: "button", textContent: "Connections" });
  const dlg = document.createElement("dialog");
  dlg.className = "cx-dlg";
  dlg.innerHTML = `
    <form class="cx-body" method="dialog">
      <h2>Your connections</h2>
      <p class="cx-note"><b>Have Claude?</b> <a href="${CLAUDE_STUDIO_URL}" target="_blank" rel="noopener">Open the Studio inside Claude</a> instead. It uses your Claude plan and your RealMLS connector in Claude, so you need no API key or proxy. Ask Elliot to invite your Claude email.</p>
      <p class="cx-note">Saved only in this browser. Your key goes only to Anthropic, and your MLS calls go only to your own proxy. iMath never sees them. <a href="${SETUP_GUIDE_URL}" target="_blank" rel="noopener">Setup guide</a></p>
      <fieldset><legend>AI (Anthropic)</legend>
        ${field(FIELDS[0])}
        <div class="cx-row"><button type="button" data-test="ai">Test</button><span class="cx-status" data-status="ai"></span></div>
      </fieldset>
      <fieldset><legend>MLS (your Flexmls login)</legend>
        ${MLS_RELAY_URL ? `
        <div class="cx-row"><button type="button" class="primary" data-mls-connect>Connect my MLS</button><button type="button" data-mls-disconnect hidden>Disconnect</button><button type="button" data-test="mls">Test</button></div>
        <p class="cx-status" data-status="mls" role="status"></p>
        <p class="cx-note">A Flexmls sign in window opens. Sign in with <b>your own</b> Flexmls username and password; they go only to Flexmls and the studio never sees them. First turn on the MCP server under Preferences, AI Settings in Flexmls (the setup guide shows where).</p>
        <p class="cx-note">No window, or it is stuck? <a href="#" data-mls-sametab>Sign in in this tab instead</a>. Still not working? <a href="#" data-mls-report>Copy a report for Elliot</a>.</p>
        <details><summary>Advanced: use your own Spark proxy instead</summary>${field(FIELDS[1])}${field(FIELDS[2])}</details>` : `
        ${field(FIELDS[1])}${field(FIELDS[2])}
        <div class="cx-row"><button type="button" data-test="mls">Test</button><span class="cx-status" data-status="mls"></span></div>`}
        <p class="cx-note">No MLS access? The CMA and Listing Video tabs still work by typing details and uploading photos.</p>
      </fieldset>
      <fieldset><legend>Team roster</legend>
        <p class="cx-note">Fills in your profile and the loan officer list. Use the roster file Elliot sent you; it is not on the public site.</p>
        <div class="cx-row">
          <button type="button" data-roster-pick>Import roster file</button>
          <button type="button" data-roster-clear hidden>Remove roster</button>
          <span class="cx-status" data-status="roster"></span>
        </div>
        <input type="file" accept="application/json,.json" data-roster-file hidden>
      </fieldset>
      <div class="cx-row">
        <button class="primary" type="button" data-save>Save</button>
        <button type="button" data-clear>Remove everything from this browser</button>
        <button value="close">Close</button>
      </div>
    </form>`;
  document.body.append(open, dlg);

  const input = (k) => dlg.querySelector(`[name="${k}"]`);
  const status = (k, text, cls = "") => Object.assign(dlg.querySelector(`[data-status="${k}"]`), { textContent: text, className: `cx-status ${cls}` });

  let pendingNote = null; // a message to show the next time the dialog opens
  async function load() {
    for (const [k] of FIELDS) input(k).value = (await settings.get(k)) || "";
    if (MLS_RELAY_URL) {
      const auth = await settings.get("mlsAuth");
      const last = window.__mlsDiag;
      dlg.querySelector("[data-mls-disconnect]").hidden = !auth;
      if (pendingNote) status("mls", pendingNote[0], pendingNote[1]);
      else if (auth && last && !last.ok) status("mls", "Signed in, but the last MLS request failed: " + last.message, "bad");
      else if (auth) status("mls", "Connected with your Flexmls login.", "ok");
      else if (await settings.get("mlsProxyUrl")) status("mls", "Using your own proxy (advanced).", "ok");
      else if (last && last.code === "needs_reauth") status("mls", "Your MLS sign in expired. Click Connect my MLS to sign in again.", "bad");
      else status("mls", "Not connected yet.");
      pendingNote = null;
    }
    const roster = await settings.get("roster");
    const fromSite = !roster && Array.isArray(window.__IMATH_ROSTER?.people) && window.__IMATH_ROSTER.people.length;
    dlg.querySelector("[data-roster-clear]").hidden = !roster;
    if (roster) status("roster", `${roster.people.length} people, updated ${roster.updated || "unknown"}.`, "ok");
    else if (fromSite) status("roster", "Using the roster served with this site.", "ok");
    else status("roster", "No roster yet.");
  }
  async function save() {
    for (const [k] of FIELDS) await settings.set(k, input(k).value.trim());
  }
  async function show() {
    await load();
    dlg.showModal();
  }

  open.onclick = show;
  document.addEventListener("studio:open-connections", show);
  // Any "Open Connections" button in the Studio (access check, setup wizard, guide).
  document.addEventListener("click", (e) => {
    if (e.target.closest && e.target.closest("[data-open-connections]")) {
      e.preventDefault();
      document.getElementById("setupGuide")?.setAttribute("hidden", "");
      show();
    }
  });
  dlg.querySelector("[data-save]").onclick = async () => {
    await save();
    dlg.close();
    location.reload(); // the Studio reads capabilities once at startup
  };
  dlg.querySelector("[data-clear]").onclick = async () => {
    if (!confirm("Remove your keys and settings from this browser?")) return;
    await settings.clear();
    location.reload();
  };
  const picker = dlg.querySelector("[data-roster-file]");
  dlg.querySelector("[data-roster-pick]").onclick = () => picker.click();
  picker.onchange = async () => {
    const file = picker.files && picker.files[0];
    picker.value = "";
    if (!file) return;
    try {
      const roster = await importRoster(settings, file);
      status("roster", `Imported ${roster.people.length} people. Reloading...`, "ok");
      setTimeout(() => location.reload(), 600); // the Studio reads the roster once at startup
    } catch (err) {
      status("roster", err.message, "bad");
    }
  };
  dlg.querySelector("[data-roster-clear]").onclick = async () => {
    await settings.set("roster", null);
    location.reload();
  };
  dlg.querySelector('[data-test="ai"]').onclick = async () => {
    await save();
    status("ai", "Testing...");
    try {
      const out = await sample.json('Return {"ok": true}', { modelTier: "quick" });
      status("ai", out && out.ok ? "Connected." : "Answered, but not as expected.", out && out.ok ? "ok" : "bad");
    } catch (err) {
      status("ai", err.message || err.code || "Failed.", "bad");
    }
  };
  // One small search that proves the MLS answers with this agent's login.
  // Flexmls needs property_type_codes and status_values on every listing search. Without both it only
  // answers "Internal error", even for a good login.
  const TEST_SEARCH = { _filter: "CloseDate Ge days(-7)", property_type_codes: ["A"], status_values: ["Closed"], _select: "ListingId", _limit: 1 };
  async function testMls(quiet) {
    if (!quiet) status("mls", "Testing with your MLS login...");
    try {
      await mcp.callTool("RealMLS", "ListingsListingSearch", TEST_SEARCH);
      status("mls", "Connected. Your MLS answered with your login.", "ok");
      return true;
    } catch (err) {
      const code = (err && err.code) || "error";
      const why = (err && err.message) || code;
      status("mls", code === "server_not_connected" ? "Not connected yet. Click Connect my MLS." : code === "needs_reauth" ? "Your MLS sign in expired. Click Connect my MLS to sign in again." : code === "forbidden" ? why : "You are signed in and your sign in is saved, but a test search did not pass: " + why + " Click Test to try again, or reload the page.", "bad");
      return false;
    }
  }
  const bootHadMls = settings.get("mlsAuth").then((a) => !!a);

  if (MLS_RELAY_URL) {
    prepareSignIn().catch(() => {});
    const connect = (sameTab) => {
      const how = beginSignIn({ sameTab });
      if (how === "popup") status("mls", "Waiting for you to sign in to Flexmls in the window that opened. This page updates by itself when you finish.");
      else if (how === "tab") status("mls", "Taking you to the Flexmls sign in...");
      else if (how === "unready") status("mls", "One moment. Click Connect my MLS once more.");
      else status("mls", "This browser is blocking both pop ups and saved data for this site, so the sign in cannot finish. Turn off private browsing or use Chrome, Edge or Safari with default settings.", "bad");
    };
    // The sign in window finished: check the MLS really answers, then reload so the Studio sees it.
    onSignInFinished(async (note) => {
      if (!dlg.open) await show();
      if (!note.ok) {
        status("mls", "The sign in did not finish: " + (note.error || "try Connect my MLS again."), "bad");
        return;
      }
      dlg.querySelector("[data-mls-disconnect]").hidden = false;
      if (await testMls()) {
        status("mls", "Connected. Your MLS answered with your login. Reloading...", "ok");
        setTimeout(() => location.reload(), 900); // the Studio reads capabilities once at startup
      }
    });
    // This same page just came back from Flexmls (pop ups were blocked, or the agent chose this tab).
    document.addEventListener("studio:mls-signed-in", async (e) => {
      const out = e.detail || {};
      await show();
      if (!out.ok) status("mls", "The sign in did not finish: " + (out.error || "try Connect my MLS again."), "bad");
      else await testMls();
    });
    dlg.querySelector("[data-mls-connect]").onclick = () => connect(false);
    dlg.querySelector("[data-mls-sametab]").onclick = (e) => { e.preventDefault(); connect(true); };
    dlg.querySelector("[data-mls-disconnect]").onclick = async () => {
      await settings.set("mlsAuth", null);
      location.reload();
    };
    // Connect my MLS buttons elsewhere in the Studio (the setup checklist).
    document.addEventListener("click", (e) => {
      const b = e.target.closest && e.target.closest("[data-mls-connect-now]");
      if (!b) return;
      e.preventDefault();
      const how = beginSignIn({});
      if (how === "unready" || how === "blocked") show().then(() => connect(false));
      else pendingNote = ["Waiting for you to sign in to Flexmls in the window that opened. This page updates by itself when you finish.", ""];
    });
    dlg.querySelector("[data-mls-report]").onclick = async (e) => {
      e.preventDefault();
      const text = await mlsReport();
      try {
        await navigator.clipboard.writeText(text);
        status("mls", "Report copied. Paste it in a text or email to Elliot.", "ok");
      } catch {
        prompt("Copy this report and send it to Elliot:", text);
      }
    };
  }
  async function mlsReport() {
    const auth = await settings.get("mlsAuth");
    const d = window.__mlsDiag;
    const ua = navigator.userAgent;
    const browser = /Edg\//.test(ua) ? "Edge" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Other";
    let storage = "ok";
    try { localStorage.setItem("imath_probe", "1"); localStorage.removeItem("imath_probe"); } catch { storage = "blocked"; }
    return [
      "iMath Marketing Studio MLS report (website)",
      "Checked: " + new Date().toLocaleString(),
      "Page: " + location.origin + location.pathname,
      "Browser: " + browser + (/iPhone|iPad|Android/i.test(ua) ? " on a phone or tablet" : " on a computer"),
      "Saved data in this browser: " + storage,
      "Signed in with Flexmls: " + (auth ? "yes" + (auth.expires_at ? ", token good until " + new Date(auth.expires_at).toLocaleTimeString() : "") + (auth.refresh_token ? ", can renew" : ", cannot renew") : "no"),
      "Last MLS request: " + (d ? (d.ok ? "worked" : "failed, " + d.code + (d.message ? ", " + d.message : "")) + " (" + d.tool + ", " + d.at + ")" : "none yet in this visit"),
    ].join("\n");
  }
  window.iMathMlsReport = mlsReport;
  dlg.querySelector('[data-test="mls"]').onclick = async () => {
    await save();
    if ((await testMls()) && !(await bootHadMls) && (await settings.get("mlsAuth"))) {
      status("mls", "Connected. Your MLS answered with your login. Reloading...", "ok");
      setTimeout(() => location.reload(), 900);
    }
  };

  settings.get("aiKey").then((k) => { if (!k) open.textContent = "Connect your accounts"; });
}

function field([name, label, type, placeholder]) {
  return `<label>${label}<input name="${name}" type="${type}" placeholder="${placeholder}" autocomplete="off" spellcheck="false"></label>`;
}
