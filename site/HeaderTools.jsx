// The docs site's header tools: the same SiteHeaderTools every Efolusi site draws, with this site's data. The site
// has one address per page in both languages (i18n.js swaps the text in place), so the language button points at
// ?lang=<code>: i18n.js takes the click and switches without a reload, and reads the parameter on a fresh load.
const R = React;
const NS = 'EfolusiDesignSystem_4ffc3d';
const dsTools = () => (window[NS] && window[NS].SiteHeaderTools) || null;
const currentLang = () => (document.documentElement.getAttribute('lang') === 'id' ? 'id' : 'en');

function HeaderTools() {
  const [lang, setLang] = R.useState(currentLang);
  R.useEffect(() => {
    const onChange = (e) => setLang(e.detail && e.detail.lang === 'id' ? 'id' : 'en');
    window.addEventListener('ef:langchange', onChange);
    setLang(currentLang());
    return () => window.removeEventListener('ef:langchange', onChange);
  }, []);
  // ds-base.js adds _ds_bundle.js as an async script, so this file can render before the bundle sets window[NS].
  // Wait for it and render then; reading window[NS] before that threw and left the header without its tools.
  const [SiteHeaderTools, setTools] = R.useState(dsTools);
  R.useEffect(() => {
    if (SiteHeaderTools) return undefined;
    const id = setInterval(() => {
      const found = dsTools();
      if (found) {
        clearInterval(id);
        setTools(() => found);
      }
    }, 20);
    return () => clearInterval(id);
  }, [SiteHeaderTools]);
  if (!SiteHeaderTools) return null;
  const other = lang === 'id' ? 'en' : 'id';
  return R.createElement(SiteHeaderTools, {
    lang,
    language: { code: other, href: `?lang=${other}` },
    github: 'https://github.com/efolusi/meridian',
    primary: { label: lang === 'id' ? 'Pasang' : 'Install', href: './Docs.dc.html#installation' },
  });
}

module.exports = { HeaderTools };
