# Mirage Editor

Open https://miragesmp.org/admin/ to edit the site without touching code.

It edits `content.json` in this repo and commits it to `main` through the GitHub API. GitHub Pages then republishes the site (about a minute). No database or server is needed.

## One-time setup
1. GitHub > Settings > Developer settings > Fine-grained tokens > Generate new token.
2. Repository access: only `stickyfm-byte/mirage`. Permissions: Contents = Read and write.
3. Paste it into the editor's sign-in (tick "Remember" on your own device only).

## What you can edit
Homepage text, video rotation (paste YouTube links, drag to reorder, speed), creators, status board (green/yellow/red), changelog, disclaimer and EULA, footer links and emails, server address, Discord link, announcement banner.


## Mirage Access Studio (design, pages and publishing)

The admin is now a full website studio. It is organised into six groups.

| Group | Areas |
|---|---|
| **Overview** | Dashboard: live site preview, publishing status, recently edited pages, scheduled content, active theme, recent uploads, component statistics, shortcuts |
| **Design Studio** | Visual Editor, Homepage Builder, Page Builder, Components, Animations, Global Styling, Design Presets |
| **Content** | Videos, Creators, Events, Announcements, Changelog, Applications, Support, Legal |
| **Website** | Navigation, Footer, Banners, Message, Server Status, SEO |
| **Assets** | Media Library, Image Editor, Background Library |
| **Publishing** | Live Preview, Scheduled Publishing, Version History, Backups |

Shortcuts: **Ctrl/Cmd+K** quick actions, **Ctrl/Cmd+Z** undo, **Ctrl/Cmd+Shift+Z** redo, **Ctrl/Cmd+S** publish.

### Message
A popup in the middle of the screen when someone enters the site. Set the title, text, emoji, colour, opacity, fairy lights, snow, button, link, schedule, how often it appears and whether visitors can dismiss it. A message that can't be dismissed blocks every page except Legal. The popup doesn't appear inside the editor's previews; use the **Preview** button on the message.

### Visual Editor
Edits the live site in a preview you can switch between desktop, tablet and phone. Click a section to edit it; double-click text to edit it in place; drag the handle to reorder; use the floating toolbar to move, duplicate, hide or delete. Hover between sections to add one.

### How custom pages are published
Each page made in the Page Builder is written to `<url>/index.html` (a real file, with its own title, description, canonical and sharing tags) when you publish, and listed in `sitemap.xml` between `mirage-studio` markers. Unpublishing or deleting a page removes its generated file. The admin keeps the list of files it generated in `content.json` (`generated`), so it never touches files it didn't create. Page URLs can't use names the site already uses (`admin`, `assets`, `forms`, `info`, `events`, `status`, `support`, `legal`, `updates`, `p`, `preview`, and so on).

Publishing makes **one atomic commit** containing `content.json`, generated pages and the sitemap. If your token can't write multiple files, it falls back to the old single-file commit of `content.json` and tells you.

### Drafts and scheduling
Pages, sections, events, announcements and changelog entries can be Draft, Published, Archived, or scheduled with "Go live at" / "Hide after". Scheduled items are revealed by visitors' browsers when their time arrives. The data is still present in the public `content.json`, so don't put secrets in drafts or scheduled content. Live Preview lets you pretend it is a different date to check a schedule.

### Files
- `assets/mirage-studio.js` / `.css`: the public runtime (sections, components, animations, global design, navigation, footer, SEO). If `content.json` has none of the studio keys, it changes nothing.
- `assets/page-template.html`: the template used for generated pages.
- `preview/index.html`: preview shell for unpublished pages and components (`noindex`).
- `admin/index.html`, `admin/admin.css`, `admin/studio.css`, `admin/js/*.js`: the admin.

### Offline mode
"Work offline (no token)" loads `content.json` from the site. **Download update** produces `mirage-publish.zip` with the changed files (and a list of files to delete). Unzip it into the repo and commit.

## Notes
- If `content.json` can't load, the pages show the text already in the HTML, so the site never breaks.
- "Work offline" + "Download JSON" lets you edit with no token; commit the downloaded file yourself.
- Anyone can open /admin/ but cannot save without a token with write access. Revoke the token on GitHub to cut access.

## Legal, Status and Updates: two identical files each
`legal.html`, `status.html` and `updates.html` are exact copies of `legal/index.html`, `status/index.html` and `updates/index.html`, because hosts disagree about which one to serve at `/legal/`. After editing one by hand, copy it over the other. Never turn them into redirects: on some hosts that makes the page reload forever.

## Events by date
Give an event a start time and it moves from Future to Current to Previous by itself, on every page that is open. Without a finish time it counts as running for three hours. The homepage shows a countdown to the next one, or "Happening now", and hides the strip when nothing is planned. Events without a start time stay where "Shows under" puts them, except that a plain date such as "23 December 2026" moves to Previous once the day is over.

**Cancelling an event:** press "Cancel event" on its row. It stays on the site marked as cancelled until its date has passed, the countdown and calendar button go away, and the editor offers to change any banner that still advertises it. "Undo cancel" brings it back. Use Delete to remove it completely.

## Homepage
The scenes at the top of the homepage, About, Events, Updates and Status are drawn by `assets/scene.js` in the current theme's colours. "Next event" and "Open roles" are built-in sections, so you can move, rename or hide them like the others.

## System status
Turn on "This is the Minecraft server" for one service and the site checks it for real, on the Status page and the homepage. Set that service to Degraded or Down by hand to override the check, for example during maintenance. The other services show what you set.

## Link card (Discord, X and others)
The picture shown when someone links the site is drawn by `card/index.html` from the current theme, homepage title and server address. Publishing draws it again if any of those changed, saves it in `assets/cards/` and updates every page. A theme that starts by itself on a schedule changes the card the next time you publish. To use your own picture instead, set a default sharing image under SEO. Discord can keep showing an old card for a while for links it has already seen.

## Fonts
Manrope is served from `assets/fonts/`, so no request goes to Google. If you pick another font in Global Styling it is loaded from Google Fonts, so mention that in the Privacy Policy.

## Application editor (Applications tab)
Roles, questions and form text are stored in `content.json` under `forms`. For each role you can set: name, open/closed, an automatic close date, a closed message, the Discord message colour, the intro text, and a list of questions. Question types: short answer, long answer, number, email, link, dropdown, choose one, choose many, yes/no, plus "Section heading", which splits a long form into titled parts and is never sent to Discord. Each question can be required or optional, full or half width, and have help text, a placeholder and a maximum length. New roles can start from a template or copy an existing role. "Preview" shows the real form with your unpublished edits.

Each role also has a one-line description for its button, and its own minimum age if it needs a higher one (Actor is 15). If an applicant reuses a long answer from another role, the form shows a gentle warning but still lets them send it. The notice under the role buttons (about not reusing answers) is under "Page and messages"; clear both boxes to hide it. Answers are saved on the applicant's device separately for each role; the "About you" details never are.

## Deploying the worker (do this BEFORE pushing the site)
The Cloudflare worker in `cloudflare-worker/` now reads the form definition from the live `content.json` and checks every submission against it. If it can't load the definition it falls back to the old built-in rules, so applications keep working.

1. `cd cloudflare-worker && npx wrangler deploy`
2. Check an application still arrives in Discord.
3. Then commit and push the site files.

Doing it in this order matters: the new form uses the new question wording, which an old worker would reject.

Long applications are split across several Discord messages (up to about 12,000 characters in total).
