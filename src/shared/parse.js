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

  /**
   * Legge un contatore di pagine: "3 / 120", "3/120", "Pagina 3 di 120",
   * "Page 3 of 120", "3 di 120". Ritorna {page, total} oppure null.
   */
  function parsePageCounter(text) {
    if (!text || typeof text !== 'string') return null;
    const t = text.replace(/ /g, ' ').trim();
    if (t.length > 40) return null;
    const res = [
      /^(\d{1,5})\s*\/\s*(\d{1,5})$/,
      /^(?:pagina|pag\.?|page|p\.)\s*(\d{1,5})\s*(?:di|of|\/)\s*(\d{1,5})$/i,
      /^(\d{1,5})\s+(?:di|of)\s+(\d{1,5})$/i,
    ];
    for (const re of res) {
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

  /** Data relativa in italiano: "oggi 14:05", "ieri", "3 giorni fa", "12 dic", "12 dic 2024". */
  function formatRelative(ts, now) {
    now = now == null ? Date.now() : now;
    const days = Math.round((startOfDay(now) - startOfDay(ts)) / DAY);
    const time = new Date(ts).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    if (days <= 0) return 'oggi ' + time;
    if (days === 1) return 'ieri ' + time;
    if (days < 7) return days + ' giorni fa';
    const sameYear = new Date(ts).getFullYear() === new Date(now).getFullYear();
    return new Date(ts).toLocaleDateString('it-IT', sameYear
      ? { day: 'numeric', month: 'short' }
      : { day: 'numeric', month: 'short', year: 'numeric' });
  }

  /** Data e ora complete, per i tooltip. */
  function formatFull(ts) {
    return new Date(ts).toLocaleString('it-IT', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  /** "p. 34/120" oppure "p. 34" oppure "". */
  function formatPage(rec) {
    if (!rec || !rec.p) return '';
    return 'p. ' + rec.p + (rec.n ? '/' + rec.n : '');
  }

  const api = { fileIdFromUrl, parsePageCounter, formatRelative, formatFull, formatPage };

  root.GDLO = root.GDLO || {};
  root.GDLO.parse = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
