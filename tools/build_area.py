#!/usr/bin/env python3
"""Build areas/<id>/data.js entirely from local inputs. Schema: areas/README.md."""
import argparse
import heapq
import json
import math
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit

from mp_facts import check_facts, check_photos, check_text, checked_url

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("id")
parser.add_argument("--areas", type=Path, default=Path(__file__).resolve().parents[1] / "areas")
args = parser.parse_args()
if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", args.id):
    parser.error("invalid area id")
root = args.areas / args.id
src = root / "data-src"


def read(file):
    return json.loads(file.read_text(encoding="utf-8"))


area = read(root / "area.json")
legacy = area.get("legacy", {})
crags = read(root / "crags.json")


def merge_fields(base, patch):
    for key, value in patch.items():
        old = base.get(key)
        if key == "pitches" and isinstance(value, list) and all(isinstance(p, dict) for p in value):
            pitches = old if isinstance(old, list) else []
            for i, update in enumerate(value):
                if i == len(pitches):
                    pitches.append({})
                merge_fields(pitches[i], update)
            value = pitches
        elif isinstance(value, dict) and set(value) <= {"zh", "en"}:
            prior = {"zh": old} if isinstance(old, str) else old or {}
            value = {**prior, **value}
        elif isinstance(old, dict) and isinstance(value, str) and set(old) <= {"zh", "en"}:
            value = {**old, "zh": value}
        if isinstance(value, dict) and set(value) == {"zh", "en"} and value["zh"] == value["en"] == "":
            base.pop(key, None)
        else:
            base[key] = value


notes = {"routes": {}, "sectors": {}}
references = {}
fa_overrides = {}
by_key = {c["key"]: c for c in crags}
for file in [root / "notes.json", *sorted((root / "text").glob("*.json"))]:
    if not file.exists():
        continue
    overlay = read(file)
    for key, fields in overlay.get("crags", {}).items():
        if key not in by_key:
            print(f"{file}: 跳过未列入 crags.json 的岩壁 {key}", file=sys.stderr)
            continue
        merge_fields(by_key[key], fields)
    for category, entries in notes.items():
        for ident, fields in overlay.get(category, {}).items():
            if category == "routes" and "fa" in fields:
                check_text("fa", fields["fa"], f"{file} routes {ident}")
                fa_overrides[ident] = fields.pop("fa")
            references[category, ident] = file
            merge_fields(entries.setdefault(ident, {}), fields)

visitor = read(root / "info.json") if (root / "info.json").exists() else {}


def normalize_missing_fa(record):
    # Older exports used null for an absent FA when skipping the detail page.
    if record.get("page") is False and "fa" in record and record["fa"] is None:
        record["fa"] = ""
    return record


mp = {}
historical = set()
for filename in ["mp.json", *legacy.get("extra", [])]:
    batch = json.loads((src / filename).read_text(encoding="utf-8"), object_hook=normalize_missing_fa)
    old = args.id == "redrock" and filename in {"mp.json", "mp_more.json", "mp_boulders.json"}
    if old:
        historical.update(batch)
    else:
        historical.difference_update(batch)
    for node in batch.values():
        check_facts(node, filename, old=old)
    mp.update(batch)
photos = read(src / legacy["photos"]) if "photos" in legacy else {}
check_photos(photos, legacy.get("photos"))
osm = read(src / "osm.json")["elements"]
roads = read(src / "roads.json")["elements"] if (src / "roads.json").exists() else []
def number(value, label, low=-math.inf, high=math.inf, integer=False):
    if (type(value) not in (int, float) or (integer and type(value) is not int)
            or not low <= value <= high or not math.isfinite(value)):
        raise ValueError(f"{args.id} {label}: invalid number {value!r}")
    return value


def point(pair, label):
    if not isinstance(pair, (tuple, list)) or len(pair) != 2:
        raise ValueError(f"{label}: invalid coordinates")
    number(pair[0], label + " lng", -180, 180)
    number(pair[1], label + " lat", -90, 90)


def bounds(box, label):
    if not isinstance(box, list) or len(box) != 4:
        raise ValueError(f"{label}: invalid bounds")
    south, west, north, east = box
    point([west, south], label)
    point([east, north], label)
    if south >= north or west >= east:
        raise ValueError(f"{label}: invalid bounds")


view = area["map"]
point(view["center"], "map.center")
bounds(view["bounds"], "map.bounds")
number(view["zoom"], "map.zoom", 0, 22)
number(view.get("minZoom", 10), "map.minZoom", 0, 10, True)
number(view.get("terrainMin", 0), "map.terrainMin")
for key, value in area.get("checks", {}).items():
    number(value, "checks." + key, 0, integer=key in ("rope", "boulder", "zones", "minRoutes", "minProblems", "minDrivePoints"))
for marker in area["drive"].get("markers", []):
    point(marker["at"], "drive.markers")
for arrow in area["drive"].get("arrows", []):
    number(arrow["spacing"], "drive.arrows.spacing", 1)
