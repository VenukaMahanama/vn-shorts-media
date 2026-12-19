"""Shared helpers for the VN auto-publisher (slots, queue items, state files)."""
import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
INBOX = ROOT / "inbox"
POSTED = ROOT / "posted"
PLATFORMS = ("youtube", "tiktok")


def load_json(p, default=None):
    p = Path(p)
    if not p.exists():
        return default
    return json.loads(p.read_text(encoding="utf-8"))


def save_json(p, data):
    Path(p).write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


def config():
    return load_json(ROOT / "slots.json")


def tz():
    return ZoneInfo(config().get("timezone", "Asia/Colombo"))


def now():
    # FAKE_NOW (ISO 8601) lets the tests pretend it is another time
    if os.environ.get("FAKE_NOW"):
        return datetime.fromisoformat(os.environ["FAKE_NOW"]).astimezone(tz())
    return datetime.now(timezone.utc).astimezone(tz())


def parse_time(s):
    d = datetime.fromisoformat(s)
    if d.tzinfo is None:
        d = d.replace(tzinfo=tz())
    return d.astimezone(tz())


def fmt(d):
    return d.astimezone(tz()).isoformat(timespec="minutes")


class Item:
    """One video waiting in publisher/inbox/<name>/ (or done in publisher/posted/<name>/)."""

    def __init__(self, folder: Path):
        self.dir = folder
        self.name = folder.name
        self.post = load_json(folder / "post.json", {}) or {}
        self.schedule = load_json(folder / "schedule.json", {}) or {}
        self.status = load_json(folder / "status.json", {}) or {}

    @property
    def platforms(self):
        return [p for p in self.post.get("platforms", list(PLATFORMS)) if p in PLATFORMS]

    def video(self):
        for n in ("video.mp4", "video.mov"):
            if (self.dir / n).exists():
                return self.dir / n
        return None

    def thumbnail(self):
        for n in ("thumbnail.jpg", "thumbnail.png"):
            if (self.dir / n).exists():
                return self.dir / n
        return None

    def done(self, platform):
        return self.status.get(platform, {}).get("state") in ("published", "scheduled_on_platform", "sent_to_inbox")

    def all_done(self):
        return all(self.done(p) or self.status.get(p, {}).get("state") == "failed_permanently" for p in self.platforms)

    def save(self):
        save_json(self.dir / "schedule.json", self.schedule)
        save_json(self.dir / "status.json", self.status)


def inbox_items():
    if not INBOX.exists():
        return []
    return [Item(d) for d in sorted(INBOX.iterdir()) if d.is_dir() and (d / "post.json").exists()]


def posted_items():
    if not POSTED.exists():
        return []
    return [Item(d) for d in sorted(POSTED.iterdir()) if d.is_dir()]


def slot_times(platform, start, days=60):
    """All slot datetimes for a platform from `start` onwards (sorted)."""
    cfg = config()
    times = sorted(cfg["slots"].get(platform, []))
    z = tz()
    day = start.astimezone(z).date()
    out = []
    for i in range(days):
        d = day + timedelta(days=i)
        for t in times:
            hh, mm = map(int, t.split(":"))
            dt = datetime(d.year, d.month, d.day, hh, mm, tzinfo=z)
            if dt >= start:
                out.append(dt)
    return out
