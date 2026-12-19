/*
 * TUTTI i selettori DOM di Google Drive stanno qui.
 * Il DOM di Drive è offuscato e cambia senza preavviso: se qualcosa smette di
 * funzionare, di solito basta aggiornare questo file.
 * Ogni voce è una lista di alternative, provate in ordine.
 */
(function (root) {
  'use strict';

  const S = {
    // Iframe stesso-origine del viewer di anteprima (Drive 2025+: /viewer/main).
    viewerFrame: [
      'iframe[src*="/viewer/"]',
    ],
    // Contenitore del viewer di anteprima (overlay dentro Drive, versioni precedenti).
    viewerRoot: [
      '[role="dialog"] .ndfHFb-c4YZDc',
      '.ndfHFb-c4YZDc-Wrql6b',
      '.ndfHFb-c4YZDc',
      'div[role="dialog"][aria-modal="true"]',
    ],
    // Link al file dentro il viewer (es. "Apri in una nuova finestra").
    viewerFileLink: [
      'a[href*="/file/d/"]',
      'a[href*="open?id="]',
    ],
    // Titolo del file nel viewer.
    viewerTitle: [
      'span.a6Vetd[role="heading"]',
      '.ndfHFb-c4YZDc-Wrql6b-V1ur5d',
      '[role="dialog"] [role="heading"]',
      '[role="dialog"] h1',
    ],
    // Contatore di pagina del viewer ("Pagina 3 / 120").
    // Nel viewer attuale è un input con aria-label "Pagina 1 di 19" e value "1".
    pageCounter: [
      'input[aria-label^="Pagina " i]',
      'input[aria-label^="Page " i]',
      '.ndfHFb-c4YZDc-DARUcf-NnAfwf-j4LONd',
      '.ndfHFb-c4YZDc-DARUcf-NnAfwf',
      '[aria-live]',
    ],
    // Input in cui si scrive il numero di pagina (se il viewer ne ha uno).
    pageInput: [
      'input[aria-label^="Pagina " i]',
      'input[aria-label^="Page " i]',
      'input[aria-label*="agin" i]',
      'input[aria-label*="page" i]',
      'input[type="number"]',
    ],
    // Elementi pagina renderizzati (per la stima tramite scroll e per "Vai").
    pageElements: [
      '.ndfHFb-c4YZDc-cYSp0e-DARUcf',
      '[role="img"][aria-label*="agina" i]',
      '[role="img"][aria-label*="page" i]',
    ],
    // Righe/schede dell'elenco file.
    fileItem: '[data-id]',
    fileItemRoles: ['row', 'gridcell', 'option', 'listitem'],
    // Cella in cui mettere il badge, dentro la riga.
    fileItemNameCell: [
      '[data-column-field="6"]',
      'td:first-child',
      '[role="gridcell"]',
    ],
    // Elemento selezionato nell'elenco.
    selectedItem: '[aria-selected="true"][data-id]',
    // Pannello Dettagli (Drive 2025+): contenuto in un iframe stesso-origine /odp/embed.
    detailsFrame: ['iframe[src*="/odp/embed"]'],
    // Sezione prima della quale inserire la nostra ("Chi ha accesso").
    detailsAnchorHeading: /^(chi ha accesso|who has access)$/i,
    // Intestazioni da cui riconoscere il pannello Dettagli (versioni precedenti).
    headings: '[role="heading"], h1, h2, h3, h4',
    detailsHeadingText: /^(dettagli|dettagli file|details|file details|informazioni sul file)$/i,
    detailsPanel: ['[role="complementary"]', 'aside', '[role="region"]'],
  };

  /** Primo elemento trovato tra le alternative. */
  function q(list, scope) {
    scope = scope || document;
    for (const sel of [].concat(list)) {
      try {
        const el = scope.querySelector(sel);
        if (el) return el;
      } catch (_) { /* selettore non valido: ignora */ }
    }
    return null;
  }

  /** Tutti gli elementi trovati dalla prima alternativa che dà risultati. */
  function qa(list, scope) {
    scope = scope || document;
    for (const sel of [].concat(list)) {
      try {
        const els = scope.querySelectorAll(sel);
        if (els.length) return Array.from(els);
      } catch (_) { /* ignora */ }
    }
    return [];
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function debug(...args) {
    console.debug('[gd-lastopen]', ...args);
  }

  root.GDLO = root.GDLO || {};
  root.GDLO.sel = { S, q, qa, isVisible, debug };
})(globalThis);
