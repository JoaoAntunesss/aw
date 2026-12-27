// Guarda a app no telemóvel para abrir sem internet. Os ficheiros da app vêm sempre da rede quando há; os da Google, com versão no nome, ficam guardados.
const V = 'turnos-1', BASE = ['./', 'index.html', 'estilo.css', 'app.js', 'dados.js', 'manifest.webmanifest', 'icone-192.png', '../fonts/schibsted-grotesk-latin-wght-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('turnos-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  const sdk = u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/'); if (u.origin !== location.origin && !sdk) return;
  const guarda = r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then(k => k.put(e.request, c))); } return r; };
  e.respondWith(sdk ? caches.match(e.request).then(r => r || fetch(e.request).then(guarda)) : fetch(e.request).then(guarda).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
