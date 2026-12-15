# The team MLS relay

One small Cloudflare Worker on Elliot's free account serves every agent on the website. It exists because the Flexmls MCP server (`mcp.flexmls.com`) only answers approved apps like Claude, never a web page.

What it does:

- **Sign in.** `Connect my MLS` sends the agent to `relay/auth/start`, which registers a sign in with Flexmls and passes the agent on to the real Flexmls sign in page (standard OAuth with PKCE). The password is typed only on Flexmls. Flexmls sends the agent back to the relay, and the relay hands a one time code to the Studio page in the address fragment (browsers never send that part to a server). The Studio page then swaps the code for tokens at `relay/auth/token`, proving itself with a secret that never left the agent's browser, and saves the tokens in that browser only.
  - No cookies, and nothing depends on the sign in window remembering which window opened it, so it works the same in Chrome, Edge, Safari and Firefox, on phones, and when pop ups are blocked (the sign in then happens in the same tab).
  - Every agent signs in with their own Flexmls login. Nobody shares Elliot's.
- **Forward.** The Studio's read-only MLS calls go to `relay/tool/<name>` with the agent's token, and the relay makes the matching MCP call to `mcp.flexmls.com`. Results come back in the same shape the Claude runtime returns, so the Studio code does not care which runtime it is on.

It stores and logs nothing, has no secrets, and only answers the origins in `ALLOWED_ORIGINS`. When Flexmls refuses something, the relay passes Flexmls's own words back to the Studio so the agent sees the real reason (for example, AI access not turned on in Flexmls AI Settings) instead of a plain not connected. Only the eight read-only tools the Studio uses are forwarded.

## Deploy from the Cloudflare dashboard (no coding)

1. Create a free account at **dash.cloudflare.com** (or sign in).
2. **Workers & Pages**, **Create**, **Create Worker**. Name it `imath-mls-relay`, click **Deploy**.
3. Click **Edit code**, delete what is there, paste the contents of [`worker/relay/index.js`](../worker/relay/index.js), click **Deploy**.
4. In the Worker's **Settings**, **Variables and Secrets**, add a **Text** variable:

   | Name | Value |
   |---|---|
   | `ALLOWED_ORIGINS` | `https://edelacruz9.github.io` |

5. Copy the Worker's address, for example `https://imath-mls-relay.yourname.workers.dev`.
6. Put that address in `src/config.js` as `MLS_RELAY_URL` and push. The site rebuilds and **Connect my MLS** appears in Connections on both the Studio and the CMA page.

## Deploy from the command line (optional)

```bash
npx wrangler deploy --config worker/relay/wrangler.toml
```

## Moving the site to a custom domain later

Add the new origin to `ALLOWED_ORIGINS` (comma separated) in the Worker's settings. Nothing else changes.