if "origin" in area["drive"]:
    point(area["drive"]["origin"], "drive.origin")

zones = {}
for z in area["zones"]:
    key = z["key"]
    if key in zones or key == "drive" or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", key):
        raise ValueError(f"invalid or duplicate zone {key}")
    point([z["lng"], z["lat"]], key)
    if "bounds" in z:
        bounds(z["bounds"], key)
    for field in ("maxOff", "maxApproach"):
        if field in z:
            number(z[field], f"{key} {field}", 0)
    z.setdefault("short", z["name"])
    kinds = {c["kind"] for c in crags if c["zone"] == key}
    if not kinds:
        raise ValueError(f"{args.id}: no crags for zone {key}")
    z["kind"] = "mixed" if len(kinds) > 1 else next(iter(kinds))
    zones[key] = z


# ---------- grades ----------
def grade_num(g):
    """5.10d -> 10.75 ; returns None if unknown. Slash/plus grades take the harder end."""
    if not g: return None
    m = re.match(r'5\.(\d+)([a-d])?(?:/([a-d]))?([+-])?', g.strip())
    if not m: return None
    n = int(m.group(1)); letter = m.group(3) or m.group(2); pm = m.group(4)
    if n < 10:
        return n + (0.5 if pm == '+' else 0)
    if letter: sub = 'abcd'.index(letter)
    elif pm == '+': sub = 3
    elif pm == '-': sub = 0
    else: sub = 1
    return n + sub / 4


def v_num(g):
    """V3 -> 3 ; ranges and +/- take the harder end (V4-5 -> 5, V5- -> 5) ; V-easy -> 0."""
    if not g: return None
    g = re.sub(r'\s+(?:PG13|R|X)$', '', g.strip())
    if re.fullmatch(r'V-?(easy|B)', g, re.I): return 0
    m = re.fullmatch(r'V(\d+)(?:-(\d+)|[+-])?', g)
    return int(m.group(2) or m.group(1)) if m else None

def classify(r):
    """Retain the legacy pure-sport flag for migration comparisons only."""
    t = (r.get('type') or '')
    kinds = [k.strip() for k in t.split(',')]
    is_sport = 'Sport' in kinds
    is_trad = 'Trad' in kinds
    is_tr = 'TR' in kinds
    pitches = 1
    m = re.search(r'(\d+) pitches', t)
    if m: pitches = int(m.group(1))
    if not is_sport or is_trad:
        ns = '传统攀' if is_trad and not is_sport else ('混合保护' if is_trad else ('顶绳' if is_tr else t.split(',')[0]))
        ns = ns or '其他'
    else: ns = ''
    return ns, pitches, grade_num(r.get('grade'))

AID_GRADE = re.compile(r"\b[AC]\d")


def route_kind(t, grade):
    kinds = {k.strip() for k in (t or "").split(",")}
    if "Aid" in kinds or AID_GRADE.search(grade or ""):
        return "aid"
    if "Sport" in kinds and "Trad" in kinds:
        return "mixed"
    for tag in ("Boulder", "Sport", "Trad", "TR"):
        if tag in kinds:
            return tag.lower()
    return "other"


def safety(r):
    for key in ("safety", "gradeline", "grade"):
        m = re.search(r"\b(PG-?13|R|X)\b", r.get(key) or "")
        if m:
            return m[1].replace("-", "")
    return ""


def photo_url(url):
    parts = urlsplit(checked_url(url, "照片 img", image=True))
    host = parts.hostname
    if parts.port and parts.port != 443:
        host += f":{parts.port}"
    return parts._replace(netloc=host, fragment="").geturl()


def photo_list(obj, category, use_legacy):
    if use_legacy:
        return [{"u": photo_url(p["u"])} for p in photos[category][str(obj["id"])]]
    return [{"u": photo_url(p if isinstance(p, str) else p["img"])} for p in obj.get("photos", [])]


def omit_photos(cfg, crag):
    if "nophoto" not in cfg:
        return
    label = f"{args.id} crags.json {cfg['key']} nophoto"
    ids = cfg["nophoto"]
    if not isinstance(ids, list):
        raise ValueError(f"{label} 请写成照片编号字符串数组")
    hidden = set()
    for ident in ids:
        if not isinstance(ident, str):
            raise ValueError(f"{label} 照片编号 {ident!r} 请改成字符串")
        if ident in hidden:
            raise ValueError(f"{label} 照片 {ident} 重复，请只列一次")
        hidden.add(ident)
    found = set()
    albums = [crag, *crag["sectors"]]
    for sector in crag["sectors"]:
        albums.extend(sector["routes"])
    for album in albums:
        kept = []
        for photo in album["ph"]:
            match = re.search(r"/climb/([0-9]+)_", urlsplit(photo["u"]).path)
            if match and match[1] in hidden:
                found.add(match[1])
            else:
                kept.append(photo)
        album["ph"] = kept
    for ident in ids:
        if ident not in found:
            raise ValueError(f"{label} {ident!r} 这面墙已经没有这张照片，请删掉 nophoto 中的这一条")


