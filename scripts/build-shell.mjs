// Ship one document so a navigation cannot mix files from two deployments.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, realpathSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join, dirname, basename, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';

const read = file => readFileSync(new URL('../' + file, import.meta.url));
const digest = bytes => createHash('sha256').update(bytes).digest('base64');
const required = ['vendor/maplibre-gl.css', 'style.css', 'vendor/maplibre-gl.js', 'data.js', 'app.js'];

export function inspectShell(bytes, published) {
  const page = published ? '发布页' : 'engine/index.html';
  let parsed;
  try {
    parsed = execFileSync('python3', [fileURLToPath(new URL('shell_html.py', import.meta.url))],
      { input: bytes, stdio: 'pipe' });
  } catch (error) {
    if (!error.stderr?.length) throw error;
    throw Error(page + '：' + error.stderr.toString().trim());
  }
  const { elements, parents } = JSON.parse(parsed);
  const assets = new Map();
  for (const el of elements) {
    const a = el.attrs;
    const stylesheet = el.tag === 'link' && a.rel?.toLowerCase().split(/\s+/).includes('stylesheet');
    if (published && (stylesheet || (el.tag === 'script' && 'src' in a)))
      throw Error('发布页面必须内含资源：' + (a.src || a.href));
    const file = published ? a['data-shell'] : (el.tag === 'script' ? a.src : stylesheet && a.href);
    if (!file) continue;
    const css = file.endsWith('.css');
    const active = css ? (published ? el.tag === 'style' : stylesheet) && !a.media && !('disabled' in a) && (!a.type || a.type === 'text/css')
      : el.tag === 'script' && (!a.type || a.type === 'text/javascript') && !('nomodule' in a);
    if (!active || (el.tag !== 'link' && el.close === undefined) || !required.includes(file) || assets.has(file)) throw Error('无效或重复的外壳标签：' + file);
    assets.set(file, el);
  }
  for (const file of required)
    if (!assets.has(file)) throw Error(page + ' 缺少有效标签：' + file + '。请将必需标签写在 head（样式）或 body（脚本）中。');
  if ([...assets.keys()].join() !== required.join()) throw Error('外壳样式或脚本顺序错误');
  return { assets, parents };
}

const areasDir = fileURLToPath(new URL('../areas/', import.meta.url));
const siteDir = fileURLToPath(new URL('../site/', import.meta.url));
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const sizes = [180, 512];

export function areaIds(dir = areasDir) {
  return readdirSync(dir).filter(id => existsSync(join(dir, id, 'data.js'))).sort();
}

const plain = value => typeof value === "string" ? value : value.zh || value.en;

