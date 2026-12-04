# Wünsche (publit.eu/wuensche)

Feature requests with voting, without accounts. `wishes.py` is a small HTTP service
(Python 3 standard library and SQLite only) that Caddy proxies at `/api/wishes`.
The page is `wuensche/index.html`.

## Install on the server

```sh
sudo useradd --system --no-create-home publit-wishes
sudo mkdir -p /opt/publit-wishes && sudo cp wishes.py /opt/publit-wishes/
sudo cp publit-wishes.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now publit-wishes
curl -s http://127.0.0.1:8787/api/wishes/health        # {"ok": true}
```

Add `Caddyfile.snippet` to the publit.eu site block, then `sudo systemctl reload caddy`.
Check: `curl -s https://publit.eu/api/wishes/health`.

## Moderation

```sh
sudo -u publit-wishes python3 /opt/publit-wishes/wishes.py --db /var/lib/publit-wishes/wishes.db list
... hide <id> | show <id> | delete <id> | status <id> open|planned|doing|done
```

Easier: set status (and, if needed, a cleaner title/body) in `wuensche/status.json` in this repo,
keyed by wish id. The website applies it right after deploy; the API applies it too, reading
https://publit.eu/wuensche/status.json (cached a minute; `--overlay` / `WISHES_OVERLAY` for a file
or another URL), so the apps see the same board.

Update the installed service in place (run on the server; finds the path the service uses):

```sh
f=$(systemctl show -p ExecStart --value publit-wishes | grep -o '/[^ ;]*wishes\.py' | head -1)
sudo curl -fsSL https://raw.githubusercontent.com/elija-7580/publit-site/main/services/wishes/wishes.py -o "$f"
sudo systemctl restart publit-wishes
```

## Privacy and abuse

No accounts, no cookies, no IP addresses stored. An e-mail address only when someone types one in (see above). The browser keeps a random voter id in
localStorage. To limit posting (3 per hour) and voting (60 per hour), the address is hashed
with a salt that lives only in memory and changes every day. A hidden form field catches
simple bots; titles must be unique; at most two links per wish.

## E-mail for questions (optional)

The form (and the apps) offer an optional e-mail field so Elija can ask what a wish means. The address
goes into its own table `contacts` (created automatically on the next start), is never part of any API
answer and never reaches GitHub; the listing only carries `"contact": true`, and the issue filed for the
wish says that a contact exists. It is deleted after 365 days (`CONTACT_DAYS`), with the wish, or on request:

```sh
sudo -u publit-wishes python3 /opt/publit-wishes/wishes.py --db /var/lib/publit-wishes/wishes.db contacts
... forget <id>      # delete the address left with wish <id>
```

Copy into Notion: `GET /api/wishes/contacts` returns them with `Authorization: Bearer <token>` (10 calls an
hour per address, 404 without the right token). The token is made on the first start, in
`/var/lib/publit-wishes/contacts-token`. The workflow "Wishes to issues" in elija-7580/Publit
(`tools/wishes/contacts_to_notion.py`) copies them hourly into the private Notion database
"Wunsch-Kontakte (privat)" and removes rows whose address was deleted here. Set it up once (on the Mac):

```sh
ssh <server> "sudo -u publit-wishes python3 /opt/publit-wishes/wishes.py --db /var/lib/publit-wishes/wishes.db contacts-token" \
  | gh secret set WISHES_CONTACTS_TOKEN -R elija-7580/Publit
```

The server must run this version of `wishes.py` (see "Update the installed service" above); an older one
ignores the field and stores no address.

## Exit reports ("Not right?" in the apps)

Under "Board at the front/middle/back" the apps offer "Not right?". The app remembers the correction
on the device and posts it to `/api/wishes/exit-report` (same Caddy route, same rate-limit scheme,
20 per hour). Stored: station name and position rounded to ~100 m, line, direction, what Publit
said, what is right, change or exit, platform, app version, day. Nothing about the person.
`GET /api/wishes/exit-reports` counts them per station, line and direction (last 365 days); the
"Wishes to issues" workflow in elija-7580/Publit keeps one issue with that table up to date.
On the server: `wishes.py --db /var/lib/publit-wishes/wishes.db exit-reports`.

## Test

`python3 test_wishes.py`

## Automatic status

Nobody sets statuses by hand. `.github/workflows/wishes-sync.yml` runs every 30 minutes and
`tools/wishes_sync.py` derives each wish's status from its linked GitHub issues (issue links in the
wish text plus `wuensche/links.json`): label `released` → Done, closed as completed / label
`in progress` / open PR → In progress, label `planned` → Planned. Plain-language titles for the
features page live in `wuensche/overrides.json`.

## Wishes become GitHub issues

The workflow `Wishes to issues` in `elija-7580/Publit` (hourly, `tools/wishes/wishes_to_issues.py`
there) files new wishes as issues with label `wish`, using that workflow's own `GITHUB_TOKEN`:
no personal token, nothing secret on the wish server. Spam stays out: a wish is filed only when it
has no issue yet, is still open, is at least 24 hours old (time to `hide` it) and has at least
2 votes (the author's own plus one), at most 5 per run; `@name` and `#123` in the text are defused.
Limits: repository variables `WISHES_ISSUE_MIN_VOTES` / `WISHES_ISSUE_MIN_HOURS` in `Publit`.

Publishing: the sync pushes to `main` with a deploy key (`wishes-sync`, write access, secret
`WISHES_DEPLOY_KEY`); "Deploy keys" are on the bypass list of the ruleset for `main`. Without the
secret it keeps one pull request (`generated/wishes`) open instead.

Each issue carries `<!-- publit-wish:<id> -->`. The wishes sync here reads those issues and writes
the link to `wuensche/links.json`, so the wish's status follows the issue from then on.

## Roadmap from GitHub issues

Give an issue in `elija-7580/Publit` or `elija-7580/Publit-Android` the label `roadmap` and it
appears on the board of publit.eu/features (open → Later, `planned` → Next, `in progress` / open PR /
closed as completed → In progress, `released` → Available), with a link to the issue. Issues a wish
already links to are shown through the wish instead. Optional labels: `area:plan|go|map|tix|dev|com`,
`ios` / `android` / `watch`. A German title goes into `wuensche/overrides.json` under
`"elija-7580/Publit#123": {"short": {"de": …, "en": …, "deX": …, "enX": …, "area": …}}`.
The wish list (publit.eu/wuensche) and the board link every wish to its issues.
