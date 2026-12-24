#!/usr/bin/env python3
"""Download Mountain Project facts. Page text stays in ignored caches."""
import argparse
import csv
import hashlib
import io
import json
import re
import sys
import time
from pathlib import Path
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

import mp_census as census
import mp_storage as storage
from mp_facts import check_facts, checked_url
from mp_storage import restore as exchange  # Restore commands printed by older versions.

BASE = census.BASE
CACHE = census.CACHE
AREAS = census.OUT.parent / 'areas'
CSV_DIR = census.OUT / 'csv'
REGIONS = {v.split('/')[0]: k for k, v in census.ROOTS.items()} | {census.KOLOB: 'zion'}


def warn(*args):
    print(*args, file=sys.stderr, flush=True)


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n')


class Fetcher:
    """One on-disk clock per service. Redirects also go through the clock."""
    def __init__(self, site='mp'):
        self.site = site
        self.count = 0
        self.errors = []
        self.pages = {}
        self.session = requests.Session()
        self.session.headers['User-Agent'] = census.SESSION.headers['User-Agent']

    def once(self, url):
        with storage.request_clock(CACHE, self.site):
            self.count += 1
            start = time.time()
            status = 'interrupted'
            try:
                response = self.session.get(url, timeout=80 if self.site == 'osm' else 35,
                                            allow_redirects=False)
                status = response.status_code
                return response
            except requests.RequestException as e:
                status = str(e)
                return None
            finally:
                with (CACHE / 'fetch.jsonl').open('a') as log:
                    print(json.dumps(dict(site=self.site, start=start, url=url, status=status)), file=log)

    def get(self, url, path, valid, mirror=None):
        if path.exists() and valid(raw := path.read_bytes()):
            return raw
        path.parent.mkdir(parents=True, exist_ok=True)
        original = url
        key = census.page_key(url) if self.site == 'mp' else None
        visited = set()
        for attempt in range(4):
            if key and url in self.pages:
                cached = self.pages[url]
                if cached and valid(raw := cached.read_bytes()):
                    path.write_bytes(raw)
                    self.pages.update(dict.fromkeys(visited, path))
                    return raw
                break
            if key:
                visited.add(url)
            response = self.once(url)
            status = response.status_code if response is not None else None
            if status == 200 and valid(response.content):
                path.write_bytes(response.content)
                self.pages.update(dict.fromkeys(visited, path))
                return response.content
            if response is not None:
                raw = CACHE / 'responses' / f'{time.time_ns()}-{status}-{path.name}'
                raw.parent.mkdir(exist_ok=True)
                raw.write_bytes(response.content)
                if response.is_redirect and self.site == 'mp':
                    dest = urljoin(url, response.headers['Location'])
                    if key and census.page_key(dest) == key and dest not in visited:
                        url = dest
                        continue
                    warn('跳转无效', url, '→', dest)
                    break
            warn('请求失败或内容异常', status, url if not mirror else url.split('?')[0])
            if status in (400, 401, 403, 404, 410) or attempt == 3:
                break
            retry = response.headers.get('Retry-After', '') if response is not None else ''
            time.sleep(max((5 if mirror else 1) * 2**attempt, int(retry) if retry.isdigit() else 0))
            if mirror and attempt == 1:
                url = mirror
        self.pages.update(dict.fromkeys(visited))
        self.errors.append(original)
        warn('未取得', original.split('?')[0] if mirror else original)
        return None

    def report(self):
        warn('本次请求', self.count, '失败未解决', len(self.errors))


def directory(value):
    if not re.fullmatch('[a-z0-9-]+', value):
        raise argparse.ArgumentTypeError('区域目录只接受小写字母、数字和连字符')
    return value


def numeric(value):
    if not re.fullmatch('[0-9]+', value):
        raise argparse.ArgumentTypeError('请输入数字编号')
    return value