def area_url(a):
    return a.get("url") or "https://www.mountainproject.com/area/" + str(a["id"])


def annotation(category, obj):
    key = str(obj["id"])
    lookup = notes.get(category, {})
    references.pop((category, key), None)
    return {"note": lookup[key]} if lookup.get(key) else {}


def feet(t):
    m = re.search(r'(\d+) ft', (t or '').replace(',', ''))
    return int(m.group(1)) if m else None


def first_ascent(route, use_legacy):
    ident = str(route["id"])
    if ident in fa_overrides:
        return fa_overrides[ident]
    fa = route.get("fa") or ""
    # A bare "unknown" is a plain answer, not commentary, and would drown the list.
    if not fa or use_legacy:
        return fa
    unknown = re.fullmatch(r"\W*(?:fa:?\s*)?(?:unknown|unk|unlisted|n\W*a)\W*", fa, re.I)
    if re.search(r"[?？]", fa) or (not unknown and (
            not re.search(r"\d|\b[A-Z][a-z]+", fa)
            or re.search(r"\b(i think|probably|not sure|someone|book)\b", fa, re.I))):
        print(f"首攀待核对 {ident} {route['name']} {fa}", file=sys.stderr)
    return fa


def check_route_order(cfg, sectors):
    label = f"{args.id} crags.json {cfg['key']}"
    lr = cfg.get("lr", {})
    alone = cfg.get("alone", [])
    if "ordered" in cfg and cfg["ordered"] is not False:
        raise ValueError(f"{label} ordered 只能写 false，要显示左右次序请删掉该字段")
    if not isinstance(lr, dict):
        raise ValueError(f"{label} lr 请写成线路编号到次序的对象")
    if not isinstance(alone, list):
        raise ValueError(f"{label} alone 请写成线路编号数组")
    ids = {r["id"] for s in sectors for r in s["routes"]}
    for ident, value in lr.items():
        if ident not in ids:
            raise ValueError(f"{label} lr 线路 {ident} 不在这面墙，请核对线路编号或移到所属岩壁")
        if type(value) is not int or not 0 <= value < 999999:
            raise ValueError(f"{label} 线路 {ident} 的 lr 为 {value!r}，请改成 0 到 999998 的整数")
    seen = set()
    for ident in alone:
        if not isinstance(ident, str) or ident not in ids:
            raise ValueError(f"{label} alone 线路 {ident!r} 不在这面墙，请用本岩壁的线路编号字符串")
        if ident in seen:
            raise ValueError(f"{label} alone 线路 {ident} 重复，请只列一次")
        seen.add(ident)


def check_route_types(cfg, sectors):
    if "type" not in cfg:
        return
    label = f"{args.id} crags.json {cfg['key']}"
    types = cfg["type"]
    if not isinstance(types, dict):
        raise ValueError(f"{label} type 请写成线路编号到类型的对象")
    ids = {r["id"] for s in sectors for r in s["routes"]}
    allowed = ("Trad", "Sport", "TR", "Boulder", "Aid")
    for ident, value in types.items():
        if ident not in ids:
            raise ValueError(f"{label} type 线路 {ident} 不在这面墙，请核对线路编号或移到所属岩壁")
        if value not in allowed:
            raise ValueError(f"{label} 线路 {ident} 的 type 为 {value!r}，请改成 {'、'.join(allowed)} 之一")


def check_route_grades(cfg, sectors):
    if "grade" not in cfg:
        return
    label = f"{args.id} crags.json {cfg['key']}"
    grades = cfg["grade"]
    if not isinstance(grades, dict):
        raise ValueError(f"{label} grade 请写成线路编号到难度的对象")
    routes = {r["id"]: r for s in sectors for r in s["routes"]}
    for ident, value in grades.items():
        if ident not in routes:
            raise ValueError(f"{label} grade 线路 {ident} 不在这面墙，请核对线路编号或移到所属岩壁")
        route = routes[ident]
        line = f"{label} 线路 {ident} {route['name']}"
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"{line} 的 grade 为 {value!r}，请改成非空的难度字符串")
        check_text("grade", value, line)
        if value.strip() == route.get("grade", "").strip():
            raise ValueError(f"{line} 抓来的难度已经是 {value.strip()}，请删掉 grade 中的这一条")


