// www.publit.eu serves the same pages as publit.eu, and Google indexed the www copy of the home page.
// Until the server redirects www itself (Caddy: www.publit.eu { redir https://publit.eu{uri} permanent }),
// send visitors and crawlers to the one canonical host.
if (location.hostname === "www.publit.eu") {
  location.replace("https://publit.eu" + location.pathname + location.search + location.hash);
}
(function () {
  "use strict";

  var key = "publit-site-analytics-consent";
  var siteId = "1";
  var consent = null;
  var trackerLoaded = false;
  // Static language editions must not fall back to English for privacy choices.
  var translations = {
    de: ["Datenschutzeinstellungen", "Darf Publit anonyme Besuchsstatistiken mit Matomo auf dem eigenen Server erfassen? Es werden keine Tracking-Cookies gesetzt.", "Erlauben", "Ablehnen", "Datenschutz"],
    en: ["Privacy settings", "May Publit collect anonymous visit statistics with Matomo on its own server? No tracking cookies are used.", "Allow", "Decline", "Privacy"],
    hr: ["Postavke privatnosti", "Smije li Publit prikupljati anonimnu statistiku posjeta pomoću Matoma na vlastitom poslužitelju? Ne postavljamo kolačiće za praćenje.", "Dopusti", "Odbij", "Privatnost"],
    sl: ["Nastavitve zasebnosti", "Ali lahko Publit z Matomom na lastnem strežniku zbira anonimno statistiko obiskov? Piškotkov za sledenje ne uporabljamo.", "Dovoli", "Zavrni", "Zasebnost"],
    bg: ["Настройки за поверителност", "Може ли Publit да събира анонимна статистика за посещенията чрез Matomo на собствен сървър? Не използваме проследяващи бисквитки.", "Разреши", "Откажи", "Поверителност"],
    ro: ["Setări de confidențialitate", "Poate Publit colecta statistici anonime despre vizite prin Matomo pe propriul server? Nu folosim cookie-uri de urmărire.", "Permite", "Refuză", "Confidențialitate"],
    sr: ["Podešavanja privatnosti", "Da li Publit sme da prikuplja anonimnu statistiku poseta pomoću Matoma na sopstvenom serveru? Ne koristimo kolačiće za praćenje.", "Dozvoli", "Odbij", "Privatnost"],
    bs: ["Postavke privatnosti", "Može li Publit prikupljati anonimnu statistiku posjeta pomoću Matoma na vlastitom serveru? Ne koristimo kolačiće za praćenje.", "Dozvoli", "Odbij", "Privatnost"],
    "zh-hant": ["隱私權設定", "是否允許 Publit 在自己的伺服器上透過 Matomo 收集匿名造訪統計資料？不會使用追蹤 Cookie。", "允許", "拒絕", "隱私權"],
    "zh-hans": ["隐私设置", "是否允许 Publit 在自己的服务器上通过 Matomo 收集匿名访问统计数据？不使用跟踪 Cookie。", "允许", "拒绝", "隐私政策"],
    ja: ["プライバシー設定", "Publit が自社サーバーの Matomo で匿名の訪問統計を収集することを許可しますか？トラッキング Cookie は使用しません。", "許可", "拒否", "プライバシー"],
    ko: ["개인정보 설정", "Publit이 자체 서버의 Matomo로 익명 방문 통계를 수집하도록 허용하시겠습니까? 추적 쿠키는 사용하지 않습니다.", "허용", "거부", "개인정보"],
    fr: ["Paramètres de confidentialité", "Autorisez-vous Publit à collecter des statistiques de visite anonymes avec Matomo sur son propre serveur ? Aucun cookie de suivi n'est utilisé.", "Autoriser", "Refuser", "Confidentialité"],
    es: ["Configuración de privacidad", "¿Permites que Publit recopile estadísticas de visitas anónimas con Matomo en su propio servidor? No utilizamos cookies de seguimiento.", "Permitir", "Rechazar", "Privacidad"],
    it: ["Impostazioni sulla privacy", "Consenti a Publit di raccogliere statistiche anonime sulle visite tramite Matomo sul proprio server? Non usiamo cookie di tracciamento.", "Consenti", "Rifiuta", "Privacy"],
    pt: ["Configurações de privacidade", "Você permite que o Publit colete estatísticas anônimas de visitas com o Matomo em seu próprio servidor? Não usamos cookies de rastreamento.", "Permitir", "Recusar", "Privacidade"]
  };
  function strings() {
    var lang = document.documentElement.lang.toLowerCase();
    return translations[lang] || translations[lang.split("-")[0]] || translations.en;
  }


  function loadTracker() {
    if (trackerLoaded) {
      window._paq.push(["setCustomUrl", location.origin + location.pathname]);
      window._paq.push(["trackPageView"]);
      return;
    }

    var queue = (window._paq = window._paq || []);
    queue.push(["disableCookies"]);
    queue.push(["setDoNotTrack", true]);
    queue.push(["setTrackerUrl", "/matomo.php"]);
    queue.push(["setSiteId", siteId]);
    queue.push(["setCustomUrl", location.origin + location.pathname]);
    queue.push(["trackPageView"]);

    var script = document.createElement("script");
    script.async = true;
    script.src = "/matomo.js";
    script.id = "matomo-tracker";
    document.head.appendChild(script);
    trackerLoaded = true;
  }

  function makeButton(text, action, primary) {
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.className = primary ? "pc-consent-primary" : "pc-consent-secondary";
    button.addEventListener("click", action);
    return button;
  }

  function render() {
    var copy = strings();
    var old = document.getElementById("publit-analytics-consent");
    if (old) old.remove();
    var panel = document.createElement("aside");
    panel.id = "publit-analytics-consent";
    panel.setAttribute("aria-label", copy[0]);

    var footLink = document.getElementById("pc-consent-foot");
    if (footLink) footLink.remove();
    var reopen = function () { consent = null; try { localStorage.removeItem(key); } catch (_) {} render(); };
    // After a choice, the way back lives quietly in the footer instead of a button floating over the page.
    var base = consent && document.querySelector(".foot-base");
    if (base) {
      footLink = document.createElement("button");
      footLink.type = "button";
      footLink.id = "pc-consent-foot";
      footLink.className = "pc-consent-foot";
      footLink.textContent = copy[0];
      footLink.addEventListener("click", reopen);
      base.appendChild(footLink);
      return;
    }
    if (consent) {
      panel.className = "pc-consent-settings";
      panel.appendChild(makeButton(
        copy[0],
        reopen,
        false
      ));
    } else {
      panel.className = "pc-consent-panel";
      var text = document.createElement("p");
      text.textContent = copy[1];
      panel.appendChild(text);
      var actions = document.createElement("div");
      actions.className = "pc-consent-actions";
      actions.appendChild(makeButton(copy[2], function () {
        consent = "accepted";
        try { localStorage.setItem(key, consent); } catch (_) {}
        render();
        loadTracker();
      }, true));
      actions.appendChild(makeButton(copy[3], function () {
        consent = "declined";
        try { localStorage.setItem(key, consent); } catch (_) {}
        render();
      }, false));
      var privacy = document.createElement("a");
      privacy.href = "/privacy/#analytics";
      privacy.textContent = copy[4];
      actions.appendChild(privacy);
      panel.appendChild(actions);
    }
    document.body.appendChild(panel);
  }

  var style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = "/analytics-consent.css";
  document.head.appendChild(style);

  try {
    var saved = localStorage.getItem(key);
    if (saved === "accepted" || saved === "declined") consent = saved;
  } catch (_) {}

  render();
  if (consent === "accepted") loadTracker();
})();
