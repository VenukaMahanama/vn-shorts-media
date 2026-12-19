"""Post every video whose slot has come (runs every 10 minutes from GitHub Actions).

- YouTube: uploaded as soon as it is scheduled, as private with publishAt = its slot, so YouTube
  publishes it on the minute (set "use_publish_at": false in slots.json to upload at the slot instead).
- TikTok: posted when its slot time arrives (GitHub's timer can run a few minutes late).
When every platform of a video is done, its folder moves from inbox/ to posted/ with status.json.
"""
import os
import shutil
import sys
import traceback
from datetime import timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import POSTED, config, fmt, inbox_items, now, parse_time  # noqa: E402
from platforms import tiktok, youtube  # noqa: E402

MAX_TRIES = 5


def note(it, p, **kw):
    st = it.status.setdefault(p, {})
    st.update(kw)
    st["updated"] = fmt(now())


def fail(it, p, e, permanent):
    st = it.status.setdefault(p, {})
    tries = st.get("tries", 0) + 1
    state = "failed_permanently" if permanent or tries >= MAX_TRIES else "retrying"
    note(it, p, state=state, tries=tries, error=str(e)[:500])
    print(f"[{p}] {it.name}: {state} ({tries}) {e}")


def run():
    cfg = config()
    t_now = now()
    summary = []
    for it in inbox_items():
        vid = it.video()
        for p in it.platforms:
            if p not in it.schedule or it.done(p) or it.status.get(p, {}).get("state") == "failed_permanently":
                continue
            slot = parse_time(it.schedule[p])
            try:
                if p == "youtube":
                    early = cfg.get("youtube", {}).get("use_publish_at", True)
                    if not early and t_now < slot - timedelta(minutes=2):
                        continue
                    if not youtube.configured():
                        note(it, p, state="waiting_for_secrets")
                        continue
                    meta = it.post.get("youtube", {})
                    res, tok = youtube.upload(vid, meta, slot, cfg, t_now)
                    note(it, p, **res, error=None)
                    th = it.thumbnail()
                    if th:
                        code, msg = youtube.set_thumbnail(tok, res["video_id"], th)
                        note(it, p, thumbnail="set" if code == 200 else f"failed {code}: {msg}")
                    summary.append(f"YouTube: {it.name} -> {res['url']} ({res['state']}, goes live {fmt(slot)})")
                elif p == "tiktok":
                    if t_now < slot - timedelta(minutes=2):
                        continue
                    if not tiktok.configured():
                        note(it, p, state="waiting_for_secrets")
                        continue
                    meta = it.post.get("tiktok", {})
                    if not meta.get("caption") and not meta.get("title"):
                        meta = {**meta, "caption": it.post.get("youtube", {}).get("title", it.name)}
                    res, new_refresh = tiktok.upload(vid, meta, cfg)
                    note(it, p, **res, error=None)
                    if new_refresh:
                        Path(os.environ.get("RUNNER_TEMP", "/tmp"), "tiktok_new_refresh_token").write_text(new_refresh)
                    summary.append(f"TikTok: {it.name} -> {res['state']} ({res.get('privacy', 'inbox')})")
            except (youtube.YouTubeError, tiktok.TikTokError) as e:
                fail(it, p, e, getattr(e, "permanent", False))
            except Exception as e:  # network blips etc.
                traceback.print_exc()
                fail(it, p, e, False)
        it.save()
        if it.all_done():
            POSTED.mkdir(exist_ok=True)
            dest = POSTED / it.name
            dest.mkdir(exist_ok=True)
            for f in it.dir.iterdir():
                if f.suffix.lower() in (".mp4", ".mov"):
                    f.unlink()  # keep the repo small: the video is on the platforms now
                else:
                    shutil.move(str(f), dest / f.name)
            it.dir.rmdir()
            print(f"[done] {it.name} -> posted/")
    for s in summary:
        print(s)
    if os.environ.get("GITHUB_STEP_SUMMARY") and summary:
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as f:
            f.write("\n".join(f"- {s}" for s in summary) + "\n")


if __name__ == "__main__":
    run()