def build_sector(a, use_legacy, cfg):
    rs = []
    routes = a['routes']
    lr = cfg.get("lr", {})
    has_override = any(r["id"] in lr for r in routes)
    if has_override:
        routes = [dict(r, lr=lr[r["id"]]) if r["id"] in lr else r for r in routes]
    missing = [r for r in routes if r.get("lr") is None or r["lr"] >= 999999]
    if has_override or "split" in cfg:
        if missing:
            names = "、".join(f"{r['id']} {r['name']}" for r in missing)
            reason = "split 需要可靠的左右次序，" if "split" in cfg else "校正 lr 后仍"
            raise ValueError(f"{args.id} crags.json {cfg['key']} 分区 {a['id']}（{a['name']}）"
                             f"{reason}有线路缺号（{names}），请在 lr 中也给这些线路写上次序")
        positions = {}
        for r in routes:
            pos = r["lr"]
            if pos in positions:
                raise ValueError(f"{args.id} crags.json {cfg['key']} 分区 {a['id']} 线路 {positions[pos]} 和 "
                                 f"{r['id']} 的 lr 重复（{pos}），请给同一分区的线路指定不同次序")
            positions[pos] = r["id"]
    for r in routes:
        label = f"{r['id']} {r['name']}"
        for key, low, high in (("stars", 0, 4), ("votes", 0, math.inf), ("lr", 0, math.inf),
                               ("pitches", 1, math.inf), ("ft", 1, math.inf), ("length", 1, math.inf)):
            if r.get(key) is not None:
                number(r[key], f"{label} {key}", low, high, key != "stars")
        if "lat" in r or "lng" in r:
            point([r.get("lng"), r.get("lat")], label)
        if not isinstance(r.get("type"), str):
            raise ValueError(f"{label}: invalid type")
    ordered = not missing
    if ordered:
        routes = sorted(routes, key=lambda r: r['lr'])
    types = cfg.get("type", {})
    grades = cfg.get("grade", {})
    for r in routes:
        if r["id"] in types:
            original = r["type"].lstrip()
            if original and not original.startswith(","):
                raise ValueError(f"{args.id} crags.json {cfg['key']} 线路 {r['id']} {r['name']} 抓来的类型不为空"
                                 f"（{r['type']!r}），请删掉 type 中的这一条")
            r = dict(r, type=types[r["id"]] + original)
        if r["id"] in grades:
            r = dict(r, grade=grades[r["id"]].strip())
        k = route_kind(r.get('type'), r.get('grade'))
        grade = (r.get('grade') or '').strip() if k == 'boulder' else r['grade']
        vn = v_num(grade) if k == 'boulder' else None
        if k == 'boulder' and vn is None:
            grade = ''
        if k == 'boulder':   # tier is filled in by the page from the chosen cap
            ns, pitches, gn = '', 1, None
        else:
            ns, pitches, gn = classify(r)
        if r["id"] in grades and gn is None and vn is None and not AID_GRADE.search(grade):
            raise ValueError(f"{args.id} crags.json {cfg['key']} 线路 {r['id']} {r['name']} 的 grade 为 {r['grade']!r}，"
                             "无法识别难度，请核对线路类型和难度写法")
        label = f"{r['id']} {r['name']}"
        number(pitches, label + " pitches", 1, integer=True)
        ft = feet(r["type"])
        if ft is not None:
            number(ft, label + " ft", 1, integer=True)
        note = notes["routes"].get(str(r["id"]), {})
        if "p" in note:
            pitches = number(note["p"], label + " note.p", 1, integer=True)
        desc = note.get("pitches", [])
        if not isinstance(desc, list) or len(desc) > pitches:
            raise ValueError(f"{label}: 逐段说明超出段数 {pitches} 或格式错误")
        for j, pitch in enumerate(desc, 1):
            if not isinstance(pitch, dict):
                raise ValueError(f"{label} 第 {j} 段说明格式错误")
            if "ft" in pitch:
                number(pitch["ft"], f"{label} 第 {j} 段 ft", 1, integer=True)
        rs.append({
            'id': r['id'], 'n': r['name'], 'g': grade, 'gn': gn, 'vn': vn, 't': (r.get('type') or '').split(',')[0],
            'type': r.get('type'), 'ft': ft, 'p': pitches,
            's': r.get('stars'), 'v': r.get('votes') or 0, 'tier': None, 'ns': ns,
            'fa': first_ascent(r, use_legacy), 'url': r['url'],
            'ph': photo_list(r, 'routes', use_legacy),
            'k': k, 'x': safety(r), **annotation('routes', r),
        })
        if r["id"] in cfg.get("alone", ()):
            rs[-1]["alone"] = True
    return {'id': a['id'], 'name': a['name'], 'lat': a['lat'], 'lng': a['lng'],
            'url': area_url(a), 'ordered': ordered and cfg.get("ordered", True),
            'ph': photo_list(a, 'areas', use_legacy), **annotation('sectors', a), 'routes': rs}


