# Admin guide (Elliot)

## First-time setup

1. The repo is `edelacruz9/iMathGroup` (public). The site is at `https://edelacruz9.github.io/iMathGroup/`.
2. Push to `main`.
3. In the repo, **Settings**, **Pages**, set **Source** to **GitHub Actions**. The `Deploy to GitHub Pages` workflow builds and publishes on every push to `main`.
4. Optional: add a custom domain such as `studio.imathgroup.com` under **Settings**, **Pages**, then tell agents to use it as their proxy's `ALLOWED_ORIGIN`.
5. If the repo moves (for example to an iMath Group organization), update `src/config.js`, `ALLOWED_ORIGIN` in `worker/wrangler.toml`, and the addresses in README.md and docs/PROXY.md.

## Updating the Studio inside Claude

The same code runs inside Claude, where agents use their Claude plan and the RealMLS connector instead of their own keys.

1. With `public/roster.json` in place, run `npm run build:claude`. It writes `dist-claude/studio.html` (gitignored; it contains the roster).
2. Ask Claude to publish `dist-claude/studio.html` to the Studio artifact (`https://claude.ai/artifact/UvVmYPtpsbkPNppfLnxzED`), keeping its capabilities. The exact list is in ARCHITECTURE.md under "Running inside Claude".
3. Keep the artifact invite-only. Invite each agent's Claude email from its **Share** menu, at Viewer level, and leave the public link off.

## The standalone CMA and Investor Report

Since Nov 24 2026 the CMA is back as a Studio tab (the web studio reaches the MLS through the relay now). The standalone page remains, built from the same code, for anyone who only needs the CMA:

1. Run `npm run build:cma`. It writes `dist-claude/cma.html` (embeds `public/roster.json` like the Studio build).
2. Publish it to the CMA artifact (`https://claude.ai/artifact/CtN9R77xwnGYFznxz9p95x`) with the same capabilities as the Studio (RealMLS, Parallel Search, sample, downloads).
3. Share it only with agents who have Claude and the RealMLS connector, at Viewer level. It keeps the Claude chat backup for anyone whose page cannot reach the MLS.

It is also on the GitHub Pages site as `cma.html` (https://edelacruz9.github.io/iMathGroup/cma.html), next to the Studio at the site root. That copy uses each agent's own keys and MLS proxy, like the hosted Studio, and its Claude chat backup works without them. `npm run build` regenerates `cma.html` before building, so edit `index.html` or `cma/`, never `cma.html` itself.

`cma/section.html` holds the CMA markup and `cma/ORDER.txt` the scripts it loads. The Studio keeps the MLS connection wizard under Tips and Limits for Pull from MLS and Listing Video.

## The team roster (kept private)

Names, phone numbers, emails, NMLS numbers and loan officer headshots are **not** in the repo or on the public site. They live in one private file, `public/roster.json`, which git ignores.

- **Local development:** keep the file at `public/roster.json`; the dev server serves it automatically.
- **Agents:** send them the file privately (email or a shared drive). They open the Studio, click **Connections**, then **Import roster file**. It is saved only in their browser.
- **Updating:** edit the file (same format as `roster.example.json`; loan officers' `headshot` is a `data:image/...` URL), raise `updated` to today's date, and send the new file. Agents import it again.
- Never commit it or put it in `public/` of a deployed build. The deploy workflow builds from git, so the ignored file is never published.

Before every push, this should print nothing:

```bash
git grep -n -E "@gmail\.com|cfmtg\.com/|904[.-][0-9]{3}[.-][0-9]{4}" -- . ":!*.md" | grep -v "904.555.0123"
```

If you regenerate `public/legacy/` from the artifact, run `tools/rebuild/strip_roster.py` again (see `tools/rebuild/README.md`).

## Approving team tools (Tool Library)

The owner approval flow still works the same way: agents email a submission, you test it in the Tool Library owner panel, and approved tools are added to `window.__IMATH_LIB` in `03-library.js`. Commit the change to publish it.

## Social posts: realtors and loan officers

- Every template belongs to a side (`roles` in `13-post-plus.js`). The switch at the top of Social Posts sets itself from **Who are you?** and is remembered.
- Realtor posts carry iMath Group with United Real Estate Gallery. Loan officer posts carry only iMath Group powered by Cornerstone First Mortgage, both NMLS numbers, FL MLD1510 and Equal Housing Lender. The kit draws the footer; templates cannot change it.
- To add a post, copy a `post({ ... })` block in `13-post-plus.js`: its fields, English and Spanish words, layout, reminders and captions are all in one place. Animation, carousel and every size come with it.
- Loan officer posts never carry rates, payments, loan terms or down payment figures (Regulation Z, 12 CFR 1026.24). The page names the words it found and holds the download until they are gone. The list is `RULES` in `13-post-plus.js`.
- Update each year: the loan limit in `lo_limits` (FHFA announces it in late November). Update monthly: the numbers in `lo_board`, or type them on the page.

## Florida title fees

`21-title-fees.js` holds the rates and the county customs. Sources: Florida Administrative Code 69O-186.003 and 69O-186.005 (premiums, Form 9), F.S. 28.24 (recording), chapters 201 and 199 (stamps, intangible tax). Who pays the owner's policy is custom, not law. When a rate changes, change it there; the title calculator, title quote, seller net sheet and cash to close all follow.

## Regenerating from a newer artifact

If you change the Studio in Claude first, rebuild `public/legacy/` from the published page with the scripts in `tools/rebuild/` (see its README). Review the diff before committing.

## The team MLS relay (web Studio and web CMA)

The Flexmls MCP server only answers approved apps like Claude, never a web page, so the GitHub Pages Studio reaches it through one relay you own: `worker/relay/` on your free Cloudflare account (see RELAY.md to deploy or move it). Agents click **Connect my MLS** in Connections and sign in with their own Flexmls login; their tokens live only in their own browser, and the relay stores and logs nothing. The relay's address is `MLS_RELAY_URL` in `src/config.js`; empty falls back to the old personal proxy flow (PROXY.md).
