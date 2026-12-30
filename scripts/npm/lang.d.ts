export interface LanguageOptions {
  /** Two or three letter codes the site offers. Default ['en', 'id']. */
  languages?: string[];
  /** One of languages. Default 'en'. */
  fallback?: string;
  /** Cookie name. Default 'lang'. */
  cookie?: string;
}
export interface LanguageChoice {
  lang: string;
  source: 'cookie' | 'browser' | 'country' | 'default';
}
type RequestLike = { headers: Headers | Record<string, string | undefined>; cf?: { country?: string } };
/** The `lang` cookie, then Accept-Language (q-values, primary subtag), then the country (cf-ipcountry or request.cf.country; ID gives id), then the fallback. Unknown values are ignored. */
export declare function chooseLanguage(
  request: RequestLike | Request | null | undefined,
  options?: LanguageOptions,
): LanguageChoice;
/** A cookie string to assign to `document.cookie`: `lang=<lang>; Path=/; Max-Age=31536000; SameSite=Lax; Secure`. Throws on anything but a language code. */
export declare function languageCookie(lang: string, options?: { cookie?: string; maxAge?: number }): string;
/** Headers for a guessed 307: kept out of shared caches. */
export declare function guessRedirectHeaders(): {
  'Cache-Control': 'private, no-store';
  Vary: 'Cookie, Accept-Language';
};