def split_sector(cfg, sector):
    label = f"{args.id} crags.json {cfg['key']} split"
    parts = cfg["split"]
    if not isinstance(parts, list) or len(parts) < 2:
        raise ValueError(f"{label} 请写成至少 2 段的数组，不分段请删掉 split")
    if not sector["ordered"]:
        raise ValueError(f"{label} 需要可靠的左右次序，请核实次序并删掉 ordered: false，或删掉 split")
    routes = sector["routes"]
    positions = {r["id"]: i for i, r in enumerate(routes)}
    starts = []
    for i, part in enumerate(parts, 1):
        where = f"{label} 第 {i} 段"
        if not isinstance(part, dict):
            raise ValueError(f"{where} 请写成含 name、first 和 note 的对象")
        for field in ("name", "note"):
            value = part.get(field)
            if not isinstance(value, dict) or not all(
                    isinstance(value.get(k), str) and value[k].strip() for k in ("zh", "en")):
                raise ValueError(f"{where} {field} 请同时填写非空的中文 zh 和英文 en")
        first = part.get("first")
        if not isinstance(first, str) or first not in positions:
            raise ValueError(f"{where} first {first!r} 不在这面墙，请用本岩壁的线路编号字符串")
        start = positions[first]
        if i == 1 and start != 0:
            raise ValueError(f"{where} first 请改成排好次序后的第一条线路 {routes[0]['id']}")
        if starts and start <= starts[-1]:
            raise ValueError(f"{where} first {first} 次序倒了或重复，请按校正后的左右次序填写不同的起点")
        starts.append(start)
    starts.append(len(routes))
    return [dict(sector, name=part["name"], ph=[], routes=routes[starts[i]:starts[i+1]],
                 note={**sector.get("note", {}), "note": part["note"]})
            for i, part in enumerate(parts)]


def leaves(a):
    point([a['lng'], a['lat']], str(a['id']))
    if a['routes']: yield a
    for c in a['children']:
        yield from leaves(c)

# ---------- trail graph ----------
def hav(a, b):
    R = 6371000; p1, p2 = math.radians(a[0]), math.radians(b[0])
    x = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(b[1] - a[1]) / 2) ** 2
    return 2 * R * math.asin(math.sqrt(x))

def graph(elements, kinds, oneway=False):
    G = {}; pos = {}
    for e in elements:
        if e['type'] != 'way' or e.get('tags', {}).get('highway') not in kinds: continue
        ns = e['nodes']; geo = e['geometry']
        ow = oneway and e['tags'].get('oneway') == 'yes'
        for n, p in zip(ns, geo, strict=True):
            point([p['lon'], p['lat']], f"OSM {n}")
            pos[n] = (p['lat'], p['lon'])
        for i in range(len(ns) - 1):
            d = hav(pos[ns[i]], pos[ns[i + 1]])
            G.setdefault(ns[i], []).append((ns[i + 1], d))
            G.setdefault(ns[i + 1], [])
            if not ow: G[ns[i + 1]].append((ns[i], d))
    return G, pos

def nearest(pos, G, pt):
    return min((n for n in G), key=lambda n: hav(pos[n], pt))

