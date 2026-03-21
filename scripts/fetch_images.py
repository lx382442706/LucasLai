#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Task 04b: 多源图片获取（优先级：Pexels → Wikimedia Commons → Unsplash）
读取 pois_osm.json，输出 poi_images.json；每张图含 url / attribution / source / license。

环境变量（.env 或系统环境）：
  PEXELS_API_KEY      — Pexels API Key
  UNSPLASH_ACCESS_KEY — Unsplash Access Key（搜索接口仅需 Access Key）

未配置 Key 时对应源自动跳过；Wikimedia 无需 Key，作降级兜底。
（Flickr 已从链路移除：官方策略变更，不再作为数据源。）
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import time
from pathlib import Path
from typing import Any

import requests
from dotenv import load_dotenv

USER_AGENT = "JTraveller-Image-Script/1.0 (data preparation; contact: project maintainer)"
REQUEST_INTERVAL = 0.45
UNSPLASH_MIN_INTERVAL = 75.0  # 约 48 次/小时，低于 50/h 官方限制留余量
UNSPLASH_MAX_PER_RUN = 45

CACHE_DIR = Path(__file__).resolve().parent / "cache" / "images"
CACHE_TTL = 7 * 24 * 3600

COMMONS_API = "https://commons.wikimedia.org/w/api.php"
ZH_WIKI_API = "https://zh.wikipedia.org/w/api.php"
EN_WIKI_API = "https://en.wikipedia.org/w/api.php"


def _strip_html(s: str) -> str:
    return re.sub(r"<[^>]+>", "", s).strip() if s else ""


def _cache_path(source: str, query: str) -> Path:
    h = hashlib.md5(f"{source}:{query}".encode("utf-8")).hexdigest()
    return CACHE_DIR / f"{source}_{h}.json"


def _read_cache(source: str, query: str) -> tuple[list[dict[str, Any]] | None, bool]:
    path = _cache_path(source, query)
    if not path.exists():
        return None, False
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if time.time() - data.get("cachedAt", 0) > CACHE_TTL:
            return None, False
        return data.get("images"), True
    except Exception:
        return None, False


