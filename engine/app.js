(function () {
'use strict';
const D = window.DATA;
const $ = (s, r) => (r || document).querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function lines(text) {
  let step = 0;
  return esc(text).replace(/[ \t]*[①-⑳]/g, (n,i,s) =>
    ++step > 1 && i && s[i-1] !== '\n' ? '\n'+n.trim() : n).replace(/\r?\n/g, '<br>');
}
const rich = text => lines(text).replace(/&lt;(\/?b)&gt;/g, '<$1>');
const ZONE = Object.fromEntries(D.zones.map(p => [p.key, p]));
const CRAG = Object.fromEntries(D.crags.map(c => [c.key, c]));
const I18N = {
  "zh": {
    "zh": "中文",
    "en": "English",
    "choose": "选停车点",
    "parking": "{0} 个停车点",
    "allParking": "全部停车点",
    "cluster": "这里有 {0} 个停车点",
    "info": "须知",
    "offline": "须知与离线",
    "recommended": "推荐线路",
    "walls": "推荐岩壁",
    "rocks": "推荐石头",
    "routes": "推荐线路",
    "tradTab": "传统与多段",
    "map": "‹ 地图",
    "close": "关闭",
    "expand": "展开",
    "collapse": "收起",
    "filters": "筛选",
    "type": "类型",
    "sport": "运动",
    "trad": "传统",
    "mixed": "混合保护",
    "tr": "顶绳",
    "boulder": "抱石",
    "aid": "器械",
    "other": "其他",
    "sportType": "运动攀",
    "tradType": "传统攀",
    "sLimit": "运动上限",
    "tLimit": "传统上限",
    "bLimit": "抱石上限",
    "unset": "未设",
    "lower": "降低上限",
    "raise": "提高上限",
    "pitch": "段数",
    "on": "不限",
    "off": "只看单段",
    "only": "只看多段",
    "multi": "多段",
    "single": "单段",
    "show": "显示",
    "topOnly": "仅高评分",
    "pick": "高评分",
    "good": "接近上限",
    "warm": "较容易",
    "out": "范围外",
    "can": "上限内",
    "all": "全部",
    "reset": "重置",
    "conditions": "{0} 类",
    "plus": "＋",
    "unsetSummary": "传统未设",
    "showAll": "查看全部 ›",
    "allRoutes": "查看全部 {0} 条",
    "allProblems": "查看全部 {0} 条",
    "boulderLink": "在 Mountain Project 上看这块石头 ↗（需联网）",
    "wallLink": "在 Mountain Project 上看这面岩壁 ↗（需联网）",
    "routeResults": "查看 {0} 条线",
    "problemResults": "查看 {0} 条线",
    "firstPlaces": "只列前 {0} 处",
    "photoCredit": "照片来自 Mountain Project，版权归拍摄者",
    "results": "查看 {0} 处岩壁 · {1} 条线",
    "problems": "查看 {0} 块石头 · {1} 条线",
    "rules": "上限内指类型和段数符合所选条件、难度不超过上限。其余线路、难度不明或上限未设的线路归入范围外。上限内达到 2.75 星且至少 5 票的线路和编辑推荐列为高评分，保护评级 R、X 除外。",
    "near": "{0}：{1} 到 {2} 算接近上限，更低算较容易。",
    "tradUnset": "传统上限未设",
    "aidReason": "器械攀登",
    "otherReason": "其他攀登类型",
    "notSelected": "类型没选",
    "unknown": "难度不明",
    "over": "超出 {0}",
    "places": "显示 {0} 处 · 共 {1} 处",
    "allWalls": "{0} 处岩壁",
    "allRocks": "{0} 处石头",
    "allPlaces": "{0} 处",
    "tradCount": "传统 {0} 条 · 上限未设",
    "noneMatch": "当前筛选下 0 条 · 共 {0} 条",
    "solo": "其他",
    "bRules": "上限内指难度不超过抱石上限。超出上限或难度不明的线路归入范围外。上限内达到 2.75 星且至少 5 票的线路和编辑推荐列为高评分，保护评级 R、X 除外。",
    "order": "按步行路程从近到远编号",
    "matches": "上限内 {0} 条",
    "starCount": "★ {0} 条",
    "more": "另有 {0} 处不符合当前筛选",
    "hintTrad": "{0} 处岩壁有传统攀，设了传统上限才给推荐",
    "empty": "没有符合当前筛选的线路",
    "walk": "步行 {0} 分钟",
    "meters": "{0} 米",
    "startTrail": "起步 {0}无路",
    "offTrail": "末段 {0}无路",
    "counts": "上限内 {0} · 共 {1} 条",
    "find": "找线 ›",
    "way": "走法",
    "hideWay": "收起走法",
    "legend": "青色实线是有记录的小路，粉色虚线只表示方向。",
    "sequence": "面向岩壁从左到右 · 只表示次序",
    "around": "绕石头看 · 只表示次序",
    "wallPhoto": "岩壁照片 · 点开放大",
    "rockPhoto": "石头照片 · 点开放大",
    "photo": "照片",
    "pitches": "{0} 段",
    "rope": "岩壁",
    "combined": "查看 {0} 处 · {1} 条线",
    "sourceOrder": "按资料顺序",
    "unverifiedNotes": "说明未核实",
    "browseTrad": "传统上限未设，传统线只供查阅",
    "settings": "去设置 ›",
    "pitchShort": "{0} 段",
    "votes": "★ {0}（{1} 票）",
    "unrated": "暂无评分",
    "rating": "保护评级 {0}",
    "long": "长线，核对绳长",
    "noDescent": "多段：下撤方式未核实",
    "unverified": "未核实",
    "gear": "器材",
    "descent": "下撤",
    "time": "耗时",
    "sun": "日照",
    "loc": "起步位置",
    "number": "第 {0} 段",
    "left": "左边",
    "right": "右边",
    "mp": "在 Mountain Project 上看 ↗（需联网）",
    "fa": "首攀：",
    "source": "来源",
    "checked": "查证于 {0}",
    "credits": "线路资料、评分和照片来自 Mountain Project，照片版权归各拍摄者。",
    "disclaimer": "地图和线路资料仅供参考，请按现场情况判断。",
    "before": "出发前",
    "onsite": "到了现场",
    "saved": "已离线",
    "notSaved": "离线地图未下载",
    "tiles": "底图与地形",
    "photos": "照片",
    "download": "下载离线地图",
    "complete": "补齐缺少的 {0} 项",
    "missing": "还差 {0} 项",
    "retry": "重试",
    "checking": "正在检查…",
    "downloading": "下载中…",
    "unavailable": "离线地图还没准备好，请联网后重试。",
    "storageFull": "手机存储空间不够，还缺 {0} 项。清出空间后再点重试。",
    "unsupported": "此浏览器无法保存离线地图。",
    "install": "先在 Safari 点分享，添加到主屏幕，从主屏幕打开后再下载。",
    "verify": "下完后开飞行模式再打开一次确认。",
    "photoRule": "预存全部照片。",
    "three": "3D",
    "two": "2D",
    "loading": "加载",
    "terrain": "正在加载地形",
    "failed3d": "地形未显示，已回到二维。请联网或下载离线地图。",
    "noTerrain": "缺少地形数据。请联网或补齐离线地图。",
    "gesture": "两指上下拖改变俯仰，旋转改变方向",
    "topo": "地形",
    "sat": "卫星",
    "maxZoom": "地形图最细到 {0} 级，再放大会变糊",
    "locate": "定位",
    "heading": "朝向",
    "nearby": "这里几个点挨得近，放大了，再点一次要去的那个",
    "directions": "北 东北 东 东南 南 西南 西 西北",
    "gps": "直线 {0} · {1}方向 · 定位精度 ±{2}",
    "noGPS": "这台设备不支持定位",
    "waiting": "正在等定位，首次可能要一分钟",
    "outside": "已定位，目前不在 {0} 范围内",
    "gpsTip": "再点一次，地图跟着手机转",
    "denied": "请在设置中允许定位",
    "noFix": "暂时拿不到定位，到开阔处再试",
    "noCompass": "无法使用指南针，请检查权限",
    "following": "地图会跟着手机转",
    "slowMap": "地图加载慢，名单和线路说明可以先用",
    "restoringMap": "地图正在恢复，名单和线路说明可以照常使用",
    "failedMap": "地图没能加载，名单和线路说明可以照常使用",
    "badPhotos": "有 {0} 张照片的地址无效，已跳过",
    "wc": "厕所",
    "north": "指北",
    "attribution": "地图署名",
    "mapName": "地图",
    "noTypes": "未选类型",
    "parkingWarning": "停车位置未核实",
    "otherParking": "其他停车点",
    "noTrail": "无步道记录，按文字走法 · 直线约 {0}",
    "direction": "粉色虚线只表示方向。",
    "oneSource": "只有一个来源，未交叉核实",
    "uncertain": "资料之间有出入或缺项，未能核实",
    "references": "依据：",
    "moreRoutes": "另有 {0} 条在当前筛选之外",
    "moreInSector": "本分区另有 {0} 条在当前筛选之外",
    "emptySector": "本分区没有符合当前筛选的线路",
    "allSectors": "‹ 全部分区",
    "sectorOrder": "面向岩壁从左到右 · 共 {0} 个分区 · {1} 条线",
    "sectorPosition": "第 {0} / {1} 分区",
    "estimate": "约 {0} MB"
  },
  "en": {
    "zh": "中文",
    "en": "English",
    "choose": "Choose a parking area",
    "parking": "{0} parking area{0:|s}",
    "allParking": "All parking",
    "cluster": "{0} parking areas here",
    "info": "Info",
    "offline": "Info & offline",
    "recommended": "Recommended",
    "walls": "Recommended crags",
    "rocks": "Recommended boulders",
    "routes": "Recommended routes",
    "tradTab": "Trad & multi-pitch",
    "map": "‹ Map",
    "close": "Close",
    "expand": "Expand",
    "collapse": "Collapse",
    "filters": "Filters",
    "type": "Type",
    "sport": "Sport",
    "trad": "Trad",
    "mixed": "Mixed",
    "tr": "Top-rope",
    "boulder": "Boulder",
    "aid": "Aid",
    "other": "Other",
    "sportType": "Sport",
    "tradType": "Trad",
    "sLimit": "Sport limit",
    "tLimit": "Trad limit",
    "bLimit": "Boulder limit",
    "unset": "Not set",
    "lower": "Lower limit",
    "raise": "Raise limit",
    "pitch": "Pitches",
    "on": "Any",
    "off": "Single-pitch",
    "only": "Multi-pitch",
    "multi": "Multi",
    "single": "Single",
    "show": "Show",
    "topOnly": "Top rated",
    "pick": "Top rated",
    "good": "Near your limit",
    "warm": "Easier",
    "out": "Out of range",
    "can": "Within limit",
    "all": "All",
    "reset": "Reset",
    "conditions": "{0} type{0:|s}",
    "plus": "/",
    "unsetSummary": "Trad not set",
    "showAll": "Show all ›",
    "allRoutes": "Show all {0} route{0:|s}",
    "allProblems": "Show all {0} problem{0:|s}",
    "boulderLink": "View this boulder on Mountain Project ↗ (online)",
    "wallLink": "View this crag on Mountain Project ↗ (online)",
    "routeResults": "View {0} route{0:|s}",
    "problemResults": "View {0} problem{0:|s}",
    "firstPlaces": "Only the first {0} are shown",
    "photoCredit": "Photo via Mountain Project © the photographer",
    "results": "View {0} crag{0:|s} · {1} route{1:|s}",
    "problems": "View {0} boulder{0:|s} · {1} problem{1:|s}",
    "rules": "Within limit includes routes at or below your limit with the selected types and pitch counts. All others, including unknown grades and unset limits, are out of range. Among routes within your limit, editor’s picks and those with at least 2.75 stars and 5 votes are top rated, except R and X.",
    "near": "{0}: {1} to {2} is near your limit. Lower grades are easier.",
    "tradUnset": "Trad limit not set",
    "aidReason": "Aid climbing",
    "otherReason": "Unsupported type",
    "notSelected": "Type not selected",
    "unknown": "Unknown grade",
    "over": "Above {0}",
    "places": "Showing {0} of {1}",
    "allWalls": "{0} {0:crag|crags}",
    "allRocks": "{0} {0:boulder|boulders}",
    "allPlaces": "{0} {0:place|places}",
    "tradCount": "{0} trad · Limit not set",
    "noneMatch": "0 match these filters · {0} total",
    "solo": "Other",
    "bRules": "Problems above your limit or with unknown grades are out of range. Among problems within your limit, editor’s picks and those with at least 2.75 stars and 5 votes are top rated, except R and X.",
    "order": "Numbered by walking distance, nearest first",
    "matches": "{0} within your limit",
    "starCount": "★ {0} top rated",
    "more": "{0} place{0:|s} filtered out",
    "hintTrad": "{0} {0:crag has|crags have} trad routes. Set a trad limit for recommendations",
    "empty": "No routes match these filters",
    "walk": "{0} min walk",
    "meters": "{0} m ({1} ft)",
    "startTrail": "First {0} off-trail",
    "offTrail": "Last {0} off-trail",
    "counts": "{0} within your limit · {1} total",
    "find": "Find routes ›",
    "way": "Approach",
    "hideWay": "Hide approach",
    "legend": "Solid cyan follows a mapped trail. Dashed pink shows direction only.",
    "sequence": "Facing the wall · Left to right only",
    "around": "Around the boulder · Order only",
    "wallPhoto": "Crag photos · Tap to enlarge",
    "rockPhoto": "Boulder photos · Tap to enlarge",
    "photo": "Photo",
    "pitches": "{0} pitches",
    "rope": "Crags",
    "combined": "View {0} place{0:|s} · {1} route{1:|s}",
    "sourceOrder": "Source order",
    "unverifiedNotes": "Unverified notes",
    "browseTrad": "Trad limit not set. Trad routes are for reference only.",
    "settings": "Set limit ›",
    "pitchShort": "{0}P",
    "votes": "★ {0} ({1} vote{1:|s})",
    "unrated": "Unrated",
    "rating": "Protection rating {0}",
    "long": "Long route, check rope length",
    "noDescent": "Multi-pitch: descent unverified",
    "unverified": "Unverified",
    "gear": "Gear",
    "descent": "Descent",
    "time": "Time",
    "sun": "Sun",
    "loc": "Start",
    "number": "Pitch {0}",
    "left": "Left",
    "right": "Right",
    "mp": "View on Mountain Project ↗ (online)",
    "fa": "First ascent: ",
    "source": "Source",
    "checked": "Checked {0}",
    "credits": "Route data, ratings and photos from Mountain Project. Photos belong to their creators.",
    "disclaimer": "Map and route information is for reference. Check conditions on site.",
    "before": "Before you go",
    "onsite": "On site",
    "saved": "Available offline",
    "notSaved": "Maps not downloaded",
    "tiles": "Maps & terrain",
    "photos": "Photos",
    "download": "Download offline maps",
    "complete": "Download {0} missing item{0:|s}",
    "missing": "{0} item{0:|s} missing",
    "retry": "Retry",
    "checking": "Checking…",
    "downloading": "Downloading…",
    "unavailable": "Offline maps are not ready. Connect and try again.",
    "storageFull": "Not enough storage on this phone. {0} item{0:|s} still missing. Free up space, then tap Retry.",
    "unsupported": "This browser cannot save offline maps.",
    "install": "In Safari, tap Share, then Add to Home Screen. Open from the Home Screen before downloading.",
    "verify": "After downloading, reopen in airplane mode to check.",
    "photoRule": "Includes all photos.",
    "three": "3D",
    "two": "2D",
    "loading": "Loading",
    "terrain": "Loading terrain",
    "failed3d": "Back to 2D. Connect or download offline maps for terrain.",
    "noTerrain": "Terrain unavailable. Connect or complete the offline download.",
    "gesture": "Drag two fingers up or down to tilt. Twist to rotate.",
    "topo": "Topo",
    "sat": "Satellite",
    "maxZoom": "Topo detail ends at zoom {0}",
    "locate": "Locate",
    "heading": "Heading",
    "nearby": "Zoomed in on overlapping points. Tap again to choose.",
    "directions": "N NE E SE S SW W NW",
    "gps": "{0} straight line · {1} · Accuracy ±{2}",
    "noGPS": "Location unavailable on this device",
    "waiting": "Waiting for location. This can take a minute.",
    "outside": "Located outside {0}",
    "gpsTip": "Tap again to follow your heading",
    "denied": "Allow location access in Settings",
    "noFix": "No location fix. Try in an open area.",
    "noCompass": "Compass unavailable. Check permissions.",
    "following": "Following your heading",
    "slowMap": "The map is slow to load. Lists and route notes still work.",
    "restoringMap": "Restoring the map. Lists and route notes still work.",
    "failedMap": "The map couldn’t load. Lists and route notes still work.",
    "badPhotos": "Skipped {0} {0:photo|photos} with invalid addresses.",
    "wc": "Toilets",
    "north": "Reset bearing to north",
    "attribution": "Map attribution",
    "mapName": "Map",
    "noTypes": "No types selected",
    "parkingWarning": "Parking location unverified",
    "otherParking": "Other parking",
    "noTrail": "No mapped trail. Follow the written directions · About {0} in a straight line",
    "direction": "Dashed pink shows direction only.",
    "uncertain": "Sources disagree or lack details. These notes could not be verified.",
    "oneSource": "These notes come from a single source and have not been cross-checked.",
    "references": "Sources: ",
    "moreRoutes": "{0} more route{0:|s} outside your filters",
    "moreInSector": "{0} more route{0:|s} in this sector outside your filters",
    "emptySector": "No routes in this sector match these filters",
    "allSectors": "‹ All sectors",
    "sectorOrder": "Facing the wall · Left to right · {0} sectors · {1} routes",
    "sectorPosition": "Sector {0} of {1}",
    "estimate": "About {0} MB"
  }
};
function preference(key, old, valid = Boolean) {
  try {
    for (const name of [key, old]) {
      if (!name) continue;
      const value = localStorage.getItem(name);
      if (value !== null && valid(value)) return value;
    }
  } catch {}
  return null;
}
function save(key, value) { try { localStorage.setItem(key, value); } catch {} }
let lang = preference('cm-lang');
if (!Object.hasOwn(I18N, lang)) lang = window.navigator?.language?.startsWith('zh') ? 'zh' : 'en';
const t = (key, ...args) => I18N[lang][key]
  .replace(/\{(\d+):([^|]*)\|([^}]*)\}/g, (_, i, one, many) => args[i] === 1 ? one : many)
  .replace(/\{(\d+)\}/g, (_, i) => args[i]);
const local = v => (typeof v === 'object' && v ? v[lang] || v.zh || v.en : v) || '';
function nameOf(c) {
  const name = c.zh || c.en || c.name;
  return lang === 'en' ? name.replace(/（[^（）]*\p{Script=Han}[^（）]*）$/u,'') : name;
}
const isB = c => c.kind === 'boulder';
const walk = c => t('walk', local(c.walk).match(/\d+(?:–\d+)?/)[0]);
const meters = (m, ft = Math.round(m / .3048)) => t('meters', Math.round(m), ft);
const length = ft => ft ? meters(ft * .3048, ft) : '';
const join = parts => parts.filter(Boolean).join(' · ').replace(/） · /g,'）· ');
const trad = r => r.k === 'trad' || r.k === 'mixed';
const type = r => trad(r) ? 'trad' : r.k;
const routes = c => c.sectors.flatMap(s => s.routes);
const allRoutes = D.crags.flatMap(routes);
const types = ['sport', 'trad', 'tr'].filter(k => allRoutes.some(r => type(r) === k));
const S = { view: 'drive', crag: null, d3: false, base: 'sat', me: null, heading: null, follow: false, sector: 0, expanded: true };
const SSTEP = ['5.7', '5.8', '5.9', '5.10a', '5.10b', '5.10c', '5.10d', '5.11a', '5.11b', '5.11c', '5.11d', '5.12a', '5.12b', '5.12c', '5.12d', '5.13a'];
const SVAL = SSTEP.map(g => { const m = /5\.(\d+)([a-d])?/.exec(g); return +m[1] + (m[2] ? 'abcd'.indexOf(m[2]) / 4 : 0); });
const CAP_KEYS = { s: 'cm-cap-sport', t: 'cm-cap-trad', b: 'cm-cap-boulder' };
const limits = { s: SSTEP.length - 1, t: SSTEP.length - 1, b: 12 };
const minCap = k => k === 't' ? -1 : 0;
const mixedProblems = new WeakSet(D.zones.filter(z => !isB(z)).flatMap(z =>
  D.crags.filter(c => c.zone === z.key).flatMap(routes).filter(r => r.k === 'boulder')));
const defaults = () => ({ boulder:'on', s: 6, t: -1, b: 4, types: ['sport', 'trad'], mp: 'on', show: 'pick' });
let filters = defaults();
for (const [k, key] of Object.entries(CAP_KEYS)) {
  const v = preference(key, { s: 'rr-scap', b: 'rr-vcap' }[k],
    raw => /^-?\d+$/.test(raw) && +raw >= minCap(k) && +raw <= limits[k]);
  if (v !== null) filters[k] = +v;
}
const savedTypes = preference('cm-types', null, v => v === 'none' || v.split(',').every(k => ['sport','trad','tr'].includes(k)));
if (savedTypes) filters.types = savedTypes === 'none' ? [] : [...new Set(savedTypes.split(','))];
filters.boulder = preference('cm-boulder',null,v => ['on','off'].includes(v)) ?? filters.boulder;
filters.mp = preference('cm-mp', 'rr-mp', v => ['on','off','only'].includes(v)) ?? filters.mp;
filters.show = preference('cm-cf', 'rr-cf', v => ['all','can','pick'].includes(v)) ?? filters.show;
const capName = (f, k) => k === 'b' ? 'V' + f.b : SSTEP[f[k]] || t('unset');
const nearIndex = (f, k) => k === 'b' ? Math.max(0, f.b - 1) : SVAL.findIndex(v => v >= SVAL[f[k]] - 1.75);
function classify(r, f) {
  const b = r.k === 'boulder', k = b ? 'b' : trad(r) ? 't' : 's';
  const grade = b ? r.vn : r.gn, cap = b ? f.b : SVAL[f[k]];
  const why = r.k === 'aid' ? t('aidReason') : r.k === 'other' ? t('otherReason')
    : b && mixedProblems.has(r) && f.boulder === 'off' ? t('notSelected')
    : !b && !f.types.includes(type(r)) ? t('notSelected')
    : !b && f.mp === 'off' && r.p > 1 ? t('off')
    : !b && f.mp === 'only' && r.p === 1 ? t('only')
    : k === 't' && f.t < 0 ? t('tradUnset')
    : grade == null ? t('unknown') : grade > cap ? t('over', capName(f, k)) : '';
  if (why) return { tier: 'out', why };
  const pick = !['R', 'X'].includes(r.x) && (r.note?.pick === true || (r.s >= 2.75 && r.v >= 5));
  const near = nearIndex(f, k);
  return { tier: pick ? 'pick' : grade >= (b ? near : SVAL[near]) ? 'good' : 'warm', why };
}
const visible = (r, f = filters) => f.show === 'all' || (f.show === 'can' ? r.tier !== 'out' : r.tier === 'pick');
// Only following a recommendation saves the tab's implicit selection.
function effectiveFilters(f = filters, tab) {
  if (tab === 'boulder') return f.boulder === 'on' ? f : {...f,boulder:'on'};
  if (tab && !f.types.includes(tab)) return {...f,types:[...f.types,tab]};
  return f;
}
function applyCap() {
  const f = effectiveFilters();
  for (const c of D.crags) {
    c.count = { pick: 0, matches: 0, total: 0, visible: 0 };
    for (const r of routes(c)) {
      Object.assign(r, classify(r, f));
      c.count.total++;
      if (r.tier === 'pick') c.count.pick++;
      if (r.tier !== 'out') c.count.matches++;
      if (visible(r)) c.count.visible++;
    }
  }
}
applyCap();
function scopedRoute(r, f) {
  return f === filters ? r : {...r,...classify(r,f)};
}
const shown = c => c.key === S.crag || c.count.visible > 0;

/* ---------------- tiles ---------------- */
const SRC = Object.fromEntries(Object.entries(D.sources).map(([key, source]) =>
  [key, (z, x, y) => source.url.replaceAll('{z}', z).replaceAll('{x}', x).replaceAll('{y}', y)]));
function raster(key) {
  const { url, maxZoom, attribution } = D.sources[key];
  return { type: key === 'dem' ? 'raster-dem' : 'raster', tiles: [url], tileSize: 256,
    minzoom: D.map.minZoom, maxzoom: maxZoom, attribution: esc(local(attribution)) };
}
const { boxes: BOX, plan: PLAN } = D.offline;
const lon2x = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z);
const lat2y = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * 2 ** z); };
function canonical(value) {
  if (!/^https?:\/\//i.test(value)) return null;
  try {
    const url = new URL(value);
    url.hash = '';
    return url.href;
  } catch { return null; }
}
const validPhotos = list => list.filter(p => canonical(p?.u));
function invalidPhotoCount() {
  let invalid = 0;
  for (const c of D.crags) {
    for (const item of [c,...c.sectors,...routes(c)]) {
      for (const p of item.ph) {
        if (canonical(p?.u)) return 0;
        invalid++;
      }
    }
  }
  return invalid;
}
let tileList;
function tileManifest() {
  if (tileList) return tileList;
  const out = new Map();
  for (const [src, box, z0, z1] of PLAN) {
    const [s, w, n, e] = BOX[box];
    for (let z = z0; z <= z1; z++)
      for (let x = lon2x(w, z); x <= lon2x(e, z); x++)
        for (let y = lat2y(n, z); y <= lat2y(s, z); y++) {
          const url = canonical(SRC[src](z, x, y));
          if (url && !out.has(url)) out.set(url, {sat:25,topo:30,dem:60}[src]);
        }
  }
  return tileList = out;
}
const tileUrls = () => [...tileManifest().keys()];
let photoList;
function photoUrls() {
  if (photoList) return photoList;
  const out = new Set(), tiles = tileManifest();
  function add(list) {
    for (const p of list) {
      const url = canonical(p?.u);
      if (url && !tiles.has(url)) out.add(url);
    }
  }
  for (const c of D.crags) {
    add(c.ph);
    for (const s of c.sectors) {
      add(s.ph);
      for (const r of s.routes) add(r.ph);
    }
  }
  return photoList = [...out];
}
const goneKey = D.cachePrefix+'-gone';
let gonePhotos = new Set();
try {
  const urls = JSON.parse(preference(goneKey));
  if (Array.isArray(urls) && urls.every(url => typeof url === 'string' && canonical(url) === url))
    gonePhotos = new Set(urls);
} catch {}
const offlinePhotos = () => photoUrls().filter(url => !gonePhotos.has(url));
function offlineSize() {
  const kb = [...tileManifest().values()].reduce((a,b) => a+b,0) + offlinePhotos().length * 35;
  return t('estimate', Math.round(kb / 10000) * 10);
}
const TILE_CACHE = D.cachePrefix + '-data-v1';

/* ---------------- map ---------------- */
const lineFC = feats => ({ type: 'FeatureCollection', features: feats });
const line = (coords, props) => ({ type: 'Feature', properties: props || {}, geometry: { type: 'LineString', coordinates: coords } });
const approachFC = lineFC(D.crags.flatMap(c => ['trail', 'off', 'start']
  .filter(kind => c.approach[kind]?.length >= 2)
  .map(kind => line(c.approach[kind], { key: c.key, kind:kind === 'start' ? 'off' : kind }))));
const driveFC = lineFC(Object.values(D.drive.legs).map(leg => line(leg.line, { exit: leg.exit })));

let map, mapReady = false, manualCamera = false;
const scaleWidth = 100;
function createMap() {
  const map = new maplibregl.Map({
    container: 'map',
    style: {
      version: 8,
      sources: {
        sat: raster('sat'), topo: raster('topo'), dem: { ...raster('dem'), encoding: 'terrarium' },
        roads: { type: 'geojson', data: D.roads },
        trails: { type: 'geojson', data: D.trails, attribution: '© OpenStreetMap' },
        drive: { type: 'geojson', data: driveFC },
        approach: { type: 'geojson', data: approachFC },
        acc: { type: 'geojson', data: lineFC([]) },
      },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#d9cbb8' } },
        { id: 'sat', type: 'raster', source: 'sat' },
        { id: 'topo', type: 'raster', source: 'topo', layout: { visibility: 'none' } },
        { id: 'roads-c', type: 'line', source: 'roads', paint: { 'line-color': '#000', 'line-opacity': 0.45, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, ['case',['get','major'],2,1], 16, ['case',['get','major'],9,4]] }, layout: { 'line-cap': 'round', 'line-join': 'round' } },
        { id: 'roads', type: 'line', source: 'roads', paint: { 'line-color': '#fff', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, ['case',['get','major'],1,0.5], 16, ['case',['get','major'],6,2]] }, layout: { 'line-cap': 'round', 'line-join': 'round' } },
        { id: 'drive-out', type: 'line', source: 'drive', filter: ['==', ['get', 'exit'], true], paint: { 'line-color': '#7a7a7a', 'line-width': 4, 'line-dasharray': [2, 1.5] } },
        { id: 'drive-in', type: 'line', source: 'drive', filter: ['!=', ['get', 'exit'], true], paint: { 'line-color': '#ffd21f', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 4, 16, 8] }, layout: { 'line-cap': 'round', 'line-join': 'round' } },
        { id: 'trails-c', type: 'line', source: 'trails', minzoom: 13, paint: { 'line-color': '#000', 'line-opacity': 0.55, 'line-width': 4 }, layout: { 'line-cap': 'round' } },
        { id: 'trails', type: 'line', source: 'trails', minzoom: 13, paint: { 'line-color': '#fff', 'line-width': 2, 'line-dasharray': [2, 1.2] } },
        { id: 'ap-c', type: 'line', source: 'approach', filter: ['==', ['get', 'key'], ''], paint: { 'line-color': '#000', 'line-width': 9, 'line-opacity': 0.6 }, layout: { 'line-cap': 'round', 'line-join': 'round' } },
        { id: 'ap-trail', type: 'line', source: 'approach', filter: ['==', ['get', 'key'], ''], paint: { 'line-color': '#00e5ff', 'line-width': 5 }, layout: { 'line-cap': 'round', 'line-join': 'round' } },
        { id: 'ap-off', type: 'line', source: 'approach', filter: ['==', ['get', 'key'], ''], paint: { 'line-color': '#ff4fd8', 'line-width': 5, 'line-dasharray': [1, 1.2] } },
        { id: 'acc', type: 'fill', source: 'acc', paint: { 'fill-color': '#1f6fff', 'fill-opacity': 0.15 } },
      ],
    },
    center: D.map.center, zoom: D.map.zoom, minZoom: D.map.minZoom, maxZoom: 20.5, maxPitch: 70, maxTileCacheSize: 120,
    maxBounds: D.map.maxBounds,
    trackResize: false, attributionControl: false, dragRotate: true, pitchWithRotate: true,
  });
  map.addControl(new maplibregl.NavigationControl({ showZoom: false, visualizePitch: true }), 'top-left');
  map.addControl(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: scaleWidth }), 'top-left');
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'top-left');
  const attribution = $('#map .maplibregl-ctrl-attrib');
  // Set compact mode before the first source attribution arrives so MapLibre keeps the details closed.
  attribution.classList.add('maplibregl-compact');
  attribution.classList.remove('maplibregl-compact-show');
  attribution.open = false;
  return map;
}