def dijkstra(G, s):
    dist = {s: 0}; prev = {}; pq = [(0, s)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist.get(u, 1e18): continue
        for v, w in G[u]:
            nd = d + w
            if nd < dist.get(v, 1e18):
                dist[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
    return dist, prev

def path_to(prev, s, t):
    p = [t]
    while p[-1] != s: p.append(prev[p[-1]])
    return p[::-1]

FOOT = {'path', 'footway', 'steps', 'track', 'pedestrian', 'bridleway', 'service'}
TG, TP = graph(osm, FOOT)
if not TG:
    raise ValueError(f"{args.id}: {src / 'osm.json'} 没有可用步道")
walk_edges, drive_edges = set(), set()


def record(edges, nodes):
    for a, b in zip(nodes, nodes[1:]):
        edges.add((min(a, b), max(a, b)))


foot_from = {}
for P in zones.values():
    s = nearest(TP, TG, (P['lat'], P['lng']))
    foot_from[P['key']] = (s,) + dijkstra(TG, s)

def approach(zone, target):
    """Best trail node: minimise trail distance + 3x off-trail distance to target."""
    s, dist, prev = foot_from[zone]
    best = min(dist, key=lambda n: dist[n] + 3 * hav(TP[n], target))
    nodes = path_to(prev, s, best)
    lot = zones[zone]
    start = (lot["lat"], lot["lng"])
    if len(nodes) == 1:
        return dict(trail=[], trail_m=0, off_m=round(hav(start, target)),
                    off=[[start[1], start[0]], [target[1], target[0]]])
    line = [[round(TP[n][1], 6), round(TP[n][0], 6)] for n in nodes]
    record(walk_edges, nodes)
    start_m, end_m = round(hav(start, TP[s])), round(hav(TP[best], target))
    return dict(trail=line, trail_m=round(dist[best]), off_m=start_m + end_m,
                start=[[start[1], start[0]], line[0]], start_m=start_m, end_m=end_m,
                off=[line[-1], [target[1], target[0]]])

# ---------- assemble crags ----------
def walk_text(ap):
    """Walking time when the config gives none: ~55 m/min on trail, ~25 m/min off trail (sand, slabs, boulder hopping)."""
    m = ap['trail_m'] / 55 + ap['off_m'] / 25
    lo = max(3, int(round(m / 5.0)) * 5 if m >= 10 else int(round(m)))
    return '约 %d 分钟' % lo

out_crags = []
claimed = set()
for cfg in crags:
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", cfg["key"]):
        raise ValueError(f"invalid crag key {cfg['key']}")
    a = mp[cfg["key"]]
    use_legacy = cfg["key"] in historical
    if str(a["id"]) != str(cfg["mp"]):
        raise ValueError(f"wrong mp id for {cfg['key']}")
    kind = cfg["kind"]
    if kind not in ("rope", "boulder") or cfg["zone"] not in zones:
        raise ValueError(f"wrong kind for {cfg['key']}")
    original = list(leaves(a))
    if "split" in cfg and len(original) != 1:
        raise ValueError(f"{args.id} crags.json {cfg['key']} split 只适用于一个原分区，"
                         f"抓到 {len(original)} 个分区，请删掉 split 或核对 mp")
    parts = []
    for x in original:
        if x["id"] not in claimed:
            parts.append(x)
            claimed.add(x["id"])
    if not parts:
        raise ValueError(f"no unique sectors for {cfg['key']}")
    check_route_order(cfg, parts)
    check_route_types(cfg, parts)
    check_route_grades(cfg, parts)
    sectors = [build_sector(x, use_legacy, cfg) for x in parts]
    if "at" in cfg:
        point(cfg["at"][::-1], cfg["key"])
    lat, lng = cfg.get("at", (a["lat"], a["lng"]))
    ap = approach(cfg["zone"], (lat, lng))
    zone = zones[cfg["zone"]]
    checks = area.get("checks", {})
    max_off = zone.get("maxOff", checks.get("maxOff", 400))
    max_total = zone.get("maxApproach", checks.get("maxApproach", 10000))
    if ((ap["off_m"] > max_off and cfg.get("offOk") is not True)
            or ap["trail_m"] + ap["off_m"] >= max_total):
        raise ValueError(f"{args.id} {cfg['key']} ({a['name']}) 步道 {ap['trail_m']} 米，离路 {ap['off_m']} 米，"
                         f"请核对路网和坐标（离路上限 {max_off} 米，总距离须小于 {max_total} 米）")
    c = {k: v for k, v in cfg.items() if k not in ("at", "mp", "lr", "ordered", "alone", "type", "grade", "nophoto", "split")}
    c.setdefault("walk", walk_text(ap))
    times = c["walk"].values() if isinstance(c["walk"], dict) else [c["walk"]]
    if not any(times) or any(not re.match(r"^(?:(?:约 )?\d+(?:–\d+)? 分钟|(?:about )?\d+(?:–\d+)? min\b)", t) for t in times if t):
        raise ValueError(f"invalid walk time for {cfg['key']}")
    c.setdefault("famous", False)
    c.update(name=a["name"], lat=lat, lng=lng, url=area_url(a),
             ph=photo_list(a, "areas", use_legacy), sectors=sectors, approach=ap)
    omit_photos(cfg, c)
    if "split" in cfg:
        original_sector = sectors[0]
        c["sectors"] = split_sector(cfg, original_sector)
        # Photos of the unsplit sector cover the wall, not any one part.
        c["ph"].extend(p for p in original_sector["ph"] if p not in c["ph"])
    out_crags.append(c)

for (category, ident), file in references.items():
    print(f"{file}: 跳过不存在的 {category} {ident}", file=sys.stderr)
problems = [r for c in out_crags for s in c["sectors"] for r in s["routes"] if r["k"] == "boulder"]
missing = sum(r["vn"] is None for r in problems)
if missing * 50 > len(problems):
    raise ValueError(f"{args.id} 抱石线难度缺失 {missing}/{len(problems)}，超过 2%")

order = {k: i for i, k in enumerate(zones)}
out_crags.sort(key=lambda c: (order[c["zone"]], c["approach"]["trail_m"] + c["approach"]["off_m"]))

# ---------- driving ----------
ROAD = {'primary', 'secondary', 'tertiary', 'unclassified', 'trunk', 'service', 'residential', 'motorway', 'motorway_link', 'trunk_link',
        'primary_link', 'secondary_link', 'tertiary_link'}
seen = set(); merged = []
for e in roads + osm:
    if e['type'] == 'way' and e['id'] not in seen:
        seen.add(e['id']); merged.append(e)
RG, RP = graph(merged, ROAD, oneway=True)
if not RG:
    raise ValueError(f"{args.id}: {src / 'osm.json'} 和 roads.json 没有可用车道")


def endpoint(point):
    if isinstance(point, str):
        zone = zones[point]
        return zone["lat"], zone["lng"]
    return point[1], point[0]


def build_drive(config):
    legs = config.get("legs")
    if legs is None:
        legs = [{"key": k, "from": config["origin"], "to": k} for k in zones]
    paths = {}
    starts = {}
    for leg in legs:
        key = leg["key"]
        for field in ("from", "to"):
            if not isinstance(leg[field], str):
                point(leg[field], f"drive {key} {field}")
        start = nearest(RP, RG, endpoint(leg["from"]))
        end = nearest(RP, RG, endpoint(leg["to"]))
        if start not in starts:
            starts[start] = dijkstra(RG, start)
        dist, prev = starts[start]
        if end not in dist or key in paths:
            raise ValueError(f"unreachable or duplicate leg {key}")
        nodes = path_to(prev, start, end)
        record(drive_edges, nodes)
        line = [[round(RP[n][1], 6), round(RP[n][0], 6)] for n in nodes]
        paths[key] = dict(line=line, m=round(dist[end]), exit=leg.get("exit", False))

    return dict(title=config.get("title", "开车路线"), legs=paths, card=config.get("card", []),
                markers=config.get("markers", []), arrows=config.get("arrows", []),
                origin=config.get("origin"))


drive = build_drive(area["drive"])
def localized(value, transform):
    if isinstance(value, dict):
        return {k: transform(v) for k, v in value.items()}
    return transform(value)


def distance(match):
    km = drive["legs"][match[1]]["m"] / 1000
    return f"{km:.0f}" if match[2] else f"{km:.1f}"


def expand(value):
    return localized(value, lambda s: re.sub(r"\{([a-z0-9-]+)(:0)?\}", distance, s))


for zone in zones.values():
    for field in ("note", "tip"):
        if field in zone:
            zone[field] = expand(zone[field])
for item in drive["card"]:
    item["text"] = expand(item["text"])
loop_names = area["drive"].get("loopNames", [])

# ---------- overlays ----------
# Route first on the complete graph. Only the display layer is cropped.
MAJOR = ROAD - {"unclassified", "residential", "service"}


def unit(lat, lng):
    # Longitude wraps naturally on the unit sphere.
    phi, lam = math.radians(lat), math.radians(lng)
    return math.cos(phi)*math.cos(lam), math.cos(phi)*math.sin(lam), math.sin(phi)


def dot(a, b):
    return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]


def cross(a, b):
    return (a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0])


