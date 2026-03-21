#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Task 04a: 双引擎 POI 批量采集
- 景点/美食：国内高德 + 国外 Overpass，本地缓存
- 住宿：与 04c 一致，仅用 SerpApi Google Hotels（不用 Overpass/高德住宿 POI）
- 缓存：景点 7 天 / 美食 2 天 / 住宿（SerpApi）1 天；请求节流 ≥1.5s / Overpass ≥2s
- 每城每类条数：seed_common.POI_PER_CATEGORY_PER_CITY（与 04c、build_seed 一致，当前为 5）
默认仅采国内 2 城 + 国外 2 城（省 API）；全量：python fetch_osm_pois.py --full
"""
import argparse
import json
import math
import os
import time
import uuid
from datetime import date, timedelta
from pathlib import Path

import requests

from seed_common import CHINA_CITIES, CITIES, POI_DEFAULT_CITY_KEYS, POI_PER_CATEGORY_PER_CITY
from serpapi_hotels_common import SORT_BY_CHOICES, TripSearchParams, serpapi_hotels_for_city

# 从项目根目录的 .env 加载环境变量（若存在），避免密钥写入代码
try:
    from dotenv import load_dotenv
    _env_path = Path(__file__).resolve().parent.parent / ".env"
    load_dotenv(_env_path)
except ImportError:
    pass

# ========== 坐标转换（GCJ-02 -> WGS-84）==========


def _transformlat(lng: float, lat: float) -> float:
    ret = -100.0 + 2.0 * lng + 3.0 * lat + 0.2 * lat * lat + 0.1 * lng * lat + 0.2 * math.sqrt(math.fabs(lng))
    ret += (20.0 * math.sin(6.0 * lng * math.pi) + 20.0 * math.sin(2.0 * lng * math.pi)) * 2.0 / 3.0
    ret += (20.0 * math.sin(lat * math.pi) + 40.0 * math.sin(lat / 3.0 * math.pi)) * 2.0 / 3.0
    ret += (160.0 * math.sin(lat / 12.0 * math.pi) + 320 * math.sin(lat * math.pi / 30.0)) * 2.0 / 3.0
    return ret


def _transformlng(lng: float, lat: float) -> float:
    ret = 300.0 + lng + 2.0 * lat + 0.1 * lng * lng + 0.1 * lng * lat + 0.1 * math.sqrt(math.fabs(lng))
    ret += (20.0 * math.sin(6.0 * lng * math.pi) + 20.0 * math.sin(2.0 * lng * math.pi)) * 2.0 / 3.0
    ret += (20.0 * math.sin(lng * math.pi) + 40.0 * math.sin(lng / 3.0 * math.pi)) * 2.0 / 3.0
    ret += (150.0 * math.sin(lng / 12.0 * math.pi) + 300.0 * math.sin(lng / 30.0 * math.pi)) * 2.0 / 3.0
    return ret


def gcj02_to_wgs84(lng: float, lat: float) -> tuple[float, float]:
    """将高德坐标 (GCJ-02) 转换为国际标准坐标 (WGS-84)"""
    if not (73.66 < lng < 135.05 and 3.86 < lat < 53.55):
        return lng, lat
    a = 6378137.0
    ee = 0.00669342162296594323
    dlat = _transformlat(lng - 105.0, lat - 35.0)
    dlng = _transformlng(lng - 105.0, lat - 35.0)
    radlat = lat / 180.0 * math.pi
    magic = math.sin(radlat)
    magic = 1 - ee * magic * magic
    sqrtmagic = math.sqrt(magic)
    dlat = (dlat * 180.0) / ((a * (1 - ee)) / (magic * sqrtmagic) * math.pi)
    dlng = (dlng * 180.0) / (a / sqrtmagic * math.cos(radlat) * math.pi)
    return lng - dlng, lat - dlat


# ========== 配置层 ==========

AMAP_KEY = os.environ.get("AMAP_KEY", "")  # 从 .env 或环境变量读取，见 .env.example
AMAP_CATEGORY_MAP = {
    "attraction": "110000",
    "food": "050000",
}

# Overpass 实例（主 + 备用，主挂了自动切换）
OVERPASS_URLS = [
    "https://overpass-api.de/api/interpreter",       # 官方
    "https://overpass.kumi.systems/api/interpreter",
    "https://lz4.overpass-api.de/api/interpreter",
    "https://overpass.nchc.org.tw/api/interpreter",  # 亚洲节点
]
REQUEST_INTERVAL = 1.5
OVERPASS_INTERVAL = 2  # 每次请求间隔 ≥2 秒，防止 429
USER_AGENT = "JTraveller-POI-Script/1.0 (https://github.com/j-traveller; data preparation)"

# 本地缓存：按城市+类别缓存，差异化 TTL（秒），高德与 Overpass 共用策略
CACHE_TTL = {
    "attraction": 7 * 24 * 3600,   # 7 天
    "food": 2 * 24 * 3600,         # 2 天
    "accommodation": 1 * 24 * 3600, # 1 天
}
CACHE_BASE = Path(__file__).resolve().parent / "cache"
CACHE_DIR_AMAP = CACHE_BASE / "amap"
CACHE_DIR_OVERPASS = CACHE_BASE / "overpass"
CACHE_DIR_SERPAPI = CACHE_BASE / "serpapi_hotels"

# 景点
ATTRACTION_TAGS = [
    "tourism=attraction",
    "tourism=museum",
    "tourism=artwork",
    "tourism=viewpoint",
    "tourism=zoo",
    "tourism=theme_park",
]
# 美食
FOOD_TAGS = [
    "amenity=restaurant",
    "amenity=cafe",
    "amenity=bar",
    "amenity=food_court",
    "amenity=fast_food",
]
CATEGORY_QUERIES = {
    "attraction": (
        'node["tourism"~"attraction|museum|artwork|viewpoint|zoo|theme_park"]({bbox});'
        'way["tourism"~"attraction|museum|artwork|viewpoint|zoo|theme_park"]({bbox});'
    ),
    "food": (
        'node["amenity"~"restaurant|cafe|bar|food_court|fast_food"]({bbox});'
        'way["amenity"~"restaurant|cafe|bar|food_court|fast_food"]({bbox});'
    ),
}


def _cache_path(city: str, category: str, source: str) -> Path:
    """缓存文件路径：按城市+类别+条数上限，source 为 'amap' 或 'overpass'"""
    cache_dir = CACHE_DIR_AMAP if source == "amap" else CACHE_DIR_OVERPASS
    safe = f"{city}_{category}_n{POI_PER_CATEGORY_PER_CITY}".replace(" ", "_")
    return cache_dir / f"{safe}.json"


def _read_cache(city: str, category: str, source: str) -> list[dict] | None:
    """读取缓存，若过期或不存在返回 None"""
    path = _cache_path(city, category, source)
    if not path.exists():
        return None
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        cached_at = data.get("cachedAt", 0)
        ttl = CACHE_TTL.get(category, CACHE_TTL["attraction"])
        if time.time() - cached_at > ttl:
            return None
        return data.get("pois", [])
    except Exception:
        return None


def _write_cache(city: str, category: str, pois: list[dict], source: str) -> None:
    """写入缓存"""
    cache_dir = CACHE_DIR_AMAP if source == "amap" else CACHE_DIR_OVERPASS
    cache_dir.mkdir(parents=True, exist_ok=True)
    path = _cache_path(city, category, source)
    path.write_text(
        json.dumps({"cachedAt": int(time.time()), "pois": pois}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def _serpapi_cache_path(city: str, check_in: str, check_out: str) -> Path:
    safe = f"{city}_{check_in}_{check_out}_n{POI_PER_CATEGORY_PER_CITY}".replace(" ", "_")
    return CACHE_DIR_SERPAPI / f"{safe}.json"


def _read_cache_serpapi(city: str, category: str, check_in: str, check_out: str) -> list[dict] | None:
    path = _serpapi_cache_path(city, check_in, check_out)
    if not path.exists():
        return None
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        cached_at = data.get("cachedAt", 0)
        ttl = CACHE_TTL.get(category, CACHE_TTL["accommodation"])
        if time.time() - cached_at > ttl:
            return None
        return data.get("pois", [])
    except Exception:
        return None


def _write_cache_serpapi(city: str, check_in: str, check_out: str, pois: list[dict]) -> None:
    CACHE_DIR_SERPAPI.mkdir(parents=True, exist_ok=True)
    path = _serpapi_cache_path(city, check_in, check_out)
    path.write_text(
        json.dumps({"cachedAt": int(time.time()), "pois": pois}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def _default_trip_osm() -> TripSearchParams:
    check_in = date.today() + timedelta(days=14)
    check_out = check_in + timedelta(days=3)
    return TripSearchParams(
        check_in=check_in,
        check_out=check_out,
        adults=2,
        children=0,
        children_ages="",
        sort_by=SORT_BY_CHOICES["most_reviewed"],
        sort_key="most_reviewed",
        free_cancellation=True,
        currency="CNY",
    )


def fetch_from_serpapi_hotels(city: str, country: str) -> list[dict]:
    """住宿统一走 SerpApi（与 crawl_hotels 默认入住/离店一致，便于共用缓存键）。"""
    trip = _default_trip_osm()
    ci = trip.check_in.isoformat()
    co = trip.check_out.isoformat()
    cat = "accommodation"
    cached = _read_cache_serpapi(city, cat, ci, co)
    if cached is not None:
        print(f"[{city}] {cat}: 使用 SerpApi 缓存 ({len(cached)} 条)")
        return cached
    rows = serpapi_hotels_for_city(city, country, POI_PER_CATEGORY_PER_CITY, trip)
    if rows:
        _write_cache_serpapi(city, ci, co, rows)
    return rows


def build_overpass_query(bbox: tuple, category: str) -> str:
    south, west, north, east = bbox
    bbox_str = f"{south},{west},{north},{east}"
    query_part = CATEGORY_QUERIES[category].format(bbox=bbox_str)
    return f"""[out:json][timeout:25];
