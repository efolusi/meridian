// The docs site's header tools: the same SiteHeaderTools every Efolusi site draws, with this site's data. The site
// has one address per page in both languages (i18n.js swaps the text in place), so the language button points at
// ?lang=<code>: i18n.js takes the click and switches without a reload, and reads the parameter on a fresh load.
const R = React;
const NS = 'EfolusiDesignSystem_4ffc3d';
const currentLang = () => (document.documentElement.getAttribute('lang') === 'id' ? 'id' : 'en');

function HeaderTools() {
  const [lang, setLang] = R.useState(currentLang);
  R.useEffect(() => {
    const onChange = (e) => setLang(e.detail && e.detail.lang === 'id' ? 'id' : 'en');
    window.addEventListener('ef:langchange', onChange);
    setLang(currentLang());
    return () => window.removeEventListener('ef:langchange', onChange);
  }, []);
  const { SiteHeaderTools } = window[NS];
  const other = lang === 'id' ? 'en' : 'id';
  return R.createElement(SiteHeaderTools, {
    lang,
    language: { code: other, href: `?lang=${other}` },
    github: 'https://github.com/efolusi/meridian',
    primary: { label: lang === 'id' ? 'Pasang' : 'Install', href: './Docs.dc.html#installation' },
  });
}

module.exports = { HeaderTools };
