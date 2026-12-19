(function () {
  'use strict';

  const { parse, store, i18n } = globalThis.GDLO;
  const { t, locale } = i18n;
  const list = document.getElementById('list');
  const empty = document.getElementById('empty');
  const count = document.getElementById('count');
  const search = document.getElementById('search');

  // Testi statici: data-i18n (testo), data-i18n-placeholder, data-i18n-aria-label.
  document.documentElement.lang = locale;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel)); });

  let records = [];

  function render() {
    const term = search.value.trim().toLowerCase();
    const shown = records.filter((r) => !term || (r.name || '').toLowerCase().includes(term));
    list.textContent = '';
    for (const r of shown) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = 'https://drive.google.com/file/d/' + encodeURIComponent(r.id) + '/view';
      a.target = '_blank';
      a.rel = 'noopener';
      a.className = 'name';
      a.textContent = r.name || r.id;
      a.title = r.name || r.id;
      const meta = document.createElement('div');
      meta.className = 'meta';
      const page = parse.formatPage(r, t('pageShort'));
      meta.textContent = parse.formatRelative(r.t, null, locale) + (page ? ' · ' + page : '');
      meta.title = parse.formatFull(r.t, locale);
      li.append(a, meta);
      list.appendChild(li);
    }
    empty.hidden = records.length > 0;
    count.textContent = records.length ? t('popupCount', records.length) : '';
  }

  async function load() {
    const all = await store.getAll();
    records = Object.keys(all).map((id) => Object.assign({ id }, all[id]))
      .sort((a, b) => (b.t || 0) - (a.t || 0));
    render();
  }

  search.addEventListener('input', render);
  document.getElementById('clear').addEventListener('click', async () => {
    if (!confirm(t('popupClearConfirm'))) return;
    await store.clearAll();
    load();
  });

  load();
})();
