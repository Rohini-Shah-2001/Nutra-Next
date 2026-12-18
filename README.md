# Nutra Next — Smarter Nutrition for Modern Health

Science-backed nutrition guides, clinical research breakdowns, and honest supplement evaluations by **Nutra Next** (`nutranext.co.in`).

## Project Structure

- `index.html` — Homepage (Hero, Research Pillars, Topic Hub, Latest Research, Featured Product Reviews, Founder Story, Newsletter)
- `blog.html` — Research & Guides Archive with real-time search & topic filtering
- `blog-post.html` — Long-form editorial review & clinical breakdown layout
- `about.html` — Founder story & research philosophy
- `contact.html` — Contact form & editorial policy
- `affiliate-disclosure.html`, `medical-disclaimer.html`, `privacy-policy.html`, `terms.html` — Legal & compliance pages
- `css/style.css` — Complete responsive editorial stylesheet
- `js/main.js` — Navigation drawer, blog filtering/search, TOC scrollspy, reading progress bar, inline form feedback
- `assets/logos/` & `assets/images/` — Brand logos, circular transparent favicons, and bespoke studio supplement imagery
- `scripts/` — Real-time Windows background auto-sync watcher (`git-auto-sync.ps1`)

## Automatic GitHub Sync

A silent Windows background watcher (`scripts/git-auto-sync.ps1`, registered to start at login via Windows Task Scheduler task `NutraNext-GitHub-AutoSync`) monitors this folder (`e:\AG NUTRA NEXT`). Whenever you edit or save website files, it automatically commits and pushes updates to this GitHub repository after a short 5-second debounce.

### Managing Auto-Sync Manually
- **Repository:** `https://github.com/Rohini-Shah-2001/Nutra-Next` (Private)
- **Start / Resume Watcher:** Double-click `scripts/start-auto-sync.vbs` (or run Windows Scheduled Task `NutraNext-GitHub-AutoSync`)
- **Stop Watcher:** Run `powershell -ExecutionPolicy Bypass -File scripts/stop-auto-sync.ps1`
- **View Sync History:** Check `scripts/.auto-sync.log` (gitignored locally)
