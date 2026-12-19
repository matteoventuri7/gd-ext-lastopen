/* Avviso "Eri arrivato a pagina N di M — Vai" alla riapertura di un file. */
(function (root) {
  'use strict';

  const { S, q, qa, debug } = root.GDLO.sel;

  let toast = null;
  let hideTimer = null;

  function hide() {
    clearTimeout(hideTimer);
    if (toast) toast.remove();
    toast = null;
  }

  function goToPage(page) {
    const viewer = root.GDLO.tracker.findViewerRoot() || document.body;

    // 1) Input del numero di pagina.
    const input = q(S.pageInput, viewer);
    if (input) {
      input.focus();
      const w = input.ownerDocument.defaultView;
      const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value').set;
      setter.call(input, String(page));
      input.dispatchEvent(new w.Event('input', { bubbles: true }));
      input.dispatchEvent(new w.Event('change', { bubbles: true }));
      ['keydown', 'keypress', 'keyup'].forEach((type) =>
        input.dispatchEvent(new w.KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true })));
      debug('vai a pagina tramite input', page);
      return true;
    }

    // 2) Elemento della pagina N.
    const pages = qa(S.pageElements, viewer);
    const byLabel = pages.find((p) => {
      const m = (p.getAttribute('aria-label') || '').match(/(\d+)/);
      return m && parseInt(m[1], 10) === page;
    });
    const target = byLabel || pages[page - 1];
    if (target) {
      target.scrollIntoView({ block: 'start', behavior: 'smooth' });
      debug('vai a pagina tramite scroll', page);
      return true;
    }
    return false;
  }

  function offer(rec) {
    hide();
    const pageText = 'pagina ' + rec.p + (rec.n ? ' di ' + rec.n : '');
    // Nel documento del viewer (iframe) se c'è, così resta sopra l'anteprima.
    const viewer = root.GDLO.tracker.findViewerRoot();
    const doc = (viewer && viewer.ownerDocument) || document;
    toast = doc.createElement('div');
    toast.className = 'gdlo-toast';
    toast.setAttribute('role', 'status');

    const msg = document.createElement('span');
    msg.textContent = 'Eri arrivato a ' + pageText;

    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'gdlo-toast-go';
    go.textContent = 'Vai';
    go.addEventListener('click', () => {
      if (goToPage(rec.p)) {
        hide();
      } else {
        msg.textContent = 'Non riesco a saltare: scorri fino a ' + pageText;
        go.remove();
      }
    });

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'gdlo-toast-close';
    close.setAttribute('aria-label', 'Chiudi');
    close.textContent = '×';
    close.addEventListener('click', hide);

    toast.append(msg, go, close);
    doc.body.appendChild(toast);
    hideTimer = setTimeout(hide, 15000);
  }

  root.GDLO = root.GDLO || {};
  root.GDLO.resume = { offer, hide, goToPage };
})(globalThis);
