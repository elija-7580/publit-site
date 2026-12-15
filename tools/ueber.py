# SPDX-License-Identifier: LicenseRef-AllRightsReserved
# SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich
"""Builds ueber/index.html (About Publit: who, why, business model, status, EU policy, contact), German and English from one table.

For everyone who lands on publit.eu without being a rider: ministries, the EU institutions, associations,
funders, investors, partners. Numbers here must match the home page and /presse/.

Run: python3 tools/ueber.py && python3 tools/chrome.py
"""
import json, sys
from pathlib import Path
sys.path.insert(0, 'tools')
import chrome  # noqa: F401  (header/footer are filled in by chrome.py afterwards)
URL = "https://publit.eu/ueber/"
TITLE = "Über Publit: wer dahinter steht, wie es Geld verdient, was heute geht"
TITLE_EN = "About Publit: who is behind it, how it earns money, what works today"
DESC = "Publit ist eine App für Nah- und Fernverkehr in ganz Europa aus Wien: wer dahinter steht, wie Publit Geld verdienen will, was heute funktioniert und warum das EU-Passagierpaket uns betrifft."
MAIL = "mailto:support@publit.eu"
MAIL_EU = "mailto:support@publit.eu?subject=Publit%20und%20EU-Verkehrspolitik"
MAIL_INV = "mailto:support@publit.eu?subject=Publit%3A%20F%C3%B6rderung%20und%20Investment"
# (key, German, English)
T = [
 ("home", "Startseite", "Home"), ("crumb", "Über Publit", "About Publit"),
 ("kick", "Über Publit", "About Publit"),
 ("h1", "Eine App für Nah- und Fernverkehr in ganz Europa.", "One app for local and long-distance public transport across Europe."),
 ("lead", "Mit Publit plant man eine Reise von Tür zu Tür, auch über Ländergrenzen, und wird live bis zum Aussteigen begleitet. Als Nächstes soll man darin die Tickets der Verkehrsunternehmen für die ganze Reise kaufen können. Hier steht, wer dahinter steht, wie Publit Geld verdienen will und was heute schon funktioniert.", "With Publit you plan a trip door to door, across borders too, and the app guides you live until you get off. Next, you should be able to buy the operators' tickets for the whole trip in it. This page says who is behind Publit, how it plans to earn money and what already works today."),
 ("cta1", "Kontakt aufnehmen", "Get in touch"), ("cta2", "Für Politik und Verwaltung", "For policy makers"),
 ("n1n", "3.000", "3,000"), ("n2n", "200.000", "200,000"),
 ("n1", "Menschen nutzen Publit", "people use Publit"),
 ("n2", "Aufrufe, angefangen mit Reddit, ohne bezahlte Werbung", "views, starting with Reddit, without paid ads"),
 ("n3n", "Platz 19", "No. 19"), ("n3", "zeitweise in den Verkehrs-Charts im App Store Österreich", "at times in the Austrian App Store travel charts"),
 ("n4", "Plattformen: iPhone, Apple Watch und Android", "platforms: iPhone, Apple Watch and Android"),
 ("pT", "Warum es Publit gibt.", "Why Publit exists."),
 ("pX", "Wer heute mit Öffis von Wien nach Venedig fährt, braucht eine App für die Stadt, eine für den Zug und eine für das Vaporetto, jede mit eigenem Konto und eigener Zahlung. An dieser Stelle nehmen viele doch das Auto. Publit bringt Route, Live-Fahrt und später das Ticket in eine App. Das lohnt sich erst, wenn viele Verkehrsunternehmen und Länder dabei sind. Deshalb bauen wir für ganz Europa und nicht für eine Stadt.", "Going from Vienna to Venice by public transport today takes one app for the city, one for the train and one for the vaporetto, each with its own account and payment. That is where many people give up and take the car. Publit puts the route, the live trip and later the ticket into one app. This only pays off once many operators and countries take part, which is why we build for all of Europe and not for one city."),
 ("tT", "Was heute geht und was noch nicht.", "What works today and what does not yet."),
 ("t1", "Routenplanung in Europa", "Journey planning across Europe"), ("t1x", "Live. Nah- und Fernverkehr in einer Verbindung, über Ländergrenzen hinweg, mit Echtzeit, wo Betriebe sie veröffentlichen.", "Live. Local and long-distance transport in one connection, across borders, with real time where operators publish it."),
 ("t2", "Live-Begleitung", "Live guidance"), ("t2x", "Live. Vom Losgehen bis zum Aussteigen, auf iPhone, Apple Watch und Android.", "Live. From leaving until getting off, on iPhone, Apple Watch and Android."),
 ("t3", "Eigene Tickets ablegen", "Storing your own tickets"), ("t3x", "Live. KlimaTicket, Deutschlandticket und andere Tickets mit Code für die Kontrolle.", "Live. KlimaTicket, Deutschlandticket and other tickets with their code for inspection."),
 ("t4", "Ticketkauf in der App", "Buying tickets in the app"), ("t4x", "Noch nicht live. Startet mit einem bezahlten Pilot in Österreich.", "Not live yet. Starts with a paid pilot in Austria."),
 ("t5", "Eine Reise über mehrere Betreiber, ein Einkauf", "One trip across several operators, one purchase"), ("t5x", "Das Ziel. Noch nicht gebaut, und es hängt davon ab, dass Betreiber über Dritte verkaufen dürfen und wollen.", "The goal. Not built yet, and it depends on operators being allowed and willing to sell through third parties."),
 ("mT", "Wie Publit Geld verdienen will.", "How Publit plans to earn money."),
 ("mX", "Fahrgäste bringen Reichweite, bezahlen sollen Unternehmen. Dafür starten wir klein und messbar.", "Riders bring reach, businesses are meant to pay. We start small and measurable."),
 ("m1", "Für Fahrgäste kostenlos", "Free for riders"), ("m1x", "Die App kostet nichts, hat keine Werbung und braucht kein Konto. Ein Ticket soll in Publit so viel kosten wie beim Verkehrsunternehmen.", "The app is free, has no ads and needs no account. A ticket in Publit is meant to cost the same as at the operator."),
 ("m2", "Provision von Verkehrsunternehmen", "Commission from operators"), ("m2x", "Publit verkauft Tickets im Auftrag der Betriebe und bekommt eine Provision pro Ticket. Tarif und Preis bleiben beim Betrieb.", "Publit sells tickets on behalf of operators and earns a commission per ticket. Fare and price stay with the operator."),
 ("m3", "Städte und Tourismus", "Cities and tourism"), ("m3x", "Gäste aus dem Ausland finden in ihrer Sprache vom Bahnhof bis zum Hotel, samt passendem Ticket. Das ist ein Angebot für Städte und Tourismusverbände.", "Visitors from abroad get from the station to the hotel in their own language, with the right ticket. That is an offer for cities and tourism boards."),
 ("m4", "Erst zahlende Partner, dann wachsen", "Paying partners first, then growth"), ("m4x", "Zuerst ein bezahlter Pilot in Österreich. Parallel sammeln wir die Grenzstrecken, auf denen die meisten Menschen fahren, und die Betriebe dahinter.", "First a paid pilot in Austria. Alongside, we list the cross-border routes most people travel and the operators behind them."),
 ("gT", "Wofür Publit steht.", "What Publit stands for."),
 ("g1", "Offener Code", "Open code"), ("g1x", "Der Code der Apps steht unter der AGPL-3.0 auf GitHub. Jeder kann nachlesen, was die App tut. Der Server für den Ticketverkauf ist nicht öffentlich.", "The apps' code is on GitHub under the AGPL-3.0, so anyone can read what the app does. The server for ticket sales is not public."),
 ("g2", "Kein Tracking", "No tracking"), ("g2x", "Konto freiwillig, keine Werbung, keine Bewegungsprofile. Entwickelt und betrieben in der EU.", "Account optional, no ads, no movement profiles. Built and run in the EU."),
 ("g3", "Offene Daten", "Open data"), ("g3x", "Publit nutzt offene Fahrplan- und Echtzeitdaten. Wo Betriebe ihre Daten offen bereitstellen, sehen Fahrgäste Verspätungen und Ausfälle, auch über die Grenze.", "Publit uses open timetable and real-time data. Where operators publish their data openly, riders see delays and cancellations, across borders too."),
 ("g4", "Mit der Community", "With the community"), ("g4x", "Wünsche sammeln wir öffentlich auf publit.eu. Viele Funktionen der App kamen von dort.", "We collect wishes publicly on publit.eu. Many features of the app started there."),
 ("eT", "Für Politik und Verwaltung.", "For policy makers and public administration."),
 ("eX", "Am 13. Mai 2026 hat die Europäische Kommission das Passagierpaket vorgelegt: Vorschläge zu multimodaler Buchung, zum Bahn-Ticketing und zu Fahrgastrechten bei Reisen mit mehreren Tickets. Publit versucht in der Praxis, was dort geregelt werden soll: eine Buchung für eine Reise über mehrere Betreiber und Länder.", "On 13 May 2026 the European Commission put forward the passenger package: proposals on multimodal booking, rail ticketing and passenger rights on trips with several tickets. Publit is trying to do in practice what these proposals are about: one booking for a trip across several operators and countries."),
 ("eY", "Als kleine europäische Plattform sehen wir, wo es hakt. Viele Betriebe verkaufen nicht über Dritte, Echtzeitdaten sind nicht überall offen, und bei verpassten Anschlüssen ist unklar, wer haftet. Ministerien, Abgeordnete, die Kommission und Verbände können uns gern direkt fragen. Wir zeigen, was wir dabei lernen, mit echten Nutzerzahlen.", "As a small European platform we see where it gets stuck. Many operators do not sell through third parties, real-time data is not open everywhere, and it is unclear who is liable when a connection is missed. Ministries, MEPs, the Commission and associations are welcome to ask us directly. We share what we learn, with real usage numbers."),
 ("eB", "Gespräch anfragen", "Ask for a conversation"), ("eN", "Unsere Notiz zum Passagierpaket (PDF, Englisch)", "Our note on the passenger package (PDF)"),
 ("iT", "Für Förderstellen und Investoren.", "For funders and investors."),
 ("iX", "Publit wird gerade vom Projekt zum Unternehmen. Wir sprechen mit Förderstellen und Investoren über den Weg zum ersten bezahlten Pilot. Kurzpräsentation und Businessplan schicken wir auf Anfrage.", "Publit is turning from a project into a company. We are talking to funders and investors about the road to the first paid pilot. We send a short deck and the business plan on request."),
 ("iB", "Unterlagen anfragen", "Request documents"),
 ("wT", "Wer dahinter steht.", "Who is behind Publit."),
 ("wX", "Elija Friedrich-Ulrich hat Publit in Wien gegründet und entwickelt die Apps. Seit Dezember 2026 ist Publit ein Einzelunternehmen in Österreich, angemeldet als freies Gewerbe für IT-Dienstleistungen. Bisher finanziert der Gründer Publit selbst, ohne Investor und ohne Förderung.", "Elija Friedrich-Ulrich founded Publit in Vienna and builds the apps. Since December 2026 Publit is a sole proprietorship in Austria, registered as an IT services business. So far the founder funds Publit himself, without investors or grants."),
 ("wI", "Impressum", "Imprint"), ("wP", "Presse und Bilder", "Press and images"), ("wB", "Für Verkehrsunternehmen", "For transit operators"), ("wC", "Für Städte", "For cities"),
 ("cT", "Schreiben Sie uns.", "Write to us."),
 ("cX", "Ob Pilot, Förderung, Presse oder eine Frage zur EU-Politik: Antwort kommt vom Gründer selbst.", "Pilot, funding, press or a question on EU policy: the founder answers himself."),
 ("cW", "Elija Friedrich-Ulrich, Gründer", "Elija Friedrich-Ulrich, founder"),
 ("cB", "E-Mail schreiben", "Send an e-mail"), ("cP", "Anrufen", "Call"),
]
D = {k: de for k, de, _ in T}
EN = {k: en for k, _, en in T}
def t(k, tag="span", cls=""):
    c = f' class="{cls}"' if cls else ""
    return f'<{tag}{c} data-t="{k}">{D[k]}</{tag}>'
