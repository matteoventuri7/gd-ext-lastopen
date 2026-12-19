/*
 * Archivio su chrome.storage.sync.
 * Chiave "f:<fileId>" -> { t: ultimaApertura(ms), p: pagina, n: totale, name }.
 * Limiti sync: 8 KB/elemento, 512 elementi, ~100 KB totali, 120 scritture/min.
 */
(function (root) {
  'use strict';

  const PREFIX = 'f:';
  const MAX_RECORDS = 400;
  const MAX_NAME = 120;
  const area = () => chrome.storage.sync;

  const key = (id) => PREFIX + id;

  function clean(rec) {
    const out = { t: rec.t || Date.now() };
    if (rec.p) out.p = rec.p;
    if (rec.n) out.n = rec.n;
    if (rec.name) out.name = String(rec.name).slice(0, MAX_NAME);
    return out;
  }

  async function get(id) {
    const r = await area().get(key(id));
    return r[key(id)] || null;
  }

  /** Tutti i record come { id: rec }. */
  async function getAll() {
    const all = await area().get(null);
    const out = {};
    for (const k in all) if (k.startsWith(PREFIX)) out[k.slice(PREFIX.length)] = all[k];
    return out;
  }

  async function getMany(ids) {
    if (!ids.length) return {};
    const r = await area().get(ids.map(key));
    const out = {};
    for (const id of ids) if (r[key(id)]) out[id] = r[key(id)];
    return out;
  }

  /** Unisce i campi nel record esistente. */
  async function update(id, patch) {
    if (!id) return;
    const prev = (await get(id)) || {};
    const next = clean(Object.assign({}, prev, patch));
    try {
      await area().set({ [key(id)]: next });
    } catch (e) {
      // Quota piena o troppe scritture: elimina i più vecchi e riprova una volta.
      console.debug('[gd-lastopen] scrittura fallita, pulizia', e && e.message);
      await prune(MAX_RECORDS - 50);
      try { await area().set({ [key(id)]: next }); } catch (_) { /* rinuncia */ }
    }
    if (Math.random() < 0.1) prune(MAX_RECORDS);
    return next;
  }

  /** Mantiene al massimo `max` record, eliminando quelli aperti da più tempo. */
  async function prune(max) {
    const all = await getAll();
    const ids = Object.keys(all);
    if (ids.length <= max) return;
    ids.sort((a, b) => (all[a].t || 0) - (all[b].t || 0));
    await area().remove(ids.slice(0, ids.length - max).map(key));
  }

  async function clearAll() {
    const all = await getAll();
    await area().remove(Object.keys(all).map(key));
  }

  /** Callback(changes: { id: newRec|null }) quando cambiano dei record. */
  function onChange(cb) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'sync') return;
      const out = {};
      let any = false;
      for (const k in changes) {
        if (!k.startsWith(PREFIX)) continue;
        out[k.slice(PREFIX.length)] = changes[k].newValue || null;
        any = true;
      }
      if (any) cb(out);
    });
  }

  root.GDLO = root.GDLO || {};
  root.GDLO.store = { get, getAll, getMany, update, prune, clearAll, onChange };
})(globalThis);
