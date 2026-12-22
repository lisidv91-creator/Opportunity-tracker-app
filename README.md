# Opportunity Tracker

A personal, installable web app (PWA) for tracking aviation jobs, funded PhDs, master's programmes and scholarships. Each opportunity has its own dates, a requirements checklist you tick off, a status, notes, and a live countdown to the next date. It works offline, installs to your home screen like a normal app, and can sync across your phone and PC.

## Use it

Open the published URL (see below). On your phone, use your browser's **Add to Home Screen** to install it.

- **+ Add** — create your own opportunity (dates, requirements, link).
- Tick requirements to fill the progress bar; set a status; write notes.
- **Edit / Delete** on each card (Delete asks to confirm).
- Search, filter by category, and sort by next date, priority or progress.
- **Sync** (top right) — sign in with your email to keep every device in step.
- **Back up / Restore** (bottom) — a manual JSON copy, handy before big changes.

## 1. Publish it for free (GitHub Pages)

1. Make this repo **public** — free Pages needs it. (Settings → General → Danger Zone → Change visibility.) The app holds no secrets: all data lives in each visitor's own browser or their own Supabase account.
2. Settings → **Pages** → Source: **Deploy from a branch** → Branch **main**, folder **/ (root)** → Save.
3. After ~1 minute the live URL appears:
   `https://lisidv91-creator.github.io/Opportunity-tracker-app/`

## 2. Turn on cross-device sync (free Supabase)

Without this, the app still works — data just stays on each device. To sync phone ↔ PC:

1. Create a free project at supabase.com (New project; pick any name and region).
2. In the project: **SQL Editor** → run this:

   ```sql
   create table if not exists public.tracker_states (
     user_id uuid primary key references auth.users on delete cascade,
     data jsonb not null,
     updated_at bigint not null default 0
   );
   alter table public.tracker_states enable row level security;
   create policy "own select" on public.tracker_states for select using (auth.uid() = user_id);
   create policy "own insert" on public.tracker_states for insert with check (auth.uid() = user_id);
   create policy "own update" on public.tracker_states for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
   ```

3. **Settings → API**: copy the **Project URL** and the **anon / public** key into `config.js` (or paste them in the app's Sync dialog on each device). Both are safe to commit — the anon key is a public client key, and the Row Level Security policies above keep each account's data private.
4. **Settings → Authentication → URL Configuration**: add your Pages URL (step 1) to **Redirect URLs** so the sign-in link returns to the app.
5. Open the app → **Sync** → enter your email → tap the link it sends. Do this once on your phone and once on your PC, both with the same email. Done — they stay in step.

## Install on your phone

- iPhone: open the URL in Safari → Share → **Add to Home Screen**.
- Android: open in Chrome → menu → **Install app**.
- PC: open in Chrome/Edge → the install icon in the address bar.

## Files

- `index.html` — the app shell
- `styles.css` — styling (light + dark)
- `app.js` — all logic and the seeded opportunity list (19 opportunities)
- `config.js` — your Supabase URL + anon key (empty by default)
- `sync.js` — cross-device sync
- `manifest.webmanifest` — makes it installable
- `sw.js` — service worker for offline use
- `icons/` — app icons
- `make_icons.py` — the script that generated the icons (not needed to run the app)

Deadline reminders are handled separately (by Claude's scheduled tasks), not by this app.
