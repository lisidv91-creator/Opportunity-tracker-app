# Opportunity Tracker

A personal, installable web app (PWA) for tracking aviation jobs, funded PhDs, master's programmes and scholarships. Each opportunity has its own dates, a requirements checklist you tick off, a status, notes, and a live countdown to the next date. Everything is saved in your browser on the device you use — it works offline and installs to your home screen like a normal app.

## Use it

Open the published URL (see below). On your phone, use your browser's **Add to Home Screen** to install it.

- **+ Add** — create your own opportunity (dates, requirements, link).
- Tick requirements to fill the progress bar; set a status; write notes.
- **Edit / Delete** on each card.
- Search, filter by category, and sort by next date, priority or progress.
- **Back up (download)** saves a JSON file; **Restore backup** loads it on another device. (Data does not sync automatically — the backup file is how you move it between phone and PC.)

## Publish it for free (GitHub Pages)

1. In this repository: **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Branch: **main**, folder: **/ (root)**. Save.
4. Wait ~1 minute, then refresh — the page shows your live URL
   (`https://lisidv91-creator.github.io/Opportunity-tracker-app/`).

GitHub Pages on a free account only works for **public** repositories. If this repo is private, set it to public first (**Settings → General → Danger Zone → Change visibility**). The app holds no secrets — all data lives in each visitor's own browser.

## Files

- `index.html` — the app shell
- `styles.css` — styling (light + dark)
- `app.js` — all logic and the seeded opportunity list
- `manifest.webmanifest` — makes it installable
- `sw.js` — service worker for offline use
- `icons/` — app icons
- `make_icons.py` — the script that generated the icons (not needed to run the app)

Reminders/notifications are handled separately (by Claude's scheduled tasks), not by this app.
