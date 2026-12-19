/* Traduzioni tramite chrome.i18n (_locales/<lingua>/messages.json). */
(function (root) {
  'use strict';

  const hasI18n = typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getMessage;

  /** Testo tradotto; `subs` sostituisce $1, $2… */
  function t(key, subs) {
    const s = hasI18n ? chrome.i18n.getMessage(key, subs == null ? undefined : [].concat(subs).map(String)) : '';
    return s || key;
  }

  /** Lingua dell'interfaccia di Chrome, usata anche per le date (Intl). */
  const locale = (hasI18n && chrome.i18n.getUILanguage && chrome.i18n.getUILanguage()) ||
    (typeof navigator !== 'undefined' && navigator.language) || 'en';

  /** "34 di 120" / "34 of 120" oppure solo "34". */
  function pageOf(rec) {
    return rec.n ? t('pageOf', [rec.p, rec.n]) : String(rec.p);
  }

  root.GDLO = root.GDLO || {};
  root.GDLO.i18n = { t, locale, pageOf };
})(globalThis);