def page(fetch, kind, ident, cache, url=None):
    """Prefer census area HTML, then caches shared by facts and mp_text."""
    filename = f'{kind}-{ident}.html'
    if kind == 'area':
        for file in sorted(CACHE.glob(f'{ident}-*.html')):
            if b'<h1' in (raw := file.read_bytes()):
                return raw.decode('utf-8', 'replace')
    for folder in (cache, CACHE, *sorted(AREAS.glob('*/data-src/cache'))):
        file = folder / filename
        if file.exists():
            return file.read_text()
    if fetch is None:
        return None
    key = (kind, ident.lstrip('0') or '0')
    if not url or census.page_key(url) != key:
        url = f'{BASE}/{kind}/{ident}'

    def valid(data):
        if b'<h1' not in data or b'canonical' not in data:
            return False
        canonical = BeautifulSoup(data, 'lxml').select_one('link[rel=canonical][href]')
        return canonical and census.page_key(urljoin(BASE, canonical['href'])) == key

    raw = fetch.get(url, cache / filename, valid)
    return raw.decode('utf-8', 'replace') if raw else None


def route_ids(routes):
    ids = set()
    for route in routes:
        ident = route['id']
        if ident in ids:
            raise ValueError(f'重复线路 {ident}')
        ids.add(ident)
    return ids


def area_data(fetch, ident, cache, url=None):
    body = page(fetch, 'area', ident, cache, url)
    if not body:
        raise ValueError(f'未取得区域 {ident}')
    soup = BeautifulSoup(body, 'lxml')
    canonical = soup.select_one('link[rel=canonical]')
    ref = dict(id=ident, url=canonical['href'] if canonical else url or f'{BASE}/area/{ident}')
    area = census.parse(body, ref)
    if area['lat'] is None or area['lng'] is None:
        raise ValueError(f'{ident}: 缺少坐标')
    return area, soup


# Bounds from the Route Finder selectors. A single route can match several types.
LIMITS = {'rock': (800, 12400), 'boulder': (20000, 21700), 'aid': (70000, 75260),
          'ice': (30000, 38500), 'mixed': (50000, 65050)}
FIELDS = ['Route', 'Location', 'URL', 'Avg Stars', 'Your Stars', 'Route Type',
          'Rating', 'Pitches', 'Length', 'Area Latitude', 'Area Longitude']
COLUMNS = ['id', 'name', 'url', 'location', 'stars', 'type', 'grade', 'safety',
           'pitches', 'length', 'lat', 'lng']


def csv_rows(raw):
    return csv.DictReader(io.StringIO(raw.decode('utf-8-sig', 'replace')))


def valid_csv(raw):
    rows = csv_rows(raw)
    return (set(FIELDS).issubset(rows.fieldnames or []) and
            all(None not in row and None not in row.values() and census.ROUTE_LINK.search(row['URL'])
                for row in rows))


def route_id(row):
    return census.ROUTE_LINK.search(row['URL'])[1]


def rating(value, boulder=False):
    safety = re.search(r'\b(PG-?13|R|X)\b', value)
    v_grade = re.search(r'\bV(?:-easy|B|\d+)(?:-\d+)?[+-]?', value)
    yds = re.search(r'\b(?:5\.\d+[a-d+/-]*|3rd|4th|Easy 5th)', value)
    grade = (v_grade or yds) if boulder else (yds or v_grade)
    aid = re.search(r'\b[AC]\d+(?:[+-]|/\d+)?', value)
    return ' '.join(m[0] for m in (grade, aid) if m), safety[1].replace('-', '') if safety else ''


def normalize(row):
    _, safety = rating(row['Rating'])
    grade = re.sub(r'\b(PG-?13|R|X)\b', '', row['Rating']).strip()
    def positive(key):
        value = row[key]
        return value if value.isdigit() and int(value) > 0 else ''

    return dict(id=route_id(row), name=row['Route'], url=row['URL'], location=row['Location'],
                stars='' if row['Avg Stars'].startswith('-') else row['Avg Stars'],
                type=row['Route Type'], grade=grade, safety=safety,
                pitches=positive('Pitches'), length=positive('Length'), lat=row['Area Latitude'],
                lng=row['Area Longitude'])


