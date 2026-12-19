# VN Auto Publisher (YouTube + TikTok)

Set your daily time slots once. Drop videos into `publisher/inbox/`. The bot gives each video the
next free slot on each platform and posts it then, by itself, every day.

```
publisher/
  slots.json      <- your daily times (edit this)
  inbox/<video>/  <- video.mp4 + post.json (+ thumbnail.jpg)   (see inbox/README.md)
  SCHEDULE.md     <- the queue: what goes out when, and its state
  posted/<video>/ <- finished: status.json with the links
```

## How it works
- **GitHub Actions** (`.github/workflows/autopublish.yml`) runs on every push to `publisher/inbox/`
  and every 10 minutes. Nothing runs on your computer.
- **Slots** (`slots.json`): e.g. YouTube 06:30, 18:30, 21:30 and TikTok 07:00, 19:00, 22:00
  (Sri Lanka time). Videos are taken in folder-name order; each gets the next free slot at least
  `lead_minutes` (30) from now. If you add 5 videos, they fill the next 5 slots across the days.
  A `post.json` may set `"when": "2026-12-25T12:00"` to choose its own time.
- **YouTube**: uploaded straight away as *private* with `publishAt` = its slot, so YouTube makes it
  public on the minute (set `"use_publish_at": false` to upload at the slot time instead). The
  thumbnail is set too.
- **TikTok**: posted when its slot arrives (GitHub's timer can be a few minutes late). Direct post,
  AI-generated label on. `"mode": "inbox"` sends it to your TikTok drafts instead.
- Errors are retried up to 5 times; the reason is written in `status.json` and `SCHEDULE.md`.
  When a video is done on all its platforms, its folder moves to `posted/` (the MP4 is deleted to
  keep the repo small).

## One-time setup (secrets)
Add these in GitHub: **repo Settings → Secrets and variables → Actions → New repository secret**.
Never put them in a file.

### YouTube
1. Google Cloud Console → create a project → enable **YouTube Data API v3**.
2. OAuth consent screen (External, add yourself as a test user) → Credentials → **Create OAuth
   client ID → Desktop app**. Copy the client ID and secret.
3. On your computer: `python publisher/tools/get_youtube_token.py <CLIENT_ID> <CLIENT_SECRET>`,
   sign in with the channel's Google account, allow.
4. Secrets: `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`.
5. Publish the consent screen ("In production"), otherwise the refresh token expires after 7 days.

Note: until Google audits your API project, every API upload is locked **private**, including
scheduled ones (the same limit VN Poster has). After the audit, scheduled videos go public on time.

### TikTok
1. developers.tiktok.com → create an app → add **Login Kit** and **Content Posting API** (turn on
   Direct Post), scopes `user.info.basic`, `video.publish`, `video.upload`, and a redirect URI
   (any https page you own, e.g. `https://venukamahanama.github.io/`).
2. On your computer: `python publisher/tools/get_tiktok_token.py <CLIENT_KEY> <CLIENT_SECRET> <REDIRECT_URI>`
3. Secrets: `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, `TIKTOK_REFRESH_TOKEN`.
4. Optional: a `GH_PAT` secret (fine-grained token with "Secrets: read and write" on this repo)
   lets the bot save a new TikTok refresh token if TikTok rotates it. The token lasts about a year;
   run step 2 again before then.

Note: until TikTok audits your app, direct posts can only be **private (SELF_ONLY)**; the bot falls
back to that automatically and you can make them public in the app. Apply for the audit in the
developer portal to post publicly.

## Everyday use
1. Add `publisher/inbox/<date>_<name>/` with `video.mp4`, `post.json` (+ `thumbnail.jpg`), push.
2. Look at `publisher/SCHEDULE.md` for the slot it got.
3. Change times any time in `slots.json` (new times apply to videos that don't have a slot yet).
4. Run it by hand: Actions → "VN Auto Publisher" → Run workflow.
