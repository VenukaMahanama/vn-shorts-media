# Inbox: drop videos here

One folder per video, for example `publisher/inbox/2026-12-20_my-video/`:

| File | Needed | What |
|---|---|---|
| `video.mp4` | yes | The video (under 100 MB so GitHub accepts it) |
| `post.json` | yes | Titles and captions (below) |
| `thumbnail.jpg` | no | YouTube thumbnail, 1280x720, under 2 MB |

```json
{
  "platforms": ["youtube", "tiktok"],
  "youtube": {
    "title": "Title with keyword near the start 💵",
    "description": "Description...\n\n#tag1 #tag2",
    "tags": ["search term 1", "search term 2"],
    "categoryId": "27",
    "containsSyntheticMedia": true
  },
  "tiktok": {
    "caption": "Short caption with #hashtags",
    "is_aigc": true
  }
}
```

Push it. Within a few minutes the bot writes `schedule.json` into the folder with the slot it picked,
and `publisher/SCHEDULE.md` shows the whole queue. When it has posted, the folder moves to
`publisher/posted/` with `status.json` (links, state, any error). Folders are taken in name order.
