// Bilingual (en/id) layer for the docs site — decoupled from the DCLogic runtime.
//
// It never touches page logic. Any leaf element authored with a `data-lang-id`
// attribute keeps its English text inline and carries the Indonesian text in the
// attribute; this script swaps the two when the language changes. The language
// button is the header tools' link (`data-slot="header-language"`, href
// `?lang=<code>`, drawn by site/HeaderTools.jsx), wired here by delegation: a
// click switches in place, and a fresh load with ?lang= opens in that language.
//
// Because DCLogic re-renders rebuild elements from the template (restoring the
// English text and the data-lang-id attribute), a debounced MutationObserver
// re-applies the swap after any re-render, so translations survive interaction.
//
// Only tag LEAF text elements with data-lang-id — swapping textContent on an
// element with child elements would drop the children. Wrap mixed content in a
// <span data-lang-id="…"> around just the text.
(function () {
  var KEY = 'efolusi-site-lang';
  var lang = 'en';
  // An address with ?lang= (the header language link without script, or a shared link) opens in that language.
  var asked = new URLSearchParams(location.search).get('lang');
  try {
    lang = localStorage.getItem(KEY) || 'en';
    if (asked === 'id' || asked === 'en') localStorage.setItem(KEY, asked);
  } catch (e) {}
  if (asked === 'id' || asked === 'en') lang = asked;
  if (lang !== 'id' && lang !== 'en') lang = 'en';
  // The page source names the English address as canonical. The Indonesian address (?lang=id, the page's hreflang="id"
  // link) names itself, or a search engine drops it as a copy of the English one.
  if (asked === 'id') {
    var canonical = document.querySelector('link[rel="canonical"]');
    var own = document.querySelector('link[rel="alternate"][hreflang="id"]');
    if (canonical && own) canonical.setAttribute('href', own.getAttribute('href'));
  }

  function apply(root) {
    var nodes = (root || document).querySelectorAll('[data-lang-id]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      // Capture the authored English once per (re-rendered) element.
      if (el.__i18nEn == null) el.__i18nEn = el.textContent;
      var next = lang === 'id' ? el.getAttribute('data-lang-id') : el.__i18nEn;
      if (next != null && el.textContent !== next) el.textContent = next;
    }
  }

  var subs = [];
  function setLang(next) {
    lang = next === 'id' ? 'id' : 'en';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    document.documentElement.setAttribute('lang', lang);
    apply(document);
    // Notify subscribers (e.g. DCLogic pages that render text from state and so
    // cannot use data-lang-id) so they can re-render in the new language.
    for (var i = 0; i < subs.length; i++) { try { subs[i](lang); } catch (e) {} }
    // The same notice as a window event. Pages should listen for this rather
    // than call EfLang.onChange: this file arrives through the runtime's
    // <helmet>, which can inject it after a page's componentDidMount has run,
    // so window.EfLang may not exist yet when the page tries to subscribe.
    try { window.dispatchEvent(new CustomEvent('ef:langchange', { detail: { lang: lang } })); } catch (e) {}
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-slot="header-language"]') : null;
    if (t) { e.preventDefault(); setLang(t.getAttribute('hreflang') === 'id' ? 'id' : 'en'); }
  });

  var pending = false;
  var mo = new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      apply(document);
    });
  });

  function init() {
    document.documentElement.setAttribute('lang', lang);
    apply(document);
    if (document.body) mo.observe(document.body, { childList: true, subtree: true });
    // DCLogic pages rebuild the template from state after load, restoring the
    // English text; the MutationObserver catches that, but on a heavy page whose
    // render lands in bursts the swap can be missed. A few delayed re-applies are
    // a cheap safety net so a fresh load in Indonesian never shows through as
    // English. No-op work once everything already matches.
    [60, 250, 600].forEach(function (d) { setTimeout(function () { apply(document); }, d); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.EfLang = {
    get: function () { return lang; },
    set: setLang,
    toggle: function () { setLang(lang === 'id' ? 'en' : 'id'); },
    // Subscribe to language changes; returns an unsubscribe function. For pages
    // whose text is rendered from state (DCLogic) rather than static markup.
    onChange: function (cb) {
      if (typeof cb !== 'function') return function () {};
      subs.push(cb);
      return function () { var i = subs.indexOf(cb); if (i !== -1) subs.splice(i, 1); };
    },
  };
})();
