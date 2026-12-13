// Service worker do Mestre Xadrez: permite instalar o app e usá-lo sem internet.
// - Páginas (navegação): rede primeiro, cópia em cache se estiver offline.
// - Demais arquivos do próprio site (JS, CSS, fontes, ícones): cache primeiro;
//   os arquivos do Vite têm hash no nome, então uma versão nova nunca reaproveita um arquivo velho.
// O progresso do aluno NÃO fica aqui: fica no localStorage e não é afetado por este cache.
const CACHE = 'mestrexadrez-v1';
const ESSENCIAIS = ['./', './index.html', './manifest.webmanifest', './favicon.svg', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(ESSENCIAIS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

// Na primeira visita os arquivos já foram baixados antes de o service worker assumir;
// a página envia a lista deles para que fiquem disponíveis offline desde já.
self.addEventListener('message', (e) => {
  if (e.data?.tipo !== 'guardar' || !Array.isArray(e.data.urls)) return;
  const urls = e.data.urls.filter((u) => new URL(u).origin === self.location.origin);
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(urls.map((u) => c.match(u).then((ja) => ja ?? c.add(u).catch(() => {})))),
    ),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((resp) => {
          const copia = resp.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copia));
          return resp;
        })
        .catch(() => caches.match('./index.html').then((r) => r ?? caches.match('./'))),
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(
      (salvo) =>
        salvo ??
        fetch(req).then((resp) => {
          if (resp.ok) {
            const copia = resp.clone();
            caches.open(CACHE).then((c) => c.put(req, copia));
          }
          return resp;
        }),
    ),
  );
});
