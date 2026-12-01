// Guarda os arquivos do aplicativo para uso sem internet.
// Ao alterar qualquer arquivo, aumente o número da versão.
'use strict';
const VERSAO = 'oracao-v1';
const ARQUIVOS = [
  './', 'index.html', 'estilo.css', 'dados.js', 'app.js', 'manifest.webmanifest',
  'icone-192.png', 'icone-512.png', 'icone-maskable-512.png'
];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(VERSAO).then((c) =>
    c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })))));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys()
    .then((nomes) => Promise.all(nomes
      .filter((n) => n.startsWith('oracao-') && n !== VERSAO)
      .map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (ev) => {
  const url = new URL(ev.request.url);
  if (ev.request.method !== 'GET' || url.origin !== self.location.origin) return;
  ev.respondWith(caches.open(VERSAO).then(async (cache) => {
    const salvo = await cache.match(ev.request, { ignoreSearch: true });
    if (salvo) return salvo;
    return fetch(ev.request);
  }));
});
