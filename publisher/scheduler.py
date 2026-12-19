"""Give every new video in publisher/inbox/ the next free time slot on each of its platforms.

Run: python publisher/scheduler.py
Writes <item>/schedule.json ({"youtube": "...+05:30", "tiktok": "..."}) and publisher/SCHEDULE.md.
A post.json may set "when" (or "when": {"youtube": ..., "tiktok": ...}) to pick its own time instead.
"""
import sys
from datetime import timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (PLATFORMS, ROOT, config, fmt, inbox_items, now, parse_time, posted_items, slot_times)


def taken_slots():
    taken = {p: set() for p in PLATFORMS}
    for it in inbox_items() + posted_items():
        for p, t in it.schedule.items():
            if p in taken:
                taken[p].add(parse_time(t))
    return taken


def assign():
    cfg = config()
    lead = timedelta(minutes=cfg.get("lead_minutes", 30))
    start = now() + lead
    taken = taken_slots()
    changed = []
    for it in inbox_items():
        if not it.video():
            print(f"[skip] {it.name}: no video.mp4 yet")
            continue
        for p in it.platforms:
            if p in it.schedule:
                continue
            when = it.post.get("when")
            if isinstance(when, dict):
                when = when.get(p)
            if when:
                t = parse_time(when)
            else:
                t = next(s for s in slot_times(p, start) if s not in taken[p])
            taken[p].add(t)
            it.schedule[p] = fmt(t)
            changed.append((it.name, p, it.schedule[p]))
        it.save()
    for n, p, t in changed:
        print(f"[slot] {n} -> {p} at {t}")
    write_overview()
    return changed


def write_overview():
    rows = []
    for it in inbox_items():
        for p in it.platforms:
            st = it.status.get(p, {})
            rows.append((it.schedule.get(p, "-"), p, it.name, st.get("state", "waiting"), st.get("url", "")))
    rows.sort()
    cfg = config()
    lines = ["# Posting schedule", "",
             f"Time zone: {cfg.get('timezone')}. Daily slots: " +
             "; ".join(f"{p}: {', '.join(cfg['slots'].get(p, []))}" for p in PLATFORMS), "",
             f"Updated {fmt(now())}. Edit slots in `publisher/slots.json`; drop new videos in `publisher/inbox/`.", "",
             "| When | Platform | Video | State | Link |", "|---|---|---|---|---|"]
    lines += [f"| {w} | {p} | {n} | {s} | {u} |" for w, p, n, s, u in rows] or ["| - | - | (queue empty) | - | - |"]
    (ROOT / "SCHEDULE.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


if __name__ == "__main__":
    assign()