def categories(area):
    counts = area.get('type_counts') or {}
    if not counts:
        return list(LIMITS)
    groups = []
    if set(counts) & {'Rock', 'Trad', 'Sport', 'TR', 'Alpine'}:
        groups.append('rock')
    groups.extend(k for k in LIMITS if k != 'rock' and k.title() in counts)
    return groups or list(LIMITS)


def export(fetch, area, kind):
    ident = area['id']
    lo, hi = LIMITS[kind]
    url = (f'{BASE}/route-finder-export?selectedIds={ident}&type={kind}'
           f'&diffMin{kind}={lo}&diffMax{kind}={hi}&stars=0&pitches=0')
    path = CACHE / (hashlib.sha256(url.encode()).hexdigest()[:16] + '.csv')
    children = area.get('children') or area.get('subareas', [])
    # The census already lists the routes in a fully expanded tree. Skip a
    # known truncated parent request when the children cover all its routes.
    split = (area.get('children') and not area.get('routes') and
             sum(kind.title() in route['classes'] for route in census.routes(area)) > 1000)
    raw = None if split else fetch.get(url, path, valid_csv)
    rows = list(csv_rows(raw)) if raw else []
    found = {route_id(row): row for row in rows}
    if split or len(rows) >= 1000 or (raw is None and (area.get('total') or 0) > 1000):
        if not children:
            warn('达到导出上限且无子区域', ident, kind)
            fetch.errors.append(url)
        for child in children:
            if 'type_counts' not in child:
                child, _ = area_data(fetch, child['id'], CACHE, child['url'])
            if child and kind in categories(child):
                found.update(export(fetch, child, kind))
    return found


def all_rows(fetch, root):
    found = {}
    for kind in categories(root):
        found.update(export(fetch, root, kind))
    return found


