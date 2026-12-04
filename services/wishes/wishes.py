#!/usr/bin/env python3
"""Publit feature requests ("Wünsche") with voting, no login.

A tiny HTTP service (Python standard library + SQLite) that Caddy proxies at /api/wishes.

  GET  /api/wishes?sort=top|new           list of visible wishes
  POST /api/wishes                         {"title", "body", "lang", "email", "website"}  (website = honeypot, must be empty;
                                            email optional, kept private, see "Contact" below)
  POST /api/wishes/<id>/vote               {"voter"}  toggles the vote of this voter
  GET  /api/wishes/health
  POST /api/wishes/exit-report             {"station", "line", "headsign", "mode", "said", "right", "change",
                                            "lat", "lon", "platform", "app"}: "board at the front" was wrong
  GET  /api/wishes/exit-reports            those reports, counted per station, line and direction
  GET  /api/wishes/contacts                e-mail addresses left with wishes; only with
                                            "Authorization: Bearer <token>" (file contacts-token next to the db)

Exit reports (the apps' "Not right?" under "Board at the front/middle/back") hold only public facts
about the station: its name and position (rounded to about 100 m), the line, its direction, what
Publit said and what is right, the app and the day. Nothing about the person or the device.

Privacy: no accounts, no cookies. The browser sends a random voter id it keeps in localStorage.
IP addresses are never stored: they are hashed with a salt that changes every day and lives only in
memory, and only to limit how often one address can post or vote.

Contact: whoever suggests a wish may leave an e-mail address so Elija can ask what was meant. It goes
into its own table, is never part of any API answer (the listing only says "contact": true), and is
deleted after CONTACT_DAYS or with the wish. Read it on the server with `wishes.py contacts`, or with the
token (`wishes.py contacts-token`) from GET /api/wishes/contacts, which the "Wishes to issues" workflow
in elija-7580/Publit uses to copy them into Elija's private Notion database.

Admin (on the server):
  wishes.py serve [--port 8787] [--db /var/lib/publit-wishes/wishes.db]
  wishes.py list | hide <id> | show <id> | status <id> <open|planned|doing|done> | delete <id>
  wishes.py contacts | forget <id>          e-mail addresses left with wishes | delete one
  wishes.py contacts-token                  the token for GET /api/wishes/contacts (made on first use)
"""
import argparse, hashlib, json, os, re, secrets, sqlite3, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB = os.environ.get("WISHES_DB", "/var/lib/publit-wishes/wishes.db")
# Status and wording kept in the site repo (wuensche/status.json), so the board updates with a normal deploy.
# A file path or a URL; the URL works wherever the site checkout lives. Cached for a minute.
OVERLAY = os.environ.get("WISHES_OVERLAY", "https://publit.eu/wuensche/status.json")
_ov_cache = {"at": 0.0, "data": {}}
STATUSES = ("open", "planned", "doing", "done")
LIMITS = {"post": (3, 3600), "vote": (60, 3600), "report": (20, 3600), "token": (10, 3600)}
PARTS = ("front", "middle", "back")     # per hashed address: count per seconds
MAX_BODY = 4000
CONTACT_DAYS = 365                      # e-mail addresses are deleted after a year at the latest
EMAIL = re.compile(r"[^@\s<>\"',;]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+")

SCHEMA = """
create table if not exists wishes(
  id integer primary key, title text not null, body text not null default '', lang text not null default 'de',
  status text not null default 'open', hidden integer not null default 0, created integer not null);
create table if not exists votes(
  wish integer not null references wishes(id) on delete cascade, voter text not null, created integer not null,
  primary key(wish, voter));
create table if not exists exit_reports(
  id integer primary key, station text not null, line text not null default '', headsign text not null default '',
  mode text not null default '', said text not null default '', right text not null, change integer not null default 0,
  lat real, lon real, platform text not null default '', app text not null default '', day text not null);
create table if not exists contacts(
  wish integer primary key references wishes(id) on delete cascade, email text not null, created integer not null);
"""

_lock = threading.Lock()
_hits = {}
_salt = {"day": None, "salt": b""}
# (wish id, hashed address) pairs that voted today: one vote per address and wish, however many
# random voter ids a client makes up. Memory only, cleared with the daily salt like _hits.
_voted = set()


