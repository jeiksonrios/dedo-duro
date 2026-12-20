// Cache offline do jogo. Mudou algum arquivo: aumentar o número da VERSAO antes de publicar.
const VERSAO = 'dedo-duro-m202612200418';
const ARQUIVOS = ['./', 'privacidade', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'apple-touch-icon.png'];
const FONTES = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const LETRAS = 'https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@700;900&display=swap';

// Guarda as letras já na primeira visita; sem elas o jogo instala do mesmo jeito.
async function guardaLetras(c) {
  try {
    const r = await fetch(LETRAS), css = await r.clone().text();
    if (!r.ok) return;
    await c.put(LETRAS, r);
    const urls = new Set([...css.matchAll(/\/\* latin \*\/[\s\S]*?url\(([^)]+)\)/g)].map(m => m[1]));
    await Promise.all([...urls].map(async u => { const f = await fetch(u); if (f.ok) await c.put(u, f); }));
  } catch (e) {}
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO)
    .then(c => Promise.all([c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' }))), guardaLetras(c)]))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ns => Promise.all(ns.filter(n => n.startsWith('dedo-duro-') && n !== VERSAO).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// Arquivos do jogo e letras saem do cache; o que faltar vem da internet (as letras ficam guardadas).
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), fonte = FONTES.includes(u.hostname);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !fonte)) return;
  e.respondWith(caches.open(VERSAO).then(async c => {
    const r = await c.match(e.request, { ignoreSearch: !fonte, ignoreVary: true });
    if (r) return r;
    const n = await fetch(e.request);
    if (fonte && (n.ok || n.type === 'opaque')) c.put(e.request, n.clone());
    return n;
  }));
});
