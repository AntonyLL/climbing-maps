#!/usr/bin/env python3
"""Mountain Project area inventory. Never follows route or image links."""
import argparse
import csv
import hashlib
import io
import json
import re
from collections import Counter
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

import mp_storage as storage

BASE = 'https://www.mountainproject.com'
OUT = Path(__file__).resolve().parents[1] / 'census'
CACHE = OUT / 'cache'
LOG = CACHE / 'requests.jsonl'
SESSION = requests.Session()
SESSION.headers['User-Agent'] = ('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 '
                                 '(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36')


def cache_file(url, probe=False):
    key = hashlib.sha256(url.encode()).hexdigest()[:16]
    ident = urlparse(url).path.split('/')[2] if not probe else None
    return CACHE / (key + '.csv' if probe else f'{ident}-{key}.html')


def write_cache(file, body):
    with NamedTemporaryFile('w', dir=file.parent, delete_on_close=False) as tmp:
        tmp.write(body)
        tmp.close()
        Path(tmp.name).replace(file)


class RedirectError(Exception):
    def __init__(self, url, location):
        self.url = url
        super().__init__(f'跳转前后页面不符 {url} → {location}')


def page_key(url):
    if url.startswith(BASE + '/'):
        match = re.fullmatch(r'/(area|route)/([0-9]+)(/[^/]*)?', urlparse(url).path)
        if match:
            return match[1], match[2].lstrip('0') or '0'


def get(url, probe=False, redirected=False, refresh=False, requested=None):
    if probe:
        if not url.startswith(BASE + '/') or urlparse(url).path != '/route-finder-export':
            raise ValueError(url)
    elif not (key := page_key(url)) or key[0] != 'area':
        raise ValueError(url)
    if requested is None:
        requested = {}
    if url in requested:
        if isinstance(requested[url], str):
            return requested[url]
        raise RuntimeError(requested[url])
    file = cache_file(url, probe)
    if not refresh and not redirected and file.exists():
        return file.read_text()
    if offline:
        raise FileNotFoundError(f'缺少缓存 {file} {url}')
    # Keep both ends of a redirect, including failures, across tree rebuilds.
    try:
        body = request(url, file, probe, redirected, refresh, requested)
    except (OSError, RuntimeError, ValueError) as error:
        requested[url] = RuntimeError(str(error))
        raise
    requested[url] = body
    return body


def request(url, file, probe, redirected, refresh, requested):
    for attempt in range(1 if probe or refresh else 4):
        try:
            with storage.request_clock(CACHE, 'mp'):
                r = SESSION.get(url, timeout=30, allow_redirects=False)
            status = r.status_code
            location = urljoin(url, r.headers['Location']) if r.is_redirect else None
            body = r.content.decode('utf-8', 'replace')
        except requests.RequestException as e:
            status, location, body = str(e), None, ''
        with LOG.open('a') as log:
            print(json.dumps(dict(url=url, status=status, location=location, file=file.name)), file=log)
        if probe:
            write_cache(file, body)
        if probe or status == 200:
            return body
        if location:
            if page_key(url) != page_key(location):
                raise RedirectError(url, location)
            if redirected or location == url:
                raise RuntimeError(f'重复重定向 {url} → {location}')
            return get(location, redirected=True, refresh=refresh, requested=requested)
        print(url, status, flush=True)
        if status in (403, 404, 410):
            break
    raise RuntimeError(f'{url} HTTP {status}')


ROOTS = {
    'zion': '105716799/zion-national-park',
    'moes-valley': '106028834/moes-valley',
    'moab': '202593222/grand-county',
    'redrock': '105731932/red-rocks',
}
KOLOB = '105717086'
CREEK = '105716763'
WALL = '110382881'
EXPORT = (BASE + '/route-finder-export?selectedIds=' + WALL +
          '&type=rock&diffMinrock=800&diffMaxrock=12400&stars=0&pitches=0')