targets = [unit(p["lat"], p["lng"]) for p in [*zones.values(), *out_crags]]


def nearby(geo, radius):
    angle = radius / 6371000
    chord = 2 * math.sin(angle / 2)
    points = [unit(p["lat"], p["lon"]) for p in geo]
    if len(points) < 2:
        return False
    # A minor arc stays within its chord length of its first endpoint.
    reach = max(math.dist(points[0], a) + math.dist(a, b)
                for a, b in zip(points, points[1:])) + chord
    for p in targets:
        if math.dist(p, points[0]) > reach:
            continue
        if any(math.dist(p, a) <= chord for a in points):
            return True
        for a, b in zip(points, points[1:]):
            if math.dist(p, a) > math.dist(a, b) + chord:
                continue
            normal = cross(a, b)
            size = math.hypot(*normal)
            if not size or abs(dot(p, normal)) > math.sin(angle) * size:
                continue
            # The perpendicular foot must lie between both endpoints.
            if dot(cross(a, p), normal) >= 0 and dot(cross(p, b), normal) >= 0:
                return True
    return False


def feats(elements, kinds, used, radius):
    fs = []
    for e in elements:
        tags = e.get("tags", {})
        kind = tags.get("highway")
        if e["type"] != "way" or kind not in kinds:
            continue
        nodes = e["nodes"]
        major = kind in MAJOR
        on_route = any((min(a, b), max(a, b)) in used for a, b in zip(nodes, nodes[1:]))
        # Service roads are also walkable, but draw them twice only when actually walked.
        if not major and not on_route and ((kinds == FOOT and kind == "service") or not nearby(e["geometry"], radius)):
            continue
        props = {"name": tags.get("name", "")}
        if kinds == ROAD:
            props.update(major=major, loop=tags.get("name") in loop_names, ow=tags.get("oneway") == "yes")
        coords = [[round(p["lon"], 6), round(p["lat"], 6)] for p in e["geometry"]]
        fs.append({"type": "Feature", "properties": props, "geometry": {"type": "LineString", "coordinates": coords}})
    return {"type": "FeatureCollection", "features": fs}


trails = feats(osm, FOOT, walk_edges, 2500)
roadfc = feats(merged, ROAD, drive_edges, 1500)

# other named crags from OSM as faint landmarks
marks = []
mine = [(c['lat'], c['lng']) for c in out_crags]
for e in osm:
    t = e.get('tags', {})
    if t.get('climbing') == 'crag' and t.get('name'):
        if e['type'] == 'node':
            point([e['lon'], e['lat']], t['name'])
            p = (e['lat'], e['lon'])
        elif e.get('bounds'):
            b = e['bounds']
            for edge in ('min', 'max'):
                point([b[edge+'lon'], b[edge+'lat']], t['name'])
            p = ((b['minlat'] + b['maxlat']) / 2, (b['minlon'] + b['maxlon']) / 2)
        else: continue
        if min(hav(p, m) for m in mine) > 35: marks.append({'n': t['name'], 'lat': round(p[0], 6), 'lng': round(p[1], 6)})
for e in osm:
    t = e.get('tags', {})
    if e['type'] == 'node' and t.get('amenity') == 'toilets':
        point([e['lon'], e['lat']], f"OSM {e['id']}")
        marks.append({'n': '厕所', 'lat': e['lat'], 'lng': e['lon'], 'k': 'wc'})


