(function () {
  'use strict';

  const { parse, store } = globalThis.GDLO;
  const list = document.getElementById('list');
  const empty = document.getElementById('empty');
  const count = document.getElementById('count');
  const search = document.getElementById('search');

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
      const page = parse.formatPage(r);
      meta.textContent = parse.formatRelative(r.t) + (page ? ' · ' + page : '');
      meta.title = parse.formatFull(r.t);
      li.append(a, meta);
      list.appendChild(li);
    }
    empty.hidden = records.length > 0;
    count.textContent = records.length ? records.length + ' file' : '';
  }

  async function load() {
    const all = await store.getAll();
    records = Object.keys(all).map((id) => Object.assign({ id }, all[id]))
      .sort((a, b) => (b.t || 0) - (a.t || 0));
    render();
  }

  search.addEventListener('input', render);
  document.getElementById('clear').addEventListener('click', async () => {
    if (!confirm('Cancellare tutte le date e le pagine registrate? L\'operazione non si può annullare.')) return;
    await store.clearAll();
    load();
  });

  load();
})();