def _write_cache(source: str, query: str, images: list[dict[str, Any]]) -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    path = _cache_path(source, query)
    path.write_text(
        json.dumps({"cachedAt": int(time.time()), "images": images}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def _session() -> requests.Session:
    s = requests.Session()
    s.headers.update({"User-Agent": USER_AGENT})
    return s


def fetch_pexels(sess: requests.Session, query: str, api_key: str) -> list[dict[str, Any]]:
    if not api_key:
        return []
    cached, hit = _read_cache("pexels", query)
    if hit:
        return cached or []

    time.sleep(REQUEST_INTERVAL)
    out: list[dict[str, Any]] = []
    try:
        resp = sess.get(
            "https://api.pexels.com/v1/search",
            params={"query": query, "per_page": 3},
            headers={"Authorization": api_key},
            timeout=15,
        )
        if resp.status_code != 200:
            _write_cache("pexels", query, [])
            return []
        data = resp.json()
        for p in data.get("photos") or []:
            src = p.get("src") or {}
            url = src.get("medium") or src.get("large")
            if not url:
                continue
            out.append(
                {
                    "url": url,
                    "attribution": p.get("photographer") or "Pexels",
                    "source": "pexels",
                    "license": "Pexels License",
                }
            )
    except Exception:
        out = []
    _write_cache("pexels", query, out)
    return out


def _wiki_pageimages(
    sess: requests.Session, api_root: str, title: str
) -> list[dict[str, Any]]:
    if not title:
        return []
    time.sleep(REQUEST_INTERVAL)
    try:
        resp = sess.get(
            api_root,
            params={
                "action": "query",
                "format": "json",
                "prop": "pageimages",
                "titles": title,
                "pithumbsize": 800,
                "redirects": 1,
            },
            timeout=15,
        )
        if resp.status_code != 200:
            return []
        pages = (resp.json().get("query") or {}).get("pages") or {}
        out = []
        for _pid, page in pages.items():
            if page.get("missing") or _pid == "-1":
                continue
            thumb = page.get("thumbnail") or {}
            url = thumb.get("source")
            if not url:
                continue
            page_title = page.get("title") or title
            out.append(
                {
                    "url": url,
                    "attribution": f"Wikipedia: {page_title}",
                    "source": "wikimedia",
                    "license": "Subject to image license on Wikimedia/Wikipedia file page",
                }
            )
        return out[:3]
    except Exception:
        return []


def _commons_search(sess: requests.Session, query: str) -> list[dict[str, Any]]:
    time.sleep(REQUEST_INTERVAL)
    out: list[dict[str, Any]] = []
    try:
        resp = sess.get(
            COMMONS_API,
            params={
                "action": "query",
                "format": "json",
                "generator": "search",
                "gsrsearch": query,
                "gsrnamespace": 6,
                "gsrlimit": 3,
                "prop": "imageinfo",
                "iiprop": "url|extmetadata",
                "iiurlwidth": 800,
            },
            timeout=20,
        )
        if resp.status_code != 200:
            return []
        pages = (resp.json().get("query") or {}).get("pages") or {}
        for _pid, page in pages.items():
            infos = page.get("imageinfo") or []
            if not infos:
                continue
            info = infos[0]
            url = info.get("thumburl") or info.get("url")
            if not url:
                continue
            meta = info.get("extmetadata") or {}
            artist = meta.get("Artist", {}).get("value", "")
            credit = meta.get("Credit", {}).get("value", "")
            lic_short = meta.get("LicenseShortName", {}).get("value", "")
            attrib = _strip_html(artist) or _strip_html(credit) or (page.get("title") or "Wikimedia Commons")
            license_str = _strip_html(lic_short) or "See Wikimedia Commons file page"
            out.append(
                {
                    "url": url,
                    "attribution": attrib,
                    "source": "wikimedia",
                    "license": license_str,
                }
            )
        return out[:3]
    except Exception:
        return []


def fetch_wikimedia(
    sess: requests.Session,
    query: str,
    name_en: str | None,
) -> list[dict[str, Any]]:
    cached, hit = _read_cache("wikimedia", query)
    if hit:
        return cached or []

    out = _commons_search(sess, query)
    if not out and name_en and name_en != query:
        out = _commons_search(sess, name_en)
    if not out:
        out = _wiki_pageimages(sess, ZH_WIKI_API, query)
    if not out and name_en:
        out = _wiki_pageimages(sess, EN_WIKI_API, name_en)
    _write_cache("wikimedia", query, out)
    return out


_last_unsplash_at = 0.0
_unsplash_count = 0


def fetch_unsplash(sess: requests.Session, query: str, access_key: str) -> list[dict[str, Any]]:
    global _last_unsplash_at, _unsplash_count
    if not access_key:
        return []
    if _unsplash_count >= UNSPLASH_MAX_PER_RUN:
        return []

    cached, hit = _read_cache("unsplash", query)
    if hit:
        return cached or []

    now = time.time()
    wait = UNSPLASH_MIN_INTERVAL - (now - _last_unsplash_at)
    if wait > 0:
        time.sleep(wait)
    _last_unsplash_at = time.time()
    _unsplash_count += 1

    out: list[dict[str, Any]] = []
    try:
        resp = sess.get(
            "https://api.unsplash.com/search/photos",
            params={"query": query, "per_page": 3},
            headers={"Authorization": f"Client-ID {access_key}"},
            timeout=15,
        )
        if resp.status_code != 200:
            _write_cache("unsplash", query, [])
            return []
        for p in (resp.json().get("results") or [])[:3]:
            urls = p.get("urls") or {}
            url = urls.get("regular") or urls.get("small")
            if not url:
                continue
            user = (p.get("user") or {}).get("name") or "Unsplash"
            out.append(
                {
                    "url": url,
                    "attribution": user,
                    "source": "unsplash",
                    "license": "Unsplash License",
                }
            )
    except Exception:
        out = []
    _write_cache("unsplash", query, out)
    return out


def pick_images_for_poi(
    sess: requests.Session,
    query: str,
    name_en: str | None,
    pexels_key: str,
    unsplash_key: str,
) -> tuple[list[dict[str, Any]], str | None]:
    steps: list[tuple[str, Any]] = [
        ("pexels", lambda: fetch_pexels(sess, query, pexels_key)),
        ("wikimedia", lambda: fetch_wikimedia(sess, query, name_en)),
        ("unsplash", lambda: fetch_unsplash(sess, query, unsplash_key)),
    ]
    for src, fn in steps:
        try:
            imgs = fn()
        except Exception:
            imgs = []
        if imgs:
            return imgs, src
    return [], None


def main() -> None:
    parser = argparse.ArgumentParser(description="Fetch POI images from multiple APIs")
    parser.add_argument(
        "--input",
        type=Path,
        default=None,
        help="Input pois_osm.json path",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=None,
        help="Output poi_images.json path",
    )
    parser.add_argument("--limit", type=int, default=0, help="仅处理前 N 条 POI（调试用，0 表示全部）")
    args = parser.parse_args()

    script_dir = Path(__file__).resolve().parent
    root = script_dir.parent
    load_dotenv(root / ".env")
    load_dotenv(script_dir / ".env")

    pexels_key = os.environ.get("PEXELS_API_KEY", "").strip()
    unsplash_key = os.environ.get("UNSPLASH_ACCESS_KEY", "").strip()

    data_dir = root / "assets" / "data"
    input_path = args.input or (data_dir / "pois_osm.json")
    output_path = args.output or (data_dir / "poi_images.json")

    if not input_path.exists():
        print(f"错误: 未找到 {input_path}")
        return

    pois = json.loads(input_path.read_text(encoding="utf-8"))
    if args.limit and args.limit > 0:
        pois = pois[: args.limit]

    sess = _session()
    results: list[dict[str, Any]] = []
    stats = {"pexels": 0, "wikimedia": 0, "unsplash": 0, "none": 0}

    print(
        "Key 状态: Pexels=%s Unsplash=%s（Wikimedia 无需 Key）"
        % (
            "已配置" if pexels_key else "未配置",
            "已配置" if unsplash_key else "未配置",
        )
    )

    for i, poi in enumerate(pois):
        if poi.get("category") == "accommodation":
            pid = poi.get("id")
            name = (poi.get("name") or "").strip()
            stats["none"] += 1
            results.append(
                {"poiId": pid, "name": name, "images": [], "imageSource": None, "searchQuery": ""}
            )
            continue
        pid = poi.get("id")
        name = (poi.get("name") or "").strip()
        city = (poi.get("city") or "").strip()
        name_en = (poi.get("nameEn") or "").strip() or None
        if not pid or not name:
            stats["none"] += 1
            results.append(
                {"poiId": pid, "name": name, "images": [], "imageSource": None, "searchQuery": ""}
            )
            continue

        query = f"{name} {city}".strip() if city else name
        images, src = pick_images_for_poi(sess, query, name_en, pexels_key, unsplash_key)
        if src:
            stats[src] += 1
        else:
            stats["none"] += 1
        results.append(
            {
                "poiId": pid,
                "name": name,
                "images": images,
                "imageSource": src,
                "searchQuery": query,
            }
        )
        if (i + 1) % 50 == 0:
            print(f"  进度 {i + 1}/{len(pois)} …")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")

    total = len(pois)
    with_img = total - stats["none"]
    pex_rate = (stats["pexels"] / total * 100) if total else 0
    cov_rate = (with_img / total * 100) if total else 0

    print("\n完成")
    print(f"  输出: {output_path}")
    print(f"  各来源 POI 数: Pexels={stats['pexels']} Wikimedia={stats['wikimedia']} Unsplash={stats['unsplash']} 无图={stats['none']}")
    print(f"  Pexels 占比(相对全部 POI): {pex_rate:.1f}%")
    print(f"  总覆盖率(至少一张图): {cov_rate:.1f}%")


if __name__ == "__main__":
    main()
