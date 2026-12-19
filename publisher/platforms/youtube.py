"""YouTube Data API v3 upload (resumable), with optional scheduled publishing (publishAt) and thumbnail.

Secrets (env): YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN
"""
import json
import os
from datetime import timezone

import requests

TOKEN_URL = "https://oauth2.googleapis.com/token"
UPLOAD_URL = "https://www.googleapis.com/upload/youtube/v3/videos"
THUMB_URL = "https://www.googleapis.com/upload/youtube/v3/thumbnails/set"


class YouTubeError(Exception):
    def __init__(self, msg, status=None, permanent=False):
        super().__init__(msg)
        self.status, self.permanent = status, permanent


def configured():
    return all(os.environ.get(k) for k in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN"))


def access_token():
    r = requests.post(TOKEN_URL, data={
        "client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"],
        "refresh_token": os.environ["YT_REFRESH_TOKEN"], "grant_type": "refresh_token"}, timeout=30)
    if r.status_code != 200:
        raise YouTubeError(f"token refresh failed: {r.status_code} {r.text[:300]}", r.status_code, permanent=True)
    return r.json()["access_token"]


def upload(video_path, meta, slot, cfg, now):
    """Upload the video. If the slot is in the future and use_publish_at is on, upload as private with
    status.publishAt = slot so YouTube itself publishes on time. Returns dict for status.json."""
    tok = access_token()
    yc = cfg.get("youtube", {})
    future = (slot - now).total_seconds() > 15 * 60
    status = {
        "selfDeclaredMadeForKids": bool(meta.get("madeForKids", yc.get("made_for_kids", False))),
        "containsSyntheticMedia": bool(meta.get("containsSyntheticMedia", yc.get("contains_synthetic_media", True))),
    }
    if future and yc.get("use_publish_at", True):
        status["privacyStatus"] = "private"
        status["publishAt"] = slot.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    else:
        status["privacyStatus"] = meta.get("privacyStatus", yc.get("privacy_when_due", "public"))
    body = {
        "snippet": {
            "title": meta["title"][:100],
            "description": meta.get("description", "")[:5000],
            "tags": meta.get("tags", [])[:30],
            "categoryId": str(meta.get("categoryId", yc.get("category_id", "27"))),
        },
        "status": status,
    }
    size = os.path.getsize(video_path)
    notify = "true" if yc.get("notify_subscribers", True) else "false"
    r = requests.post(f"{UPLOAD_URL}?uploadType=resumable&part=snippet,status&notifySubscribers={notify}",
                      headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json; charset=UTF-8",
                               "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)},
                      data=json.dumps(body), timeout=60)
    if r.status_code != 200:
        raise YouTubeError(f"upload init failed: {r.status_code} {r.text[:500]}", r.status_code,
                           permanent=r.status_code in (400, 401, 403))
    loc = r.headers["Location"]
    with open(video_path, "rb") as f:
        r = requests.put(loc, data=f, headers={"Content-Type": "video/mp4", "Content-Length": str(size)}, timeout=3600)
    if r.status_code not in (200, 201):
        raise YouTubeError(f"upload failed: {r.status_code} {r.text[:500]}", r.status_code)
    v = r.json()
    vid = v["id"]
    out = {
        "state": "scheduled_on_platform" if "publishAt" in status else "published",
        "video_id": vid, "url": f"https://youtu.be/{vid}",
        "studio": f"https://studio.youtube.com/video/{vid}/edit",
        "privacy": v.get("status", {}).get("privacyStatus"), "publishAt": status.get("publishAt"),
        "uploadStatus": v.get("status", {}).get("uploadStatus"),
    }
    return out, tok


def set_thumbnail(tok, video_id, path):
    ctype = "image/png" if str(path).endswith(".png") else "image/jpeg"
    with open(path, "rb") as f:
        r = requests.post(f"{THUMB_URL}?videoId={video_id}&uploadType=media",
                          headers={"Authorization": f"Bearer {tok}", "Content-Type": ctype}, data=f, timeout=120)
    return r.status_code, r.text[:300]