PRIMARY = ('Sport', 'Trad', 'TR', 'Boulder')
ROUTE_TYPES = {*PRIMARY, 'Aid', 'Ice', 'Mixed', 'Alpine', 'Snow'}
# Capture the entire decimal segment without padding, keeping one zero for 0.
AREA_LINK = re.compile(r'^(?:https://(?:www\.)?mountainproject\.com)?/area/0*([1-9][0-9]*|0)(?=[/?#]|$)')
ROUTE_LINK = re.compile(r'^(?:https://(?:www\.)?mountainproject\.com)?/route/0*([1-9][0-9]*|0)(?=[/?#]|$)')
issues = []
offline = False


def clean(tag):
    return ' '.join(tag.get_text().split()) if tag else ''


def number(tag):
    return int(clean(tag).replace(',', '')) if tag else None


def normalize(t):
    return 'TR' if t in ('Toprope', 'Top Rope', 'TopRope') else t


def route_types(ident, values, blank_ok=False):
    types = [normalize(value) for value in values]
    if not types and not blank_ok:
        raise ValueError(f'线路 {ident} 缺少类型')
    unknown = set(types) - ROUTE_TYPES
    if unknown:
        raise ValueError(f'线路 {ident} 未知类型 {sorted(unknown)}')
    return types


def children(soup):
    found = []
    for row in soup.select('.lef-nav-row'):
        a = row.find('a', href=AREA_LINK)
        if not clean(a):
            raise ValueError('缺少子区域链接或名称')
        try:
            total = number(row.select_one('.text-warm'))
        except ValueError as e:
            raise ValueError(f"子区域 {a['href']} 总数无法解析") from e
        found.append(dict(id=AREA_LINK.search(a['href'])[1], name=clean(a),
                          url=urljoin(BASE, a['href']), total=total))
    return found


def access(soup):
    rows = soup.select('#access-notes .access-row')
    links = [urljoin(BASE, a['href']) for row in rows for a in row.select('a[href]')
             if a['href'] and not a['href'].startswith('#')]
    return dict(present=bool(rows), links=list(dict.fromkeys(links)))


def sections(soup):
    result = []
    for block in soup.select('h2 + .fr-view, .list-group-item-text > .fr-view'):
        title = clean(block.find_previous('h2'))
        body = block.get_text(' ', strip=True)
        result.append(dict(title=title, words=len(body.split()), characters=len(body)))
    return result


def route_info(a, content):
    if not a or not clean(a.strong or a):
        raise ValueError('缺少线路链接或线路名')
    link = ROUTE_LINK.search(a.get('href', ''))
    if not link:
        raise ValueError('无效线路编号')
    if not content:
        raise ValueError('缺少线路类型或评级容器')
    grade = clean(content.select_one('.rateYDS'))
    return dict(id=link[1], name=clean(a.strong or a),
                url=urljoin(BASE, a['href']), grade=grade or None)


def listed(row):
    t = row.select_one('.route-type')
    route = route_info(row.find('a', href=ROUTE_LINK), t)
    classes = [c for c in t.get('class', []) if c != 'route-type']
    types = route_types(route['id'], (c for c in classes if c != 'Rock'), blank_ok='Rock' in classes)
    if not types:
        issues.append((f'{BASE}/route/{route["id"]}', '线路类型未填'))
    for span in t.select('span[class^="rate"]:not(.rateYDS)'):
        span.decompose()
    if not route['grade']:
        extra = re.search(r'\b(?:[AC]\d|WI\d|M\d|AI\d|V(?:B|\d+))[^\s]*', clean(t))
        if extra:
            route['grade'] = extra[0]
    return dict(route, lr=int(row.get('data-lr') or 999999), classes=classes, types=types,
                grade_line=clean(t))


def classic(a, rock_ids):
    rating = a.select_one('.float-xs-right')
    route = route_info(a, rating)
    line = clean(a.select_one('.text-warm'))
    pitches = re.search(r'(\d+)\s+pitches?', line)
    types = line[:pitches.start()] if pitches else line
    stars = [0.5 if 'Half' in img['src'] else 1 for img in a.select('.scoreStars img[src]')
             if 'Empty' not in img['src']]
    for tag in rating.select('div, span[class^="rate"]:not(.rateYDS)'):
        tag.decompose()
    return dict(route, grade=route['grade'] or clean(rating) or None, grade_line=clean(rating),
                types=route_types(route['id'], (t.strip() for t in types.split(',') if t.strip()),
                                  blank_ok=route['id'] in rock_ids),
                pitches=int(pitches[1]) if pitches else None, stars=sum(stars) if stars else None)


