/* Funzioni pure, senza DOM né chrome.*: usate dai content script, dal popup e dai test Node. */
(function (root) {
  'use strict';

  // ID dei file Drive: lettere, cifre, '-' e '_' (in pratica 25+ caratteri).
  const ID_RE = '[A-Za-z0-9_-]{10,}';

  /** Estrae il fileId da un URL di Drive/Docs, oppure null. */
  function fileIdFromUrl(url) {
    if (!url || typeof url !== 'string') return null;
    let m = url.match(new RegExp('/file/d/(' + ID_RE + ')'));
    if (m) return m[1];
    m = url.match(new RegExp('/(?:document|spreadsheets|presentation)/d/(' + ID_RE + ')'));
    if (m) return m[1];
    m = url.match(new RegExp('[?&#]id=(' + ID_RE + ')'));
    if (m) return m[1];
    return null;
  }

  // Parole per "pagina" e per "di" nelle lingue supportate (viewer di Drive localizzato).
  const PAGE_WORD = '(?:pagina|pag\\.?|page|p\\.|seite|s\\.|página|pág\\.?|strona|str\\.|sida|blz\\.)';
  const OF_WORD = '(?:di|of|von|sur|de|van|z|av|\\/)';
  const COUNTER_RES = [
    /^(\d{1,5})\s*\/\s*(\d{1,5})$/,
    new RegExp('^' + PAGE_WORD + '\\s*(\\d{1,5})\\s*' + OF_WORD + '\\s*(\\d{1,5})$', 'iu'),
    new RegExp('^(\\d{1,5})\\s+' + OF_WORD + '\\s+(\\d{1,5})$', 'iu'),
  ];

  /**
   * Legge un contatore di pagine in varie lingue: "3 / 120", "Pagina 3 di 120",
   * "Page 3 of 120", "Seite 3 von 120", "Página 3 de 120", "Strona 3 z 120"…
   * Ritorna {page, total} oppure null.
   */
  function parsePageCounter(text) {
    if (!text || typeof text !== 'string') return null;
    const t = text.replace(/\u00a0/g, ' ').trim();
    if (t.length > 40) return null;
    for (const re of COUNTER_RES) {
      const m = t.match(re);
      if (m) {
        const page = parseInt(m[1], 10);
        const total = parseInt(m[2], 10);
        if (page >= 1 && total >= 1 && page <= total) return { page, total };
      }
    }
    return null;
  }

  const DAY = 24 * 60 * 60 * 1000;

  function startOfDay(ts) {
    const d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  function rtf(locale) {
    try { return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }); } catch (_) {
      return new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    }
  }

  /** Data relativa nella lingua indicata: "oggi 14:05" / "today 14:05", "3 giorni fa", "12 dic". */
  function formatRelative(ts, now, locale) {
    now = now == null ? Date.now() : now;
    locale = locale || 'en';
    const days = Math.round((startOfDay(now) - startOfDay(ts)) / DAY);
    const time = new Date(ts).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    if (days <= 0) return rtf(locale).format(0, 'day') + ' ' + time;
    if (days === 1) return rtf(locale).format(-1, 'day') + ' ' + time;
    if (days < 7) return rtf(locale).format(-days, 'day');
    const sameYear = new Date(ts).getFullYear() === new Date(now).getFullYear();
    return new Date(ts).toLocaleDateString(locale, sameYear
      ? { day: 'numeric', month: 'short' }
      : { day: 'numeric', month: 'short', year: 'numeric' });
  }

  /** Data e ora complete, per i tooltip. */
  function formatFull(ts, locale) {
    return new Date(ts).toLocaleString(locale || 'en', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  /** "p. 34/120" oppure "p. 34" oppure "" (abbr = abbreviazione di "pagina"). */
  function formatPage(rec, abbr) {
    if (!rec || !rec.p) return '';
    return (abbr || 'p.') + ' ' + rec.p + (rec.n ? '/' + rec.n : '');
  }

  const api = { fileIdFromUrl, parsePageCounter, formatRelative, formatFull, formatPage };

  root.GDLO = root.GDLO || {};
  root.GDLO.parse = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
