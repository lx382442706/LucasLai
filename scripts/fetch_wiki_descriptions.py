#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Task 04a: 从 Wikipedia REST API 获取 POI 中文描述
读取 pois_osm.json，为景点类 POI 补充 description 字段
- 本地缓存：按名称+语言，TTL 7 天，与 fetch_osm_pois 策略一致
"""
import hashlib
import json
import time
from pathlib import Path
from urllib.parse import quote

import requests

WIKI_ZH_URL = "https://zh.wikipedia.org/api/rest_v1/page/summary/"
WIKI_EN_URL = "https://en.wikipedia.org/api/rest_v1/page/summary/"
REQUEST_INTERVAL = 0.5  # 避免请求过快
USER_AGENT = "JTraveller-POI-Script/1.0 (https://github.com/j-traveller; data preparation)"

CACHE_DIR = Path(__file__).resolve().parent / "cache" / "wiki"
CACHE_TTL = 7 * 24 * 3600  # 7 天


def _cache_path(name: str, lang: str) -> Path:
    """缓存文件路径：按名称+语言"""
    key = f"{name}_{lang}".encode("utf-8")
    h = hashlib.md5(key).hexdigest()
    return CACHE_DIR / f"{h}.json"


def _read_cache(name: str, lang: str) -> tuple[str | None, bool]:
    """读取缓存，返回 (extract, hit)。hit=True 表示命中，extract 可能为 None（已缓存但无结果）"""
    path = _cache_path(name, lang)
    if not path.exists():
        return None, False
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if time.time() - data.get("cachedAt", 0) > CACHE_TTL:
            return None, False
        return data.get("extract"), True
    except Exception:
        return None, False


def _write_cache(name: str, lang: str, extract: str | None) -> None:
    """写入缓存"""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    path = _cache_path(name, lang)
    path.write_text(
        json.dumps({"cachedAt": int(time.time()), "extract": extract}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def fetch_summary(name: str, lang: str = "zh") -> str | None:
    """获取 Wikipedia 摘要，返回 extract 字段。先查缓存，未命中再请求"""
    cached, hit = _read_cache(name, lang)
    if hit:
        return cached

    time.sleep(REQUEST_INTERVAL)
    base = WIKI_ZH_URL if lang == "zh" else WIKI_EN_URL
    url = base + quote(name, safe="")
    extract = None
    try:
        resp = requests.get(
            url,
            headers={"User-Agent": USER_AGENT},
            timeout=10,
        )
        if resp.status_code == 200:
            data = resp.json()
            raw = data.get("extract")
            if raw and len(raw.strip()) > 10:
                extract = raw.strip()
    except Exception:
        pass
    _write_cache(name, lang, extract)
    return extract


def main():
    script_dir = Path(__file__).resolve().parent
    data_dir = script_dir.parent / "assets" / "data"
    input_path = data_dir / "pois_osm.json"
    output_path = data_dir / "pois_with_descriptions.json"

    if not input_path.exists():
        print(f"错误: 未找到 {input_path}，请先运行 fetch_osm_pois.py")
        return

    pois = json.loads(input_path.read_text(encoding="utf-8"))
    attraction_count = sum(1 for p in pois if p.get("category") == "attraction")
    fetched = 0

    for i, poi in enumerate(pois):
        if poi.get("category") != "attraction":
            continue
        name = poi.get("name", "")
        if not name or poi.get("description"):
            continue

        desc = fetch_summary(name, "zh")
        if not desc:
            desc = fetch_summary(poi.get("nameEn") or name, "en")
        if desc:
            poi["description"] = desc
            fetched += 1
            if fetched % 10 == 0:
                print(f"  已获取 {fetched}/{attraction_count} 条景点描述...")

    output_path.write_text(json.dumps(pois, ensure_ascii=False, indent=2), encoding="utf-8")
    rate = (fetched / attraction_count * 100) if attraction_count else 0
    print(f"\n完成: 景点共 {attraction_count} 条，获取到描述 {fetched} 条 ({rate:.1f}%)")
    print(f"已保存至 {output_path}")


if __name__ == "__main__":
    main()
