"""Validate Mountain Project records at extraction and build time, Red Rock's oldest files included."""
import math
import re
from ipaddress import IPv4Address
from urllib.parse import urlsplit


FIELDS = {
    "area": {"id", "name", "url", "lat", "lng", "photos", "routes", "children"},
    "route": {"id", "name", "url", "lat", "lng", "photos", "lr", "grade", "safety", "type",
              "stars", "votes", "fa", "page", "pitches", "length", "ft"},
    "photo": {"id", "page", "img"},
}
REQUIRED = {
    "area": {"id", "name", "lat", "lng", "routes", "children"},
    "route": {"id", "name", "url", "type"},
    "photo": {"img"},
}
# Short facts found only in Red Rock's three oldest files.
OLD_ROUTE_FIELDS = {"cls", "gradeline"}
LISTS = {"children": "area", "routes": "route", "photos": "photo"}
LIMITS = {"name": 150, "type": 150, "grade": 40, "fa": 200, "cls": 40, "gradeline": 40}
NUMBER = {"lat": (-90, 90), "lng": (-180, 180), "stars": (0, 4)}
INTEGER = {"votes": 0, "lr": 0, "length": 1, "ft": 1, "pitches": 1}
BREAKS = re.compile(r'[\x00-\x1f\x7f\x85\u2028\u2029<>]')
LINK = re.compile(r'://|//[\w.-]+|\bwww\.|(?:[\w-]+\.)+(?:[a-z]{2,}/|(?:com|org|net|edu|gov|io|co|us|cn)\b)', re.I)
PHOTO_DOMAINS = ('mountainproject.com',)
HOST_LABEL = re.compile(r'[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?')


def check_text(key, value, label):
    if (not isinstance(value, str) or len(value) > LIMITS[key] or BREAKS.search(value)
            or LINK.search(value) or key == "name" and not value.strip()):
        raise ValueError(f"{label} {key} 必须为不带标签或网址的单行文本，最多 {LIMITS[key]} 字符")


def valid_url(value, image=False):
    if not isinstance(value, str) or BREAKS.search(value) or re.search(r'[\s"\\]', value):
        return False
    try:
        parts = urlsplit(value)
        if (parts.scheme != 'https' or not re.fullmatch(r'[A-Za-z0-9.-]+(?::[0-9]+)?', parts.netloc)
                or parts.port == 0):
            return False
        host = parts.hostname
        labels = host.split('.')
        if len(host) > 253 or not all(HOST_LABEL.fullmatch(label) for label in labels):
            return False
        # Browsers treat a numeric final label as an IPv4 address, even in a DNS name.
        if re.fullmatch(r'[0-9]+|0x[0-9a-f]*', labels[-1]):
            IPv4Address(host)
        if any(label.startswith('xn--') for label in labels):
            host.encode('ascii').decode('idna')
        return not image or any(host == domain or host.endswith('.' + domain) for domain in PHOTO_DOMAINS)
    except ValueError:
        return False


def checked_url(value, label, image=False):
    if not valid_url(value, image):
        rule = f'，照片域名限 {", ".join(PHOTO_DOMAINS)} 及其子域名' if image else ''
        raise ValueError(f'{label} 必须是有效的 HTTPS 网址{rule}，收到 {value!r}')
    return value


def check_photos(albums, file):
    """The photo list saved from the old Red Rock map holds addresses only."""
    for category, entries in albums.items():
        for ident, photos in entries.items():
            label = f"{file} {category} {ident}"
            for photo in photos:
                if set(photo) != {"u"}:
                    raise ValueError(f"{label}: 每张照片只许有网址 u，现在是 {sorted(photo)}。图注是别人写的，"
                                     "不入库，请删掉多出来的字段，说明用自己的话写进 text/")
                checked_url(photo["u"], f"{label} u", image=True)


def check_facts(node, file, kind="area", old=False):
    if kind == "photo" and isinstance(node, str):
        node = {"img": node}
    if not isinstance(node, dict):
        raise ValueError(f"{file} {kind} 格式错误")
    label = f"{file} {kind} {node.get('id')}"
    if kind == "route":
        label += f" {node.get('name')}"
    extra = node.keys() - FIELDS[kind]
    if old and kind == "route":
        extra -= OLD_ROUTE_FIELDS
    if extra:
        raise ValueError(f"{label}: 事实数据含非约定字段 {sorted(extra)}，请删掉，说明用自己的话写进 text/")
    missing = REQUIRED[kind] - node.keys()
    if kind == "route":
        if "grade" not in node and "Boulder" not in str(node.get("type", "")):
            missing.add("grade")
        if ("lat" in node) != ("lng" in node):
            missing.add("lat" if "lng" in node else "lng")
    if missing:
        raise ValueError(f"{label}: 缺少字段 {sorted(missing)}")
    for key, value in node.items():
        if key in LISTS:
            if not isinstance(value, list):
                raise ValueError(f"{label} {key} 必须为数组")
            for child in value:
                check_facts(child, file, LISTS[key], old)
            continue
        if key in LIMITS:
            check_text(key, value, label)
            continue
        if key == "id":
            valid = isinstance(value, str) and re.fullmatch(r"[0-9]+", value)
        elif key in ("url", "img") or kind == "photo" and key == "page":
            checked_url(value, f'{label} {key}', key == 'img')
            continue
        elif key == "page":
            valid = isinstance(value, bool)
        elif key == "safety":
            valid = value in ("", "PG13", "R", "X")
        elif key in INTEGER:
            valid = (value is None and key in ("votes", "lr")) or type(value) is int and value >= INTEGER[key]
        elif key in NUMBER:
            lo, hi = NUMBER[key]
            valid = (value is None and key == "stars") or (
                type(value) in (int, float) and lo <= value <= hi and math.isfinite(value))
        else:
            valid = False
        if not valid:
            raise ValueError(f"{label} {key} 事实字段格式错误")
