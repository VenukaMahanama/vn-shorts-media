"""Run this ONCE on your own computer to get the TikTok refresh token for the bot.

  python get_tiktok_token.py <CLIENT_KEY> <CLIENT_SECRET> <REDIRECT_URI>

REDIRECT_URI must be exactly one of the redirect URIs registered in your TikTok developer app
(Login Kit -> Redirect URI), e.g. https://venukamahanama.github.io/ . The script prints a link:
open it, log in to the TikTok account that should post, allow access. TikTok sends you to the
redirect page; copy the FULL address from the browser bar and paste it here.
It prints TIKTOK_REFRESH_TOKEN (valid about a year). Put it in GitHub repo secrets; never commit it.
"""
import json
import secrets
import sys
import urllib.parse
import urllib.request

SCOPES = "user.info.basic,video.publish,video.upload"


def main():
    if len(sys.argv) != 4:
        print(__doc__)
        sys.exit(1)
    key, secret, redirect = sys.argv[1:4]
    state = secrets.token_urlsafe(16)
    url = "https://www.tiktok.com/v2/auth/authorize/?" + urllib.parse.urlencode({
        "client_key": key, "scope": SCOPES, "response_type": "code", "redirect_uri": redirect, "state": state})
    print("1) Open this link and allow access:\n\n" + url + "\n")
    back = input("2) Paste the full address you were sent to: ").strip()
    q = urllib.parse.parse_qs(urllib.parse.urlparse(back).query)
    if q.get("state", [""])[0] != state:
        sys.exit("State did not match; start again.")
    if "code" not in q:
        sys.exit(f"No code in that address: {q}")
    data = urllib.parse.urlencode({"client_key": key, "client_secret": secret, "code": q["code"][0],
                                   "grant_type": "authorization_code", "redirect_uri": redirect}).encode()
    req = urllib.request.Request("https://open.tiktokapis.com/v2/oauth/token/", data,
                                 {"Content-Type": "application/x-www-form-urlencoded"})
    tok = json.load(urllib.request.urlopen(req))
    if "refresh_token" not in tok:
        sys.exit(f"TikTok said: {tok}")
    print("\nTIKTOK_REFRESH_TOKEN =", tok["refresh_token"])
    print("scopes granted:", tok.get("scope"))


if __name__ == "__main__":
    main()