const errs = [];
window.addEventListener('error', e => { if (errs.length < 60) errs.push('js: ' + e.message); });
/* markers */
const whenReady = fn => (...args) => { if (mapReady) return fn(...args); };
const cragMarkers = {}, subscriptions = [];
const listen = (event,fn) => subscriptions.push(map.on(event,fn));
let markerClicks = new AbortController();
function mk(cls, text, lngLat, onClick, anchor) {
  const e = el(onClick ? 'button' : 'div', 'mk ' + cls, '<span>' + esc(text) + '</span>');
  if (onClick) e.addEventListener('click', whenReady(ev => { ev.stopPropagation(); onClick(); }), {signal:markerClicks.signal});
  return new maplibregl.Marker({ element: e, anchor: anchor || 'bottom' }).setLngLat(lngLat).addTo(map);
}
// Crags and boulders sit close together: zoomed out they show as numbered dots (same numbers as the list,
// counted per parking lot from the nearest).
const NUM = {};
D.zones.forEach(p => D.crags.filter(c => c.zone === p.key).forEach((c, i) => { NUM[c.key] = i + 1; }));
const numTag = c => `<i class="no">${NUM[c.key]}</i>`;
// A tapped dot that sits on top of other visible dots may not be the one meant: zoom in on that spot instead of opening it.
function tapMarker(item, marker, neighbors, open) {
  const box = m => {
    const r = m.getElement().getBoundingClientRect();
    return [r.left,r.top,r.right,r.bottom];
  };
  const mine = box(marker);
  const crowd = neighbors.filter(m => m !== marker && m.getElement().style.display !== 'none' && hit(mine, box(m)));
  if (!crowd.length || map.getZoom() >= 19.5) return open(item.key);
  const center = [item.lng,item.lat], point = map.project(center);
  // Zoom far enough to separate even a dense stack of compact targets.
  const separation = Math.min(...crowd.map(m => {
    const p = map.project(m.getLngLat());
    return Math.max(Math.abs(point.x-p.x),Math.abs(point.y-p.y));
  }));
  const zoom = Math.min(20, map.getZoom() + Math.max(1.5,Math.log2(48/separation)));
  // The map container already ends at the card. Only its internal padding is left.
  const {left,right,top,bottom} = pad();
  const offset = [(left-right)/2,(top-bottom)/2];
  if (S.d3) goTo(center, zoom); else map.easeTo({center,zoom,offset});
  toast(t('nearby'));
}
function tapCrag(c) {
  if (c.key !== S.crag) tapMarker(c, cragMarkers[c.key], Object.values(cragMarkers), selectCrag);
}
const GROUP_AFTER = 10;
const lots = [];
let gates = [], landmarks = [];
function localizeMap() {
  if (!mapReady) return;
  for (const [selector,key] of [['.maplibregl-ctrl-compass','north'],['.maplibregl-ctrl-attrib-button','attribution'],['.maplibregl-canvas','mapName']]) {
    const e = $(selector);
    if (e) { e.setAttribute('aria-label',t(key)); e.title = t(key); }
  }
  D.zones.forEach((p, i) => {
    const e = lots[i].getElement();
    parkingLabel(i, [p]);
    e.style.display = '';
    e.dataset.width = e.offsetWidth;
  });
  D.drive.markers.forEach((m,i) => $('span', gates[i].getElement()).textContent = local(m.label));
  D.marks.forEach((m,i) => { if (m.k === 'wc') $('span', landmarks[i].getElement()).textContent = t('wc'); });
  D.crags.forEach(c => {
    delete LBL[c.key];
    const e = cragMarkers[c.key].getElement();
    $('.l', e).textContent = nameOf(c);
    e.setAttribute('aria-label', nameOf(c));
  });
}
const parkingGroups = [];
function parkingLabel(i, members) {
  const e = lots[i].getElement(), n = members.length, p = D.zones[i];
  parkingGroups[i] = members;
  e.classList.remove('compact');
  e.classList.toggle('cluster', n > 1);
  e.innerHTML = n > 1 ? `<span>P ${n}</span>` : `<span>P<b> ${esc(local(p.short))}</b></span>`;
  e.setAttribute('aria-label', n > 1 ? t('cluster',n) : local(p.short));
}
function fitCluster(members, onTap = false) {
  const points = members.map(p => [p.lng,p.lat]), maxZoom = map.getMaxZoom(), padding = pad();
  if (onTap) {
    // A new group can absorb nearby lots and move its center outside the frame.
    // Include those lots before deciding whether zooming will actually split the group.
    const included = new Set(members);
    for (;;) {
      const camera = map.cameraForBounds(boundsFor(points), {maxZoom,padding});
      if (!camera || camera.zoom < map.getZoom() + .5) return false;
      const groups = groupsAt(camera.zoom).filter(g => g.members.some(p => members.includes(p)));
      if (groups.length < 2) return false;
      const extra = groups.flatMap(g => g.members).filter(p => !included.has(p));
      if (!extra.length) break;
      for (const p of extra) { included.add(p); points.push([p.lng,p.lat]); }
    }
  }
  fit(points,maxZoom,null,padding);
  return true;
}
// The north-up fit only translates Mercator pixels. Translation does not
// change collisions. Include nearby lots in the same merge pass as on screen.
function groupsAt(zoom) {
  const scale = 512 * 2 ** zoom;
  return parkingLayout(([lng,lat]) => {
    const {x,y} = maplibregl.MercatorCoordinate.fromLngLat([lng,lat]);
    return {x:x*scale,y:y*scale};
  });
}
function tapParking(i) {
  const members = parkingGroups[i];
  if (members.length === 1) return setView(members[0].key);
  if (fitCluster(members,true)) return;
  rememberCard();
  S.cluster = D.zones.filter(p => members.includes(p));
  S.expanded = true;
  renderCard();
  $('#cardBody h2').focus({preventScroll:true});
}
function parkingLayout(project) {
  // Reserve compact targets first. Merging changes both the center and width,
  // so check the new target again before allowing any full names.
  function group(i,members) {
    const mean = key => members.reduce((sum,p) => sum+p[key],0)/members.length;
    const lng = mean('lng'), lat = mean('lat');
    return {i,members,lng,lat,anchor:'center',box:boxAt({lng,lat,anchor:'center'},[members.length > 1 ? 58 : 46,46],project)};
  }
  const groups = [];
  D.zones.forEach((p,i) => {
    let next = group(i,[p]), j;
    while ((j = groups.findIndex(g => hit(g.box,next.box))) >= 0) {
      const [other] = groups.splice(j,1);
      next = group(other.i,other.members.concat(next.members));
    }
    groups.push(next);
  });
  return groups;
}
function labelParking(frame = mapFrame()) {
  const groups = parkingLayout();
  const placed = [];
  const fits = box => inside(box,frame) && !placed.some(r => hit(r,box));
  const active = new Set(groups.map(g => g.i));
  lots.forEach((m,i) => m.getElement().style.display = active.has(i) ? '' : 'none');
  for (const g of groups) {
    const {i,members,lng,lat} = g, marker = lots[i], e = marker.getElement();
    const pos = marker.getLngLat();
    if (pos.lng !== lng || pos.lat !== lat) marker.setLngLat([lng,lat]);
    const old = parkingGroups[i];
    if (old.length !== members.length || old.some((p,j) => p !== members[j])) parkingLabel(i,members);
    const full = boxAt(g,[+e.dataset.width+8,46]);
    const named = members.length === 1 && fits(full) && !groups.some(other => other !== g && hit(full,other.box));
    e.classList.toggle('compact', members.length === 1 && !named);
    placed.push(named ? full : g.box);
  }
  gates.forEach((m,i) => {
    const e = m.getElement(), {at:[lng,lat],anchor} = D.drive.markers[i];
    const rect = boxAt({lng,lat,anchor},[e.offsetWidth,44]);
    e.style.visibility = !fits(rect) ? 'hidden' : '';
    if (!e.style.visibility) placed.push(rect);
  });
  if (innerWidth > innerHeight && S.expanded && !manualCamera && !S.d3 && !map.isMoving() && map.getZoom() <= map.getMinZoom()) {
    const card = $('#card').getBoundingClientRect();
    const overlap = Math.max(...groups.map(({i}) => {
      const r = lots[i].getElement().getBoundingClientRect();
      return r.right > card.left && r.left < card.right ? r.top + r.height/2 - card.top : -1;
    }));
    // Growing the map also moves its center down by half the extra height.
    if (overlap >= 0 && card.height > 108) resizeMap(false,Math.max(108,card.height - 2*Math.ceil(overlap+4)));
  }
}
const arrows = [];
function addMarkers() {
  landmarks = D.marks.map(m => mk(m.k === 'wc' ? 'wc ref' : 'ref', m.k === 'wc' ? t('wc') : m.n, [m.lng, m.lat]));
  D.crags.forEach(c => {
    const m = cragMarkers[c.key] = mk('c', nameOf(c), [c.lng, c.lat], () => tapCrag(c), 'center');
    m.getElement().innerHTML = `<i class="no">${NUM[c.key]}</i><span class="l">${esc(nameOf(c))}</span>`;
  });
  lots.push(...D.zones.map((p,i) => mk('zone', '', [p.lng, p.lat], () => tapParking(i), 'center')));
  gates = D.drive.markers.map(m => mk('gate', local(m.label), m.at, () => setView('drive'), m.anchor));
  D.drive.arrows.forEach(({ legs, spacing }) => {
    const pts = legs.flatMap(k => D.drive.legs[k].line);
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      acc += dist(pts[i - 1], pts[i]);
      if (acc > spacing) {
        acc = 0;
        const arrow = el('div','arrow');
        const marker = new maplibregl.Marker({ element: arrow, rotation: bearing(pts[i - 1], pts[i]), rotationAlignment: 'map', pitchAlignment: 'map' }).setLngLat(pts[i]).addTo(map);
        arrows.push({arrow,point:pts[i],marker});
      }
    }
  });
  listen('zoom', () => { document.body.classList.toggle('far', map.getZoom() < 16.6); });
  document.body.classList.add('far');
}
function thinArrows() {
  const drawn = [];
  for (const {arrow,point} of arrows) {
    const p = map.project(point);
    arrow.hidden = !!S.crag || drawn.some(q => Math.hypot(q.x-p.x,q.y-p.y) < 82);
    if (!arrow.hidden) drawn.push(p);
  }
}
const LBL = {};
function lblSize(c) {
  if (!LBL[c.key]) {
    const t = el('button', 'mk c', cragMarkers[c.key].getElement().innerHTML);
    t.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden';
    document.body.appendChild(t); LBL[c.key] = [t.offsetWidth + 6, t.offsetHeight + 4]; t.remove();
  }
  return LBL[c.key];
}
function boxAt(c, size, project = point => map.project(point)) {
  const p = project([c.lng, c.lat]), [w, h] = size, a = c.anchor || 'bottom';
  const x = a === 'left' ? p.x : a === 'right' ? p.x - w : p.x - w / 2;
  const y = a === 'top' ? p.y : a === 'bottom' ? p.y - h : p.y - h / 2;
  return [x, y, x + w, y + h];
}
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const inside = (box,frame) => box[0] >= frame.left && box[1] >= frame.top &&
  box[2] <= frame.right && box[3] <= frame.bottom && !hit(box,frame.grip);
