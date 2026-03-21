#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Task 04c：住宿 POI（离线种子）

策略（与 04a 住宿一致）：
1) 仅使用 [SerpApi Google Hotels](https://serpapi.com/google-hotels-api)（与 fetch_osm_pois 住宿同源，信息最全）。
2) 可选 `--allow-fallback`：条数不足时国内高德、国外 Google Places（省 Key 时勿开）。
3) 预订链：Booking 直达或联盟搜索链（环境变量 BOOKING_AFFILIATE_*）。

旅行参数（与将来「本次旅行总体要求」UI 对齐，当前用 CLI 传入）：
- 入住/离店默认：行程首日 / 末日（脚本默认：今天+14 起住 3 晚，可用参数覆盖）
- 成人/儿童数、排序、是否免费取消：CLI + 写入每条 JSON 的 tripSearch* 字段便于 App 同步

环境变量：SERPAPI_API_KEY（或 SERPAPI_KEY）、AMAP_KEY、GOOGLE_PLACES_API_KEY、BOOKING_AFFILIATE_*

默认仅采 国内2+国外2 城；全量：--full。测试：python scripts/crawl_hotels.py --only-city 北京 --per-city 5
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
import uuid
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

import requests

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fetch_osm_pois import gcj02_to_wgs84  # noqa: E402
from seed_common import (  # noqa: E402
    CHINA_CITIES,
    CITIES,
    CITY_BOOKING_QUERY_EN,
    DATA_DIR,
    FOREIGN_HOTEL_CITIES_FULL,
    HOTEL_DEFAULT_CITY_KEYS,
    POI_PER_CATEGORY_PER_CITY,
    PROJECT_ROOT,
    REQUEST_SLEEP,
    SEED_CITIES_CN_FULL,
    USER_AGENT,
)
from serpapi_hotels_common import (  # noqa: E402
    TripSearchParams,
    _booking_affiliate_params,
    _serpapi_key,
    build_booking_affiliate_search_url,
    serpapi_hotels_for_city,
    SORT_BY_CHOICES,
)

GOOGLE_PLACES_SEARCH_URL = "https://places.googleapis.com/v1/places:searchText"


def _google_api_key() -> str:
    return (os.environ.get("GOOGLE_PLACES_API_KEY") or os.environ.get("GOOGLE_API_KEY") or "").strip()


