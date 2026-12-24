#!/usr/bin/env python3
"""Print Mountain Project page text to stdout only."""
import argparse
import re
from pathlib import Path

from bs4 import BeautifulSoup

from mp_scrape import BASE, CACHE, Fetcher, census, numeric, page, warn


def paragraphs(node):
    for br in node.select('br'):
        br.replace_with('\n')
    for block in node.select('p, li, div'):
        block.insert_after('\n')
    return '\n'.join(line.strip() for line in node.get_text().splitlines() if line.strip())


def comments(soup, kind, ident, fetch):
    inline = soup.select('.comment-body')
    if inline:
        return inline
    count = census.clean(soup.select_one('.comment-count'))
    if not re.search(r'[1-9]', count):
        return []
    path = CACHE / f'comments-{kind}-{ident}.html'
    if not path.exists():
        if fetch is None:
            warn('评论另行加载，本机未缓存。加 --fetch 可读取。')
            return []
        url = f'{BASE}/comments/forObject/Climb-Lib-Models-{kind.title()}/{ident}?sortOrder=oldest&showAll=true'
        if not fetch.get(url, path, lambda raw: b'comment' in raw):
            return []
    return BeautifulSoup(path.read_bytes(), 'lxml').select('.comment-body')


def main():
    parser = argparse.ArgumentParser(description='从本机缓存打印页面各节正文和前几条评论，默认不联网。')
    parser.add_argument('kind', choices=['route', 'area'], help='线路或区域')
    parser.add_argument('id', type=numeric, help='Mountain Project 数字编号')
    parser.add_argument('--fetch', action='store_true', help='按需联网补齐页面和评论缓存')
    parser.add_argument('--cache', type=Path, default=CACHE, help='额外查找页面的缓存目录')
    args = parser.parse_args()
    fetch = Fetcher() if args.fetch else None
    body = page(fetch, args.kind, args.id, args.cache)
    if not body:
        warn('未取得页面。' if fetch else '本机没有该页面缓存。加 --fetch 可读取。')
        if fetch:
            fetch.report()
        return 1
    soup = BeautifulSoup(body, 'lxml')
    print(census.clean(soup.h1))
    for node in soup.select('h2 + .fr-view, .list-group-item-text > .fr-view'):
        print('\n' + census.clean(node.find_previous('h2')))
        print(paragraphs(node))
    for i, node in enumerate(comments(soup, args.kind, args.id, fetch)[:5], 1):
        print(f'\n评论 {i}')
        print(paragraphs(node.select_one('[id$="-full"]') or node))
    if fetch:
        fetch.report()
        return int(bool(fetch.errors))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