def db(path=None):
    c = sqlite3.connect(path or DB, timeout=10)
    c.row_factory = sqlite3.Row
    c.execute("pragma foreign_keys=on")
    c.executescript(SCHEMA)
    return c


def addr_key(ip):
    day = time.strftime("%Y-%m-%d", time.gmtime())
    if _salt["day"] != day:
        _salt.update(day=day, salt=secrets.token_bytes(16))
        _hits.clear()
        _voted.clear()
    return hashlib.sha256(_salt["salt"] + ip.encode()).hexdigest()[:20]


def allowed(kind, key):
    n, window = LIMITS[kind]
    now = time.time()
    with _lock:
        h = [t for t in _hits.get((kind, key), []) if now - t < window]
        if len(h) >= n:
            _hits[(kind, key)] = h
            return False
        h.append(now)
        _hits[(kind, key)] = h
        return True


def clean(s, n):
    s = re.sub(r"[\x00-\x08\x0b-\x1f\x7f]", "", str(s or "")).strip()
    return re.sub(r"[ \t]+", " ", s)[:n]


def email_of(data):
    """The optional contact address: "" when none was given, None when it is not a valid address."""
    e = clean(data.get("email"), 254)
    if not e:
        return ""
    return e if EMAIL.fullmatch(e) else None


def purge_contacts(c, now=None):
    c.execute("delete from contacts where created < ?", (int((now or time.time()) - CONTACT_DAYS * 86400),))


def contacts_token():
    """The secret for GET /api/wishes/contacts, kept next to the database (made once, mode 600)."""
    path = os.path.join(os.path.dirname(os.path.abspath(DB)), "contacts-token")
    try:
        with open(path) as f:
            t = f.read().strip()
        if len(t) >= 32:
            return t
    except OSError:
        pass
    t = secrets.token_urlsafe(32)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(t + "\n")
    return t


def contact_list(c):
    purge_contacts(c)
    rows = c.execute("""select k.wish, k.email, k.created, w.title from contacts k join wishes w on w.id = k.wish
                        order by k.wish""").fetchall()
    return [dict(r) for r in rows]


def overlay():
    if time.time() - _ov_cache["at"] < 60:
        return _ov_cache["data"]
    try:
        if OVERLAY.startswith("http"):
            import urllib.request
            req = urllib.request.Request(OVERLAY, headers={"User-Agent": "publit-wishes"})
            with urllib.request.urlopen(req, timeout=5) as r:
                raw = json.load(r)
        else:
            with open(OVERLAY, encoding="utf-8") as f:
                raw = json.load(f)
        data = {int(k): {x: v[x] for x in ("status", "title", "body", "short") if isinstance(v.get(x), (str, dict))}
                for k, v in raw.items()}
    except (OSError, ValueError, AttributeError):
        data = _ov_cache["data"]          # keep the last good state if the site is briefly unreachable
    _ov_cache.update(at=time.time(), data=data)
    return data


def listing(c, sort, voter):
    order = "votes desc, w.created desc" if sort != "new" else "w.created desc"
    rows = c.execute(f"""select w.id, w.title, w.body, w.lang, w.status, w.created,
        (select count(*) from votes v where v.wish = w.id) as votes,
        exists(select 1 from contacts k where k.wish = w.id) as contact,
        exists(select 1 from votes v where v.wish = w.id and v.voter = ?) as mine
        from wishes w where w.hidden = 0 order by {order} limit 500""", (voter or "",)).fetchall()
    ov = overlay()
    out = []
    for r in rows:
        w = dict(r) | {"mine": bool(r["mine"]), "contact": bool(r["contact"])} | ov.get(r["id"], {})
        if w["status"] not in STATUSES:
            w["status"] = r["status"]
        out.append(w)
    return out


def exit_report(data):
    """The stored row for a report, or None when it is not a valid one."""
    station = clean(data.get("station"), 80)
    said, right = clean(data.get("said"), 8), clean(data.get("right"), 8)
    if len(station) < 2 or right not in PARTS or said not in PARTS + ("",) or said == right:
        return None
    def coord(k, lim):
        try:
            v = float(data.get(k))
        except (TypeError, ValueError):
            return None
        return round(v, 3) if -lim <= v <= lim else None
    platform = clean(data.get("platform"), 10).lower()
    return {"station": station, "line": clean(data.get("line"), 20), "headsign": clean(data.get("headsign"), 60),
            "mode": clean(data.get("mode"), 24).upper(), "said": said, "right": right,
            "change": 1 if data.get("change") is True else 0, "lat": coord("lat", 90), "lon": coord("lon", 180),
            "platform": platform if platform in ("ios", "android", "watch", "web") else "",
            "app": clean(data.get("app"), 20), "day": time.strftime("%Y-%m-%d", time.gmtime())}