def amap_hotels_for_city(sess: requests.Session, city: str, country: str, target: int, trip: TripSearchParams) -> list[dict]:
    amap_key = os.environ.get("AMAP_KEY", "").strip()
    if not amap_key:
        print(f"[{city}] 未配置 AMAP_KEY，跳过高德")
        return []

    typecode = "100000"
    keywords_list = ["", "五星级", "商务酒店", "快捷酒店", "希尔顿", "万豪", "如家", "全季"]
    seen: set[tuple[str, str]] = set()
    out: list[dict] = []

    for kw in keywords_list:
        if len(out) >= target:
            break
        for page in range(1, 4):
            if len(out) >= target:
                break
            try:
                time.sleep(REQUEST_SLEEP)
                resp = sess.get(
                    "https://restapi.amap.com/v3/place/text",
                    params={
                        "key": amap_key,
                        "keywords": kw,
                        "types": typecode,
                        "city": city,
                        "citylimit": "true",
                        "offset": 20,
                        "page": page,
                    },
                    timeout=30,
                )
                resp.raise_for_status()
                data = resp.json()
                if data.get("status") != "1":
                    break
                pois = data.get("pois") or []
                if not pois:
                    break
                for p in pois:
                    if len(out) >= target:
                        break
                    name = (p.get("name") or "").strip()
                    if not name:
                        continue
                    addr = (p.get("address") or "").strip()
                    key = (name, addr)
                    if key in seen:
                        continue
                    loc_str = p.get("location") or ""
                    parts = loc_str.split(",")
                    if len(parts) != 2:
                        continue
                    try:
                        lng_gcj, lat_gcj = float(parts[0]), float(parts[1])
                    except ValueError:
                        continue
                    lng_wgs, lat_wgs = gcj02_to_wgs84(lng_gcj, lat_gcj)
                    seen.add(key)
                    biz_ext = p.get("biz_ext") or {}
                    cost = biz_ext.get("cost")
                    rating = biz_ext.get("rating")
                    stars = None
                    try:
                        if rating is not None and str(rating).strip() != "":
                            stars = float(rating)
                    except ValueError:
                        stars = None
                    photos = p.get("photos") or []
                    thumb = None
                    if photos and isinstance(photos, list) and photos:
                        ph0 = photos[0]
                        if isinstance(ph0, dict):
                            thumb = ph0.get("url") or ph0.get("title")
                    en_city = CITY_BOOKING_QUERY_EN.get(city, city)
                    aff = build_booking_affiliate_search_url(
                        f"{name} {city} {en_city}", trip.check_in, trip.check_out, trip.adults, trip.children
                    )
                    out.append(
                        {
                            "id": str(uuid.uuid4()),
                            "name": name,
                            "nameEn": None,
                            "category": "accommodation",
                            "city": city,
                            "country": country,
                            "location": {"lat": lat_wgs, "lng": lng_wgs},
                            "address": addr or (p.get("business_area") or ""),
                            "description": "酒店（高德 POI 回退）",
                            "stars": stars,
                            "rating": stars,
                            "reviewCount": None,
                            "pricePerNightAvg": None,
                            "priceCurrency": trip.currency,
                            "priceHint": str(cost) if cost else None,
                            "thumbnailUrl": thumb,
                            "dataSource": "amap_hotel",
                            "amapPoiId": p.get("id"),
                            "bookingDeepLink": None,
                            "bookingAffiliateUrl": aff,
                            "bookingOpenUrl": aff,
                            "tripSearchCheckIn": trip.check_in.isoformat(),
                            "tripSearchCheckOut": trip.check_out.isoformat(),
                            "tripSearchAdults": trip.adults,
                            "tripSearchChildren": trip.children,
                            "tripSearchSortBy": trip.sort_by,
                            "tripSearchSortKey": trip.sort_key,
                            "tripSearchFreeCancellation": trip.free_cancellation,
                            "lastSyncAt": int(time.time()),
                        }
                    )
            except Exception as e:
                print(f"[{city}] 高德 keywords={kw!r} page={page} 失败: {e}")
                break

    return out[:target]