def ancestors(soup):
    for block in soup.select('script[type="application/ld+json"]'):
        try:
            obj = json.loads(block.string or '')
        except ValueError:
            continue
        if isinstance(obj, dict) and obj.get('@type') == 'BreadcrumbList':
            return [(AREA_LINK.search(i['item'])[1], i['name']) for i in obj['itemListElement']
                    if AREA_LINK.search(i['item'])]
    nav = soup.h1.find_previous_sibling('div')
    return [(AREA_LINK.search(a['href'])[1], clean(a)) for a in nav.find_all('a', href=AREA_LINK)] if nav else []


def parse(h, ref, parent=None):
    soup = BeautifulSoup(h, 'lxml')
    url = ref['url']
    title = soup.h1 and next(soup.h1.stripped_strings, None)
    name = ' '.join(title.split()) if title else ''
    if not name:
        raise ValueError('缺少区域名')
    crumbs = ancestors(soup)
    parent_id = crumbs[-1][0] if crumbs else None
    path = [n for _, n in crumbs]
    if parent:
        if parent_id != parent['id']:
            issues.append((url, f'面包屑父级 {parent_id} 与目录 {parent["id"]} 不同'))
        else:
            path = parent['path']
    gps = re.search(r'GPS:</td>\s*<td>\s*(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)(?=\s|<|$)', h)
    if not gps or not (-90 <= float(gps[1]) <= 90 and -180 <= float(gps[2]) <= 180):
        raise ValueError('缺少或无效的 GPS 坐标')
    total = re.search(r'([\d,]+) Total Climb', h)
    chart = re.search(r'function drawRouteChart\(\).*?arrayToDataTable\((.*?)\);', h, re.S)
    counts = {normalize(k): int(v) for k, v in
              re.findall(r'\["([^"]+)",\s*(\d+)\]', chart[1] if chart else '')}
    def rows(field, selector, read):
        try:
            return [read(row) for row in soup.select(selector)]
        except (KeyError, TypeError, ValueError, AttributeError) as e:
            raise ValueError(f'{field} 行解析失败 {e}') from e

    routes = rows('routes', '#left-nav-route-table tr:not(#left-nav-unsorted-label)', listed)
    rock_ids = {r['id'] for r in routes if 'Rock' in r['classes']}
    classics = rows('classics', 'table.route-table a.route-row', lambda row: classic(row, rock_ids))
    a = dict(ref, name=name, parent_id=parent_id, path=path + [name],
             lat=float(gps[1]), lng=float(gps[2]),
             total=int(total[1].replace(',', '')) if total else ref.get('total'),
             type_counts=counts, sections=sections(soup),
             access=access(soup),
             classics=classics, routes=routes, children=[], subareas=children(soup))
    if all(r['lr'] < 999999 for r in a['routes']):
        a['routes'].sort(key=lambda r: r['lr'])
    if not counts and a['total']:
        issues.append((url, '未找到类型分布'))
    if not total or any(child['total'] is None for child in a['subareas']):
        raise ValueError('缺少页面或子区域总数')
    parsed = len(a['routes']) + sum(child['total'] for child in a['subareas'])
    if parsed != a['total']:
        raise ValueError(f'页面标 {a["total"]} 条，实际解析 {parsed} 条')
    for ident, count in Counter(r['id'] for r in a['routes']).items():
        if count > 1:
            raise ValueError(f'重复线路 {ident}')
    return a