def exit_summary(c):
    """Reports of the last year, one line per station, line, direction and correction, most first."""
    since = time.strftime("%Y-%m-%d", time.gmtime(time.time() - 365 * 86400))
    rows = c.execute("""select station, line, headsign, mode, change, said, right, count(*) as reports,
        max(day) as last, round(avg(lat), 3) as lat, round(avg(lon), 3) as lon from exit_reports where day >= ?
        group by station, line, headsign, change, said, right order by reports desc, last desc limit 500""", (since,)).fetchall()
    return [dict(r) | {"change": bool(r["change"])} for r in rows]


# ref 3eed0a5a6103
class Handler(BaseHTTPRequestHandler):
    server_version = "publit-wishes"

    def _ip(self):
        # Caddy appends the address it saw as the last entry; anything before it is whatever the
        # client sent and must not decide the rate limit.
        return (self.headers.get("X-Forwarded-For") or self.client_address[0]).split(",")[-1].strip()

    def _send(self, code, obj):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def _json(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            return None
        if n < 0 or n > MAX_BODY:           # a negative length would read until the client hangs up
            return None
        try:
            data = json.loads(self.rfile.read(n) or b"{}")
        except ValueError:
            return None
        return data if isinstance(data, dict) else None

    def log_message(self, fmt, *args):      # no addresses in the log
        sys.stderr.write("%s %s\n" % (self.command, self.path.split("?")[0]))

    def do_GET(self):
        path, _, q = self.path.partition("?")
        if path.rstrip("/") == "/api/wishes/health":
            return self._send(200, {"ok": True})
        if path.rstrip("/") == "/api/wishes/exit-reports":
            with db() as c:
                return self._send(200, {"reports": exit_summary(c)})
        if path.rstrip("/") == "/api/wishes/contacts":
            given = (self.headers.get("Authorization") or "").removeprefix("Bearer ").strip()
            key = addr_key(self._ip())
            if not allowed("token", key):          # 10 tries an hour per address: no guessing
                return self._send(429, {"error": "slow down"})
            if not given or not secrets.compare_digest(given.encode(), contacts_token().encode()):
                return self._send(404, {"error": "not found"})
            with db() as c:
                return self._send(200, {"contacts": contact_list(c)})
        if path.rstrip("/") != "/api/wishes":
            return self._send(404, {"error": "not found"})
        args = dict(p.split("=", 1) for p in q.split("&") if "=" in p)
        with db() as c:
            self._send(200, {"wishes": listing(c, args.get("sort", "top"), clean(args.get("voter"), 64))})

    def do_POST(self):
        path = self.path.split("?")[0].rstrip("/")
        data = self._json()
        if data is None:
            return self._send(400, {"error": "bad request"})
        key = addr_key(self._ip())
        if path == "/api/wishes":
            if data.get("website"):                                  # honeypot: pretend it worked
                return self._send(201, {"ok": True})
            title, body = clean(data.get("title"), 120), clean(data.get("body"), 1500)
            if len(title) < 6:
                return self._send(422, {"error": "title"})
            if re.search(r"https?://", title, re.I) or len(re.findall(r"https?://", body, re.I)) > 2:
                return self._send(422, {"error": "links"})
            lang = "en" if data.get("lang") == "en" else "de"
            email = email_of(data)
            if email is None:
                return self._send(422, {"error": "email"})
            with db() as c:
                if c.execute("select 1 from wishes where lower(title) = lower(?)", (title,)).fetchone():
                    return self._send(409, {"error": "exists"})
                if not allowed("post", key):
                    return self._send(429, {"error": "slow down"})
                cur = c.execute("insert into wishes(title, body, lang, created) values(?,?,?,?)", (title, body, lang, int(time.time())))
                purge_contacts(c)
                if email:
                    c.execute("insert into contacts values(?,?,?)", (cur.lastrowid, email, int(time.time())))
                voter = clean(data.get("voter"), 64)
                if re.fullmatch(r"[A-Za-z0-9_-]{16,64}", voter or ""):
                    c.execute("insert or ignore into votes values(?,?,?)", (cur.lastrowid, voter, int(time.time())))
            return self._send(201, {"ok": True, "id": cur.lastrowid})
        if path == "/api/wishes/exit-report":
            row = exit_report(data)
            if row is None:
                return self._send(422, {"error": "report"})
            if not allowed("report", key):
                return self._send(429, {"error": "slow down"})
            with db() as c:
                c.execute(f"insert into exit_reports({', '.join(row)}) values({', '.join('?' * len(row))})", tuple(row.values()))
            return self._send(201, {"ok": True})
        m = re.fullmatch(r"/api/wishes/(\d+)/vote", path)
        if m:
            voter = clean(data.get("voter"), 64)
            if not re.fullmatch(r"[A-Za-z0-9_-]{16,64}", voter or ""):
                return self._send(422, {"error": "voter"})
            if not allowed("vote", key):
                return self._send(429, {"error": "slow down"})
            wid = int(m.group(1))
            with db() as c:
                if not c.execute("select 1 from wishes where id = ? and hidden = 0", (wid,)).fetchone():
                    return self._send(404, {"error": "not found"})
                if c.execute("delete from votes where wish = ? and voter = ?", (wid, voter)).rowcount:
                    with _lock:
                        _voted.discard((wid, key))
                    mine = False
                else:
                    with _lock:
                        if (wid, key) in _voted:
                            return self._send(409, {"error": "already voted"})
                        _voted.add((wid, key))
                    c.execute("insert into votes values(?,?,?)", (wid, voter, int(time.time())))
                    mine = True
                votes = c.execute("select count(*) from votes where wish = ?", (wid,)).fetchone()[0]
            return self._send(200, {"ok": True, "votes": votes, "mine": mine})
        self._send(404, {"error": "not found"})


def main():
    global DB, OVERLAY
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default=DB)
    ap.add_argument("--overlay", default=OVERLAY)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("serve"); s.add_argument("--port", type=int, default=8787); s.add_argument("--host", default="127.0.0.1")
    sub.add_parser("list")
    sub.add_parser("exit-reports")
    sub.add_parser("contacts")
    sub.add_parser("contacts-token")
    for name in ("hide", "show", "delete", "forget"):
        sub.add_parser(name).add_argument("id", type=int)
    st = sub.add_parser("status"); st.add_argument("id", type=int); st.add_argument("status", choices=STATUSES)
    a = ap.parse_args()
    DB, OVERLAY = a.db, a.overlay
    os.makedirs(os.path.dirname(os.path.abspath(DB)), exist_ok=True)
    if a.cmd == "serve":
        db().close()
        contacts_token()
        print(f"wishes on {a.host}:{a.port}, db {DB}", flush=True)
        ThreadingHTTPServer((a.host, a.port), Handler).serve_forever()
    with db() as c:
        if a.cmd == "list":
            for r in c.execute("select w.*, (select count(*) from votes v where v.wish=w.id) n from wishes w order by n desc"):
                print(f"{r['id']:4} {r['n']:4} {r['status']:8} {'HIDDEN ' if r['hidden'] else ''}{r['title']}")
        elif a.cmd == "contacts-token":
            print(contacts_token())
        elif a.cmd == "contacts":
            for r in reversed(contact_list(c)):
                print(f"{r['wish']:4} {time.strftime('%Y-%m-%d', time.gmtime(r['created']))} {r['email']}  {r['title']}")
        elif a.cmd == "forget":
            c.execute("delete from contacts where wish = ?", (a.id,))
        elif a.cmd == "exit-reports":
            for r in exit_summary(c):
                print(f"{r['reports']:4} {r['last']} {r['station']} · {r['line']} → {r['headsign']}: "
                      f"{r['said'] or '-'} → {r['right']}{' (change)' if r['change'] else ''}")
        elif a.cmd in ("hide", "show"):
            c.execute("update wishes set hidden = ? where id = ?", (1 if a.cmd == "hide" else 0, a.id))
        elif a.cmd == "status":
            c.execute("update wishes set status = ? where id = ?", (a.status, a.id))
        elif a.cmd == "delete":
            c.execute("delete from wishes where id = ?", (a.id,))


if __name__ == "__main__":
    main()
