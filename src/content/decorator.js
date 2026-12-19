/* Badge nell'elenco file e sezione nel pannello Dettagli. */
(function (root) {
  'use strict';

  const { S, q, isVisible, debug } = root.GDLO.sel;
  const parse = root.GDLO.parse;
  const { t, locale, pageOf } = root.GDLO.i18n;

  const ID_OK = /^[A-Za-z0-9_-]{20,}$/;
  const cache = {}; // id -> record

  function setRecords(map) {
    for (const id in map) {
      if (map[id]) cache[id] = map[id];
      else delete cache[id];
    }
  }

  // ---- elenco --------------------------------------------------------------

  function isFileItem(el) {
    const id = el.getAttribute('data-id');
    if (!ID_OK.test(id || '')) return false;
    if (el.tagName === 'TR') return true;
    const role = el.getAttribute('role');
    if (role && S.fileItemRoles.includes(role)) return true;
    // Nessun ruolo: accetta solo l'elemento più esterno con quell'id.
    const parent = el.parentElement && el.parentElement.closest('[data-id="' + id + '"]');
    return !parent && !role;
  }

  function badgeText(rec) {
    const page = parse.formatPage(rec, t('pageShort'));
    return '🕘 ' + parse.formatRelative(rec.t, null, locale) + (page ? ' · ' + page : '');
  }

  function badgeTitle(rec) {
    let s = t('tooltipLastOpened', parse.formatFull(rec.t, locale));
    if (rec.p) s += '\n' + t('tooltipPage', pageOf(rec));
    return s;
  }

  function decorateItem(el) {
    const id = el.getAttribute('data-id');
    const rec = cache[id];
    let badge = el.querySelector(':scope .gdlo-badge[data-gdlo-for="' + id + '"]');
    if (!rec) {
      if (badge) badge.remove();
      return;
    }
    const text = badgeText(rec);
    if (badge && badge.textContent === text) return;
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'gdlo-badge';
      badge.setAttribute('data-gdlo-for', id);
      const cell = q(S.fileItemNameCell, el) || el;
      cell.appendChild(badge);
    }
    badge.textContent = text;
    badge.title = badgeTitle(rec);
  }

  function decorateList() {
    const items = document.querySelectorAll(S.fileItem);
    for (const el of items) {
      if (el.closest('.gdlo-toast, .gdlo-details')) continue;
      if (isFileItem(el)) decorateItem(el);
    }
  }

  // ---- pannello Dettagli ---------------------------------------------------

  /**
   * Dove inserire la sezione: { doc, parent, before }.
   * 1) iframe /odp/embed: prima della sezione "Chi ha accesso" (o in fondo alla regione);
   * 2) versioni precedenti: in fondo al pannello con intestazione "Dettagli".
   */
  function findDetailsSlot() {
    for (const f of document.querySelectorAll(S.detailsFrame.join(','))) {
      if (!isVisible(f)) continue;
      let d;
      try { d = f.contentDocument; } catch (_) { continue; }
      if (!d || !d.body) continue;
      const heads = Array.from(d.querySelectorAll(S.headings));
      const h = heads.find((e) => S.detailsAnchorHeading.test(e.textContent.trim())) ||
        heads.find((e) => e.tagName === 'H2');
      if (h && h.parentElement && h.parentElement.parentElement) {
        return { doc: d, parent: h.parentElement.parentElement, before: h.parentElement };
      }
      const region = d.querySelector('[role="region"]');
      if (region) return { doc: d, parent: region, before: null };
    }
    for (const h of document.querySelectorAll(S.headings)) {
      if (!S.detailsHeadingText.test(h.textContent.trim())) continue;
      let panel = null;
      for (const sel of S.detailsPanel) { panel = h.closest(sel); if (panel) break; }
      panel = panel || (h.parentElement && h.parentElement.parentElement);
      if (panel) return { doc: document, parent: panel, before: null };
    }
    return null;
  }

  function row(doc, label, value, title) {
    const r = doc.createElement('div');
    r.className = 'gdlo-details-row';
    const l = doc.createElement('div');
    l.className = 'gdlo-details-label';
    l.textContent = label;
    const v = doc.createElement('div');
    v.className = 'gdlo-details-value';
    v.textContent = value;
    if (title) v.title = title;
    r.append(l, v);
    return r;
  }

  function decorateDetails() {
    const slot = findDetailsSlot();
    if (!slot) return;
    const { doc } = slot;
    const selected = document.querySelectorAll(S.selectedItem);
    const id = selected.length === 1 ? selected[0].getAttribute('data-id') : null;
    let box = doc.querySelector('.gdlo-details');
    if (!id || !ID_OK.test(id)) {
      if (box) box.remove();
      return;
    }
    const rec = cache[id];
    const sig = id + '|' + (rec ? rec.t + '|' + rec.p + '|' + rec.n : '-');
    const placed = box && box.parentElement === slot.parent &&
      (slot.before ? box.nextElementSibling === slot.before : true);
    if (box && placed && box.dataset.sig === sig) return;
    if (!box) {
      box = doc.createElement('div');
      box.className = 'gdlo-details';
    }
    if (!placed) slot.parent.insertBefore(box, slot.before);
    box.dataset.sig = sig;
    box.textContent = '';
    const head = doc.createElement('div');
    head.className = 'gdlo-details-head';
    head.textContent = t('detailsHeading');
    box.appendChild(head);
    if (!rec) {
      box.appendChild(row(doc, t('detailsLastOpened'), t('detailsNotRecorded')));
      return;
    }
    box.appendChild(row(doc, t('detailsLastOpened'), parse.formatFull(rec.t, locale)));
    box.appendChild(row(doc, t('detailsPage'), rec.p ? pageOf(rec) : '—'));
    debug('dettagli aggiornati', id);
  }

  function run() {
    decorateList();
    decorateDetails();
  }

  root.GDLO = root.GDLO || {};
  root.GDLO.decorator = { run, setRecords };
})(globalThis);