const centered = (point,size) => boxAt({...point,anchor:'center'},size);
let relabelQ = 0;
function relabel() {
  relabelQ = 0;
  thinArrows();
  const frame = mapFrame();
  if (S.view === 'drive') return labelParking(frame);
  const P = centered(ZONE[S.view],[44,44]);
  const dots = new Map(), placed = [P];
  for (const c of here().filter(shown)) {
    const e = cragMarkers[c.key].getElement(), dot = centered(c,[44,44]);
    e.classList.add('dot');
    if (inside(dot,frame)) dots.set(c,dot);
  }
  if (S.crag) return;
  for (const c of dots.keys()) {
    if (!c.famous) continue;
    const box = centered(c,lblSize(c));
    if (!inside(box,frame) || placed.some(r => hit(r,box)) ||
        [...dots].some(([other,r]) => other !== c && hit(r,box))) continue;
    cragMarkers[c.key].getElement().classList.remove('dot');
    placed.push(box);
  }
}
const queueRelabel = () => { if (mapReady && !relabelQ) relabelQ = requestAnimationFrame(relabel); };


/* ---------------- geo helpers ---------------- */
function dist(a, b) { // [lng,lat]
  const R = 6371000, p1 = a[1] * Math.PI / 180, p2 = b[1] * Math.PI / 180;
  const x = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((b[0] - a[0]) * Math.PI / 360) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
function bearing(a, b) {
  const p1 = a[1] * Math.PI / 180, p2 = b[1] * Math.PI / 180, dl = (b[0] - a[0]) * Math.PI / 180;
  const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
const compass = d => t('directions').split(' ')[Math.round(d / 45) % 8];
function circle(c, r) {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const a = i / 40 * 2 * Math.PI;
    pts.push([c[0] + r * Math.cos(a) / (111320 * Math.cos(c[1] * Math.PI / 180)), c[1] + r * Math.sin(a) / 110540]);
  }
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [pts] } };
}