function manifest(data) {
  return JSON.stringify({
    name: plain(data.title), short_name: plain(data.name), start_url: './', scope: './',
    display: 'standalone', orientation: 'portrait', background_color: data.theme, theme_color: data.theme,
    icons: sizes.map(n => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
  }, null, 2) + '\n';
}

function pageTemplate(data) {
  const fields = { name: escape(plain(data.name)), title: escape(plain(data.title)), theme: escape(data.theme) };
  return Buffer.from(read('engine/index.html').toString().replace(/{{(\w+)}}/g, (_, key) => fields[key]));
}

// The gzipped page inside a built worker, in base64.
export const packedPage = worker =>
  JSON.parse(worker.match(/^function bundledFiles\(\) { return (.*); }$/m)[1])['index.html'];

// gzip bytes vary with the zlib version and CPU, and CI compares its own rebuild byte for byte.
// Keep the copy in the last worker while it still unpacks to this page.
function packPage(page, file) {
  try {
    const packed = packedPage(readFileSync(file, 'utf8'));
    if (gunzipSync(Buffer.from(packed, 'base64')).equals(page)) return packed;
  } catch {
    // There is no earlier worker, or its copy does not unpack.
  }
  return gzipSync(page, { level: 9 }).toString('base64');
}

export function buildShell(id, dir = areasDir, legacy = false, site = null) {
  const areaFile = file => readFileSync(join(dir, id, file));
  let js = areaFile('data.js').toString();
  const data = JSON.parse(js.slice('window.DATA='.length, -1));
  if (data.id !== id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) throw Error('区域 id 错误 ' + id);
  if (data.v5 !== null || data.cachePrefix !== 'cm-' + id)
    throw Error('缓存前缀与区域不符，请重新生成 ' + id);
  if (legacy) {
    if (id !== 'redrock') throw Error('旧网址仅供 redrock 使用');
    data.cachePrefix = 'rr';
    data.v5 = 'rr-shell-v5';
    js = 'window.DATA=' + JSON.stringify(data) + ';';
  }
  const hosts = new Set(Object.values(data.sources).map(s => new URL(s.url).hostname));
  for (const c of data.crags) {
    for (const item of [c, ...c.sectors, ...c.sectors.flatMap(s => s.routes)])
      for (const photo of item.ph) if (URL.canParse(photo.u) && /^https?:\/\//i.test(photo.u)) hosts.add(new URL(photo.u).hostname);
  }
  const template = pageTemplate(data);
  const { assets } = inspectShell(template, false);
  const parts = [];
  let offset = 0;
  for (const [file, el] of assets) {
    const tag = file.endsWith('.css') ? 'style' : 'script';
    const source = file === 'data.js' ? js.replaceAll('<', '\\u003c')
      : read('engine/' + file).toString().replace(new RegExp('</' + tag, 'gi'), '<\\/' + tag);
    parts.push(template.subarray(offset, el.start).toString(), `<${tag} data-shell="${file}">\n${source}\n</${tag}>`);
    offset = el.end;
  }
  parts.push(template.subarray(offset).toString());
  const html = parts.join('');
  inspectShell(Buffer.from(html), true);
  const output = { 'index.html': Buffer.from(html), 'manifest.json': Buffer.from(manifest(data)) };
  for (const n of sizes) output[`icon-${n}.png`] = areaFile(`icon-${n}.png`);
  const saved = {}, files = {};
  for (const [file, bytes] of Object.entries(output)) {
    files[file] = 'sha256-' + digest(bytes);
    saved[file] = file === 'index.html' ? packPage(bytes, site && join(site, id, 'sw.js'))
      : bytes.toString(file.endsWith('.png') ? 'base64' : 'utf8');
  }
  const version = createHash('sha256').update(JSON.stringify(files)).digest('hex');
  const worker = `{ /* Generated by scripts/build-shell.mjs */
const PREFIX = ${JSON.stringify(data.cachePrefix)};
${legacy ? `const V5 = ${JSON.stringify(data.v5)};\n${read('engine/sw-v5.js')}` : 'const migration = null;'}
const DATA_HOSTS = ${JSON.stringify([...hosts])};
const SHELL = ${JSON.stringify(data.cachePrefix + '-shell-' + version)};
const FILES = ${JSON.stringify(files, null, 2)};
${read('engine/sw.js')}
function bundledFiles() { return ${JSON.stringify(saved)}; }
}
`;
  output['sw.js'] = Buffer.from(worker);
  return { output, data };
}

const kinds = {
  sport:['运动','Sport'], trad:['传统','Trad'], mixed:['混合保护','Mixed'], tr:['顶绳','Top-rope'],
  boulder:['抱石','Boulder'], aid:['器械','Aid'], other:['其他','Other'],
};
export function buildHome(areas, dir = areasDir) {
  for (const {id,order} of areas) {
    if (order !== undefined && (!Number.isInteger(order) || Math.abs(order) > 1000000))
      throw Error(id + ' 的 order 必须是 -1000000 到 1000000 之间的整数');
  }
  const ordered = [...areas].sort((a,b) => (a.order ?? Infinity) - (b.order ?? Infinity) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const links = ordered.map(a => {
    const icon = readFileSync(join(dir, a.id, 'icon-180.png')).toString('base64');
    const counts = new Map();
    for (const c of a.crags) for (const s of c.sectors) for (const { k } of s.routes)
      counts.set(k, (counts.get(k) || 0) + 1);
    const labels = ['zh','en'].map((lang,i) => {
      const label = value => escape(value?.[lang] || plain(value));
      const stats = Object.keys(kinds).filter(k => counts.has(k))
        .map(k => `<span class="count">${kinds[k][i]} ${counts.get(k)}</span>`).join('');
      return `<span lang="${lang}"><strong>${label(a.name)}</strong><small>${label(a.place)}</small><small>${stats}</small></span>`;
    });
    return `<a href="./${a.id}/" style="--accent:${escape(a.accent)}"><img width="64" height="64" alt="" src="data:image/png;base64,${icon}">${labels.join('')}</a>`;
  });
  return read('home/index.html').toString().replace('{{links}}', () => links.join('\n'));
}

export function writeSite(dir = areasDir, site = siteDir) {
  const areas = [];
  const ids = areaIds(dir);
  if (existsSync(site)) {
    const stale = readdirSync(site, { withFileTypes: true }).filter(d => d.isDirectory() && !ids.includes(d.name));
    if (stale.length) throw Error('发布目录中存在已撤下的区域，请人工核对 ' + stale.map(d => join(site, d.name)).join(', '));
  }
  for (const id of ids) {
    const { output, data } = buildShell(id, dir, false, site);
    if (areas.some(a => a.cachePrefix === data.cachePrefix)) throw Error('重复的区域缓存前缀 ' + id);
    areas.push(data);
    mkdirSync(join(site, id), { recursive: true });
    for (const [name, bytes] of Object.entries(output)) writeFileSync(join(site, id, name), bytes);
  }
  writeFileSync(join(site, 'index.html'), buildHome(areas, dir));
}

function destination(path) {
  return existsSync(path) ? realpathSync(path) : join(destination(dirname(path)), basename(path));
}

export function legacyDirectory(path) {
  const dir = destination(resolve(path)), site = destination(resolve(siteDir));
  if (dir === site || dir.startsWith(site + sep)) throw Error('--legacy 不能写入系列 site 目录');
  return dir;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (!args.length) writeSite();
  else if (args.length === 4 && args[0] === '--legacy' && args[1] === 'redrock' && args[2] === '--out' && args[3]) {
    const dir = legacyDirectory(args[3]);
    const { output } = buildShell(args[1], areasDir, true);
    mkdirSync(dir, { recursive: true });
    for (const [name, bytes] of Object.entries(output)) writeFileSync(join(dir, name), bytes);
  } else throw Error('用法：node scripts/build-shell.mjs [--legacy redrock --out <目录>]');
}