def crawl(ref, *, requested=None):
    # Keep fetched bodies private until the entire tree agrees. Rebuild the
    # indexes after a refresh because a corrected page can change its children.
    if requested is None:
        requested = {}
    start = len(issues)

    def conflict(reason, *urls):
        for url in urls:
            problems.setdefault(url, set()).add(reason)

    def visit(item, parent=None, shallow=False):
        url = item['url']
        before = len(lines)
        try:
            body = get(url, requested=requested)
            node = parse(body, item, parent)
        except (OSError, RuntimeError, ValueError, KeyError, AttributeError, TypeError, IndexError) as error:
            message = str(error)
            if parent and offline:
                message += f'，请同时核对父页 {parent["url"]} 的缓存 {cache_file(parent["url"])}'
            elif parent and url in requested:
                # A fresh child still failed. Its cached parent may have replaced the link.
                conflict(f'子页 {url} 无法读取或解析', parent['url'])
            conflict(message, url)
            return dict(item, children=[], routes=[])
        if parent and item['total'] != node['total']:
            conflict(f'目录标 {item["total"]} 条，页面标 {node["total"]} 条', parent['url'], url)
        node['shallow'] = shallow
        for route in node['routes']:
            ident = route['id']
            if ident in lines:
                conflict(f'重复线路 {ident}', lines[ident], url)
            else:
                lines[ident] = url
        children = []
        for child in node['subareas']:
            ident = child['id']
            if ident in areas:
                conflict(f'重复区域 {ident}', areas[ident], url)
            else:
                areas[ident] = url
                children.append(child)
        if not shallow:
            for child in children:
                stop = (node['id'] == '105716799' and child['id'] != KOLOB) or node['id'] == CREEK
                node['children'].append(visit(child, node, stop))
            if not problems and not any(p['shallow'] for p in walk(node)) and len(lines) - before != node['total']:
                conflict(f"页面标 {node['total']} 条，子树去重后 {len(lines)-before} 条", url)
        return node

    while True:
        del issues[start:]
        problems = {}
        areas = {ref['id']: ref['url']}
        lines = {}
        tree = visit(ref)
        if not problems:
            for node in walk(tree):
                url = node['url']
                if url in requested:
                    write_cache(cache_file(url), requested[url])
                print(node['id'], node['name'], len(node['routes']), flush=True)
            return tree
        retry = [url for url in problems if not offline and url not in requested and cache_file(url).exists()]
        if not retry:
            for node in walk(tree):
                url = node['url']
                if url in problems:
                    message = '，'.join(sorted(problems[url]))
                    node['error'] = f'缓存需要更新 {cache_file(url)}，{message}' if offline else message
                    issues.append((url, node['error']))
            return tree
        for url in retry:
            try:
                get(url, refresh=True, requested=requested)
            except (OSError, ValueError, RuntimeError) as error:
                # Record even a URL rejected before the request. The next visit
                # reports the failure only if the parent still links to this page.
                requested[url] = RuntimeError(str(error))


def walk(a):
    yield a
    for child in a['children']:
        yield from walk(child)


def routes(a):
    return [r for page in walk(a) for r in page['routes']]


def counts(lines):
    types = Counter(t for r in lines for t in r['types'])
    types['Other'] = sum(not set(r['types']).intersection(PRIMARY) for r in lines)
    return types


def grade_key(g):
    m = re.fullmatch(r'(5\.|V)(B|\d+)(.*)', g)
    if not m:
        return {'3rd': -3, '4th': -2, 'Easy 5th': -1}.get(g)
    level = -1 if m[2] == 'B' else int(m[2])
    offsets = {'-': 1, 'a': 0, 'a/b': 1, 'b': 2, 'b/c': 3, 'c': 4, 'c/d': 5,
               'd': 6, '+': 5, '': 3}
    return level * 10 + offsets.get(m[3], 3)


def grades(lines, kind):
    values = [r['grade'] for r in lines if kind in r['types'] and r['grade']
              and r['grade'].startswith('V') == (kind == 'Boulder') and grade_key(r['grade']) is not None]
    if not values:
        return '—'
    lo, hi = min(values, key=grade_key), max(values, key=grade_key)
    return lo if lo == hi else f'{lo} 至 {hi}'


def leaf(a):
    return 'error' not in a and not a['subareas']


def write_checked(file, content):
    file.write_text(content)
    if file.read_bytes() != content.encode():
        raise ValueError(f'{file} 回读校验失败')


