# Mirage Productions

Single-page Mirage Productions website.

## Included

- Supplied Mirage logo
- Smooth eased blue gradient background with slow-drifting colour glow and fine grain (no banding)
- Live player count for mc.miragesmp.org
- Videos: a big screen that plays on the page (YouTube loads only after pressing play) and a looping filmstrip with drag/swipe momentum. Videos, text, creators, status and changelog are edited in the Mirage Editor at `/admin/` (see EDITOR.md); they live in `content.json`
- Four creator cards with independent 3D Minecraft skin viewers
- Automatic skin rotation
- NameMC and YouTube links for each creator
- Applications for each role (Actor, Trusted, Builder, Script Writer, Wiki Writer / Editor and Moderator)
- Content Disclaimer
- EULA link
- Discord link
- Custom 404 page (`404.html`, wired in `.htaccess`) with Shimmy, the Mirage heat-haze mascot: eyes follow the cursor, click to poke, rippling reflection

## Skin loading

For creators whose Minecraft UUID is on file, the viewer requests the skin by UUID first (mc-heads.net, then minotar.net, then crafatar.com), since UUID lookups skip each host's username->UUID cache and stay correct even right after a name change. It then falls back to the same three hosts by username for creators without a stored UUID, and shows a "Skin unavailable" placeholder only if every source fails.

## Run locally

Use a local web server for the most reliable external API behavior:

python -m http.server 8000

Then visit http://localhost:8000

## Privacy, sharing and forms
- `assets/consent.js` shows the welcome / cookie banner on every page. Google Analytics (G-8CP2K9MB7N) is only loaded after a visitor chooses "Accept all"; "Essential only" keeps it off, and the footer's "Cookie settings" link reopens the choice (and clears the analytics cookies when switching off).
- After sending, the form shows its own confirmation. A hidden `_honeypot` field catches basic spam bots.
- Link previews: every page has Open Graph / Twitter tags pointing at `assets/og-image.jpg` (1200x630), plus `sitemap.xml` and `robots.txt`. They assume the site lives at https://miragesmp.org, so change that base URL if it ever moves.
- `404.html` and the thank-you page share `assets/shimmy-page.css` and `assets/shimmy.js`.


## Discord application notifications

The form posts to the Cloudflare Worker in `cloudflare-worker/`, which checks each application against `content.json` and sends it to Discord. The webhook URL lives only in the Worker secret `MIRAGE_DISCORD_WEBHOOK`, never in this repository.

1. **Regenerate the webhook in Discord if you haven't yet.** An earlier URL was shared in a chat, so treat it as compromised. Then run `npx wrangler secret put MIRAGE_DISCORD_WEBHOOK`.
2. Deploy with `cd cloudflare-worker && npx wrangler deploy`. This also sets up the spam limit (5 applications per connection in 24 hours, `DAILY_LIMIT` in `worker.js`). Pasting the code into the dashboard works too, but leaves the limit off.
3. Keep the Discord channel private to authorised reviewers, because applications contain personal information.

## Mirage Access Studio
`/admin/` is a visual website studio (drag-and-drop editor, page builder, component library, animations, global styling, media and image editor, scheduling, SEO and backups). See `EDITOR.md`. Public pages load `assets/mirage-studio.js` after `app.js`.
