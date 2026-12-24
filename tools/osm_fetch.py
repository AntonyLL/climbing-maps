#!/usr/bin/env python3
"""Fetch two deduplicated Overpass out geom extracts."""
import argparse
import hashlib
import json
from pathlib import Path
from urllib.parse import urlencode

from mp_scrape import AREAS, CACHE, Fetcher, directory, save

NORTH_AMERICA = 'https://ovp.dresel.systems/api-na/interpreter'
GLOBAL = ('https://overpass.private.coffee/api/interpreter',
          'https://maps.vk.com/osm/tools/overpass/api/interpreter')
FILTERS = {
    'major': ('way[highway~"^(motorway|trunk|primary|secondary|tertiary)(_link)?$"]',),
    'osm': ('way[highway~"^(path|footway|steps|track|pedestrian|bridleway|service)$"]',
            'nwr[amenity~"^(toilets|parking)$"]', 'nwr[climbing=crag]', 'nwr[sport=climbing]'),
    'roads': ('way[highway~"^((primary|secondary|tertiary|unclassified|trunk|motorway)(_link)?|residential|service)$"]',)
}


def bounds(value):
    try:
        s, w, n, e = map(float, value.split(','))
        if -90 <= s < n <= 90 and -180 <= w < e <= 180:
            return s, w, n, e
    except ValueError:
        pass
    raise argparse.ArgumentTypeError('范围必须为 南,西,北,东，且南小于北、西小于东')


def split(box):
    s, w, n, e = box
    if n - s >= e - w:
        mid = (s + n) / 2
        return (s, w, mid, e), (mid, w, n, e)
    mid = (w + e) / 2
    return (s, w, n, mid), (s, mid, n, e)


def complete(raw):
    try:
        result = json.loads(raw)
        return 'remark' not in result and isinstance(result.get('elements'), list)
    except (ValueError, AttributeError, TypeError):
        return False


def tiles(fetch, name, box):
    s, w, n, e = box
    span = max(n - s, e - w)
    coords = ','.join(f'{x:.8f}' for x in box)
    query = '[out:json][timeout:70];(' + ''.join(
        f'{f}({coords});' for f in FILTERS[name]) + ');out geom;'
    key = hashlib.sha256(query.encode()).hexdigest()
    path = CACHE / 'osm' / (key + '.json')
    subdivided = path.with_suffix('.split')
    limit = .4 if name == 'major' else .16
    if span <= limit and (path.exists() or not subdivided.exists()):
        servers = (NORTH_AMERICA, GLOBAL[0]) if 25 <= s < n <= 72 and -169 <= w < e <= -52 else GLOBAL
        url, mirror = [host + '?' + urlencode({'data': query}) for host in servers]
        raw = fetch.get(url, path, complete, mirror)
        if raw:
            yield json.loads(raw)
            return
        if span <= .08:
            return
        fetch.errors.remove(url)
        subdivided.touch()
    for part in split(box):
        yield from tiles(fetch, name, part)


def main():
    parser = argparse.ArgumentParser(description='下载步道、设施和攀岩点 osm.json 与行车道路 roads.json，自动分块去重。')
    parser.add_argument('region', type=directory, help='区域目录名，例如 zion')
    parser.add_argument('--bbox', required=True, action='append', type=bounds, metavar='南,西,北,东',
                        help='可重复。例如 37.43,-113.20,37.47,-113.14')
    parser.add_argument('--roads-only-major', action='store_true',
                        help='--bbox 内只取 motorway、trunk、primary、secondary、tertiary 及其连接道')
    parser.add_argument('--full-bbox', action='append', default=[], type=bounds, metavar='南,西,北,东',
                        help='另在这些范围取完整步道、设施与各级车道，可重复')
    parser.add_argument('--out', type=Path, help='输出目录，默认 areas/<区域>/data-src')
    args = parser.parse_args()
    out = args.out or AREAS / args.region / 'data-src'
    fetch = Fetcher('osm')
    full = args.full_bbox if args.roads_only_major else args.bbox + args.full_bbox
    for name in ('osm', 'roads'):
        requests = [(name, box) for box in full]
        if name == 'roads' and args.roads_only_major:
            requests.extend(('major', box) for box in args.bbox)
        if not requests:
            save(out / (name + '.json'), {'elements': []})
            print(name, 0)
            continue
        errors = len(fetch.errors)
        result, items = None, {}
        for layer, box in dict.fromkeys(requests):
            for tile in tiles(fetch, layer, box):
                for obj in tile.pop('elements'):
                    items[obj['type'], obj['id']] = obj
                if result is None:
                    result = tile
        if result is not None and errors == len(fetch.errors):
            save(out / (name + '.json'), dict(result, elements=list(items.values())))
            print(name, len(items))
    fetch.report()
    return int(bool(fetch.errors))


if __name__ == '__main__':
    raise SystemExit(main())
