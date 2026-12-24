// Run the shipped worker in a fresh global for each cold start. Only Cache Storage survives.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

export async function checkWorker(dir, data, otherPrefixes) {
  const { cachePrefix: prefix, v5 } = data;
  const scope = v5 ? 'https://example.test/redrock-map/' : 'https://example.test/climbing-maps/' + data.id + '/';
  const files = ['index.html', 'manifest.json', 'icon-180.png', 'icon-512.png'];
  const previousFiles = ['app.js','style.css','data.js','vendor/maplibre-gl.js','vendor/maplibre-gl.css'];
  const html = readFileSync(dir + 'index.html', 'utf8');
  const mime = 'text/html; charset=utf-8';
  const script = new Script(readFileSync(dir + 'sw.js', 'utf8'));

  function storage() {
    const stores = new Map();
    return {
      has: key => Promise.resolve(stores.has(key)),
      keys: async () => [...stores.keys()],
      delete: async key => stores.delete(key),
      match: (url, { cacheName }) => stores.get(cacheName)?.match(url),
      async open(key) {
        if (!stores.has(key)) {
          // Keep bytes, as a browser does. Node 20 can void a stored Response once an unread clone is garbage collected.
          const entries = new Map();
          stores.set(key, {
            async match(url) {
              const hit = entries.get(String(url));
              return hit && new Response(hit.bytes, hit);
            },
            async put(url, response) {
              const { status, headers } = response;
              entries.set(String(url), { bytes: await response.arrayBuffer(), status, headers });
            },
            delete: async url => entries.delete(String(url)),
          });
        }
        return stores.get(key);
      },
    };
  }

  function start(caches, online, scopeOverride = scope, canUnpack = true) {
    const events = {}, fetched = [];
    const self = { registration: { scope: scopeOverride }, skipWaiting() {}, clients: { claim() {} },
      addEventListener(type, handler) { events[type] = handler; } };
    const guarded = {...caches}, legacyAccesses = [];
    if (!v5) for (const op of ['open','has','delete','match']) {
      guarded[op] = (...args) => {
        const key = op === 'match' ? args[1].cacheName : args[0];
        if (key.startsWith('rr-')) legacyAccesses.push([op,key]);
        return caches[op](...args);
      };
    }
    script.runInNewContext({ self, caches: guarded, Response, URL, crypto, atob, btoa, Blob, ...canUnpack && { DecompressionStream }, fetch: async url => {
      fetched.push(url);
      if (!online) throw Error('offline');
      return new Response(readFileSync(dir + new URL(url).pathname.slice(new URL(scope).pathname.length)));
    } });
    return {
      fetched,
      async dispatch(type, fields = {}) {
        let response;
        const pending = [];
        events[type]({ ...fields, waitUntil: p => pending.push(p), respondWith: p => { response = p; } });
        response = await response;
        await Promise.all(pending);
        assert.deepEqual(legacyAccesses, [], '系列版碰了旧网址缓存');
        return response;
      },
    };
  }

  async function navigate(worker, path) {
    const request = { url: scope + path, method: 'GET', mode: 'navigate' };
    const page = await worker.dispatch('fetch', { request });
    assert.ok(page instanceof Response, '冷启动应返回 Response');
    assert.equal(page.status, 200);
    assert.equal(page.headers.get('Content-Type'), mime);
    assert.ok(await page.text() === html, '导航必须返回完整的本版页面');
  }

  async function damage(cache, fault) {
    const url = scope + 'index.html';
    if (fault === 'missing') await cache.delete(url);
    if (fault === 'wrong hash') await cache.put(url, new Response('damaged', { headers: { 'Content-Type': mime } }));
    if (fault === 'wrong MIME') await cache.put(url, new Response(html));
  }

  async function shellReady(worker, repair) {
    let ready;
    await worker.dispatch('message', { data: { type: prefix + '-check-shell', repair }, ports: [{ postMessage: m => { ready = m.ready; } }] });
    return ready;
  }

  for (const upgrade of (v5 ? [false, true] : [false])) {
    const caches = storage();
    const foreign = new Set([...otherPrefixes, 'cm-neighbor', prefix + '-shell-annex', 'rr']
      .filter(p => p !== prefix).flatMap(p => [p + '-shell-' + 'a'.repeat(64), p + '-data-v1', p + '-shell-v5']));
    foreign.add(prefix + '-data-v1');
    for (const name of foreign) await caches.open(name);
    const obsolete = prefix + '-shell-' + '0'.repeat(64);
    await caches.open(obsolete);
    if (upgrade) {
      const old = await caches.open(v5);
      for (const file of previousFiles) await old.put(scope + file, new Response('v5 ' + file));
      await old.put(scope + 'index.html', new Response('v5 page'));
    }
    const installer = start(caches, !upgrade);
    await installer.dispatch('install');
    await installer.dispatch('activate');
    assert.deepEqual(installer.fetched.sort(), upgrade ? [] : files.map(f => scope + f).sort());
    for (const name of foreign) assert.ok(await caches.has(name), '误删缓存 ' + name);
    assert.equal(await caches.has(obsolete), false);
    const keys = (await caches.keys()).filter(k => k !== v5 && !foreign.has(k));
    assert.equal(keys.length, 1);
    const [key] = keys;
    assert.ok(key.startsWith(prefix + '-shell-') && /^[a-f0-9]{64}$/.test(key.slice(prefix.length + 7)));
    const tiles = await caches.open(prefix + '-data-v1');
    for (const source of Object.values(data.sources)) {
      const tile = new URL('/test.png',source.url).href;
      await tiles.put(tile,new Response('own tile'));
      const hit = await start(caches,false).dispatch('fetch',{request:{url:tile,method:'GET'}});
      assert.equal(await hit.text(),'own tile');
    }
    const cache = await caches.open(key);
    const sameScope = new URL(new URL(scope).pathname,data.sources.sat.url).href;
    const shared = storage(), sameHost = start(shared,false,sameScope);
    for (const file of files) await (await shared.open(key)).put(sameScope+file,await cache.match(scope+file));
    const root = await sameHost.dispatch('fetch',{request:{url:sameScope,method:'GET'}});
    assert.equal(await root.text(),html);
    if (upgrade) {
      const previous = await shared.open(v5);
      for (const file of previousFiles) {
        await previous.put(sameScope+file,new Response('legacy '+file));
        const asset = await sameHost.dispatch('fetch',{request:{url:sameScope+file,method:'GET'}});
        assert.equal(asset.status,200,'同域离线迁移 '+file);
        assert.equal(await asset.text(),'legacy '+file);
      }
      assert.deepEqual(sameHost.fetched,[]);
    }
    const tileUrl = sameScope+'tile.png';
    await (await shared.open(prefix+'-data-v1')).put(tileUrl,new Response('tile'));
    const tile = await sameHost.dispatch('fetch',{request:{url:tileUrl,method:'GET'}});
    assert.equal(await tile.text(),'tile');
    for (const file of files) {
      const response = await sameHost.dispatch('fetch',{request:{url:sameScope+file+'?launch',method:'GET'}});
      assert.equal(response.status,200);
      assert.ok(Buffer.from(await response.arrayBuffer()).equals(readFileSync(dir+file)));
    }
    for (const file of files) {
      const saved = await cache.match(scope + file);
      assert.ok(Buffer.from(await saved.arrayBuffer()).equals(readFileSync(dir + file)), file);
    }
    const replies = [];
    const ports = [{ postMessage: m => replies.push([m.type, m.ready]) }];
    const offline = start(caches, false);
    await offline.dispatch('message', { data: { type: prefix + '-other-check-shell' }, ports });
    assert.equal(replies.length, 0);
    await offline.dispatch('message', { data: { type: prefix + '-check-shell' }, ports });
    assert.deepEqual(replies, [[prefix + '-shell-status', true]]);
    await cache.delete(scope + 'icon-180.png');
    for (const repair of [false,true]) {
      await offline.dispatch('message', { data: { type: prefix + '-check-shell', repair }, ports });
      assert.deepEqual(replies.at(-1), [prefix + '-shell-status', repair]);
    }
    const photos = new Set(data.crags.flatMap(c => [c,...c.sectors,...c.sectors.flatMap(s => s.routes)])
      .flatMap(item => item.ph.map(p => p.u)));
    for (const url of photos) {
      const href = new URL(url).href;
      await tiles.put(href,new Response('photo'));
      const response = await offline.dispatch('fetch',{request:{url:href,method:'GET'}});
      assert.ok(response, '离线脚本未接管照片 ' + url);
      assert.equal(await response.text(),'photo',url);
    }
    assert.deepEqual(offline.fetched,[]);
    if (!v5) for (const file of previousFiles) {
      const response = await offline.dispatch('fetch',{request:{url:scope + file,method:'GET'}});
      assert.equal(response,undefined,'系列版不应接管旧版资源 ' + file);
    }
    if (upgrade) {
      const worker = start(caches, false);
      await navigate(worker, '');
      for (const file of previousFiles) {
        const old = await worker.dispatch('fetch', { request: { url: scope + file, method: 'GET' } });
        assert.equal(await old.text(), 'v5 ' + file);
      }
      continue;
    }

    for (const online of [false, true]) {
      for (const path of ['', 'index.html']) {
        const faults = ['healthy', 'missing', 'wrong hash', 'wrong MIME'];
        for (const fault of faults) {
          await damage(cache, fault);
          const worker = start(caches, online);
          await navigate(worker, path);
          assert.deepEqual(worker.fetched, []);
          const repaired = await cache.match(scope + 'index.html');
          assert.equal(repaired.headers.get('Content-Type'), mime);
          assert.ok(await repaired.text() === html, '导航后缓存必须通过校验：' + fault);
        }
      }
    }
  }

  // Without DecompressionStream the page inside the worker is unusable, so only a download can replace a bad copy.
  for (const canUnpack of [true, false]) {
    const url = scope + 'index.html', downloads = canUnpack ? [] : [url];
    const caches = storage(), launch = online => start(caches, online, scope, canUnpack);
    if (v5) await (await caches.open(v5)).put(url, new Response('v5 page'));
    const installer = launch(true);
    await installer.dispatch('install');
    assert.deepEqual(installer.fetched.sort(), v5 ? downloads : files.map(f => scope + f).sort());
    const cache = await caches.open((await caches.keys()).find(key => key !== v5));
    for (const fault of ['healthy', 'missing', 'wrong hash', 'wrong MIME']) {
      const label = `${canUnpack ? '能' : '不能'}解压，${fault}`;
      if (fault !== 'healthy') {
        await damage(cache, fault);
        if (!canUnpack) {
          const offline = launch(false);
          await assert.rejects(navigate(offline, ''), /offline/, label);
          assert.equal(await shellReady(offline, true), false, label);
        }
        const opened = launch(true);
        await navigate(opened, '');
        assert.deepEqual(opened.fetched, downloads, label);
        assert.equal(await shellReady(launch(false), false), true, label);
        await damage(cache, fault);
        const repaired = launch(true);
        assert.equal(await shellReady(repaired, true), true, label);
        assert.deepEqual(repaired.fetched, downloads, label);
      }
      const intact = launch(false);
      assert.equal(await shellReady(intact, false), true, label);
      await navigate(intact, '');
      assert.deepEqual(intact.fetched, [], label);
    }
  }
}