def save(key, root, out=None):
    out = out or OUT
    write_checked(out / (key + '.json'), json.dumps(root, ensure_ascii=False, indent=1) + '\n')
    stream = io.StringIO()
    w = csv.writer(stream, delimiter='\t', lineterminator='\n')
    w.writerow(['path', 'id', 'lat', 'lng', 'total', *PRIMARY, 'Other',
                'Sport_range', 'Trad_range', 'Boulder_range'])
    for a in filter(leaf, walk(root)):
        lines = a['routes']
        c = counts(lines)
        w.writerow([' > '.join(a['path']), a['id'], a['lat'], a['lng'], len(lines),
                    *(c[k] for k in (*PRIMARY, 'Other')),
                    *(grades(lines, k) for k in ('Sport', 'Trad', 'Boulder'))])
    write_checked(out / (key + '.tsv'), stream.getvalue())
    return root


def distribution(lines):
    c = counts(lines)
    return '、'.join(f'{t} {c[t]}' for t in [*PRIMARY, *sorted(c.keys() - set(PRIMARY))]
                    if c[t]) or '—'


def link(item, label=None):
    label = (label or item['name']).replace('|', '&#124;').replace('[', '\\[').replace(']', '\\]')
    return f'[{label}]({item["url"]})'


def relative(a, root):
    return ' › '.join(a['path'][len(root['path']):]) or a['name']


def table(out, header, rows):
    out.extend(['', '| ' + ' | '.join(header) + ' |', '|' + '---|' * len(header)])
    for row in rows:
        out.append('| ' + ' | '.join(str(cell).replace('|', '&#124;') for cell in row) + ' |')
    out.append('')


def classics(out, root, include_trad=False):
    records = {}
    for a in walk(root):
        for r in a['classics']:
            if (r['pitches'] or 0) >= 2 or include_trad and 'Trad' in r['types']:
                records.setdefault(r['id'], (r, []))[1].append(link(a))
    out.append(f"共 {len(records)} 条，按线路编号合并，最后一列列出所有收录该线的区域页。")
    table(out, ['线路', '难度', '类型', '段数', '星级', '收录页'],
          ((link(r), r['grade_line'] or '—', ', '.join(r['types']), r['pitches'] or '—',
            r['stars'] or '—', '、'.join(pages)) for r, pages in records.values()))


def probe_result():
    data = get(EXPORT, probe=True)
    log = next((row for row in map(json.loads, LOG.read_text().splitlines()) if row['url'] == EXPORT), None)
    if not log:
        raise ValueError(f'缺少导出请求记录 {LOG} {EXPORT}')
    rows = list(csv.reader(io.StringIO(data)))
    if rows and 'URL' in rows[0] and 'Route' in rows[0]:
        return f'未登录请求一次，HTTP {log["status"]}，返回 {len(rows)-1} 条。列名为 `{", ".join(rows[0])}`。'
    return f'未取得 CSV。响应为 {log["status"]}，{log["location"] or data[:180]}。'


def zion_report(out, root, kolob):
    out.extend(['## Zion 与 Namaste', ''])
    pages = {a['id']: a for a in walk(root)}
    wall = pages.get(WALL)
    namaste = next((r for r in wall['routes'] if r['name'] == 'Namaste'), None) if wall else None
    if namaste:
        approach = next((s for s in wall['sections'] if s['title'] == 'Getting There'), {})
        out.extend([f"{link(namaste)}（{namaste['id']}，{namaste['grade']}）位于 "
                    f"{link(wall, ' › '.join(wall['path']))}（{WALL}）。",
                    f"岩壁坐标为 {wall['lat']}, {wall['lng']}。Getting There 共 "
                    f"{approach.get('words', '未知')} 词、{approach.get('characters', '未知')} 字符。",
                    '', '同一支峡谷及邻近分支的岩壁如下，按目录分组。'])
        if kolob:
            table(out, ['Kolob Canyon 岩壁', '线路数'], (
                (link(a, relative(a, kolob)), len(a['routes'])) for a in walk(kolob) if a['routes']))
    else:
        out.append('Namaste 位置未确认。')
    out.extend(['### Route Finder 导出', '', probe_result(), '', f'`{EXPORT}`', '',
                '### Zion National Park 直接子区域', '',
                '除 Kolob Canyon 外只读到本层。表中总数来自网页，包含未展开的下级。'])
    table(out, ['子区域', '编号', '页面总数'], (
        (link(a), a['id'], a['total']) for a in root['children']))