(
  {query_part}
);
out center tags {POI_PER_CATEGORY_PER_CITY};
"""


def get_name(tags: dict) -> str:
    """优先中文名，其次英文名"""
    return (
        tags.get("name:zh")
        or tags.get("name")
        or tags.get("name:en")
        or tags.get("name:ja")
        or tags.get("name:ko")
        or tags.get("name:th")
        or "未命名"
    )


def get_address(tags: dict) -> str:
    parts = [
        tags.get("addr:street"),
        tags.get("addr:housenumber"),
        tags.get("addr:city"),
        tags.get("address"),
    ]
    return " ".join(p for p in parts if p) or ""


def parse_element(el: dict, city: str, country: str, category: str) -> dict | None:
    tags = el.get("tags", {})
    name = get_name(tags)
    if name == "未命名":
        return None

    lat, lng = None, None
    if el.get("type") == "node":
        lat = el.get("lat")
        lng = el.get("lon")
    elif el.get("type") == "way" and "center" in el:
        lat = el["center"].get("lat")
        lng = el["center"].get("lon")

    if lat is None or lng is None:
        return None

    osm_type = el.get("type", "node")
    osm_id = el.get("id")
    osm_ref = f"{osm_type}/{osm_id}" if osm_id else None

    return {
        "id": str(uuid.uuid4()),
        "name": name,
        "nameEn": tags.get("name:en") or tags.get("name") if "name:zh" in tags else None,
        "category": category,
        "city": city,
        "country": country,
        "location": {"lat": lat, "lng": lng},
        "address": get_address(tags),
        "description": None,
        "osmId": osm_ref,
        "osmType": osm_type,
        "dataSource": "osm",
        "lastSyncAt": int(time.time()),
    }


def fetch_from_amap(city: str, category: str, country: str) -> list[dict]:
    """国内城市：高德 API，坐标转换为 WGS-84，统一格式返回。先查缓存，未命中再请求"""
    # 1. 查缓存（按城市+类别）
    cached = _read_cache(city, category, "amap")
    if cached is not None:
        print(f"[{city}] {category}: 使用缓存 ({len(cached)} 条)")
        return cached

    if not AMAP_KEY:
        print(f"[{city}] {category}: 未配置 AMAP_KEY，跳过")
        return []
    typecode = AMAP_CATEGORY_MAP.get(category, "110000")
    all_pois: list[dict] = []
    limit = POI_PER_CATEGORY_PER_CITY
    for page in range(1, 4):  # 每页最多 20 条，凑满 limit 即停
        try:
            resp = requests.get(
                "https://restapi.amap.com/v3/place/text",
                params={
                    "key": AMAP_KEY,
                    "keywords": "",
                    "types": typecode,
                    "city": city,
                    "citylimit": "true",
                    "offset": 20,
                    "page": page,
                },
                headers={"User-Agent": USER_AGENT},
                timeout=30,
            )
            resp.raise_for_status()
            data = resp.json()
            if data.get("status") != "1":
                break
            pois = data.get("pois", [])
            if not pois:
                break
            for p in pois:
                name = p.get("name") or "未命名"
                if name == "未命名":
                    continue
                loc_str = p.get("location", "")
                if not loc_str:
                    continue
                parts = loc_str.split(",")
                if len(parts) != 2:
                    continue
                try:
                    lng_gcj = float(parts[0])
                    lat_gcj = float(parts[1])
                except ValueError:
                    continue
                lng_wgs, lat_wgs = gcj02_to_wgs84(lng_gcj, lat_gcj)
                all_pois.append({
                    "id": str(uuid.uuid4()),
                    "name": name,
                    "nameEn": None,
                    "category": category,
                    "city": city,
                    "country": country,
                    "location": {"lat": lat_wgs, "lng": lng_wgs},
                    "address": p.get("address") or "",
                    "description": None,
                    "osmId": None,
                    "osmType": None,
                    "dataSource": "amap",
                    "lastSyncAt": int(time.time()),
                })
                if len(all_pois) >= limit:
                    break
        except Exception as e:
            print(f"[{city}] {category}: 高德 API 第 {page} 页失败: {e}")
            break
        if len(all_pois) >= limit:
            break
        time.sleep(REQUEST_INTERVAL)
    result = all_pois[:limit]
    if result:
        _write_cache(city, category, result, "amap")
    return result


def fetch_overpass(query: str, url_index: int = 0) -> dict:
    """Overpass API 请求，主节点失败时自动切换备用"""
    url = OVERPASS_URLS[min(url_index, len(OVERPASS_URLS) - 1)]
    resp = requests.post(
        url,
        data={"data": query},
        headers={"User-Agent": USER_AGENT},
        timeout=60,
    )
    resp.raise_for_status()
    return resp.json()


def fetch_from_overpass(city: str, category: str, country: str) -> list[dict]:
    """国外城市：Overpass API。先查缓存，未命中再请求，异常时自动切换备用节点"""
    # 1. 查缓存（按城市+类别）
    cached = _read_cache(city, category, "overpass")
    if cached is not None:
        print(f"[{city}] {category}: 使用缓存 ({len(cached)} 条)")
        return cached

    bbox = CITIES.get(city, {}).get("bbox")
    if not bbox:
        return []

    query = build_overpass_query(bbox, category)
    node_names = ["主", "备用1", "备用2", "亚洲"]

    for url_index in range(len(OVERPASS_URLS)):
        try:
            time.sleep(OVERPASS_INTERVAL)  # ≥2 秒间隔，防止 429
            data = fetch_overpass(query, url_index)
            elements = data.get("elements", [])
            pois: list[dict] = []
            for el in elements:
                if len(pois) >= POI_PER_CATEGORY_PER_CITY:
                    break
                poi = parse_element(el, city, country, category)
                if poi:
                    pois.append(poi)
            # 2. 写入缓存
            _write_cache(city, category, pois, "overpass")
            return pois
        except Exception as e:
            name = node_names[min(url_index, len(node_names) - 1)]
            print(f"[{city}] {category}: {name}节点失败: {e}")
            if url_index >= len(OVERPASS_URLS) - 1:
                return []
            print(f"[{city}] {category}: 尝试下一节点...")
    return []


def get_pois(city: str, category: str, country: str) -> list[dict]:
    """景点/美食：国内高德、国外 Overpass；住宿：仅 SerpApi。"""
    if category == "accommodation":
        return fetch_from_serpapi_hotels(city, country)
    if city in CHINA_CITIES:
        return fetch_from_amap(city, category, country)
    return fetch_from_overpass(city, category, country)


def main():
    parser = argparse.ArgumentParser(description="POI 采集（住宿 SerpApi，默认 2+2 城；--full 全量）")
    parser.add_argument(
        "--full",
        action="store_true",
        help="采集 seed_common.CITIES 中全部城市（默认仅北京/上海/东京/首尔）",
    )
    args = parser.parse_args()

    script_dir = Path(__file__).resolve().parent
    output_dir = script_dir.parent / "assets" / "data"
    output_dir.mkdir(parents=True, exist_ok=True)
    output_path = output_dir / "pois_osm.json"

    if args.full:
        city_items = list(CITIES.items())
    else:
        city_items = [(k, CITIES[k]) for k in POI_DEFAULT_CITY_KEYS if k in CITIES]

    all_pois: list[dict] = []
    seen = set()  # (name, city, category) 去重

    for city, meta in city_items:
        country = meta["country"]
        city_counts = {"attraction": 0, "food": 0, "accommodation": 0}

        for category in ["attraction", "food", "accommodation"]:
            pois = get_pois(city, category, country)
            count = 0
            for poi in pois:
                key = (poi["name"], city, category)
                if key in seen:
                    continue
                seen.add(key)
                all_pois.append(poi)
                count += 1
            city_counts[category] = count
            print(f"[{city}] {category}: 采集 {count} 条")

        total = sum(city_counts.values())
        print(f"[{city}] 小计: {total} 条 (景点{city_counts['attraction']} 美食{city_counts['food']} 住宿{city_counts['accommodation']})")

    output_path.write_text(json.dumps(all_pois, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n完成: 共采集 {len(all_pois)} 条 POI，已保存至 {output_path}")


if __name__ == "__main__":
    main()