def google_places_hotels_for_city(city: str, country: str, target: int, trip: TripSearchParams) -> list[dict]:
    api_key = _google_api_key()
    if not api_key:
        print(f"[{city}] 未配置 GOOGLE_PLACES_API_KEY，跳过 Google Places 回退")
        return []

    meta = CITIES.get(city) or {}
    bbox = meta.get("bbox")
    en = CITY_BOOKING_QUERY_EN.get(city, city)
    headers = {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": api_key,
        "X-Goog-FieldMask": ",".join(
            [
                "places.id",
                "places.displayName",
                "places.formattedAddress",
                "places.location",
                "places.rating",
                "places.googleMapsUri",
            ]
        ),
    }
    queries = [f"hotel {en}", f"boutique hotel {en} {country}"]
    seen_ids: set[str] = set()
    out: list[dict] = []
    page_token: str | None = None
    q_idx = 0

    while len(out) < target and q_idx < len(queries):
        body: dict[str, Any] = {
            "textQuery": queries[q_idx],
            "languageCode": "zh-CN",
            "pageSize": min(20, target - len(out) + 5),
        }
        if bbox:
            south, west, north, east = bbox
            body["locationBias"] = {
                "rectangle": {
                    "low": {"latitude": south, "longitude": west},
                    "high": {"latitude": north, "longitude": east},
                }
            }
        if page_token:
            body["pageToken"] = page_token
        try:
            time.sleep(REQUEST_SLEEP)
            r = requests.post(GOOGLE_PLACES_SEARCH_URL, headers=headers, json=body, timeout=35)
            if r.status_code != 200:
                break
            data = r.json()
        except Exception:
            break
        places = data.get("places") or []
        page_token = data.get("nextPageToken")
        for place in places:
            if len(out) >= target:
                break
            dn = place.get("displayName") or {}
            name = (dn.get("text") if isinstance(dn, dict) else None) or ""
            name = name.strip()
            if len(name) < 2:
                continue
            loc = place.get("location") or {}
            try:
                lat = float(loc["latitude"])
                lng = float(loc["longitude"])
            except (KeyError, TypeError, ValueError):
                continue
            pid = place.get("id") or f"{name}:{lat:.5f}:{lng:.5f}"
            if pid in seen_ids:
                continue
            seen_ids.add(pid)
            rating = place.get("rating")
            try:
                rf = float(rating) if rating is not None else None
            except (TypeError, ValueError):
                rf = None
            aff = build_booking_affiliate_search_url(
                f"{name} {en} {country}", trip.check_in, trip.check_out, trip.adults, trip.children
            )
            out.append(
                {
                    "id": str(uuid.uuid4()),
                    "name": name,
                    "nameEn": name,
                    "category": "accommodation",
                    "city": city,
                    "country": country,
                    "location": {"lat": lat, "lng": lng},
                    "address": (place.get("formattedAddress") or "").strip(),
                    "description": "酒店（Google Places 回退）",
                    "stars": rf,
                    "rating": rf,
                    "reviewCount": None,
                    "pricePerNightAvg": None,
                    "priceCurrency": trip.currency,
                    "priceHint": None,
                    "thumbnailUrl": None,
                    "dataSource": "google_places_hotel",
                    "googlePlaceId": place.get("id") or pid,
                    "googleMapsUri": place.get("googleMapsUri") or "",
                    "bookingDeepLink": None,
                    "bookingAffiliateUrl": aff,
                    "bookingOpenUrl": aff,
                    "tripSearchCheckIn": trip.check_in.isoformat(),
                    "tripSearchCheckOut": trip.check_out.isoformat(),
                    "tripSearchAdults": trip.adults,
                    "tripSearchChildren": trip.children,
                    "tripSearchSortBy": trip.sort_by,
                    "tripSearchSortKey": trip.sort_key,
                    "tripSearchFreeCancellation": trip.free_cancellation,
                    "lastSyncAt": int(time.time()),
                }
            )
        if len(out) >= target:
            break
        if not page_token:
            q_idx += 1
            page_token = None

    print(f"[{city}] Google Places 回退 → {len(out)} 条")
    return out[:target]


def fetch_hotels_for_city(
    sess: requests.Session,
    city: str,
    country: str,
    per_city: int,
    trip: TripSearchParams,
    allow_fallback: bool = False,
) -> list[dict]:
    rows = serpapi_hotels_for_city(city, country, per_city, trip)
    if not allow_fallback or len(rows) >= per_city:
        return rows[:per_city]
    need = per_city - len(rows)
    if city in CHINA_CITIES:
        extra = amap_hotels_for_city(sess, city, country, need + 5, trip)
    else:
        extra = google_places_hotels_for_city(city, country, need + 5, trip)
    seen = {(r["name"].lower(), r["location"]["lat"], r["location"]["lng"]) for r in rows}
    for e in extra:
        k = (e["name"].lower(), e["location"]["lat"], e["location"]["lng"])
        if k not in seen:
            seen.add(k)
            rows.append(e)
            if len(rows) >= per_city:
                break
    return rows[:per_city]


def _parse_date(s: str) -> date:
    return datetime.strptime(s.strip(), "%Y-%m-%d").date()