def red_report(out, root):
    out.extend(['## Red Rocks', '',
                'Nevada › Southern Nevada › Red Rocks。Red Rock Boulders（114274150）与此根并列，'
                'Kraft Boulders 和 Red Spring 抱石区不在本树中。保留同名山体的绳攀区。',
                '', '### 二、三级区域中的传统攀', '',
                '根算第一级，排除 First Pullout 和 Second Pullout。各行包含下属岩壁，父子行不可相加。'])
    rows = []
    for area in root['children']:
        if area['id'] in ('105731953', '105731980'):
            continue
        for a in [area, *area['children']]:
            lines = routes(a)
            trad = counts(lines)['Trad']
            if trad:
                rows.append((link(a, relative(a, root)), len(lines), trad, grades(lines, 'Trad')))
    table(out, ['区域', '全部', 'Trad', 'Trad 难度'], rows)
    out.extend(['### 全树 Classic 表中的传统攀或多段线', ''])
    classics(out, root, True)


def moab_report(out, root):
    out.extend(['## Moab 周边', '',
                'Utah › [Southeast Utah](' + BASE + '/area/105716711/southeast-utah) 下按县划分，'
                '未确认有独立的 Moab 总区。采用覆盖 Potash Road、Kane Springs Canyon、River Road、'
                'Castle Valley、Fisher Towers 和 Arches 的 Grand County。Moab Rim Area 只是其中一支。'
                'Indian Creek 属于并列的 [San Juan County](' + BASE +
                '/area/202593201/san-juan-county)，不在本树。'])
    pages = list(walk(root))
    mill = [a for a in pages if 'mill creek' in a['name'].lower()]
    out.append('Mill Creek 相关区域为' + '、'.join(map(link, mill)) + '。' if mill else
               '本树未找到名称含 Mill Creek 的区域。')
    out.extend(['', '### 二级区域及 Wall Street 明细', '', 'Wall Street 各行已计入 Potash Road。'])
    sections = list(root['children']) + [a for a in pages if 'wall street' in a['name'].lower()
                                         and a not in root['children']]
    table(out, ['区域', '逐条统计', '类型分布'], (
        (link(a, relative(a, root)), len(routes(a)), distribution(routes(a))) for a in sections))
    out.append('### 运动攀线路数最多的 20 个叶子区域')
    ranked = sorted((a for a in pages if leaf(a) and counts(a['routes'])['Sport']),
                    key=lambda a: (-counts(a['routes'])['Sport'], a['path']))
    table(out, ['岩壁', 'Sport', '全部', 'Sport 难度'], (
        (link(a, relative(a, root)), counts(a['routes'])['Sport'], len(a['routes']),
         grades(a['routes'], 'Sport')) for a in ranked[:20]))
    out.extend(['### Classic 表中明确标出两段及以上的线路', ''])
    classics(out, root)


def moes_report(out, root):
    out.extend(["## Moe's Valley", '',
                'Utah › Southwest Utah › Saint George。下表列出所有分节的词数，'
                '包括停车、进山和土地归属可能出现的 Description、Alert! 等。'
                '单独图片不计字数。准入提示只记录是否存在和链接。'])
    rows = []
    for a in walk(root):
        notice = a['access']
        refs = '、'.join(f'<{url}>' for url in notice['links'])
        lines = routes(a)
        sections = '、'.join(f"{s['title']} {s['words']}" for s in a['sections'])
        rows.append((link(a, relative(a, root)), len(lines), grades(lines, 'Boulder'),
                     sections or '—', '有' if notice['present'] else '无', refs or '—'))
    table(out, ['区域或石头', '线路数', 'V 级', '分节及词数', '准入提示', '提示链接'], rows)


