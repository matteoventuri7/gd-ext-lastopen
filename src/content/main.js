/* Punto d'ingresso: coordina tracker e decorator con un MutationObserver. */
(function (root) {
  'use strict';

  const { tracker, decorator, store, sel } = root.GDLO;
  const isTop = window.top === window;
  // Il tracker gira nel frame principale (che legge anche l'iframe del viewer)
  // e nelle pagine /file/d/ aperte da sole o incorporate.
  const runTracker = isTop || /\/file\/d\//.test(location.pathname);

  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      try {
        if (runTracker) tracker.tick();
        if (isTop) decorator.run();
      } catch (e) {
        sel.debug('errore', e);
      }
    });
  }

  async function init() {
    if (!runTracker && !isTop) return;
    tracker.start();
    if (isTop) {
      decorator.setRecords(await store.getAll());
      store.onChange((changes) => {
        decorator.setRecords(changes);
        schedule();
      });
    }

    let lastRun = 0;
    const observer = new MutationObserver((mutations) => {
      // Ignora le mutazioni causate dai nostri stessi elementi.
      const ours = mutations.every((m) => {
        const t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
        return t && t.closest && t.closest('.gdlo-badge, .gdlo-details, .gdlo-toast');
      });
      if (ours) return;
      const now = Date.now();
      if (now - lastRun < 300) { setTimeout(schedule, 300); return; }
      lastRun = now;
      schedule();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });

    // Lo scroll nel viewer non sempre cambia il DOM: controllo periodico leggero.
    setInterval(schedule, 1000);
    window.addEventListener('scroll', schedule, { capture: true, passive: true });
    // Le date relative ("oggi", "ieri") vanno aggiornate ogni tanto.
    if (isTop) setInterval(() => decorator.run(), 60 * 1000);

    schedule();
    sel.debug('avviato', isTop ? 'top' : 'frame', location.href);
  }

  init();
})(globalThis);