def main() -> None:
    default_in = date.today() + timedelta(days=14)
    default_out = default_in + timedelta(days=3)

    parser = argparse.ArgumentParser(description="住宿 POI：默认仅 SerpApi；--allow-fallback 可高德/Google 补足")
    parser.add_argument("--output", type=Path, default=DATA_DIR / "hotels_crawled.json")
    parser.add_argument("--check-in", type=str, default=default_in.isoformat(), help="入住 YYYY-MM-DD（对应行程首日）")
    parser.add_argument("--check-out", type=str, default=default_out.isoformat(), help="离店 YYYY-MM-DD（对应行程末日）")
    parser.add_argument("--adults", type=int, default=2)
    parser.add_argument("--children", type=int, default=0)
    parser.add_argument(
        "--children-ages",
        type=str,
        default="",
        help="儿童年龄逗号分隔，数量须与 --children 一致（默认 8,8,...）",
    )
    parser.add_argument(
        "--sort",
        type=str,
        default="most_reviewed",
        choices=list(SORT_BY_CHOICES.keys()),
        help="对应 SerpApi：most_reviewed=评价最多(13)，另有 lowest_price / highest_rating",
    )
    parser.add_argument("--no-free-cancellation", action="store_true", help="关闭免费取消筛选")
    parser.add_argument("--currency", type=str, default="CNY", help="货币代码，如 CNY USD")
    parser.add_argument(
        "--per-city",
        type=int,
        default=POI_PER_CATEGORY_PER_CITY,
        help=f"每城酒店条数（默认与 seed_common.POI_PER_CATEGORY_PER_CITY 一致，当前 {POI_PER_CATEGORY_PER_CITY}）",
    )
    parser.add_argument("--min-per-city", type=int, default=1)
    parser.add_argument(
        "--full",
        action="store_true",
        help=f"采集全部国内城 + {FOREIGN_HOTEL_CITIES_FULL}（默认仅 HOTEL_DEFAULT_CITY_KEYS 四城）",
    )
    parser.add_argument(
        "--allow-fallback",
        action="store_true",
        help="SerpApi 条数不足时用高德（国内）或 Google Places（国外）补足",
    )
    parser.add_argument(
        "--only-city",
        type=str,
        default="",
        help="仅采集该城（例：北京），用于快速测试",
    )
    args = parser.parse_args()

    if load_dotenv:
        load_dotenv(PROJECT_ROOT / ".env")
        load_dotenv(Path(__file__).resolve().parent / ".env")

    trip = TripSearchParams(
        check_in=_parse_date(args.check_in),
        check_out=_parse_date(args.check_out),
        adults=max(1, args.adults),
        children=max(0, args.children),
        children_ages=(args.children_ages or "").strip(),
        sort_by=SORT_BY_CHOICES[args.sort],
        sort_key=args.sort,
        free_cancellation=not args.no_free_cancellation,
        currency=args.currency.strip().upper() or "CNY",
    )

    if args.only_city.strip():
        cities = [args.only_city.strip()]
        for c in cities:
            if c not in CITIES:
                print(f"错误: 未知城市「{c}」，请使用 seed_common.CITIES 中的名称")
                sys.exit(1)
    elif args.full:
        cities = [c for c in SEED_CITIES_CN_FULL if c in CITIES] + [
            c for c in FOREIGN_HOTEL_CITIES_FULL if c in CITIES
        ]
    else:
        cities = [c for c in HOTEL_DEFAULT_CITY_KEYS if c in CITIES]

    if not _serpapi_key():
        print("警告: 未配置 SERPAPI_API_KEY；默认仅 SerpApi，结果可能为空（可加 --allow-fallback）。")
    if not _booking_affiliate_params()[0]:
        print("提示: 未配置 BOOKING_AFFILIATE_AID，Booking 搜索链无联盟 aid。")

    sess = requests.Session()
    sess.headers.update({"User-Agent": USER_AGENT})

    all_hotels: list[dict] = []
    for city in cities:
        meta = CITIES.get(city) or {}
        country = meta.get("country") or ""
        rows = fetch_hotels_for_city(
            sess, city, country, args.per_city, trip, allow_fallback=args.allow_fallback
        )
        if len(rows) < args.min_per_city:
            print(f"[{city}] 警告: 仅 {len(rows)} 条，低于 --min-per-city={args.min_per_city}")
        all_hotels.extend(rows)

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(all_hotels, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n共 {len(all_hotels)} 条 → {args.output}")


if __name__ == "__main__":
    main()