def summarize(trees):
    zion = trees['zion']
    kolob = next((a for a in zion['children'] if a['id'] == KOLOB), None)
    out = ['# Mountain Project 区域目录普查', '',
           '线路数逐页累加 JSON 的 routes，不重复加入 Classic 表。按网页实际列出的类型分别计数，'
           '一条线可有多个类型。Other 指没有 Sport、Trad、TR 或 Boulder 标签的线路。'
           '页面总数取自区域页，可能与逐条统计不同。星级按图标折算，未标段数留空。'
           '分节长度以英文空白分词，另存字符数。准入提示只记录是否存在和链接，出行前请核对最新公告。',
           '', 'Zion 总行含公园根、所有直接子页及 Kolob 全树；Kolob 单列，已包含在 Zion 中。']
    rows = []
    for a in [trees['redrock'], zion, kolob, trees['moab'], trees['moes-valley']]:
        if not a:
            continue
        lines = routes(a)
        pages = sum('error' not in p for p in walk(a))
        rows.append((link(a), a['id'], pages, len(lines), a['total'], distribution(lines)))
        print('统计', a['name'], a['id'], pages, len(lines), distribution(lines), flush=True)
    table(out, ['根区域', '编号', '已读区域页', '逐条统计', '页面总数', '逐条类型分布'], rows)
    zion_report(out, zion, kolob)
    red_report(out, trees['redrock'])
    moab_report(out, trees['moab'])
    moes_report(out, trees['moes-valley'])
    out.extend(['## 失败及解析异常', '', '以下只列普查范围内的页面。'])
    if issues:
        table(out, ['页面', '原因'], ((f'<{url}>', reason) for url, reason in issues))
    else:
        out.append('未发现请求失败或解析异常。')
    out.extend(['', '## 范围核对与请求记录', ''])
    if '105708949/utah' in LOG.read_text():
        out.append(
                '定位时另试的州级入口 /area/105708949/utah 返回 404，已通过正确的 Utah 页面 '
                '105708957 核实目录，未将错误入口计入四棵树。')
    out.append(
                f'共发出 {len(LOG.read_text().splitlines())} 次请求，含范围核对、重试及 CSV 导出。')
    return '\n'.join(out) + '\n'


def main():
    global offline
    parser = argparse.ArgumentParser(description='逐页普查 Red Rocks、Zion、Moab 周边和 Moe’s Valley。'
                                     '输出 census 下的 JSON、TSV、中文汇总。已有缓存直接复用。')
    parser.add_argument('--offline', action='store_true', help='只从 census/cache 读取，不发网络请求')
    offline = parser.parse_args().offline
    issues.clear()
    try:
        with storage.writer(OUT):
            return run()
    except (OSError, ValueError, RuntimeError, KeyboardInterrupt) as error:
        print('普查失败或中断', error)
        return 1


def run():
    CACHE.mkdir(parents=True, exist_ok=True)
    before = len(LOG.read_text().splitlines()) if LOG.exists() else 0
    trees = {}
    requested = {}
    failures = []
    for key, slug in ROOTS.items():
        url = BASE + '/area/' + slug
        ref = dict(id=AREA_LINK.match(url)[1], name=key, url=url, total=None)
        try:
            trees[key] = crawl(ref, requested=requested)
        except RedirectError as error:
            failures.append(dict(url=error.url, error=str(error)))
            break
        failures.extend(dict(url=a['url'], error=a['error']) for a in walk(trees[key]) if 'error' in a)
    if failures:
        path = OUT / 'errors.json'
        write_cache(path, json.dumps(failures, ensure_ascii=False, indent=2) + '\n')
        for failure in failures:
            print(failure['url'], failure['error'])
        print('区域抓取失败，未更新普查结果', path)
        return 1
    if offline and not LOG.exists():
        raise ValueError(f'缺少缓存记录 {LOG}')
    stage = storage.staging(OUT)
    for key, tree in trees.items():
        save(key, tree, stage)
    report = summarize(trees)
    write_checked(stage / 'SUMMARY.md', report)
    for tree in trees.values():
        pages = sum(1 for p in walk(tree))
        if f"| {tree['id']} | {pages} | {len(routes(tree))} |" not in report:
            raise ValueError(f"汇总校验失败 {tree['id']}")
    storage.publish(stage, OUT, exclude={'errors.json'}, nested_versions=('csv',))
    total = len(LOG.read_text().splitlines())
    print('本次请求', total - before, '累计请求', total, '异常条目', len(issues))


if __name__ == '__main__':
    raise SystemExit(main())
