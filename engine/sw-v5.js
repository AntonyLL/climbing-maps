// Only the old URL has a v5 page that can request external assets during handover.
const migration = {
  cache: V5,
  install() {
    // v5 may overwrite either launch URL. Use the bundled copy during migration.
    return caches.has(V5).then(saveShell);
  },
  serve(event, path) {
    if (!['style.css', 'app.js', 'data.js', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css'].includes(path)) return false;
    event.respondWith(caches.match(shellURL(path), { cacheName: V5 })
      .then(hit => hit || Response.error()));
    return true;
  },
};