def write_rows(path, rows, fields, delimiter):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('w', newline='') as stream:
        writer = csv.DictWriter(stream, fields, delimiter=delimiter, lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


def inventory():
    lookup = {}
    for region in sorted(set(REGIONS.values())):
        path = census.OUT / (region + '.json')
        if path.exists():
            for area in census.walk(json.loads(path.read_text())):
                lookup[area['id']] = region, area
    return lookup


def csv_command(fetch, args):
    lookup = inventory()
    combined = {}
    expected = {}
    for ident in args.ids:
        region, area = lookup.get(ident, (REGIONS.get(ident), None))
        if not area or area.get('shallow') or area.get('error'):
            area, soup = area_data(fetch, ident, CACHE)
            if not region:
                region = next((REGIONS[k] for k, _ in census.ancestors(soup) if k in REGIONS), ident)
        rows = all_rows(fetch, area)
        if len(rows) != area['total']:
            raise ValueError(f"{ident}: 页面标 {area['total']} 条，导出 {len(rows)} 条")
        listed = route_ids(census.routes(area))
        if not listed <= rows.keys():
            raise ValueError(f"导出表缺线路 {sorted(listed - rows.keys())}")
        if rows:
            write_rows(args.out / (ident + '.csv'), rows.values(), list(next(iter(rows.values()))), ',')
        elif not fetch.errors:
            write_rows(args.out / (ident + '.csv'), [], FIELDS, ',')
        expected[ident + '.csv'] = (len(rows), ',')
        combined.setdefault(region, {}).update(rows)
        print(ident, area['name'], len(rows), flush=True)
    for region, rows in combined.items():
        write_rows(args.out / f'{region}.routes.tsv', map(normalize, rows.values()), COLUMNS, '\t')
        expected[region + '.routes.tsv'] = (len(rows), '\t')
    if not fetch.errors:
        for name, (count, delimiter) in expected.items():
            with (args.out / name).open(newline='') as stream:
                if sum(1 for _ in csv.reader(stream, delimiter=delimiter, strict=True)) != count + 1:
                    raise ValueError(f'{name} 行数校验失败')


def photos(soup):
    def absolute(value, image=False):
        url = value if value.startswith('//') else urljoin(BASE, value)
        return checked_url(url, '照片 img' if image else '照片 page', image)

    found = {}
    for a in soup.select('a[href*="/photo/"]'):
        match = re.search(r'/photo/(\d+)', a['href'])
        image = a.find('img')
        if match and image:
            img = image.get('data-src') or image.get('src', '')
            if '/assets/photos/climb/' in img:
                found.setdefault(match[1], dict(id=match[1], page=absolute(a['href']),
                                                img=absolute(img, image=True)))
    return list(found.values())


def field(soup, label):
    key = soup.find('td', string=re.compile(r'^\s*' + label + r':\s*$'))
    if key:
        return census.clean(key.find_next_sibling('td')) or None


def route_facts(fetch, route, row, cache, all_pages):
    kind = row.get('type') or ', '.join(route['types'])
    grade, safety = rating(route['grade_line'], kind.startswith('Boulder'))
    csv_grade, csv_safety = rating(row.get('grade', ''), kind.startswith('Boulder'))
    # The list and export can each omit one part of a combined rating.
    grade, _ = rating(csv_grade + ' ' + grade, kind.startswith('Boulder'))
    stars = float(row['stars']) if row.get('stars') else None
    pitches = int(row.get('pitches') or 0)
    parts = [kind]
    length = row.get('length')
    if length and length.isdigit() and int(length):
        # Replicate the site's display conversion (e.g. 150 ft is shown as 45 m).
        parts.append(f'{length} ft ({round(int(length) / 3.3)} m)')
    if pitches > 1:
        parts.append(f'{pitches} pitches')
    result = dict(id=route['id'], name=route['name'], url=route['url'], lr=route['lr'],
                  grade=grade, safety=row.get('safety') or csv_safety or safety,
                  type=', '.join(parts), stars=stars, votes=None, fa='', photos=[], page=False)
    if all_pages or (stars or 0) >= 2 or (pitches >= 2 and ('Trad' in kind or 'Aid' in kind)):
        body = page(fetch, 'route', route['id'], cache, route['url'])
        soup = BeautifulSoup(body or '', 'lxml')
        detail_type = field(soup, 'Type')
        if not soup.h1 or not detail_type:
            raise ValueError(f"线路 {route['id']} 详情缺失或无法解析")
        votes = re.search(r'Avg:\s*([\d.]+)\s*from\s*([\d,]+)\s*vote', body)
        if votes:
            result['votes'] = int(votes[2].replace(',', ''))
            if stars is None:
                result['stars'] = float(votes[1])
        result.update(type=detail_type, fa=field(soup, 'FA') or '',
                      photos=photos(soup), page=True)
    return result


def facts_command(fetch, args):
    root = args.area_dir or AREAS / args.region
    out = args.out
    cache = args.cache or root / 'data-src' / 'cache'
    configs = json.loads((root / 'crags.json').read_text())
    tsv = args.csv_dir / (args.region + '.routes.tsv')
    rows = {}
    if tsv.exists():
        with tsv.open(newline='') as stream:
            rows = {row['id']: row for row in csv.DictReader(stream, delimiter='\t')}
    data, access, seen = {}, {}, set()

    def visit(ident, url=None):
        if ident in seen:
            raise ValueError(f'重复区域 {ident}')
        seen.add(ident)
        area, soup = area_data(fetch, ident, cache, url)
        result = {k: area[k] for k in ('id', 'name', 'url', 'lat', 'lng')}
        access[ident] = dict(name=area['name'], url=area['url'], issues=area['access'])
        result.update(photos=photos(soup), routes=area['routes'], children=[])
        for ref in area['subareas']:
            child, child_ids = visit(ref['id'], ref['url'])
            if len(child_ids) != ref['total']:
                raise ValueError(f"子区域 {ref['id']} 线路数与目录不符")
            result['children'].append(child)
        ids = route_ids(census.routes(result))
        if len(ids) != area['total']:
            raise ValueError(f"{ident}: 线路数与页面不符")
        return result, ids

    collected = set()
    for config in configs:
        node, ids = visit(numeric(str(config['mp'])))
        if ids & collected:
            raise ValueError(f"重复线路 {min(ids & collected)}")
        collected.update(ids)
        routes = census.routes(node)
        if not ids <= rows.keys():
            counts = {kind: 1 for r in routes for kind in r['types']}
            source = dict(node, type_counts=counts, total=len(ids))
            exported = all_rows(fetch, source)
            if ids != exported.keys():
                raise ValueError(f"导出表缺线路 {sorted(ids - exported.keys())}，多出 {sorted(exported.keys() - ids)}")
            rows.update({k: normalize(v) for k, v in exported.items()})
        for sector in census.walk(node):
            sector['routes'] = [route_facts(fetch, r, rows.get(r['id'], {}), cache, args.all_pages)
                                for r in sector['routes']]
        check_facts(node, 'mp.json')
        data[config['key']] = node
        print(config['key'], len(census.routes(node)))
    for name, contents in [('mp.json', data), ('access.json', access)]:
        save(out / name, contents)
        if json.loads((out / name).read_text()) != contents:
            raise ValueError(f'{name} 回读校验失败')


def main():
    parser = argparse.ArgumentParser(description='导出 Mountain Project 线路表或生成不含正文的区域事实数据。')
    sub = parser.add_subparsers(required=True)
    csv_parser = sub.add_parser('csv', help='按区域编号导出 CSV 并合并为区域 TSV')
    csv_parser.add_argument('ids', type=numeric, nargs='+', help='一个或多个 Mountain Project 区域编号')
    csv_parser.add_argument('--out', type=Path, default=CSV_DIR, help='输出目录，默认 census/csv')
    csv_parser.set_defaults(run=csv_command)
    facts = sub.add_parser('facts', help='按 crags.json 生成 data-src/mp.json、access.json')
    facts.add_argument('region', type=directory, help='区域目录名，例如 zion')
    facts.add_argument('--area-dir', type=Path, help='替代 areas/<区域> 的输入和输出根目录')
    facts.add_argument('--cache', type=Path, help='页面缓存目录，默认 data-src/cache')
    facts.add_argument('--csv-dir', type=Path, default=CSV_DIR, help='优先复用的线路表目录，默认 census/csv')
    facts.add_argument('--all-pages', action='store_true', help='所有线路都取详情页')
    facts.set_defaults(run=facts_command)
    cleanup = sub.add_parser('cleanup', help='列出旧版目录，确认后清理并保留最近一次旧版')
    cleanup.add_argument('out', type=Path, help='当前输出目录')
    cleanup.add_argument('--confirm', action='store_true', help='删除可清理的旧版')
    cleanup.set_defaults(run=storage.cleanup)
    args = parser.parse_args()
    if args.run == storage.cleanup:
        try:
            storage.cleanup(args.out.resolve(), args.confirm)
        except (ValueError, OSError) as error:
            warn('清理失败', error)
            return 1
        return 0
    fetch = Fetcher()
    out = args.out if args.run == csv_command else (args.area_dir or AREAS / args.region) / 'data-src'
    out = out.resolve()
    stage = None
    try:
        with storage.writer(out):
            stage = storage.staging(out)
            args.out = stage
            args.run(fetch, args)
            if fetch.errors:
                raise ValueError('有请求未成功')
            storage.publish(stage, out)
    except (ValueError, KeyError, AttributeError, TypeError, OSError, csv.Error, KeyboardInterrupt) as error:
        warn('抓取失败或中断', error, f'请保留 {out} 和 {stage}，未交换时继续使用原目录，勿使用未完成版本。')
        return 1
    finally:
        fetch.report()
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