const cardStates = new Map();
function rememberCard() {
  if (!S.crag && !S.cluster) cardStates.set(S.view,{expanded:S.expanded, warning:S.warning, scroll:$('#cardBody').scrollTop});
}
function refreshCard() {
  const scroll = $('#cardBody').scrollTop;
  renderCard();
  $('#cardBody').scrollTop = scroll;
}
function setView(v, back = false) {
  rememberCard();
  const saved = back && cardStates.get(v);
  S.cluster = null; S.warning = saved && saved.warning;
  S.view = v; S.crag = null; S.expanded = saved ? saved.expanded : true;
  renderCard(); syncMap();
  if (saved) $('#cardBody').scrollTop = saved.scroll;
}
function frameDrive() {
  if (!mapReady) return;
  if (S.cluster) return fitCluster(S.cluster);
  const group = S.group && groupsOf(D.zones).find(([,lots]) => lots[0].key === S.group);
  if (group) return fit(group[1].map(p => [p.lng,p.lat]),17);
  const pts = D.drive.markers.map(m => m.at);
  for (const leg of Object.values(D.drive.legs)) pts.push(...leg.line);
  if (D.drive.origin) pts.push(D.drive.origin);
  fit(pts.concat(D.zones.map(p => [p.lng, p.lat])), 15);
}
// keep what is framed clear of the top bar and of the bottom card as it is drawn right now
function fitZone() {
  if (!mapReady) return;
  const p = ZONE[S.view];
  fit([[p.lng, p.lat]].concat(D.crags.filter(c => c.zone === S.view && shown(c)).map(c => [c.lng, c.lat])), 17);
}
// Use the rectangle below the compass/scale and to the right of the credit button.
function mapFrame() {
  const compass = $('.maplibregl-ctrl-compass').getBoundingClientRect();
  const scale = $('.maplibregl-ctrl-scale').getBoundingClientRect();
  // The attribution may still be empty when a restored style first loads.
  const attribution = $('.maplibregl-ctrl-attrib-button').getBoundingClientRect();
  const credit = attribution.right ? attribution : {right:compass.right,bottom:compass.bottom+52};
  const grip = $('#handle').getBoundingClientRect();
  const bottom = $('#card').getBoundingClientRect().top-8;
  // On tall maps use the full width below attribution. On short maps use the space beside it.
  // Compare the actual gap before rounding the chosen frame inward.
  const below = bottom - credit.bottom > map.getContainer().clientWidth - 60;
  // Short overview maps need the height next to the compass to stay in the offline zoom range.
  const header = $('#top').getBoundingClientRect();
  const beside = $('#map').classList.contains('beside');
  return {
    top: Math.ceil(Math.max(header.bottom,beside ? 0 : Math.max(compass.bottom,scale.bottom),below ? credit.bottom : 0))+8,
    left: below ? Math.ceil(header.left) : Math.ceil(beside ? scale.left+scaleWidth : credit.right)+8,
    right: Math.floor($('#tools').getBoundingClientRect().left)-8,
    bottom: Math.floor(bottom), grip:[grip.left,grip.top,grip.right,grip.bottom]
  };
}
function pad() {
  const f = mapFrame(), {clientWidth:w,clientHeight:h} = map.getContainer();
  const x = S.view === 'drive' ? 30 : 24;
  return {top:f.top+24,bottom:h-Math.min(f.bottom,Math.floor(f.grip[1])-1)+24,left:f.left+x,right:w-f.right+x};
}
function boundsFor(pts) {
  const b = new maplibregl.LngLatBounds(pts[0], pts[0]);
  pts.forEach(p => b.extend(p));
  return b;
}
function fit(pts, maxZoom, focus, padding = pad()) {
  const b = boundsFor(pts);
  const options = {padding,maxZoom:maxZoom || 18};
  // MapLibre constrains the whole viewport, including the part behind controls.
  // Reserve that margin at every overview zoom, even for a single lot on a tall phone.
  const overview = !S.d3 && S.view === 'drive' && map.cameraForBounds(b,options);
  if (overview) {
    // 512px map tiles request 256px raster tiles at the next zoom level.
    const min = Math.max(0,D.map.minZoom-1);
    const center = maplibregl.MercatorCoordinate.fromLngLat(overview.center);
    const scale = 512 * 2 ** Math.max(min,overview.zoom);
    const {clientWidth:w,clientHeight:h} = map.getContainer();
    const bounds = new maplibregl.LngLatBounds(...D.map.maxBounds);
    for (const sign of [-1,1]) bounds.extend(new maplibregl.MercatorCoordinate(
      center.x + sign*(w/2+1)/scale,center.y + sign*(h/2+1)/scale).toLngLat());
    map.setMaxBounds(bounds);
    map.setMinZoom(min);
  } else if (map.getMinZoom() !== D.map.minZoom) {
    map.setMinZoom(D.map.minZoom);
    map.setMaxBounds(D.map.maxBounds);
  }
  // Updating the zoom limits above may itself fire movestart.
  manualCamera = false;
  if (!S.d3) {
    map.fitBounds(b, {...options, pitch: 0, bearing: 0, duration: resizeTimer ? 0 : 700 }, {automatic:true});
    return;
  }
  const cam = map.cameraForBounds(b, options);
  const c = b.getCenter();
  const center = focus || (cam ? cam.center : c), zoom = focus ? 16.6 : (cam ? cam.zoom : 15);
  // flatThenTilt keeps the current bearing. Ignore sub-pixel shifts on resize.
  if (resizeTimer && map.terrain && Math.abs(zoom-map.getZoom()) < 0.01 &&
      map.project(center).dist(map.project(map.getCenter())) < 1) return;
  flatThenTilt(center, zoom);
}
function goTo(center, zoom) {
  if (!S.d3) { map.easeTo({ center, zoom }); return; }
  flatThenTilt(center, zoom);
}
/* 3D camera moves.
   Two traps in the map library, both found by testing:
   1. Animating with terrain on into a place whose elevation tiles are not loaded leaves the camera under the
      ground (blank map or stripes).
   2. After terrain has been switched off once, switching it on again does not refresh by itself: elevation
      tiles are not requested and the camera's ground height stays 0 until a jumpTo. An animated tilt from
      that state stops halfway with a blank map.
   So every 3D move is: terrain off, jump there flat, terrain on, nudge the map, wait until the ground height
   under the centre is really known, write it into the camera, and only then jump (not animate) to the tilt. */
let tiltSeq = 0;
const want = { zoom: 16, center: null };
function flatThenTilt(center, zoom) {
  center = maplibregl.LngLat.convert(center).toArray(); // callers pass either [lng, lat] or a LngLat
  const bearing = map.getBearing();
  map.stop(); map._elevationFreeze = false; map.setTerrain(null);
  map.jumpTo({ center, zoom, bearing, pitch: 0 });
  want.zoom = zoom; want.center = center;
  const seq = ++tiltSeq;
  $('#btn3d').classList.add('busy');
  // Have the elevation tiles around the target on the phone first. Without this the quick jumps cancel
  // elevation downloads that are still running and the terrain keeps holes (blank patches) there.
  ensureDem(center).then(() => { if (seq === tiltSeq && S.d3) tiltUp(false); });
}
function demUrlsAround(c) {
  const out = [];
  for (let z = D.map.minZoom; z <= D.sources.dem.maxZoom; z++) {
    const x = lon2x(c[0], z), y = lat2y(c[1], z), r = z >= 13 ? 1 : 0;
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) out.push(SRC.dem(z, x + dx, y + dy));
  }
  return out;
}
async function ensureDem(c) {
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open(TILE_CACHE);
    const jobs = demUrlsAround(c).map(async u => {
      if (await cache.match(u)) return;
      const r = await fetch(u, { mode: 'cors', credentials: 'omit' });
      if (r.ok) await cache.put(u, r);
    });
    await Promise.race([Promise.allSettled(jobs), new Promise(res => setTimeout(res, 7000))]);
  } catch (e) { errs.push('dem-prefetch: ' + e.message); }
}
function groundHeight() {
  try {
    const t = map.terrain;
    return t ? t.getElevationForLngLatZoom(map.getCenter(), map.transform.tileZoom) : 0;
  } catch (e) { return 0; }
}
function tiltUp(retried) {
  const seq = ++tiltSeq, btn = $('#btn3d'), t0 = Date.now();
  btn.classList.add('busy');
  map._elevationFreeze = false;
  map.setTerrain({ source: 'dem', exaggeration: 1 });
  map.jumpTo({ center: want.center, zoom: want.zoom });
  const tick = () => {
    if (seq !== tiltSeq || !S.d3) return;
    const h = groundHeight();
    if (h > D.map.terrainMin) {
      map._elevationFreeze = false;
      try { map.transform.setElevation(h); } catch (e) {}
      map.jumpTo({ center: want.center, zoom: want.zoom, pitch: 60 });
      setTimeout(() => {
        if (seq !== tiltSeq || !S.d3) return;
        const el = map.transform.elevation || 0;
        if (map.getPitch() >= 50 && el > D.map.terrainMin) {
          btn.classList.remove('busy');
          [400, 1500, 3000].forEach(ms => setTimeout(() => { if (seq === tiltSeq) redrawTerrain(); }, ms));
          return;
        }
        errs.push('tilt-failed p=' + map.getPitch().toFixed(1) + ' z=' + map.getZoom().toFixed(2) + ' el=' + Math.round(el) + (retried ? ' (retry)' : ''));
        if (retried) { flat3dOff(t('failed3d')); return; }
        map.stop(); map._elevationFreeze = false; map.setTerrain(null);
        map.jumpTo({ center: want.center, zoom: want.zoom, pitch: 0 });
        setTimeout(() => { if (seq === tiltSeq && S.d3) tiltUp(true); }, 300);
      }, 700);
    } else if (Date.now() - t0 > 9000) {
      errs.push('dem-timeout'); flat3dOff(t('noTerrain'));
    } else { map.triggerRepaint(); setTimeout(tick, 200); }
  };
  setTimeout(tick, 200);
}
/* In 3D the satellite layer is drawn onto the terrain through cached textures. After the jump-based moves
   above, some of those textures were left showing blank patches although the tiles had arrived. Redraw them
   once whenever the map settles. */
let rttFresh = false;
function redrawTerrain() {
  if (!S.d3 || !map.terrain) return;
  try { map.terrain.tileManager.freeRtt(); } catch (e) {}
  map.triggerRepaint();
}

function flat3dOff(msg) {
  tiltSeq++; S.d3 = false;
  const btn = $('#btn3d'); btn.classList.remove('busy', 'on'); btn.textContent = t('three');
  map.stop(); map._elevationFreeze = false; map.setTerrain(null); map.jumpTo({ pitch: 0, bearing: 0 });
  if (msg) toast(msg);
}
function selectCrag(key) {
  rememberCard();
  const c = CRAG[key];
  S.cluster = null; S.view = c.zone; S.crag = key; S.sector = 0; S.expanded = false;
  renderCard(); syncMap();
}
function fitCrag(c) {
  if (!mapReady) return;
  const p = ZONE[c.zone];
  fit([[p.lng, p.lat], [c.lng, c.lat]].concat(c.approach.trail,c.approach.start || [],c.approach.off || []), 18.5, c.approach.trail.length ? [c.lng, c.lat] : null);
}
function syncMap(refit = true) {
  paintMapNotice();
  if (!mapReady) return;
  if (!lots.length) {
    addMarkers();
    localizeMap();
  }
  map.setLayoutProperty('sat', 'visibility', S.base === 'sat' ? 'visible' : 'none');
  map.setLayoutProperty('topo', 'visibility', S.base === 'topo' ? 'visible' : 'none');
  gates.forEach(m => m.getElement().hidden = S.view !== 'drive');
  lots.forEach((m, i) => {
    const e = m.getElement();
    e.style.display = S.view === 'drive' || D.zones[i].key === S.view ? '' : 'none';
    e.style.translate = '';
    if (S.view !== 'drive' && D.zones[i].key === S.view) {
      const p = D.zones[i];
      m.setLngLat([p.lng,p.lat]);
      parkingLabel(i,[p]);
      e.classList.add('compact');
    }
  });
  const f = ['==', ['get', 'key'], S.crag || ''];
  map.setFilter('ap-c', f);
  map.setFilter('ap-trail', ['all', f, ['==', ['get', 'kind'], 'trail']]);
  map.setFilter('ap-off', ['all', f, ['==', ['get', 'kind'], 'off']]);
  for (const k in cragMarkers) {
    const e = cragMarkers[k].getElement();
    // The style worker can still draw the previous approach for a frame.
    if (k !== S.crag && e.classList.contains('on')) map.getCanvas().style.visibility = 'hidden';
    e.classList.toggle('on', k === S.crag);
    e.style.zIndex = D.crags.length - NUM[k] + 1;
    e.style.display = CRAG[k].zone === S.view && shown(CRAG[k]) && (!S.crag || S.crag === k) ? '' : 'none';
  }
  if (refit) {
    if (S.crag) fitCrag(CRAG[S.crag]); else setViewBounds();
  }
  relabel();
}

