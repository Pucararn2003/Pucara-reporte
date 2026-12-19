/* Hallazgos RSST: permite abrir la página sin conexión (la página guarda lo que se registre y lo envía al volver la señal).
   Solo controla hallazgos.html; no toca las otras páginas de la carpeta. */
const V = 'hz-v2';
const SHELL = ['./hallazgos.html', './hallazgos-icon-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // la página: primero la red (así se actualiza sola); sin red, la última copia
  if (u.origin === location.origin && u.pathname.endsWith('/hallazgos.html')) {
    e.respondWith((async () => {
      try {
        if (!navigator.onLine) throw new Error('offline');
        const res = await fetch(r.url, { cache: 'no-cache' }); if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put('./hallazgos.html', cp)); } return res;
      } catch { const hit = await caches.match('./hallazgos.html'); if (hit) return hit; throw new Error('sin copia'); }
    })());
    return;
  }
  // librerías, tipografías e iconos: copia guardada primero y se renueva en segundo plano
  if (/(^|\.)(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname) || u.pathname.includes('hallazgos-icon') || u.pathname.includes('hallazgos-logo')) {
    e.respondWith((async () => {
      const hit = await caches.match(r);
      const red = fetch(r).then((res) => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); } return res; }).catch(() => null);
      return hit || (await red) || Response.error();
    })());
  }
});
