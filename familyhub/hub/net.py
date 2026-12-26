"""Fetching things from the internet, without letting a pasted link reach into the home network."""
import ipaddress, json, socket, urllib.parse, urllib.request

UA = "Mozilla/5.0 (compatible; FamilyHub/1.0)"


def check_public(url):
    u = urllib.parse.urlsplit(url)
    if u.scheme not in ("http", "https") or not u.hostname:
        raise ValueError("That doesn't look like a web link.")
    for info in socket.getaddrinfo(u.hostname, u.port or 443, proto=socket.IPPROTO_TCP):
        if not ipaddress.ip_address(info[4][0]).is_global:
            raise ValueError("That link points inside the home network.")


class Redirects(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        check_public(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url, limit=8_000_000, public_only=False, timeout=15):
    handlers = []
    if public_only:
        check_public(url)
        handlers = [Redirects()]
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.build_opener(*handlers).open(req, timeout=timeout) as r:
        body = r.read(limit + 1)
    if len(body) > limit:
        raise ValueError("That page is too big.")
    return body


def fetch_json(url, params=None):
    if params:
        url += "?" + urllib.parse.urlencode(params)
    return json.loads(fetch(url))