/* ---------------- map card ---------------- */
const button = (key, text, cls = '', on = false) =>
  `<button class="${cls}${on ? ' on' : ''}" data-action="${esc(key)}">${text}</button>`;
const language = () => '<div class="language">' + ['zh','en'].map(k =>
  `<button data-action="lang:${k}" aria-pressed="${lang === k}">${t(k)}</button>`).join('') + '</div>';
const badge = n => n ? `<span class="badge">${esc(t('starCount', n))}</span>` : '';
const warn = v => local(v) ? `<div class="warn">${rich(local(v))}</div>` : '';
const alertTag = text => `<span class="alert">${esc(text)}</span>`;
function source(url, text = t('mp')) {
  if (!canonical(url)) return '';
  const label = text.replace(/^(.+↗)(（.+）| \(online\))$/, '<span><u>$1</u>$2</span>');
  return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}
const sources = (urls, separator = ' ') => (urls || []).map((url,i) => source(url, t('source')+' '+(i+1)+' ↗')).filter(Boolean).join(separator);
function groupsOf(list) {
  const groups = new Map();
  for (const item of list) {
    const key = local(item.group);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  const sections = [];
  for (const [label,items] of groups) {
    const single = label && items.length === 1 && label === (items[0].short ? local(items[0].short) : nameOf(items[0]));
    if (single && sections.at(-1)?.[2]) {
      sections.at(-1)[1].push(...items);
      sections.at(-1)[0] = t('solo');
    } else sections.push([single ? '' : label,items,single]);
  }
  return sections;
}
function grouped(list, row) {
  return groupsOf(list).map(([title,items]) => (title ? `<h4>${esc(title)}</h4>` : '') + items.map(row).join('')).join('');
}
const series = text => '<span class="series">'+text.split(' · ').map(item => '<span>'+item+'</span>').join('')+'</span>';
const heading = (title,n) => `<span class="heading"><strong>${title}</strong>${badge(n)}</span>`;
const row = (action, title, sub, n, icon = '') => button(action,
  `${icon}<span class="item">${heading(title,n)}<small>${series(sub)}</small></span><b>›</b>`, 'listRow');
const here = () => D.crags.filter(c => c.zone === S.view);
const openGroups = new Set();
const parkingWarning = p => p.unverified ? alertTag(t('parkingWarning')) : '';
function parkingStats(lots) {
  const keys = new Set(lots.map(p => p.key));
  const crags = D.crags.filter(c => keys.has(c.zone));
  const kinds = new Set(crags.flatMap(routes).map(type));
  const labels = ['sport','trad','tr','aid','boulder','other'].filter(k => kinds.has(k)).map(k => t(k));
  return { labels, picks:crags.reduce((n,c) => n + c.count.pick,0) };
}
function parkingRow(p) {
  const {labels,picks} = parkingStats([p]);
  return row('zone:'+p.key, esc(local(p.short)), lines(join([...labels,local(p.note ?? p.tip)]))+' '+parkingWarning(p), picks);
}
function parkingGroup([label, lots, single]) {
  if (single && lots.length === 1) return parkingRow(lots[0]);
  const key = lots[0].key, open = !S.cluster && openGroups.has(key);
  const {labels,picks} = parkingStats(lots);
  return `<button class="listRow group" data-action="group:${key}" aria-expanded="${open}" aria-controls="lots-${key}">
    <span class="item">${heading(esc(label || t('otherParking')),picks)}
    <small>${series(esc(join([t('parking',lots.length), ...labels])))}</small></span><b aria-hidden="true">›</b></button>
    <div class="lots" id="lots-${key}" ${open ? '' : 'hidden'}>${lots.map(parkingRow).join('')}</div>`;
}
function home() {
  const areas = S.cluster || D.zones;
  const list = areas.length > GROUP_AFTER ? groupsOf(areas).map(parkingGroup).join('') : grouped(areas, parkingRow);
  if (S.cluster) return `<h2 tabindex="-1">${t('cluster',areas.length)}</h2><div class="list">${list}</div>`;
  return `<h2>${t('choose')}</h2><small>${esc(join([local(D.name), t('parking', D.zones.length)]))}</small>
    ${warn(D.reminder)}<div class="list">${list}</div>
    <div class="row">${button('picks',t('recommended'))}${button('info',t('offline')+'<small id="status"></small>')}</div>
    ${language()}`;
}
const entry = (action, text, label, cls = '') =>
  button(action,`<span>${esc(text)}</span><b>${esc(t(label)+(label === 'filters' ? ' ›' : ''))}</b>`,'more '+cls);
function scopeTypes() {
  const rs = S.view === 'drive' || inPicks() ? allRoutes : here().flatMap(routes);
  return types.filter(k => rs.some(r => type(r) === k));
}
function activeTypes(f,tab) {
  return scopeTypes().filter(k => f.types.includes(k) && (!tab || allRoutes.some(r => type(r) === k && category(r,f) === tab)));
}
function summary(b, mixed = false, f = effectiveFilters(), tab) {
  const active = b ? [] : activeTypes(f,tab);
  if (b || (mixed && f.boulder === 'on')) active.push('boulder');
  const mp = !b && f.mp !== 'on' ? t(f.mp === 'off' ? 'single' : 'multi') : '';
  const show = t(f.show === 'pick' ? 'topOnly' : f.show);
  const full = short => active.map(k => k === 'trad' && f.t < 0
    ? short ? t(k)+' —' : t('unsetSummary')
    : t(k)+' ≤'+capName(f,k === 'trad' ? 't' : k === 'boulder' ? 'b' : 's'));
  const variants = [full(false),full(true),[active.map(k => t(k)).join(t('plus'))]]
    .map(parts => join([...(parts[0] ? parts : [t('noTypes')]),mp,show]));
  variants.push(join([t('conditions',active.length),show]));
  return button('filter',`<span data-variants="${esc(JSON.stringify(variants))}">${esc(variants[0])}</span><b>${t('filters')} ›</b>`,'summary more');
}
function measureSummary(root) {
  for (const span of root.querySelectorAll('.summary span')) {
    if (!span.parentElement.offsetWidth) continue;
    for (const text of JSON.parse(span.dataset.variants)) {
      span.textContent = text;
      if (span.getBoundingClientRect().right + 8 + span.nextElementSibling.getBoundingClientRect().width <= span.parentElement.getBoundingClientRect().right - 16) break;
    }
  }
}
// A rope crag can also contain an individual boulder problem.
function filterScope(p) {
  return p.kind === 'rope' && here().some(c => routes(c).some(r => r.k === 'boulder')) ? 'mixed' : p.kind;
}
function matchCount(c, full = false) {
  const {matches,total} = c.count || {matches:c.routes.filter(r => r.tier !== 'out').length,total:c.routes.length};
  if (matches) return t(full ? 'counts' : 'matches',matches,total);
  const rs = c.routes || routes(c);
  const canSet = filters.t < 0 && rs.every(trad) && rs.some(r => classify(r,{...filters,t:limits.t}).tier !== 'out');
  return t(canSet ? 'tradCount' : 'noneMatch',total);
}
function parking(p) {
  const all = here(), list = all.filter(shown), hidden = all.length - list.length;
  const tradFilter = {...filters,t:limits.t,types:[...filters.types,'trad']};
  const withTrad = all.filter(c => routes(c).some(r => trad(r) && classify(r,tradFilter).tier !== 'out')).length;
  const label = local(p.label || p.name);
  const mixed = p.kind === 'mixed';
  const render = c => row('crag:'+c.key,esc(nameOf(c)),esc(join([walk(c),matchCount(c)])),c.count.pick,numTag(c));
  const sections = ['rope','boulder'].map(kind => {
    const items = list.filter(c => c.kind === kind);
    return (mixed && items.length ? '<h3>'+t(kind)+'</h3>' : '') + grouped(items, render);
  }).join('');
  const total = mixed ? 'allPlaces' : isB(p) ? 'allRocks' : 'allWalls';
  const warning = local(p.warn) ? `<button class="warn parkingWarn" data-action="warning" aria-expanded="false"><span>${rich(local(p.warn))}</span><b>${t('expand')}</b></button>` : '';
  return `<h2>${esc(local(p.short))}</h2>
    <small>${esc(join([label === local(p.short) ? '' : label, t(hidden ? 'places' : total,list.length,all.length)]))} ${parkingWarning(p)}</small>
    ${warning}${summary(isB(p),filterScope(p) === 'mixed')}
    <div class="list">${sections}</div>
    <small>${t('order')}</small>
    ${hidden ? entry('all',t('more',hidden),'showAll') : ''}
    ${withTrad && filters.t < 0 ? entry('trad',t('hintTrad',withTrad),'settings') : ''}`;
}
function gpsLine(c) {
  if (!S.me) return '<small class="gps" hidden></small>';
  const target = [c.lng,c.lat];
  return `<small class="gps">${esc(t('gps',meters(dist(S.me,target)),compass(bearing(S.me,target)),meters(S.accuracy)))}</small>`;
}
function crag(c, expanded = S.expanded) {
  const { trail, trail_m, off_m, start_m, end_m } = c.approach, count = c.count;
  const off = (key,m) => m > 50 && `<span class="off">${esc(t(key,meters(m)))}</span>`;
  const approach = trail.length
    ? join([esc(walk(c)),esc(meters(trail_m + off_m)),off('startTrail',start_m),off('offTrail',end_m)])
    : `<span class="off">${esc(t('noTrail',meters(off_m)))}</span>`;
  return `<h2>${esc(nameOf(c))}</h2>
    <div class="approachSummary"><div>${approach} ${parkingWarning(ZONE[c.zone])}</div>
    <small>${join([count.pick && `<span class="badge">★ ${t('pick')} ${count.pick}</span>`,esc(matchCount(c,true))])}</small>
    ${gpsLine(c)}${expanded ? '' : warn(c.warn)}</div>
    <div class="row actions"><button class="primary" id="cFind">${t('find')}</button><button id="cWay">${t(expanded ? 'hideWay' : 'way')}</button></div>
    ${expanded ? `<div class="way">${rich(local(c.way))}
      ${local(c.sun) ? `<p><b>${t('sun')}</b> ${lines(local(c.sun))}</p>` : ''}
      ${warn(c.warn)}<p class="legend">${t(trail.length ? 'legend' : 'direction')}</p>
      ${source(c.url)}</div>` : ''}`;
}
function showWarning(el, expand) {
  el.setAttribute('aria-expanded', expand);
  el.lastElementChild.textContent = t(expand ? 'collapse' : 'expand');
}
// Leave 112px above the card (120px including the header gap), then 118px
// for the grip, padding and two 44px actions. Keep the user's choice for rotation.
function tooShortForWay() {
  return S.crag && innerWidth > innerHeight && $('#mapOverlay').clientHeight < 112 + 118;
}
function renderCard() {
  const drive = S.view === 'drive', card = $('#card'), body = $('#cardBody');
  $('#place').disabled = drive && !S.cluster;
  $('#place').textContent = drive && !S.cluster ? local(D.name) : '‹ '+(S.crag ? local(ZONE[S.view].short) : t('allParking'));
  $('#openInfo').textContent = t('info');
  const compact = tooShortForWay(), expanded = S.expanded && !compact;
  card.hidden = false;
  $('#handle').disabled = !!compact;
  card.className = (drive ? 'home' : S.crag ? 'crag' : 'parking') + (expanded ? ' expanded' : '');
  $('#handle').setAttribute('aria-expanded', expanded);
  $('#handle').setAttribute('aria-label',t(expanded ? 'collapse' : 'expand'));
  body.innerHTML = drive ? home() : S.crag ? crag(CRAG[S.crag],expanded) : parking(ZONE[S.view]);
  measureSummary(body);
  body.scrollTop = 0;
  const warning = $('.parkingWarn',body);
  if (warning) {
    const text = warning.firstElementChild;
    if (text.scrollHeight <= text.clientHeight) warning.outerHTML = warn(ZONE[S.view].warn);
    else {
      warning.style.setProperty('--more-width',warning.lastElementChild.offsetWidth+6+'px');
      if (S.warning) showWarning(warning,true);
    }
  }
  paintOffline();
  resizeMap();
  if (S.crag) {
    $('#cFind').onclick = () => openPanel(S.crag);
    $('#cWay').hidden = !!compact;
    $('#cWay').onclick = toggleCard;
  }
}
function resizeMap(force = false, homeHeight) {
  const card = $('#card');
  card.style.maxHeight = homeHeight ? homeHeight+'px' : '';
  // Measure the normal layout first. Leave room for the actions and two lines of directions.
  card.classList.remove('tight');
  if (innerWidth > innerHeight) {
    const body = $('#cardBody');
    const tight = S.crag
      ? $('#cFind').getBoundingClientRect().bottom + body.scrollTop + 12 + (S.expanded ? 56 : 0) > card.getBoundingClientRect().bottom
      : body.clientHeight < 140;
    card.classList.toggle('tight',tight);
  }
  const top = card.getBoundingClientRect().top;
  // Stack the scale below the other controls only when we need the full height beside them.
  $('#map').classList.toggle('beside', (S.view === 'drive' || card.classList.contains('tight')) && top - $('#top').getBoundingClientRect().bottom < 260);
  const bottom = Math.max(0,innerHeight - top - 16)+'px';
  if (force || $('#map').style.bottom !== bottom) {
    $('#map').style.bottom = bottom;
    if (mapReady) map.resize({automatic:true});
  }
}
function toggleCard() {
  if (tooShortForWay()) return;
  S.expanded = !S.expanded;
  renderCard();
  if (S.crag) fitCrag(CRAG[S.crag]);
  else setViewBounds();
}
function setViewBounds() {
  if (S.view !== 'drive') return fitZone();
  frameDrive();
}
$('#handle').onclick = toggleCard;
$('#place').onclick = () => setView(S.crag ? S.view : 'drive', true);
$('#openInfo').onclick = () => openInfo();

/* ---------------- shared filters ---------------- */
let draft;
const drawer = $('#drawer');
const inPicks = () => !$('#info').hidden && $('#info').dataset.page === 'picks';
function filterKind() {
  if (inPicks()) return S.tab === 'boulder' ? 'boulder' : 'rope';
  if (!$('#panel').hidden && isB(CRAG[S.crag])) return 'boulder';
  return filterScope(ZONE[S.view]);
}
function changeFilters(next) {
  const previous = inPicks() ? filters : {};
  for (const [key, value] of Object.entries(CAP_KEYS)) if (next[key] !== previous[key]) save(value,next[key]);
  if (next.types.join() !== previous.types?.join()) save('cm-types',next.types.join(',') || 'none');
  if (next.boulder !== previous.boulder) save('cm-boulder',next.boulder);
  if (next.mp !== previous.mp) save('cm-mp',next.mp);
  if (next.show !== previous.show) save('cm-cf',next.show);
  filters = next;
  applyCap(); refreshCard(); syncMap(!inPicks() && $('#panel').hidden && !S.crag && S.view !== 'drive');
  if (inPicks()) {
    const body = $('#infoBody'), scroll = body.scrollTop;
    recommended(S.tab);
    body.scrollTop = scroll;
  } else if (!$('#panel').hidden) renderPanel(true);
}
function openFilters(focusTrad) {
  draft = { ...filters, types: [...filters.types] };
  if (focusTrad && !draft.types.includes('trad')) draft.types.push('trad');
  drawer.showModal();
  renderOptions();
  $('#options').scrollTop = 0;
  if (focusTrad) $('#cap-t').scrollIntoView({block:'center'});
}
const choices = (key, options, active, locked) => '<div class="segments">' +
  options.map(([k,text]) => k === locked
    ? `<button class="on" disabled aria-pressed="true" data-action="${key}:${k}">${text}</button>`
    : button(key+':'+k,text,'',active.includes(k))).join('') + '</div>';
const displayChoices = panel => (panel ? ['all','can','pick'] : ['pick','can','all']).map(k =>
  [k, k !== 'pick' ? t(k) : panel ? '★ '+t(k) : t('topOnly')]);
function renderOptions() {
  const b = filterKind() === 'boulder', mixed = filterKind() === 'mixed';
  const picks = inPicks(), tab = picks && recommendationTab(S.tab,draft).current;
  const f = effectiveFilters(draft,b ? 'boulder' : tab);
  const keys = b ? ['b'] : [];
  const available = b ? [] : scopeTypes().filter(k => !picks || k === tab || (tab === 'sport' && k === 'tr'));
  const active = b ? ['boulder'] : activeTypes(f,tab);
  if (active.includes('sport') || active.includes('tr')) keys.push('s');
  if (active.includes('trad')) keys.push('t');
  if (mixed) {
    available.push('boulder');
    if (f.boulder === 'on') { active.push('boulder'); keys.push('b'); }
  }
  const caps = keys.map(k => `<div class="cap" id="cap-${k}"><span>${t(k+'Limit')}</span>
    <button data-action="minus:${k}" aria-label="${t('lower')}" ${f[k] <= minCap(k) ? 'disabled' : ''}>−</button>
    <b>${capName(f,k)}</b>
    <button data-action="plus:${k}" aria-label="${t('raise')}" ${f[k] === limits[k] ? 'disabled' : ''}>+</button></div>`).join('');
  $('h2',drawer).textContent = t('filters');
  $('#cancel').textContent = t('close');
  $('#reset').textContent = t('reset');
  const typeRow = available.some(k => k !== tab);
  $('#options').innerHTML = (typeRow ? `<b>${t('type')}</b>${choices('type',available.map(k => [k,t(['sport','trad'].includes(k) ? k+'Type' : k)]),active,tab)}` : '') +
    caps + (b ? '' : `<b>${t('pitch')}</b>${choices('pitch',['on','off','only'].map(k=>[k,t(k)]),[f.mp])}`) +
    `<b>${t('show')}</b>${choices('display',displayChoices(false),[f.show])}
    <small>${t(b ? 'bRules' : 'rules')}</small>
    <small>${active.map(type => {
      const k = type === 'trad' ? 't' : type === 'boulder' ? 'b' : 's';
      return f[k] < 0 ? '' : t('near',t(['sport','trad'].includes(type) ? type+'Type' : type),
        capName({...f,[k]:nearIndex(f,k)},k),capName(f,k));
    }).filter(Boolean).join('<br>')}</small>`;
  const matches = r => visible(classify(r,f),f);
  if (!$('#panel').hidden) {
    const wall = CRAG[S.crag], rs = S.sector === null ? routes(wall) : wall.sectors[S.sector].routes;
    const count = rs.filter(matches).length;
    $('#apply').textContent = t(isB(wall) ? 'problemResults' : 'routeResults',count);
    return;
  }
  let places = 0, count = 0;
  for (const c of picks ? D.crags : here()) {
    const n = routes(c).filter(r => (!picks || category(r,f) === tab) && matches(r)).length;
    if (n) places++;
    count += n;
  }
  if (picks) places = Math.min(places, PLACE_LIMIT);
  $('#apply').innerHTML = series(esc(t(mixed ? 'combined' : (picks ? tab === 'boulder' : b) ? 'problems' : 'results',places,count)));
}
$('#apply').onclick = () => { drawer.close(); changeFilters(draft); };
$('#reset').onclick = () => {
  const f = defaults();
  if (inPicks()) {
    draft.show = f.show;
    if (S.tab !== 'boulder') draft.mp = f.mp;
    for (const k of Object.keys(CAP_KEYS)) if ($('#cap-'+k)) draft[k] = f[k];
    if ($('#options [data-action="type:tr"]')) draft.types = draft.types.filter(k => k !== 'tr');
  } else draft = filterKind() === 'mixed' ? f : filterKind() === 'boulder' ? {...draft, b:f.b, show:f.show, boulder:f.boulder} : {...f, b:draft.b};
  renderOptions();
};
$('#cancel').onclick = () => drawer.close();
drawer.onclick = e => { if (e.target === drawer && e.clientY < drawer.getBoundingClientRect().top) drawer.close(); };

/* ---------------- routes ---------------- */
const photos = list => !list.length ? '' : '<div class="phs">' + list.map(p =>
  `<button><img loading="lazy" src="${esc(p.u)}" alt="${t('photo')}"></button>`).join('') + '</div>';
const score = r => r.v > 0 && Number.isFinite(r.s) ? r.s : null;
const rating = r => score(r) == null ? t('unrated') : t('votes',score(r).toFixed(1),r.v);
const description = r => join([t(r.k), r.p > 1 && t('pitches',r.p)]);
const sharedReasons = ['tradUnset','notSelected','off','only'];
function filterNotice(rs) {
  const messages = sharedReasons.filter(key => rs.some(r => r.why === t(key)))
    .map(key => t(key === 'tradUnset' ? 'browseTrad' : key));
  if (!messages.length) return '';
  const unset = messages.includes(t('browseTrad'));
  return entry(unset ? 'trad' : 'filter',messages.join(' '),unset ? 'settings' : 'filters');
}
const prominentNotes = r => trad(r) || r.k === 'aid' || r.p > 1;
function routeCard(r,i) {
  const n = r.note || {};
  const tags = [r.x && t('rating',r.x),!sharedReasons.some(key => r.why === t(key)) && r.why,
    r.p > 1 && !local(n.descent) && t('noDescent'),
    r.ft >= 100 && r.p === 1 && r.k !== 'boulder' && t('long'),
    n.status === 'unverified' && prominentNotes(r) && t('unverifiedNotes')];
  return `<details id="r${esc(r.id)}" data-index="${i}" data-type="${r.k}" class="rt ${r.tier}">
    <summary><span class="num">${i+1}</span><strong>${esc(r.n)}</strong><strong>${esc(r.g || '?')}</strong>
    <small>${series(esc(join([description(r),length(r.ft),rating(r)])))}</small>
    ${tags.some(Boolean) ? '<span class="tags">'+tags.filter(Boolean).map(alertTag).join('')+'</span>' : ''}</summary></details>`;
}
const textBlock = (title, value) => local(value) ? `<p>${title ? '<b>'+t(title)+'</b>'+(/^\s*[①-⑳]/.test(local(value)) ? '<br>' : ' ') : ''}${lines(local(value))}</p>` : '';
function routeBody(sec,i) {
  const r = sec.routes[i], n = r.note || {};
  const particulars = ['gear','descent','time','sun'].map(key => {
    const required = (trad(r) || r.p > 1) && ['gear','descent'].includes(key);
    const v = local(n[key]);
    return v || required ? `<div class="detail"><b>${t(key)}</b><span>${v ? lines(v) : alertTag(t('unverified'))}</span></div>` : '';
  }).join('');
  const pitches = (n.pitches || []).map((p,j) =>
    `<div class="detail pitch"><b>${esc(join([t('number',j+1),String(p.g ?? '').trim(),length(p.ft)]))}</b><span>${lines(local(p.t))}</span></div>`).join('');
  const neighbors = !sec.ordered || r.alone || isB(CRAG[S.crag]) ? [] : [-1,1].map(step => {
    let j = i + step;
    while (sec.routes[j]?.alone) j += step;
    const a = sec.routes[j];
    return a ? t(j < i ? 'left' : 'right')+' #'+(j+1)+' '+esc(a.n) : '';
  });
  const refs = sources(n.src?.filter(u => u !== r.url),' · ');
  return `<div class="body">${textBlock('',n.sum)}${textBlock('loc',n.loc)}${warn(n.warn)}
    ${particulars}${pitches}
    ${n.status === 'unverified' ? '<small>'+t(new Set(n.src || []).size > 1 ? 'uncertain' : 'oneSource')+'</small>' : ''}
    ${photos(validPhotos(r.ph))}
    ${neighbors.some(Boolean) ? '<small>'+join(neighbors)+'</small>' : ''}
    <div class="sources">${source(r.url)}
    ${refs ? '<small>'+t('references')+refs+'</small>' : ''}
    ${r.fa?.trim() && !/^(unknown|n\/?a|\?)$/i.test(r.fa.trim()) ? '<small>'+t('fa')+esc(r.fa)+'</small>' : ''}</div></div>`;
}
function moreRoutes(rs, multi) {
  const hidden = rs.filter(r => !visible(r)).length;
  if (!hidden) return '';
  if (hidden === rs.length) return button('show:all',t(rs.every(r => r.k === 'boulder') ? 'allProblems' : 'allRoutes',hidden),'primary routeMore');
  return entry('show:all',t(multi ? 'moreInSector' : 'moreRoutes',hidden),'showAll','routeMore');
}
function showRoute(i) {
  const c = CRAG[S.crag], sec = c.sectors[S.sector], r = scopedRoute(sec.routes[i],effectiveFilters(filters,isB(c) && 'boulder'));
  let detail = document.getElementById('r'+r.id);
  if (!detail) {
    const next = [...document.querySelectorAll('.rt')].find(e => +e.dataset.index > i);
    (next || $('.routeMore') || $('#routeSources')).insertAdjacentHTML('beforebegin',routeCard(r,i));
    detail = document.getElementById('r'+r.id);
    detail.addEventListener('toggle', () => { if (!detail.open) detail.remove(); });
  }
  detail.open = true;
  requestAnimationFrame(() => detail.scrollIntoView({block:'start'}));
}
$('#panelBody').addEventListener('toggle', e => {
  const d = e.target;
  if (!d.matches('details.rt[open]') || $('.body',d)) return;
  d.insertAdjacentHTML('beforeend',routeBody(CRAG[S.crag].sectors[S.sector],+d.dataset.index));
  d.scrollIntoView({block:'start'});
},true);
function sequence(rs) {
  const max = Math.max(1,...rs.map(r=>r.k === 'boulder' ? 0 : r.ft || 0));
  return '<div class="topo">' + rs.map((r,i) => button('route:'+i,
    `${r.ft && r.k !== 'boulder' ? `<i style="height:${Math.round(16+28*r.ft/max)}px"></i>` : ''}
    <span class="num">${i+1}</span><span>${esc(r.g || '?')}</span>
    ${r.p > 1 ? '<span>'+esc(t('pitchShort',r.p))+'</span>' : ''}`,r.tier)).join('') + '</div>';
}
function layoutOrder() {
  const strip = $('.topo'), dots = [...strip.querySelectorAll('.num')];
  if (!dots.length) return;
  const width = strip.clientWidth, count = Math.floor((width+8)/60);
  const step = dots.length <= count ? 60 : (width+4)/(Math.max(1,Math.floor((width+4)/60-.5))+.5);
  strip.style.setProperty('--column',step-8+'px');
  strip.onscroll = () => {
    const bounds = strip.getBoundingClientRect();
    const full = dots.map(dot => dot.getBoundingClientRect()).map((r,i) =>
      r.left >= bounds.left && r.right <= bounds.right ? i+1 : 0).filter(Boolean);
    $('#range').textContent = full.length ? full[0]+'–'+full.at(-1)+' / '+dots.length : '';
  };
  strip.onscroll();
}
function measureText() {
  measureSummary(document);
  if (!$('#panel').hidden && S.sector !== null) layoutOrder();
}
document.fonts?.ready.then(measureText);
let landscape = innerWidth > innerHeight, resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (S.crag && $('#cWay').hidden !== tooShortForWay()) refreshCard();
    measureText();
    resizeMap(true);
    const rotated = landscape !== (innerWidth > innerHeight);
    landscape = innerWidth > innerHeight;
    if (rotated || !manualCamera) {
      if (S.crag) fitCrag(CRAG[S.crag]); else setViewBounds();
    }
    resizeTimer = 0;
    queueRelabel();
  }, 100);
});
function openPanel(key, sector) {
  const directory = hasDirectory(CRAG[key]);
  if (sector === undefined) sector = directory ? null : S.sector;
  if (directory && sector !== null) S.directoryScroll = $('#panel').hidden ? 0 : $('#panelBody').scrollTop;
  S.sector = sector;
  renderPanel();
}
const SECTOR_TAB_LIMIT = 5;
const hasDirectory = c => c.sectors.length > SECTOR_TAB_LIMIT;
function panelPhotos(c,ph) {
  return ph.length ? '<small>'+t(isB(c) ? 'rockPhoto' : 'wallPhoto')+'</small>'+photos(ph) : '';
}
function routeSources(c,url) {
  return `<small id="routeSources">${t('credits')} ${esc(D.built)} ${source(url,t(isB(c) ? 'boulderLink' : 'wallLink'))}</small>`;
}
function sectorDirectory(c,f) {
  const groups = c.sectors.map(s => s.routes.map(r => scopedRoute(r,f)));
  const rs = groups.flat();
  return summary(isB(c),filterKind() === 'mixed',f) +
    `<small>${t('sectorOrder',groups.length,rs.length)}</small>
    <div class="list box sectors">${groups.map((routes,i) =>
      row('sector:'+i,esc(local(c.sectors[i].name)),esc(matchCount({routes},true)),
        routes.filter(r => r.tier === 'pick').length,`<span class="no">${i+1}</span>`)).join('')}</div>
    ${filterNotice(rs)}${panelPhotos(c,validPhotos(c.ph))}${routeSources(c,c.url)}`;
}
function renderPanel(restore = false) {
  const c = CRAG[S.crag], f = effectiveFilters(filters,isB(c) && 'boulder');
  const sec = S.sector === null ? null : c.sectors[S.sector];
  const multi = c.sectors.length > 1, detail = hasDirectory(c) && sec !== null;
  const body = $('#panelBody'), scroll = body.scrollTop;
  $('#panelBack').textContent = t(detail ? 'allSectors' : 'map');
  $('#panelTitle').textContent = detail ? local(sec.name) : nameOf(c);
  $('#panelSubtitle').hidden = !detail;
  $('#panelSubtitle').textContent = detail ? join([nameOf(c),t('sectorPosition',S.sector+1,c.sectors.length)]) : '';
  $('#panel').hidden = false;
  if (sec === null) {
    body.innerHTML = sectorDirectory(c,f);
    measureSummary(body);
    body.scrollTop = restore ? scroll : 0;
    return;
  }
  const rs = sec.routes.map(r => scopedRoute(r,f));
  const sectorPhotos = validPhotos(sec.ph);
  const ph = detail || sectorPhotos.length ? sectorPhotos : validPhotos(c.ph);
  const note = textBlock('',sec.note?.note);
  const expanded = restore ? [...body.querySelectorAll('.rt[open]')].map(d => d.id) : [];
  body.innerHTML = (multi && !detail ? '<div class="sectabs">'+c.sectors.map((s,i) =>
    button('sector:'+i,esc(local(s.name)),'',S.sector === i)).join('')+'</div>' : '') +
    `<div class="toolbar">${choices('show',displayChoices(true),[filters.show])}${button('filter',t('filters'))}</div>
    ${detail ? note : ''}
    <div class="sequence"><small>${t(!sec.ordered ? 'sourceOrder' : isB(c) ? 'around' : 'sequence')} · <span id="range"></span></small>${sequence(rs)}</div>
    ${panelPhotos(c,ph)}
    ${detail ? '' : note}
    ${filterNotice(rs)}
    ${rs.some(r=>visible(r)) ? '' : '<p>'+t(multi ? 'emptySector' : 'empty')+'</p>'}
    ${rs.map((r,i) => visible(r) ? routeCard(r,i) : '').join('')}
    ${moreRoutes(rs,multi)}
    ${routeSources(c,sec.url)}`;
  body.scrollTop = 0;
  $('button.on', $('.sectabs') || $('.toolbar')).scrollIntoView({inline:'nearest',block:'nearest'});
  layoutOrder();
  for (const id of expanded) {
    const detail = document.getElementById(id);
    if (!detail) continue;
    detail.insertAdjacentHTML('beforeend',routeBody(sec,+detail.dataset.index));
    detail.open = true;
  }
  if (restore) body.scrollTop = scroll;
}
$('#panelBack').onclick = () => {
  if (S.sector === null || !hasDirectory(CRAG[S.crag])) {
    $('#panel').hidden = true;
    return;
  }
  const previous = S.sector;
  S.sector = null;
  renderPanel();
  $('#panelBody').scrollTop = S.directoryScroll;
  $('#panelBody [data-action="sector:'+previous+'"]').scrollIntoView({block:'nearest'});
};
document.addEventListener('click', e => {
  const photo = e.target.closest('.phs button');
  if (photo) {
    const img = $('img',photo), light = $('#light');
    $('img',light).src = img.src; $('img',light).className = '';
    $('p',light).textContent = t('photoCredit'); light.hidden = false;
    return;
  }
  const action = e.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  const [key,v] = action.split(':');
  if ((key === 'pick' || key === 'crag') && inPicks()) {
    const next = effectiveFilters(filters,S.tab);
    $('#info').hidden = true;
    if (next !== filters) changeFilters(next);
  }
  switch (key) {
    case 'group': {
      const group = e.target.closest('button'), lots = $('#lots-'+v);
      lots.hidden = !lots.hidden;
      group.setAttribute('aria-expanded', !lots.hidden);
      resizeMap();
      if (S.cluster) break;
      if (lots.hidden) openGroups.delete(v); else openGroups.add(v);
      S.group = lots.hidden ? [...openGroups].at(-1) : v;
      frameDrive();
      break;
    }
    case 'warning': {
      const el = e.target.closest('button'), expand = el.getAttribute('aria-expanded') !== 'true';
      S.warning = expand;
      showWarning(el,expand);
      resizeMap();
      fitZone();
      break;
    }
    case 'zone': setView(v); break;
    case 'crag': $('#info').hidden = true; selectCrag(v); break;
    case 'info': openInfo(); break;
    case 'lang': save('cm-lang',v); changeLanguage(v); break;
    case 'picks': recommended(v); break;
    case 'pick': {
      const [,crag,sector,index] = action.split(':');
      $('#info').hidden = true; selectCrag(crag); openPanel(crag,+sector); showRoute(+index);
      break;
    }
    case 'sector': openPanel(S.crag,+v); break;
    case 'route': showRoute(+v); break;
    case 'filter': case 'trad': openFilters(key === 'trad'); break;
    case 'all': case 'show': changeFilters({...filters, show:v || 'all'}); break;
    case 'type':
      if (v === 'boulder') draft.boulder = draft.boulder === 'on' ? 'off' : 'on';
      else draft.types = draft.types.includes(v) ? draft.types.filter(k => k !== v) : [...draft.types,v];
      renderOptions(); break;
    case 'pitch': draft.mp = v; renderOptions(); break;
    case 'display': draft.show = v; renderOptions(); break;
    case 'plus': case 'minus': draft[v] += key === 'plus' ? 1 : -1; renderOptions(); break;
  }
});
$('#light img').onclick = e => e.target.classList.toggle('zoom');
$('#lightClose').onclick = () => { $('#light').hidden = true; };

