#!/usr/bin/env python3
"""发布前联网检查各区地图上的照片地址。"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import http.client
import json
from pathlib import Path
import re
import threading
from urllib.parse import urlsplit


def collect(areas):
    photos, counts = {}, {}
    for path in sorted(areas.glob("*/data.js")):
        data = json.loads(path.read_text(encoding="utf-8").removeprefix("window.DATA=").rstrip().removesuffix(";"))
        area = data["id"]
        urls = set()

        def add(album, key, route=None):
            for photo in album["ph"]:
                url = photo["u"]
                urls.add(url)
                routes = photos.setdefault(url, {}).setdefault((area, key), set())
                if route:
                    routes.add(route)

        for crag in data["crags"]:
            key = crag["key"]
            add(crag, key)
            for sector in crag["sectors"]:
                add(sector, key)
                for route in sector["routes"]:
                    add(route, key, route["n"])
        counts[area] = len(urls)
    return photos, counts


worker = threading.local()


def check(url):
    parts = urlsplit(url)
    target = parts.path + ("?" + parts.query if parts.query else "")
    if not hasattr(worker, "connections"):
        worker.connections = {}
    connections = worker.connections
    for _ in range(3):
        if parts.netloc not in connections:
            connections[parts.netloc] = http.client.HTTPSConnection(parts.netloc, timeout=10)
        conn = connections[parts.netloc]
        try:
            conn.request("HEAD", target, headers={"User-Agent": "Mozilla/5.0"})
            response = conn.getresponse()
            response.read()
            if response.status in (200, 404, 410):
                return response.status
            error = f"HTTP {response.status}"
        except (OSError, http.client.HTTPException) as exc:
            error = type(exc).__name__
            connections.pop(parts.netloc).close()
    return error


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--areas", type=Path, default=Path(__file__).resolve().parents[1] / "areas")
    args = parser.parse_args()
    photos, counts = collect(args.areas)
    if not counts:
        parser.error(f"找不到 {args.areas}/*/data.js")
    gone, failed = [], []
    with ThreadPoolExecutor(max_workers=24) as pool:
        for url, result in zip(photos, pool.map(check, photos)):
            if result == 200:
                continue
            match = re.search(r"/climb/([0-9]+)_", urlsplit(url).path)
            ident = match[1] if match else url
            for (area, key), routes in photos[url].items():
                where = f"{area} / {key} / 照片 {ident} / 线路 {'、'.join(sorted(routes)) or '无'}"
                if result in (404, 410):
                    gone.append(f"HTTP {result}  {where}。把编号加进 areas/{area}/crags.json 这面墙的 nophoto，再重新生成。")
                else:
                    failed.append(f"{result}  {where}  {url}")
    print("，".join(f"{area} 查了 {count} 张" for area, count in counts.items()))
    if gone:
        print("原网站已删除的照片", *gone, sep="\n")
    if failed:
        print("以下照片重试后仍没查成，不能判定为已删除", *failed, sep="\n")
        return 2
    return 1 if gone else 0


if __name__ == "__main__":
    raise SystemExit(main())