def box(spec):
    if isinstance(spec, list):
        return spec
    margin = number(spec.get("margin", 0.0006), "offline.margin", 0)
    zone = zones[spec["zone"]]
    pts = [[zone["lng"], zone["lat"]]]
    for c in out_crags:
        if c["zone"] == spec["zone"]:
            pts.append([c["lng"], c["lat"]])
            for part in ("start", "trail", "off"):
                pts.extend(c["approach"].get(part, []))
    xs, ys = zip(*pts)
    return [min(ys) - margin, min(xs) - margin, max(ys) + margin, max(xs) + margin]


view.setdefault("terrainMin", 0)
view.setdefault("minZoom", 10)
south, west, north, east = view["bounds"]
view["maxBounds"] = [[west, south], [east, north]]
offline = area.get("offline", {})
boxes = {k: box(spec) for k, spec in offline.get("boxes", {}).items()}
for key, values in boxes.items():
    bounds(values, key)
boxes["big"] = view["bounds"]
sources = {
    "sat": dict(url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
                maxZoom=19, attribution="© Esri, Maxar, Earthstar Geographics"),
    "topo": dict(url="https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}",
                 maxZoom=16, attribution="USGS Topo"),
    "dem": dict(url="https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",
                maxZoom=14, attribution="USGS 3DEP / Mapzen")
}
for key, spec in area.get("sources", {}).items():
    sources[key].update(spec)
    number(sources[key]["maxZoom"], key + ".maxZoom", 0, 24, True)
plan = offline.get("plan", [[source, "big", view["minZoom"], min(last, sources[source]["maxZoom"])]
                            for source, last in (("sat", 15), ("topo", 14), ("dem", 14))])


def tile_xy(lat, lng, z):
    y = math.asinh(math.tan(math.radians(lat))) / math.pi
    return math.floor((lng + 180) / 360 * 2**z), math.floor((1 - y) / 2 * 2**z)


tiles = {key: set() for key in sources}
for key, name, first, last in plan:
    number(first, key + ".first", 0, 24, True)
    number(last, key + ".last", 0, 24, True)
    if not view["minZoom"] <= first <= last <= sources[key]["maxZoom"]:
        raise ValueError(f"invalid offline zoom range for {key}")
    s, w, n, e = boxes[name]
    for z in range(first, last + 1):
        x0, y0 = tile_xy(n, w, z)
        x1, y1 = tile_xy(s, e, z)
        tiles[key].update((z, x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1))
counts = {key: len(items) for key, items in tiles.items()}
photo_urls = set()
for c in out_crags:
    photo_urls.update(p["u"] for p in c["ph"])
    for sector in c["sectors"]:
        photo_urls.update(p["u"] for p in sector["ph"])
        for r in sector["routes"]:
            photo_urls.update(p["u"] for p in r["ph"])
counts["photos"] = len(photo_urls)
info = dict(sections=visitor.get("sections", []), footer="")
reminder = area.get("home", {}).get("warn", area.get("reminder", visitor.get("home", {}).get("warn", "")))
info.update(area.get("info", {}))
info.pop("size", None)
for section in info["sections"]:
    section.setdefault("when", "before")
    for i, item in enumerate(section["items"]):
        if isinstance(item, dict) and "t" in item:
            item["t"] = expand(item["t"])
        else:
            section["items"][i] = expand(item)
info["footer"] = localized(info["footer"], lambda s: s.replace("{built}", area["built"]))
name = area["name"]
plain = name if isinstance(name, str) else name.get("zh") or name["en"]
english = name if isinstance(name, str) else name.get("en") or name["zh"]
accents = {"zion": "#8e2c48", "moab": "#8a4a1c", "moes-valley": "#5a4a8c"}
data = dict(id=args.id, name=name, place=area.get("place", ""),
            title=area.get("title", dict(zh=plain + " 攀岩地图", en=english + " Climbing Map")),
            sources=sources, accent=area.get("accent", accents.get(args.id, "#b8432a")), reminder=expand(reminder),
            built=area["built"], theme=area.get("theme", "#fffaf2"), map=view, info=info,
            cachePrefix="cm-" + args.id, v5=None,
            offline=dict(boxes=boxes, plan=plan, counts=counts), zones=list(zones.values()), crags=out_crags,
            drive=drive, trails=trails, roads=roadfc, marks=marks)
if "order" in area:
    data["order"] = number(area["order"], "order", -1000000, 1000000, integer=True)


def check_links(value, key=None):
    """Also cover legacy records, source templates and links in local annotations."""
    if isinstance(value, list):
        for item in value:
            check_links(item, key)
    elif isinstance(value, dict):
        for name, item in value.items():
            check_links(item, name)
    elif key == "url" or key == "src" and value:
        checked_url(value, f"{args.id} {key}")


check_links(data)
js = "window.DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + ";"
(root / "data.js").write_text(js, encoding="utf-8")
print(args.id, len(out_crags), "crags,", len(trails["features"]), "trails,", len(roadfc["features"]), "roads,", len(marks), "marks")