/* ---------------- recommendations & visitor information ---------------- */
function category(r, f = filters) {
  if (r.k === 'aid' || r.k === 'other') return null;
  if (r.k === 'tr') return f.types.includes('tr') ? 'sport' : null;
  return r.k === 'boulder' ? 'boulder' : trad(r) || r.p > 1 ? 'trad' : 'sport';
}
function showPage(key, title, content) {
  $('#infoTitle').textContent = t(title);
  $('#info').dataset.page = key;
  $('#infoLanguage').innerHTML = key === 'info' ? language() : '';
  $('#infoLanguage').hidden = key !== 'info';
  $('#infoBody').innerHTML = content;
  $('#info').hidden = false;
  measureSummary($('#infoBody'));
  $('#infoBody').scrollTop = 0;
}
const PLACE_LIMIT = 12;
function recommendationTab(tab,f) {
  const tabs = ['sport','trad','boulder'].filter(k => allRoutes.some(r => category(r,f) === k));
  return {tabs,current:tabs.includes(tab) ? tab : tabs[0]};
}
function recommendationDetails(c,j,r) {
  const wall = nameOf(c), lot = local(ZONE[c.zone].short);
  const stats = join([description(r),rating(r)]);
  const location = join([wall,c.sectors.length > 1 && local(c.sectors[j].name),lot !== wall && lot]);
  return [stats,location].map(line => '<small>'+series(esc(line))+'</small>').join('');
}
function recommended(tab) {
  const {tabs,current} = recommendationTab(tab,filters);
  S.tab = current;
  const rows = [], places = [];
  const b = S.tab === 'boulder', f = effectiveFilters(filters,S.tab);
  for (const c of D.crags) {
    const before = rows.length;
    let picks = 0;
    c.sectors.forEach((s,j) => s.routes.forEach((r,i) => {
      if (category(r,f) !== S.tab) return;
      r = scopedRoute(r,f);
      if (!visible(r,f)) return;
      if (r.tier === 'pick') picks++;
      rows.push({c,j,r,i});
    }));
    if (rows.length > before) places.push({c,picks,count:rows.length-before});
  }
  const rank = r => r.tier === 'pick' ? 0 : r.tier === 'out' ? 2 : 1;
  rows.sort((a,b) => rank(a.r) - rank(b.r) || (score(b.r) ?? -1) - (score(a.r) ?? -1) || (b.r.v - a.r.v));
  places.sort((a,b) => b.picks-a.picks || b.count-a.count);
  showPage('picks','recommended',(tabs.length > 1 ? choices('picks',tabs.map(k => [k,t(k === 'trad' ? 'tradTab' : k)]),[S.tab]) : '') +
    summary(b,false,f,S.tab) + (rows.length ? `<h3>${t(b ? 'rocks' : 'walls')}</h3><div class="list box">
      ${places.slice(0,PLACE_LIMIT).map(({c,picks}) => row('crag:'+c.key,esc(nameOf(c)),esc(join([local(ZONE[c.zone].short),walk(c)])),picks)).join('')}</div>
      ${places.length > PLACE_LIMIT ? '<small>'+t('firstPlaces',PLACE_LIMIT)+'</small>' : ''}
      <h3>${t('routes')}</h3><div class="list box">${rows.map(({c,j,r,i}) =>
        button(['pick',c.key,j,i].join(':'),`<span class="item">
          <span class="heading"><strong>${esc(r.n)}</strong><strong>${esc(r.g || '?')}</strong></span>
          ${recommendationDetails(c,j,r)}
          ${[r.why,r.x && t('rating',r.x)].filter(Boolean).map(alertTag).join('')}
        </span><b>›</b>`,'listRow')).join('')}</div>`
      : '<p>'+t('empty')+'</p>'));
}
function sectionHTML(section) {
  return `<details class="box"><summary>${esc(local(section.title))}</summary>${section.items.map(item => {
    const meta = typeof item === 'object' && item.t != null ? item : { t:item };
    const date = meta.checked || section.checked;
    return `<div class="entry">${rich(local(meta.t))}
      ${(meta.status || section.status) === 'unverified' ? alertTag(t('unverified')) : ''}
      <small>${sources(meta.src || section.src)} ${date ? `<span class="checked">${esc(t('checked',date))}</span>` : ''}</small></div>`;
  }).join('')}</details>`;
}
const isStandalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
function openInfo() {
  const sections = [...D.info.sections], invalid = invalidPhotoCount();
  if (D.drive.card.length) sections.unshift({when:'before',title:D.drive.title,items:D.drive.card.map(({text,...meta})=>({...meta,t:text}))});
  showPage('info','offline',`<div class="box">
    ${['tiles','photos'].map(k=>`<div class="progress"><b>${t(k)}</b><span id="${k}Count"></span></div><progress id="${k}Bar"></progress>`).join('')}
    ${invalid ? warn(t('badPhotos',invalid)) : ''}
    <small id="offState"></small><button class="primary" id="offGo"></button>
    ${isIOS && !isStandalone ? warn(t('install')) : ''}
    <small>${esc(join([offlineSize(),t('verify')]))}</small>
    <small>${t('photoRule')} ${lines(local(D.info.offline))}</small></div>` +
    ['before','onsite'].map(when => {
      const html = sections.filter(s=>s.when === when).map(sectionHTML).join('');
      return html ? '<h3>'+t(when)+'</h3>'+html : '';
    }).join('') + `<small>${lines(local(D.info.footer)) || t('credits')} ${t('disclaimer')}</small>`);
  $('#offGo').onclick = download;
  paintOffline(); checkOffline();
}
$('#infoBack').onclick = () => { $('#info').hidden = true; };
function shellReady(controller, repair) {
  if (!controller) return Promise.resolve(false);
  return new Promise(resolve => {
    const channel = new MessageChannel();
    // v5 has no status protocol. A missing reply must never count as ready.
    const finish = ready => { clearTimeout(timer); channel.port1.close(); resolve(ready); };
    const timer = setTimeout(() => finish(false), 5000);
    channel.port1.onmessage = ({ data }) => finish(data?.type === D.cachePrefix + '-shell-status' && data.ready === true);
    try { controller.postMessage({ type: D.cachePrefix + '-check-shell', repair }, [channel.port2]); }
    catch { finish(false); }
  });
}