card = lambda k: f'<article class="card"><h3 data-t="{k}">{D[k]}</h3><p data-t="{k}x">{D[k+"x"]}</p></article>'
ld = {"@context": "https://schema.org", "@graph": [
 {"@type": "AboutPage", "@id": URL + "#webpage", "url": URL, "name": TITLE, "description": DESC, "inLanguage": "de",
  "isPartOf": {"@id": "https://publit.eu/#website"}, "about": {"@id": "https://publit.eu/#organization"}, "breadcrumb": {"@id": URL + "#breadcrumb"}},
 {"@type": "BreadcrumbList", "@id": URL + "#breadcrumb", "itemListElement": [
  {"@type": "ListItem", "position": 1, "name": "Publit", "item": "https://publit.eu/"},
  {"@type": "ListItem", "position": 2, "name": "Über Publit", "item": URL}]},
 {"@type": "Organization", "@id": "https://publit.eu/#organization", "name": "Publit", "url": "https://publit.eu/", "logo": "https://publit.eu/assets/publit.svg",
  "email": "support@publit.eu", "telephone": "+436767359197", "slogan": "Eine App für Nah- und Fernverkehr in ganz Europa",
  "founder": {"@type": "Person", "name": "Elija Friedrich-Ulrich", "url": "https://friedrich-ulrich.com/"},
  "address": {"@type": "PostalAddress", "addressCountry": "AT"}, "areaServed": "Europe",
  "sameAs": ["https://github.com/elija-7580/Publit", "https://apps.apple.com/app/id6824481988"]},
]}
html = f'''<!-- SPDX-License-Identifier: LicenseRef-AllRightsReserved -->
<!-- SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich -->
<!-- Generated by tools/ueber.py (then tools/chrome.py fills header and footer). Edit the table there, not this file. -->
<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="author" content="Elija Friedrich-Ulrich">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{TITLE}</title>
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f5f5f3" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#111111" media="(prefers-color-scheme: dark)">
<link rel="icon" href="../assets/publit.svg">
<link rel="stylesheet" href="../site.css?v=0000000">
<meta name="description" content="{DESC}">
<link rel="canonical" href="{URL}">
<link rel="alternate" hreflang="de" href="{URL}">
<link rel="alternate" hreflang="en" href="https://publit.eu/en/about/">
<link rel="alternate" hreflang="x-default" href="{URL}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Publit">
<meta property="og:locale" content="de_AT">
<meta property="og:url" content="{URL}">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:image" content="https://publit.eu/assets/publit-social.png">
<meta property="og:image:alt" content="Publit: Eine App für Nah- und Fernverkehr in ganz Europa">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{TITLE}">
<meta name="twitter:description" content="{DESC}">
<meta name="twitter:image" content="https://publit.eu/assets/publit-social.png">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body>
<header class="top"></header>
<main>
<section class="fpage">
  <nav class="crumbs" aria-label="Brotkrumen"><a href="../" data-t="home">Startseite</a> › {t("crumb")}</nav>
  <div class="b2b-hero">
    <div>
      <p class="kicker"><span class="dot"></span>{t("kick")}</p>
      {t("h1", "h1")}
      {t("lead", "p", "lead")}
      <div class="cta">
        <a class="key key-ink" href="#kontakt" data-t="cta1">{D["cta1"]}</a>
        <a class="key" href="#eu" data-t="cta2">{D["cta2"]}</a>
      </div>
    </div>
    <figure class="photo"><img src="../assets/team/elija-mit-publit-800.webp" srcset="../assets/team/elija-mit-publit-800.webp 800w, ../assets/team/elija-mit-publit-1600.webp 1600w" sizes="(max-width:900px) 92vw, 420px" alt="Elija Friedrich-Ulrich zeigt Publit (Foto: Christoph Grossberger, Gross Digital)" width="800" height="1000"></figure>
  </div>

  <div class="stats" style="padding:56px 0 0">
    <ul>
      <li><b data-t="n1n">3.000</b>{t("n1")}</li>
      <li><b data-t="n2n">200.000</b>{t("n2")}</li>
      <li><b data-t="n3n">Platz 19</b>{t("n3")}</li>
      <li><b>3</b>{t("n4")}</li>
    </ul>
  </div>

  <div class="b2b-sec">
    {t("pT", "h2")}
    {t("pX", "p")}
  </div>

  <div class="b2b-sec" id="stand">
    {t("tT", "h2")}
    <table class="tbl">
      <tbody>
        {"".join(f'<tr><th scope="row" data-t="t{i}">{D[f"t{i}"]}</th><td data-t="t{i}x">{D[f"t{i}x"]}</td></tr>' for i in range(1, 6))}
      </tbody>
    </table>
  </div>

  <div class="b2b-sec" id="geschaeftsmodell">
    {t("mT", "h2")}
    {t("mX", "p")}
    <div class="cards b2b-two">
      {card("m1")}
      {card("m2")}
      {card("m3")}
      {card("m4")}
    </div>
  </div>

  <div class="b2b-sec">
    {t("gT", "h2")}
    <div class="cards b2b-two">
      {card("g1")}
      {card("g2")}
      {card("g3")}
      {card("g4")}
    </div>
  </div>

  <div class="b2b-sec" id="eu">
    {t("eT", "h2")}
    {t("eX", "p")}
    {t("eY", "p")}
    <div class="cta"><a class="key key-ink" href="{MAIL_EU}" data-t="eB">{D["eB"]}</a><a class="key" href="publit-passenger-package-note.pdf" data-t="eN">{D["eN"]}</a></div>
  </div>

  <div class="b2b-sec" id="foerderung">
    {t("iT", "h2")}
    {t("iX", "p")}
    <div class="cta"><a class="key" href="{MAIL_INV}" data-t="iB">{D["iB"]}</a></div>
  </div>

  <div class="b2b-sec" id="wer">
    {t("wT", "h2")}
    {t("wX", "p")}
    <div class="cta"><a class="key" href="../impressum/" data-t="wI">{D["wI"]}</a><a class="key" href="../presse/" data-t="wP">{D["wP"]}</a><a class="key" href="../partner/" data-t="wB">{D["wB"]}</a><a class="key" href="../staedte/" data-t="wC">{D["wC"]}</a></div>
  </div>

  <div class="contact-card" id="kontakt">
    <img src="../assets/team/elija-portrait-800.webp?v=2" alt="Elija Friedrich-Ulrich" width="800" height="1000" loading="lazy">
    <div>
      {t("cT", "h2")}
      {t("cX", "p")}
      <p class="who"><b data-t="cW">{D["cW"]}</b><br><a href="{MAIL}">support@publit.eu</a>, <a href="tel:+436767359197">+43 676 7359197</a></p>
      <div class="cta" style="margin-top:22px">
        <a class="key key-dot" href="{MAIL}" data-t="cB">{D["cB"]}</a>
        <a class="key" href="tel:+436767359197" data-t="cP">{D["cP"]}</a>
      </div>
    </div>
  </div>
</section>
</main>
<footer class="foot"></footer>
<script>
(() => {{
const EN = {json.dumps(EN, ensure_ascii=False)};
const els = () => [...document.querySelectorAll('[data-t]')], htmls = () => [...document.querySelectorAll('[data-t-html]')];
const DE = {{}}, DEH = {{}}; els().forEach(e => DE[e.dataset.t] = e.textContent); htmls().forEach(e => DEH[e.dataset.tHtml] = e.innerHTML);
let lang = new URLSearchParams(location.search).get('lang') || localStorage.getItem('lang') || (navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en');
const btn = document.querySelector('.lang');
function apply() {{
  const d = lang === 'de' ? DE : EN;
  document.documentElement.lang = lang;
  els().forEach(e => {{ if (d[e.dataset.t]) e.textContent = d[e.dataset.t]; }});
  htmls().forEach(e => {{ const v = lang === 'de' ? DEH[e.dataset.tHtml] : EN[e.dataset.tHtml]; if (v) e.innerHTML = v; }});
  document.title = lang === 'de' ? {json.dumps(TITLE, ensure_ascii=False)} : {json.dumps(TITLE_EN, ensure_ascii=False)};
  btn.textContent = lang === 'de' ? 'EN' : 'DE';
}}
btn.addEventListener('click', () => {{ lang = lang === 'de' ? 'en' : 'de'; localStorage.setItem('lang', lang); apply(); }});
const top = document.querySelector('.top');
addEventListener('scroll', () => top.classList.toggle('scrolled', scrollY > 8), {{passive: true}});
apply();
}})();
</script>
<script src="/analytics-consent.js" defer></script>
</body>
</html>
'''
Path('ueber/index.html').write_text(html)
