# Opportunity Tracker

A personal, installable web app (PWA) for tracking aviation jobs, funded PhDs, master's programmes and scholarships. Each opportunity has its own dates, a requirements checklist you tick off, a status, notes, and a live countdown to the next date. It works offline, installs to your home screen like a normal app, and can sync across your phone and PC.

## Use it

Open the published URL (see below). On your phone, use your browser's **Add to Home Screen** to install it. The bottom menu has three screens: **Home** (greeting, stat tiles, upcoming dates, personal to-do list), **Opportunities** (the full list, filterable by category), and **Calendar** (a month view with your deadlines and key dates marked).

- **+ Add** — create your own opportunity (dates, requirements, link).
- Tick requirements to fill the progress bar; set a status; write notes.
- **Edit / Delete** on each card (Delete asks to confirm).
- **+ From link** (under the sort bar) — three ways to start a card: paste the page's text/HTML, upload a saved page, or paste just the link. The page methods also pull out the deadline (best-effort, labelled "verify") and work offline; a link alone only fills the link and guesses a name.
- Search, filter by category, and sort by next date, priority or progress.
- **Sync** (top right) — sign in with your email to keep every device in step.
- **PIN lock** (bottom) — optional; encrypts your saved data on the device and asks for the PIN on open.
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

## 3. (Optional) Auto-read page titles for "Add from link"

A page in the browser can't read another website's content (browsers block cross-site reads), so by default **+ From link** fills the link and guesses a name from the URL — you complete the rest. To have it read the real page title/description, deploy the included function to your Supabase project:

1. Install the Supabase CLI and sign in (see supabase.com/docs/guides/cli).
2. From this folder: `supabase link --project-ref <your-ref>` then `supabase functions deploy fetch-meta`.
3. Keep JWT verification on (the default) so only you (signed in) can use it.

The function is in `supabase/functions/fetch-meta/`. It reads the page's `<title>` and meta description only; dates and requirements are too site-specific to read reliably, so you still add those yourself.

## Install on your phone

- iPhone: open the URL in Safari → Share → **Add to Home Screen**.
- Android: open in Chrome → menu → **Install app**.
- PC: open in Chrome/Edge → the install icon in the address bar.

## Security

- **Your data is private per account.** Sync uses Supabase Row Level Security: the policies above mean each signed-in user can read and write only their own row (`auth.uid() = user_id`). No one can read your data with just the public URL or anon key.
- **Email sign-in, no passwords stored.** Access is a one-time magic link to your email; there is no password for an attacker to guess or leak.
- **No third-party scripts at runtime.** The Supabase library is self-hosted in `vendor/`, not loaded from a CDN, so a compromised CDN can't inject code.
- **Content Security Policy.** The page only runs its own scripts and only connects to your Supabase project — this blocks injected/cross-site scripts.
- **Links are sanitised.** Only `http(s)` links are clickable; `javascript:` and similar are stripped. All text you enter is escaped before display.
- **Served over HTTPS** by GitHub Pages and Supabase.

Limits worth knowing: data on each device is stored unencrypted in the browser, so anyone with your unlocked phone/PC could open the app. If you want a PIN lock on the app itself, that can be added. Keep your repo's Supabase keys as-is (safe to commit); never paste your Supabase *service_role* key anywhere in this project.

## Files

- `index.html` — the app shell
- `styles.css` — styling (light + dark)
- `app.js` — all logic and the seeded opportunity list (24 opportunities)
- `config.js` — your Supabase URL + anon key (empty by default)
- `sync.js` — cross-device sync
- `vendor/supabase.js` — the Supabase client library (self-hosted, not from a CDN)
- `supabase/functions/fetch-meta/` — optional page-title reader for "Add from link"
- `manifest.webmanifest` — makes it installable
- `sw.js` — service worker for offline use
- `icons/` — app icons
- `make_icons.py` — the script that generated the icons (not needed to run the app)

Deadline reminders are handled separately (by Claude's scheduled tasks), not by this app.