let downloading = false, offlineCheck = 0, offline = null;
const offlineError = o => o.storageFull ? t('storageFull',o.missing) : t('unavailable');
function paintOffline() {
  const o = offline;
  $('#openInfo').classList.toggle('missing', !o?.ready);
  if ($('#status')) $('#status').textContent = t(o?.ready ? 'saved' : 'notSaved');
  const btn = $('#offGo');
  if (!btn) return;
  btn.disabled = downloading || !o || o.ready || o.unsupported;
  btn.textContent = !o ? t('checking') : downloading ? t('downloading') : o.ready ? t('saved') :
    o.error ? t('retry') : o.partial ? t('complete',o.missing) : t('download');
  $('#offState').textContent = !o ? '' : o.unsupported ? t('unsupported') : o.error ? offlineError(o) :
    o.missing ? t('missing',o.missing) : '';
  if (o?.counts) for (const [key,[done,total]] of Object.entries(o.counts)) {
    $('#'+key+'Count').textContent = done+' / '+total;
    $('#'+key+'Bar').value = total ? done / total : 1;
  }
}
function progress(have) {
  const groups = { tiles:tileUrls(), photos:offlinePhotos() };
  const counts = {}, todo = [];
  for (const [key,list] of Object.entries(groups)) {
    const missing = list.filter(url => !have.has(url));
    counts[key] = [list.length - missing.length,list.length];
    for (const url of missing) todo.push([key,url]);
  }
  return { counts, todo, missing:todo.length, partial:!!preference(D.cachePrefix+'-download') || counts.tiles[0] === groups.tiles.length };
}
async function checkOffline(repair = false) {
  if (downloading) return;
  const check = ++offlineCheck;
  if (!('caches' in window) || !('serviceWorker' in navigator)) {
    offline = {error:true,unsupported:true}; paintOffline(); return;
  }
  const controller = navigator.serviceWorker.controller;
  try {
    const cache = await caches.open(TILE_CACHE);
    const state = progress(new Set((await cache.keys()).map(r => canonical(r.url))));
    const shell = await shellReady(controller, repair);
    if (check !== offlineCheck) return;
    state.ready = controller === navigator.serviceWorker.controller && shell && !state.missing;
    state.storageFull = !!state.missing && offline?.storageFull;
    state.error = !state.ready && (!state.missing || repair || state.storageFull);
    offline = state;
  } catch {
    if (check !== offlineCheck) return;
    offline = {error:true};
  }
  paintOffline();
  return offline.ready;
}
async function download() {
  if (downloading) return;
  save(D.cachePrefix+'-download','1');
  downloading = true;
  ++offlineCheck;
  paintOffline();
  try {
    registerWorker();
    try { await navigator.storage?.persist?.(); } catch {}
    const cache = await caches.open(TILE_CACHE);
    offline = progress(new Set((await cache.keys()).map(r => canonical(r.url))));
    paintOffline();
    const controller = new AbortController();
    const { signal } = controller;
    let i = 0;
    const worker = async () => {
      while (!signal.aborted && i < offline.todo.length) {
        const [key,url] = offline.todo[i++];
        let r;
        try { r = await fetch(url, { mode:'cors', credentials:'omit', signal }); }
        catch { continue; }
        if (signal.aborted) continue;
        if (key === 'photos' && (r.status === 404 || r.status === 410)) {
          gonePhotos.add(url);
          save(goneKey,JSON.stringify([...gonePhotos]));
          offline.counts.photos[1]--;
        } else {
          if (!r.ok) continue;
          try {
            await cache.put(url,r);
          } catch (e) {
            if (e?.name === 'QuotaExceededError') controller.abort();
            continue;
          }
          offline.counts[key][0]++;
        }
        offline.missing--;
        paintOffline();
      }
    };
    await Promise.all(Array.from({length:8},worker));
    offline.storageFull = signal.aborted;
  } catch {
    offline = {error:true};
  } finally {
    downloading = false;
    const ready = await checkOffline(true);
    if (ready !== undefined) toast(ready ? t('saved') : offlineError(offline));
  }
}
function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { e.hidden = true; }, 3500); }

