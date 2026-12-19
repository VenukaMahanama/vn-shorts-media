"""TikTok Content Posting API (v2): direct post or send to the creator's inbox (drafts), from a local file.

Secrets (env): TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, TIKTOK_REFRESH_TOKEN
Scopes needed on the TikTok app: video.publish (direct post) or video.upload (inbox/drafts).
Until TikTok audits your app, direct posts can only be SELF_ONLY (private); the bot falls back to that.
"""
import math
import os
import time

import requests

API = "https://open.tiktokapis.com/v2"
MB = 1024 * 1024


class TikTokError(Exception):
    def __init__(self, msg, permanent=False):
        super().__init__(msg)
        self.permanent = permanent


def configured():
    return all(os.environ.get(k) for k in ("TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", "TIKTOK_REFRESH_TOKEN"))


def access_token():
    r = requests.post(f"{API}/oauth/token/", headers={"Content-Type": "application/x-www-form-urlencoded"}, data={
        "client_key": os.environ["TIKTOK_CLIENT_KEY"], "client_secret": os.environ["TIKTOK_CLIENT_SECRET"],
        "grant_type": "refresh_token", "refresh_token": os.environ["TIKTOK_REFRESH_TOKEN"]}, timeout=30)
    d = r.json() if r.content else {}
    if r.status_code != 200 or "access_token" not in d:
        raise TikTokError(f"token refresh failed: {r.status_code} {str(d)[:300]}", permanent=True)
    rotated = d.get("refresh_token") and d["refresh_token"] != os.environ["TIKTOK_REFRESH_TOKEN"]
    return d["access_token"], (d["refresh_token"] if rotated else None)


def _post(tok, path, body):
    r = requests.post(f"{API}{path}", json=body, timeout=60,
                      headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json; charset=UTF-8"})
    d = r.json() if r.content else {}
    err = (d.get("error") or {})
    if r.status_code != 200 or err.get("code") not in (None, "ok"):
        raise TikTokError(f"{path} failed: {r.status_code} {err.get('code')} {err.get('message')}",
                          permanent=err.get("code") in ("scope_not_authorized", "access_token_invalid", "unaudited_client_can_only_post_to_private_accounts", "spam_risk_too_many_posts"))
    return d.get("data", {})


def _chunks(size):
    if size <= 64 * MB:
        return size, 1
    chunk = 10 * MB
    return chunk, size // chunk  # the last chunk carries the remainder (TikTok allows up to 128 MB for it)


def upload(video_path, meta, cfg):
    tc = cfg.get("tiktok", {})
    tok, new_refresh = access_token()
    size = os.path.getsize(video_path)
    chunk, n = _chunks(size)
    source = {"source": "FILE_UPLOAD", "video_size": size, "chunk_size": chunk, "total_chunk_count": n}
    mode = meta.get("mode", tc.get("mode", "direct"))
    if mode == "inbox":
        data = _post(tok, "/post/publish/inbox/video/init/", {"source_info": source})
    else:
        info = _post(tok, "/post/publish/creator_info/query/", {})
        options = info.get("privacy_level_options", [])
        want = meta.get("privacy", tc.get("privacy", "PUBLIC_TO_EVERYONE"))
        privacy = want if want in options else ("SELF_ONLY" if "SELF_ONLY" in options else (options[0] if options else "SELF_ONLY"))
        caption = meta.get("caption") or meta.get("title", "")
        post_info = {
            "title": caption[:2200], "privacy_level": privacy,
            "disable_comment": bool(tc.get("disable_comment", False)),
            "disable_duet": bool(tc.get("disable_duet", False)),
            "disable_stitch": bool(tc.get("disable_stitch", False)),
            "is_aigc": bool(meta.get("is_aigc", tc.get("is_aigc", True))),
        }
        data = _post(tok, "/post/publish/video/init/", {"post_info": post_info, "source_info": source})
    pid, url = data["publish_id"], data["upload_url"]
    with open(video_path, "rb") as f:
        for i in range(n):
            start = i * chunk
            end = size - 1 if i == n - 1 else start + chunk - 1
            f.seek(start)
            part = f.read(end - start + 1)
            r = requests.put(url, data=part, timeout=600, headers={
                "Content-Type": "video/mp4", "Content-Length": str(len(part)),
                "Content-Range": f"bytes {start}-{end}/{size}"})
            if r.status_code not in (200, 201, 206):
                raise TikTokError(f"chunk {i + 1}/{n} upload failed: {r.status_code} {r.text[:200]}")
    # wait for TikTok to process
    state, last = "PROCESSING", {}
    for _ in range(40):
        time.sleep(15)
        last = _post(tok, "/post/publish/status/fetch/", {"publish_id": pid})
        state = last.get("status", state)
        if state in ("PUBLISH_COMPLETE", "SEND_TO_USER_INBOX", "FAILED"):
            break
    if state == "FAILED":
        raise TikTokError(f"TikTok processing failed: {last.get('fail_reason')}")
    out = {"state": "sent_to_inbox" if mode == "inbox" else "published", "publish_id": pid, "tiktok_status": state}
    if mode != "inbox":
        out["privacy"] = privacy
        ids = last.get("publicaly_available_post_id") or last.get("publicly_available_post_id") or []
        if ids:
            out["post_id"] = ids[0]
    return out, new_refresh
