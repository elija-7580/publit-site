import json, os, subprocess, sys, tempfile, time, urllib.request, urllib.error

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = 8799


def call(method, path, body=None, ip="198.51.100.1"):
    req = urllib.request.Request(f"http://127.0.0.1:{PORT}{path}", method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Content-Type": "application/json", "X-Forwarded-For": ip})
    try:
        r = urllib.request.urlopen(req); return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())


def main():
    d = tempfile.mkdtemp()
    ovp = os.path.join(d, "status.json")
    with open(ovp, "w") as f:   # read once and cached, so it has to exist before the first request
        json.dump({"1": {"status": "doing", "title": "CarPlay"}, "999": {"status": "bogus"}}, f)
    p = subprocess.Popen([sys.executable, os.path.join(HERE, "wishes.py"), "--db", os.path.join(d, "w.db"), "--overlay", ovp, "serve", "--port", str(PORT)])
    try:
        time.sleep(0.8)
        V = "voter_abcdefghijklmnop"
        assert call("GET", "/api/wishes/health") == (200, {"ok": True})
        assert call("POST", "/api/wishes", {"title": "kurz"})[0] == 422
        s, r = call("POST", "/api/wishes", {"title": "CarPlay-Unterstützung", "voter": V}); assert s == 201
        wid = r["id"]
        assert call("POST", "/api/wishes", {"title": "carplay-unterstützung"})[0] == 409
        assert call("POST", "/api/wishes", {"title": "Bot bot bot bot", "website": "x"})[0] == 201
        assert call("POST", "/api/wishes", {"title": "Link http://x.example"})[0] == 422
        s, r = call("GET", f"/api/wishes?voter={V}")
        assert [w["title"] for w in r["wishes"]] == ["CarPlay"] and r["wishes"][0]["status"] == "doing" and r["wishes"][0]["votes"] == 1 and r["wishes"][0]["mine"]
        assert call("POST", f"/api/wishes/{wid}/vote", {"voter": V})[1]["votes"] == 0
        assert call("POST", f"/api/wishes/{wid}/vote", {"voter": "short"})[0] == 422
        assert call("POST", "/api/wishes/999/vote", {"voter": V})[0] == 404
        # one vote per address and wish: fresh random voter ids from the same address do not add votes
        assert call("POST", f"/api/wishes/{wid}/vote", {"voter": V})[1]["votes"] == 1
        assert call("POST", f"/api/wishes/{wid}/vote", {"voter": "voter_other_id_000001"})[0] == 409
        assert call("POST", f"/api/wishes/{wid}/vote", {"voter": "voter_other_id_000002"})[0] == 409
        assert call("POST", f"/api/wishes/{wid}/vote", {"voter": "voter_other_id_000003"}, ip="198.51.100.9")[1]["votes"] == 2
        # taking the vote back frees the address again
        assert call("POST", f"/api/wishes/{wid}/vote", {"voter": V})[1]["votes"] == 1
        assert call("POST", f"/api/wishes/{wid}/vote", {"voter": "voter_other_id_000001"})[1]["votes"] == 2
        assert call("POST", f"/api/wishes/{wid}/vote", {"voter": "voter_other_id_000001"})[1]["votes"] == 1
        assert call("POST", f"/api/wishes/{wid}/vote", {"voter": "voter_other_id_000003"}, ip="198.51.100.9")[1]["votes"] == 0
        # a made-up first X-Forwarded-For entry does not give a fresh address: the proxy's entry is last
        assert call("POST", f"/api/wishes/{wid}/vote", {"voter": "voter_other_id_000004"}, ip="203.0.113.5, 198.51.100.1")[1]["votes"] == 1
        assert call("POST", f"/api/wishes/{wid}/vote", {"voter": "voter_other_id_000005"}, ip="203.0.113.6, 198.51.100.1")[0] == 409
        assert call("POST", f"/api/wishes/{wid}/vote", {"voter": "voter_other_id_000004"})[1]["votes"] == 0
        assert call("POST", "/api/wishes", [1, 2])[0] == 400                       # not an object
        for t in ("Zweiter Wunsch hier", "Dritter Wunsch hier"):
            assert call("POST", "/api/wishes", {"title": t}, ip="198.51.100.2")[0] == 201
        call("POST", "/api/wishes", {"title": "Vierter Wunsch hier"}, ip="198.51.100.2")
        assert call("POST", "/api/wishes", {"title": "Fünfter Wunsch hier"}, ip="198.51.100.2")[0] == 429
        w = [x for x in call("GET", "/api/wishes")[1]["wishes"] if x["id"] == wid][0]
        assert w["status"] == "doing" and w["title"] == "CarPlay"
        # "Not right?" reports from the apps: only station facts, counted per station, line and direction
        R = {"station": "Karlsplatz", "line": "U1", "headsign": "Leopoldau", "mode": "subway", "said": "front",
             "right": "back", "change": True, "lat": 48.200712, "lon": 16.369, "platform": "ios", "app": "0.12.0"}
        assert call("POST", "/api/wishes/exit-report", R, ip="198.51.100.20") == (201, {"ok": True})
        assert call("POST", "/api/wishes/exit-report", R | {"platform": "android"}, ip="198.51.100.21")[0] == 201
        assert call("POST", "/api/wishes/exit-report", R | {"right": "front"})[0] == 422          # same as said
        assert call("POST", "/api/wishes/exit-report", R | {"right": "roof"})[0] == 422
        assert call("POST", "/api/wishes/exit-report", R | {"station": ""})[0] == 422
        s, r = call("GET", "/api/wishes/exit-reports")
        assert s == 200 and len(r["reports"]) == 1, r
        x = r["reports"][0]
        assert (x["station"], x["line"], x["mode"], x["said"], x["right"], x["reports"], x["change"], x["lat"]) == \
            ("Karlsplatz", "U1", "SUBWAY", "front", "back", 2, True, 48.201), x
        for i in range(20):
            call("POST", "/api/wishes/exit-report", R, ip="198.51.100.22")
        assert call("POST", "/api/wishes/exit-report", R, ip="198.51.100.22")[0] == 429
        # optional e-mail for questions: stored privately, never in an answer, only "contact": true
        assert call("POST", "/api/wishes", {"title": "Wunsch mit Kontakt", "email": "kein-mail"}, ip="198.51.100.30") == (422, {"error": "email"})
        s, r = call("POST", "/api/wishes", {"title": "Wunsch mit Kontakt", "email": " fahrgast@example.org "}, ip="198.51.100.30")
        assert s == 201
        cid = r["id"]
        assert call("POST", "/api/wishes", {"title": "Wunsch ohne Kontakt", "email": ""}, ip="198.51.100.30")[0] == 201
        s, r = call("GET", "/api/wishes?sort=new")
        assert "fahrgast@" not in json.dumps(r)
        by = {x["title"]: x for x in r["wishes"]}
        assert by["Wunsch mit Kontakt"]["contact"] is True and by["Wunsch ohne Kontakt"]["contact"] is False
        cli = [sys.executable, os.path.join(HERE, "wishes.py"), "--db", os.path.join(d, "w.db"), "--overlay", ovp]
        out = subprocess.run(cli + ["contacts"], capture_output=True, text=True, check=True).stdout
        assert "fahrgast@example.org" in out and "Wunsch mit Kontakt" in out, out
        # the private list for the Notion copy: only with the token, and never more than 10 tries an hour
        tok = subprocess.run(cli + ["contacts-token"], capture_output=True, text=True, check=True).stdout.strip()
        assert len(tok) >= 32 and open(os.path.join(d, "contacts-token")).read().strip() == tok
        def contacts(t, ip="198.51.100.40"):
            req = urllib.request.Request(f"http://127.0.0.1:{PORT}/api/wishes/contacts",
                                         headers={"Authorization": f"Bearer {t}", "X-Forwarded-For": ip})
            try:
                r = urllib.request.urlopen(req); return r.status, json.loads(r.read())
            except urllib.error.HTTPError as e:
                return e.code, json.loads(e.read())
        assert contacts("wrong")[0] == 404 and contacts("")[0] == 404
        s, r = contacts(tok)
        assert s == 200 and [(x["wish"], x["email"], x["title"]) for x in r["contacts"]] == [(cid, "fahrgast@example.org", "Wunsch mit Kontakt")], r
        for _ in range(10):
            contacts("wrong", ip="198.51.100.41")
        assert contacts(tok, ip="198.51.100.41")[0] == 429
        subprocess.run(cli + ["forget", str(cid)], check=True)
        assert contacts(tok)[1]["contacts"] == []
        assert "fahrgast@" not in subprocess.run(cli + ["contacts"], capture_output=True, text=True, check=True).stdout
        print("ok")
    finally:
        p.terminate()


if __name__ == "__main__":
    main()