/* ---------------- GPS & compass ---------------- */
let meMarker = null, watchId = null, wake = null;
function showPosition() {
  $('#btnMe').classList.remove('busy');
  if (!meMarker) {
    const e = el('div'); e.style.cssText = 'width:20px;height:20px;border-radius:50%;background:#1f6fff;border:3px solid #fff;box-shadow:0 0 0 2px #1f6fff,0 1px 6px #000a';
    meMarker = new maplibregl.Marker({ element: e }).setLngLat(S.me).addTo(map);
  } else meMarker.setLngLat(S.me);
  map.getSource('acc').setData(lineFC([circle(S.me, Math.min(S.accuracy || 0, 300))]));
}
function startGPS() {
  if (!navigator.geolocation) { toast(t('noGPS')); return; }
  if (watchId != null) { if (S.me) goTo(S.me, Math.max(map.getZoom(), 17)); else toast(t('waiting')); return; }
  $('#btnMe').classList.add('busy');
  watchId = navigator.geolocation.watchPosition(pos => {
    const first = !S.me;
    S.accuracy = pos.coords.accuracy;
    S.me = [pos.coords.longitude, pos.coords.latitude];
    if (!mapReady) return;
    showPosition();
    const inBox = S.me[1] > BOX.big[0] && S.me[1] < BOX.big[2] && S.me[0] > BOX.big[1] && S.me[0] < BOX.big[3];
    if (first) {
      if (inBox) goTo(S.me, Math.max(map.getZoom(), 16));
      const tip = !preference('cm-gps-tip');
      if (tip || !inBox) toast(join([!inBox && t('outside',local(D.name)),tip && t('gpsTip')]));
      save('cm-gps-tip','1');
    }
    else if (S.follow && inBox) map.easeTo({ center: S.me, duration: 500 });
    if (S.crag && !$('#card').hidden) { const g = $('#card .gps'); if (g) g.outerHTML = gpsLine(CRAG[S.crag]); }
  }, err => {
    $('#btnMe').classList.remove('busy');
    toast(err.code === 1 ? t('denied') : t('noFix'));
    if (err.code === 1) { navigator.geolocation.clearWatch(watchId); watchId = null; }
  }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 60000 });
  if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(w => { wake = w; }).catch(() => {});
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && watchId != null && 'wakeLock' in navigator) navigator.wakeLock.request('screen').then(w => { wake = w; }).catch(() => {});
});
$('#btnMe').onclick = whenReady(() => S.me ? toggleFollow() : startGPS());

let lastTurn = 0;
function onOrient(e) {
  let h = null;
  if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
  else if (e.absolute && typeof e.alpha === 'number') h = 360 - e.alpha;
  if (!mapReady || h == null || !S.follow) return;
  S.heading = h;
  const now = Date.now(); if (now - lastTurn < 250) return; lastTurn = now;
  if (Math.abs(((h - map.getBearing() + 540) % 360) - 180) > 4) map.easeTo({ bearing: h, duration: 240, easing: t => t });
}
async function toggleFollow() {
  if (S.follow) { S.follow = false; toolLabels(); return; }
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
      const r = await DeviceOrientationEvent.requestPermission();
      if (r !== 'granted') { toast(t('noCompass')); return; }
    }
  } catch (e) { toast(t('noCompass')); return; }
  window.addEventListener('deviceorientationabsolute', onOrient, true);
  window.addEventListener('deviceorientation', onOrient, true);
  S.follow = true; toolLabels();
  if (mapReady && S.me) goTo(S.me, Math.max(map.getZoom(), 17));
  toast(t('following'));
}

function toolLabels() {
  $('#btnMe').classList.toggle('on', S.follow);
  $('#btnMe').textContent = t(S.follow ? 'heading' : 'locate');
  $('#btnBase').textContent = t(S.base === 'sat' ? 'topo' : 'sat');
  const busy = $('#btn3d').classList.contains('busy');
  $('#btn3d').textContent = t(!S.d3 ? 'three' : busy ? 'loading' : 'two');
}
new MutationObserver(() => {
  toolLabels();
  if (!S.d3) return;
  if ($('#btn3d').classList.contains('busy')) toast(t('terrain'));
  else if (map.getPitch() >= 50 && !preference('cm-tilt-tip')) {
    save('cm-tilt-tip','1'); toast(t('gesture'));
  }
}).observe($('#btn3d'),{attributes:true,attributeFilter:['class']});
function changeLanguage(value) {
  clearTimeout(toast.t);
  $('#toast').hidden = true;
  const body = $('#infoBody'), scroll = body.scrollTop;
  const expanded = [...body.querySelectorAll('details')].map(d => d.open);
  lang = value;
  document.documentElement.lang = lang;
  document.title = local(D.title);
  for (const id of ['panelBack','infoBack']) $('#'+id).textContent = t('map');
  $('#lightClose').textContent = t('close');
  toolLabels(); localizeMap(); applyCap(); refreshCard(); syncMap(!S.d3);
  if (!$('#panel').hidden) renderPanel(true);
  if (!$('#info').hidden) {
    if (inPicks()) recommended(S.tab); else openInfo();
    body.querySelectorAll('details').forEach((d,i) => d.open = expanded[i]);
    body.scrollTop = scroll;
  }
}

/* ---------------- 2D / 3D / base ---------------- */
$('#btn3d').onclick = whenReady(() => {
  S.d3 = !S.d3;
  $('#btn3d').classList.toggle('on', S.d3);
  if (S.d3) {
    if (S.crag && !CRAG[S.crag].approach.trail.length) return fitCrag(CRAG[S.crag]);
    const c = S.crag ? [CRAG[S.crag].lng, CRAG[S.crag].lat] : map.getCenter().toArray();
    flatThenTilt(c, S.crag ? Math.max(map.getZoom(), 16.6) : map.getZoom());
  } else {
    flat3dOff();
  }
});
$('#btnBase').onclick = whenReady(() => {
  S.base = S.base === 'sat' ? 'topo' : 'sat';
  syncMap(false);
  toolLabels();
  if (S.base === 'topo' && map.getZoom() > D.sources.topo.maxZoom + 1) toast(t('maxZoom',D.sources.topo.maxZoom));
});

document.documentElement.style.setProperty('--accent', D.accent);
let mapNotice = '', noticeTimer;
function paintMapNotice() {
  const el = $('#mapNotice'), retry = $('#retryMap');
  el.hidden = !mapNotice;
  $('#mapMessage').textContent = mapNotice ? t(mapNotice) : '';
  retry.hidden = mapNotice !== 'failedMap';
  retry.textContent = retry.hidden ? '' : t('retry');
  $('#map').classList.toggle('unavailable', !mapReady);
  for (const id of ['btn3d','btnBase','btnMe']) $('#'+id).disabled = !mapReady;
}
function mapFailed() {
  clearTimeout(noticeTimer);
  mapReady = false;
  mapNotice = 'failedMap';
  paintMapNotice();
}
function startMap(automatic = false) {
  noticeTimer = setTimeout(() => {
    if (automatic && !mapReady) return mapFailed();
    mapNotice = 'slowMap';
    paintMapNotice();
  }, 8000);
  try { map = createMap(); } catch { return mapFailed(); }
  const current = map;
  let lost = false;
  listen('error', e => {
    // Missing raster tiles are normal offline. The embedded style needs no network.
    if (current !== map || lost || ['sat','topo','dem'].includes(e.sourceId)) return;
    if (!mapReady) mapFailed();
    else if (errs.length < 60) errs.push(String(e.error?.message || e));
  });
  listen('webglcontextlost', () => {
    if (current !== map) return;
    lost = true;
    mapReady = false;
    tiltSeq++;
    S.d3 = false;
    $('#btn3d').classList.remove('busy','on');
    if (relabelQ) cancelAnimationFrame(relabelQ);
    relabelQ = 0;
    clearTimeout(noticeTimer);
    mapNotice = 'restoringMap';
    paintMapNotice();
    noticeTimer = setTimeout(mapFailed, 8000);
  });
  listen('movestart', e => {
    rttFresh = false;
    if (!e.automatic && (!S.d3 || e.originalEvent)) manualCamera = true;
  });
  listen('idle', () => { if (S.d3 && !rttFresh) { rttFresh = true; redrawTerrain(); } });
  listen('move', queueRelabel);
  listen('render', () => {
    if (current !== map || !mapReady || !map.getCanvas().style.visibility) return;
    const paths = map.queryRenderedFeatures({layers:['ap-c','ap-trail','ap-off']});
    if (paths.every(f => f.properties.key === S.crag)) map.getCanvas().style.visibility = '';
  });
  function ready() {
    if (current !== map || mapReady || (mapNotice === 'failedMap' && !lost)) return;
    mapReady = true;
    if (lost) {
      clearTimeout(noticeTimer);
      mapNotice = '';
      lost = false;
      if (map.terrain || map.getPitch()) flat3dOff();
      if (lots.length) localizeMap();
    }
    resizeMap(true);
    syncMap();
    if (S.me) showPosition();
  }
  // MapLibre rebuilds its style asynchronously after the canvas is restored.
  listen('webglcontextrestored', () => {
    if (current !== map || !lost) return;
    if (map.isStyleLoaded()) return ready();
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => map.isStyleLoaded() ? ready() : retryMap(true), 1500);
  });
  listen('style.load', ready);
  listen('load', () => {
    if (current !== map || lost) return;
    clearTimeout(noticeTimer);
    if (mapNotice === 'slowMap') {
      mapNotice = '';
      paintMapNotice();
    }
  });
}
function retryMap(automatic = false) {
  clearTimeout(noticeTimer);
  for (const sub of subscriptions.splice(0)) sub.unsubscribe();
  markerClicks.abort();
  markerClicks = new AbortController();
  for (const m of [...lots,...gates,...landmarks,...Object.values(cragMarkers),...arrows.map(a=>a.marker),meMarker]) m?.remove();
  gates.length = landmarks.length = 0;
  for (const k in cragMarkers) delete cragMarkers[k];
  map?.remove();
  map = null;
  // A failed WebGL constructor can leave a canvas without a Map instance.
  $('#map').replaceChildren();
  lots.length = parkingGroups.length = arrows.length = 0;
  meMarker = null;
  mapNotice = '';
  paintMapNotice();
  startMap(automatic);
}
$('#retryMap').onclick = () => retryMap();
changeLanguage(lang);
checkOffline();
startMap();

/* ---------------- service worker ---------------- */
function registerWorker() {
  navigator.serviceWorker?.register('./sw.js', { updateViaCache: 'none' })
    .then(registration => { if (registration.active) return registration.update(); }).catch(() => {});
}
navigator.serviceWorker?.addEventListener('controllerchange', () => {
  checkOffline();
});
registerWorker();
window.__rr = { errs, get map(){return map;}, S, tileUrls, photoUrls, selectCrag, openPanel, setView };
})();
