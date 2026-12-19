"""Run this ONCE on your own computer to get the YouTube refresh token for the bot.

  python get_youtube_token.py <CLIENT_ID> <CLIENT_SECRET>

Your browser opens, you sign in to the Google account that owns the VN Animation channel and allow
access; the script prints YT_REFRESH_TOKEN. Paste it (and the client id/secret) into GitHub:
repo Settings -> Secrets and variables -> Actions -> New repository secret. Never commit it.
The OAuth client must be type "Desktop app" (Google Cloud Console -> APIs & Services -> Credentials),
with the YouTube Data API v3 enabled.
"""
import http.server
import json
import sys
import threading
import urllib.parse
import urllib.request
import webbrowser

SCOPES = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube"
PORT = 8765


def main():
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    cid, secret = sys.argv[1], sys.argv[2]
    redirect = f"http://127.0.0.1:{PORT}/"
    got = {}

    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            got.update({k: v[0] for k, v in q.items()})
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"Done. You can close this tab and go back to the terminal.")

        def log_message(self, *a):
            pass

    srv = http.server.HTTPServer(("127.0.0.1", PORT), H)
    threading.Thread(target=srv.handle_request, daemon=True).start()
    url = "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode({
        "client_id": cid, "redirect_uri": redirect, "response_type": "code", "scope": SCOPES,
        "access_type": "offline", "prompt": "consent"})
    print("Opening:", url)
    webbrowser.open(url)
    while "code" not in got and "error" not in got:
        threading.Event().wait(0.5)
    if "error" in got:
        sys.exit(f"Google said: {got['error']}")
    data = urllib.parse.urlencode({"code": got["code"], "client_id": cid, "client_secret": secret,
                                   "redirect_uri": redirect, "grant_type": "authorization_code"}).encode()
    tok = json.load(urllib.request.urlopen("https://oauth2.googleapis.com/token", data))
    print("\nYT_REFRESH_TOKEN =", tok.get("refresh_token", "(none: remove the app at myaccount.google.com/permissions and run again)"))


if __name__ == "__main__":
    main()
