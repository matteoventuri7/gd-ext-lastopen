/*
 * Rileva quale file è aperto nel viewer di anteprima e a che pagina sei,
 * e salva ultima apertura e pagina.
 */
(function (root) {
  'use strict';

  const { S, q, qa, isVisible, debug } = root.GDLO.sel;
  const parse = root.GDLO.parse;
  const store = root.GDLO.store;

  const PAGE_SAVE_DELAY = 2000;
  const ID_OK = /^[A-Za-z0-9_-]{20,}$/;

  let lastActivated = null;   // { id, name } dell'ultima riga aperta con doppio clic / Invio
  let currentId = null;
  let lastPage = null;        // { page, total } letto per ultimo
  let savedPage = null;       // pagina già salvata per currentId
  let pageTimer = null;
  // Alla riapertura il viewer parte da pagina 1: non sovrascrivere la pagina
  // salvata finché l'utente non si sposta davvero.
  let keepSavedPage = false;

  // ---- file aperto ---------------------------------------------------------

  function isStandaloneViewer() {
    return /\/file\/d\//.test(location.pathname);
  }

  /** Radice del viewer: body della pagina /file/d, body dell'iframe /viewer/ o overlay. */
  function findViewerRoot() {
    if (isStandaloneViewer()) return document.body;
    for (const f of qa(S.viewerFrame)) {
      if (!isVisible(f)) continue;
      try {
        const d = f.contentDocument;
        if (d && d.body && d.body.childElementCount) return d.body;
      } catch (_) { /* iframe non accessibile */ }
    }
    if (window.top !== window) return null; // dentro un iframe: lo gestisce il frame principale
    const el = q(S.viewerRoot);
    return isVisible(el) ? el : null;
  }

  function itemFromEvent(ev) {
    const el = ev.target && ev.target.closest && ev.target.closest(S.fileItem);
    if (!el) return null;
    const id = el.getAttribute('data-id');
    if (!ID_OK.test(id || '')) return null;
    const name = (el.getAttribute('aria-label') || el.innerText || '').split('\n')[0].trim();
    return { id, name };
  }

  function rememberActivation(ev) {
    if (ev.type === 'keydown' && ev.key !== 'Enter') return;
    const it = itemFromEvent(ev);
    if (it) lastActivated = it;
  }

  function currentFile(viewer) {
    // 1) Pagina /file/d/<id>/view (o iframe con l'id nell'URL).
    const fromUrl = parse.fileIdFromUrl(location.href);
    if (fromUrl && isStandaloneViewer()) {
      return { id: fromUrl, name: document.title.replace(/\s*-\s*Google Drive\s*$/i, '').trim() };
    }
    if (!viewer) return null;
    // 2) Link al file dentro il viewer.
    const a = q(S.viewerFileLink, viewer) || q(S.viewerFileLink, viewer.closest('[role="dialog"]') || viewer);
    const titleEl = q(S.viewerTitle, viewer) || q(S.viewerTitle);
    const title = titleEl ? titleEl.textContent.trim() : '';
    const fromLink = a && parse.fileIdFromUrl(a.href);
    if (fromLink) return { id: fromLink, name: title };
    // 3) Riga dell'elenco con lo stesso nome del titolo (frecce avanti/indietro nel viewer).
    if (title && (!lastActivated || !sameName(title, lastActivated.name))) {
      const byName = findItemByName(title);
      if (byName) return { id: byName, name: title };
    }
    // 4) Ultima riga attivata nell'elenco.
    if (lastActivated) return { id: lastActivated.id, name: title || lastActivated.name };
    return null;
  }

  function sameName(a, b) {
    return !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
  }

  function findItemByName(name) {
    for (const el of document.querySelectorAll(S.fileItem)) {
      const id = el.getAttribute('data-id');
      if (!ID_OK.test(id || '')) continue;
      const label = (el.getAttribute('aria-label') || el.innerText || '').split('\n')[0];
      if (sameName(label, name) || label.trim().startsWith(name.trim())) return id;
    }
    return null;
  }

  // ---- pagina corrente -----------------------------------------------------

  function counterFrom(el) {
    if (el.tagName === 'INPUT') {
      // value = pagina corrente, aria-label = "Pagina X di Y" (per il totale).
      const lab = parse.parsePageCounter(el.getAttribute('aria-label'));
      if (!lab) return null; // es. zoom "100%": non è il contatore
      const v = parseInt(el.value, 10);
      if (v >= 1 && v <= lab.total) return { page: v, total: lab.total };
      return lab;
    }
    return parse.parsePageCounter(el.textContent) ||
      parse.parsePageCounter(el.getAttribute && el.getAttribute('aria-label'));
  }

  /** Input del numero di pagina: quello con aria-label tipo "Pagina 1 di 19" in qualsiasi lingua. */
  function findPageInput(viewer) {
    for (const el of viewer.querySelectorAll('input[aria-label]')) {
      if (parse.parsePageCounter(el.getAttribute('aria-label'))) return el;
    }
    return null;
  }

  function readPage(viewer) {
    // a) Contatore con selettori noti.
    for (const el of qa(S.pageCounter, viewer)) {
      const r = counterFrom(el);
      if (r) return r;
    }
    // b) Scansione dei testi brevi nel viewer ("Pagina 3 / 120").
    const doc = viewer.ownerDocument;
    const walker = doc.createTreeWalker(viewer, NodeFilter.SHOW_TEXT);
    let n = 0, node;
    while ((node = walker.nextNode()) && n++ < 4000) {
      const t = node.data;
      if (t.length > 30 || !/\d/.test(t)) continue;
      const r = parse.parsePageCounter(t) ||
        (node.parentElement && parse.parsePageCounter(node.parentElement.textContent));
      if (r && isVisible(node.parentElement)) return r;
    }
    // c) Stima dalla pagina più visibile.
    const pages = qa(S.pageElements, viewer).filter(isVisible);
    if (pages.length) {
      const vh = doc.defaultView.innerHeight;
      let best = null, bestArea = 0;
      pages.forEach((p, i) => {
        const r = p.getBoundingClientRect();
        const h = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
        if (h > bestArea) { bestArea = h; best = { el: p, i }; }
      });
      if (best) {
        const m = (best.el.getAttribute('aria-label') || '').match(/(\d+)/);
        const page = m ? parseInt(m[1], 10) : best.i + 1;
        const all = qa(S.pageElements, viewer).length;
        return { page, total: all > 1 ? all : null };
      }
    }
    return null;
  }

  // ---- salvataggio ---------------------------------------------------------

  function savePageNow() {
    clearTimeout(pageTimer);
    pageTimer = null;
    if (!currentId || !lastPage) return;
    if (keepSavedPage) {
      if (lastPage.page === 1) return;
      keepSavedPage = false;
    }
    if (savedPage && savedPage.page === lastPage.page && savedPage.total === lastPage.total) return;
    savedPage = lastPage;
    const patch = { p: lastPage.page, t: Date.now() };
    if (lastPage.total) patch.n = lastPage.total;
    store.update(currentId, patch);
    debug('pagina salvata', currentId, lastPage);
  }

  function schedulePageSave() {
    clearTimeout(pageTimer);
    pageTimer = setTimeout(savePageNow, PAGE_SAVE_DELAY);
  }

  async function onOpen(file) {
    debug('aperto', file);
    const prev = await store.get(file.id);
    keepSavedPage = !!(prev && prev.p > 1);
    const patch = { t: Date.now() };
    if (file.name) patch.name = file.name;
    await store.update(file.id, patch);
    if (prev && prev.p > 1 && root.GDLO.resume) root.GDLO.resume.offer(prev);
  }

  function onClose() {
    savePageNow();
    debug('chiuso', currentId);
    currentId = null;
    keepSavedPage = false;
    lastPage = null;
    savedPage = null;
    if (root.GDLO.resume) root.GDLO.resume.hide();
  }

  // ---- ciclo ---------------------------------------------------------------

  function tick() {
    if (document.hidden) return;
    const viewer = findViewerRoot();
    const file = currentFile(viewer);
    const id = file && file.id;

    if (id !== currentId) {
      if (currentId) onClose();
      if (id) {
        currentId = id;
        keepSavedPage = true; // finché onOpen non ha letto il record precedente
        onOpen(file);
      }
    }
    if (!currentId || !viewer) return;

    const p = readPage(viewer);
    if (p && (!lastPage || p.page !== lastPage.page || p.total !== lastPage.total)) {
      lastPage = p;
      schedulePageSave();
    }
  }

  function start() {
    document.addEventListener('dblclick', rememberActivation, true);
    document.addEventListener('keydown', rememberActivation, true);
    window.addEventListener('pagehide', savePageNow);
    document.addEventListener('visibilitychange', () => { if (document.hidden) savePageNow(); });
  }

  root.GDLO = root.GDLO || {};
  root.GDLO.tracker = { start, tick, readPage, findViewerRoot, findPageInput };
})(globalThis);
