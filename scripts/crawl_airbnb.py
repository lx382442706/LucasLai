#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
[已暂停] Task 04c 原 Airbnb 采集脚本 — 当前产品策略不再集成 Airbnb 住宿数据。

请勿在 build_seed_db 中引用本脚本输出；保留文件仅供历史参考或日后重新启用。

原说明：pyairbnb + OSM guest_house 兜底 → airbnb_crawled.json
"""
from __future__ import annotations

import argparse
import json
import sys
import time
import uuid
from datetime import date, timedelta
from pathlib import Path

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fetch_osm_pois import fetch_overpass, parse_element  # noqa: E402
from seed_common import CITIES, DATA_DIR, PROJECT_ROOT, REQUEST_SLEEP, SEED_CITIES_CN  # noqa: E402


def bbox_to_airbnb_box(city: str) -> tuple[float, float, float, float]:
    """south, west, north, east -> sw_lat, sw_long, ne_lat, ne_long"""
    bbox = CITIES[city]["bbox"]
    s, w, n, e = bbox
    return s, w, n, e


def try_pyairbnb_city(city: str, country: str, limit: int) -> list[dict]:
    try:
        import pyairbnb  # type: ignore
    except ImportError:
        print("未安装 pyairbnb，跳过 Airbnb API（pip install pyairbnb）")
        return []

    sw_lat, sw_long, ne_lat, ne_long = bbox_to_airbnb_box(city)
    check_in = (date.today() + timedelta(days=45)).isoformat()
    check_out = (date.today() + timedelta(days=48)).isoformat()

    try:
        time.sleep(REQUEST_SLEEP)
        raw = pyairbnb.search_all(
            check_in=check_in,
            check_out=check_out,
            ne_lat=ne_lat,
            ne_long=ne_long,
            sw_lat=sw_lat,
            sw_long=sw_long,
            zoom_value=12,
            price_min=0,
            price_max=0,
            place_type="",
            amenities=[],
            free_cancellation=False,
            currency="CNY",
            language="zh",
            proxy_url="",
        )
    except Exception as e:
        print(f"[{city}] pyairbnb.search_all 失败: {e}")
        return []

    if not isinstance(raw, list):
        raw = raw if raw is None else [raw]

    out: list[dict] = []
    for item in raw:
        if len(out) >= limit:
            break
        if not isinstance(item, dict):
            continue
        title = (
            item.get("title")
            or item.get("name")
            or item.get("listing_title")
            or item.get("room_name")
        )
        if not title:
            continue
        lat = item.get("lat") or item.get("latitude")
        lng = item.get("lng") or item.get("longitude")
        if lat is None or lng is None:
            coords = item.get("coordinates") or item.get("location") or {}
            if isinstance(coords, dict):
                lat = lat or coords.get("lat") or coords.get("latitude")
                lng = lng or coords.get("lng") or coords.get("longitude")
        if lat is None or lng is None:
            sw_lat, sw_long, ne_lat, ne_long = bbox_to_airbnb_box(city)
            lat = (float(sw_lat) + float(ne_lat)) / 2
            lng = (float(sw_long) + float(ne_long)) / 2
        price = item.get("price") or item.get("price_string") or item.get("discountedPrice")
        thumb = None
        for k in ("thumbnail_url", "thumb_url", "picture_url", "image_url"):
            if item.get(k):
                thumb = item[k]
                break
        imgs = item.get("images") or item.get("photos") or []
        if not thumb and isinstance(imgs, list) and imgs:
            im0 = imgs[0]
            if isinstance(im0, dict):
                thumb = im0.get("url") or im0.get("picture")
            elif isinstance(im0, str):
                thumb = im0

        out.append(
            {
                "id": str(uuid.uuid4()),
                "name": str(title).strip(),
                "nameEn": None,
                "category": "accommodation",
                "city": city,
                "country": country,
                "location": {"lat": float(lat), "lng": float(lng)},
                "address": str(item.get("address") or item.get("location_name") or ""),
                "description": f"民宿 / 短租（Airbnb 搜索）参考价: {price}" if price else "民宿 / 短租（Airbnb 搜索）",
                "stars": None,
                "priceHint": str(price) if price else None,
                "thumbnailUrl": thumb,
                "osmId": None,
                "osmType": None,
                "dataSource": "airbnb",
                "lastSyncAt": int(time.time()),
            }
        )

    print(f"[{city}] pyairbnb 得到 {len(out)} 条")
    return out


def overpass_guesthouses(city: str, country: str, limit: int) -> list[dict]:
    """OSM tourism=guest_house / chalet 作民宿类兜底。"""
    bbox = CITIES.get(city, {}).get("bbox")
    if not bbox:
        return []
    south, west, north, east = bbox
    bbox_str = f"{south},{west},{north},{east}"
    query = f"""[out:json][timeout:25];
(
  node["tourism"="guest_house"]({bbox_str});
  way["tourism"="guest_house"]({bbox_str});
  node["tourism"="chalet"]({bbox_str});
  way["tourism"="chalet"]({bbox_str});
);
out center tags {limit + 15};
"""
    try:
        time.sleep(2)
        data = fetch_overpass(query, 0)
    except Exception as e:
        print(f"[{city}] Overpass 民宿失败: {e}")
        return []

    rows: list[dict] = []
    for el in data.get("elements") or []:
        if len(rows) >= limit:
            break
        poi = parse_element(el, city, country, "accommodation")
        if not poi:
            continue
        poi["thumbnailUrl"] = None
        poi["stars"] = None
        poi["priceHint"] = None
        poi["dataSource"] = "osm_guesthouse"
        poi["description"] = f"民宿类住宿（OpenStreetMap: {poi.get('name', '')}）"
        rows.append(poi)
    print(f"[{city}] OSM guest_house/chalet 兜底 {len(rows)} 条")
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description="采集民宿类住宿 POI（pyairbnb + OSM 兜底）")
    parser.add_argument("--output", type=Path, default=DATA_DIR / "airbnb_crawled.json")
    parser.add_argument("--per-city", type=int, default=15, help="每城目标条数（默认 15，写入库时再由 build_seed_db 截为 10）")
    parser.add_argument("--min-per-city", type=int, default=10, help="每城最少条数")
    args = parser.parse_args()

    if load_dotenv:
        load_dotenv(PROJECT_ROOT / ".env")
        load_dotenv(Path(__file__).resolve().parent / ".env")

    all_rows: list[dict] = []
    for city in SEED_CITIES_CN:
        meta = CITIES.get(city) or {}
        country = meta.get("country") or "中国"
        air = try_pyairbnb_city(city, country, args.per_city + 5)
        if len(air) < args.min_per_city:
            need = args.min_per_city - len(air)
            air.extend(overpass_guesthouses(city, country, need + 5))
        # 按名称去重
        seen: set[str] = set()
        uniq = []
        for r in air:
            n = (r.get("name") or "").strip()
            if n and n not in seen:
                seen.add(n)
                uniq.append(r)
        all_rows.extend(uniq[: args.per_city])

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(all_rows, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n完成，共 {len(all_rows)} 条，已写入 {args.output}")


if __name__ == "__main__":
    main()
