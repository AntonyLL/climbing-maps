const DATA = PREFIX + '-data-v1';

const MIME = { 'index.html': 'text/html; charset=utf-8', 'manifest.json': 'application/manifest+json',
  'icon-180.png': 'image/png', 'icon-512.png': 'image/png' };
const shellURL = path => new URL(path, self.registration.scope).href;

async function verifiedBytes(path, response) {
  if (!response || response.status !== 200) throw Error('Missing ' + path);
  const bytes = await response.arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  if ('sha256-' + btoa(String.fromCharCode(...hash)) !== FILES[path]) throw Error('Invalid ' + path);
  return bytes;
}

async function shellResponse(path, response) {
  const bytes = await verifiedBytes(path, response);
  return new Response(bytes, { headers: { 'Content-Type': MIME[path] } });
}

// The page is gzipped because phones parse this whole script on every cold start.
// Safari before iOS 16.4 has no DecompressionStream to unpack it, so it downloads the page instead.
function bundledResponse(path) {
  if (path === 'index.html' && typeof DecompressionStream === 'undefined') return fetch(shellURL(path), { cache: 'reload' });
  const saved = bundledFiles()[path];
  if (path === 'manifest.json') return new Response(saved);
  const blob = new Blob([Uint8Array.from(atob(saved), c => c.charCodeAt(0))]);
  return new Response(path === 'index.html' ? blob.stream().pipeThrough(new DecompressionStream('gzip')) : blob);
}

async function launchPage(event) {
  const path = 'index.html', url = shellURL(path);
  try {
    const cache = await caches.open(SHELL);
    const hit = await cache.match(url);
    if (hit?.headers.get('Content-Type') === MIME[path]) return await shellResponse(path, hit);
  } catch {
    // A bad digest or cache read must not prevent a cold start.
  }

  const page = await shellResponse(path, await bundledResponse(path));
  const copy = page.clone();
  event.waitUntil(caches.open(SHELL).then(cache => cache.put(url, copy)));
  return page;
}

async function saveShell(fromWorker) {
  const entries = await Promise.all(Object.keys(FILES).map(async path => {
    const response = await (fromWorker ? bundledResponse(path) : fetch(shellURL(path), { cache: 'reload' }));
    return [shellURL(path), await shellResponse(path, response)];
  }));
  const cache = await caches.open(SHELL);
  await Promise.all(entries.map(([url, response]) => cache.put(url, response)));
}

self.addEventListener('install', e => {
  e.waitUntil((migration ? migration.install() : saveShell(false)).then(() => self.skipWaiting()));
});

async function checkShell(repair) {
  const cache = await caches.open(SHELL);
  try {
    await Promise.all(Object.keys(FILES).map(async path => {
      const response = await cache.match(shellURL(path));
      if (response?.headers.get('Content-Type') !== MIME[path]) throw Error('Invalid type for ' + path);
      await verifiedBytes(path, response);
    }));
  } catch (error) {
    if (!repair) throw error;
    await saveShell(true);
  }
}

self.addEventListener('message', e => {
  if (e.data?.type !== PREFIX + '-check-shell' || !e.ports[0]) return;
  e.waitUntil(checkShell(e.data.repair === true).then(() => true, () => false)
    .then(ready => e.ports[0].postMessage({ type: PREFIX + '-shell-status', ready })));
});
self.addEventListener('activate', e => {
  const prefix = PREFIX + '-shell-';
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key =>
    key.startsWith(prefix) && /^(?:[a-f0-9]{64}|v[0-9]+)$/.test(key.slice(prefix.length)) &&
    key !== SHELL && key !== migration?.cache).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const scope = self.registration.scope;
  const path = url.href.startsWith(scope) ? url.pathname.slice(new URL(scope).pathname.length) || 'index.html' : null;
  if (path === 'index.html') {
    e.respondWith(launchPage(e));
    return;
  }
  if (path !== null && Object.hasOwn(FILES, path)) {
    e.respondWith(caches.open(SHELL).then(cache => cache.match(new URL(path, scope))));
    return;
  }
  if (path !== null && migration?.serve(e, path)) return;
  if (DATA_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(DATA).then(async c => {
      const hit = await c.match(req.url, { ignoreVary: true });
      if (hit) return hit;
      try {
        const r = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
        if (r.ok) c.put(req.url, r.clone());
        return r;
      } catch (err) {
        return new Response('', { status: 504, statusText: 'offline' });
      }
    }));
    return;
  }
});
