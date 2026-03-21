#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Task 04c：合并 04a/04b/04c 产物，生成 SQLite 种子库 assets/data/seed_pois.db

输入（默认路径）：
- assets/data/pois_with_descriptions.json   （Task 04a+04b）
- assets/data/poi_images.json                 （Task 04b，按 poiId 关联）
- assets/data/hotels_crawled.json             （crawl_hotels.py；每城条数默认与 POI_PER_CATEGORY_PER_CITY 一致）
住宿行额外字段：`booking_open_url`（小卡片点击打开）、`booking_deep_link`（SerpApi 直达链）、`booking_affiliate_url`（联盟搜索链）、`review_count`、`trip_search_json`（入住/离店/人数/排序等与 UI 对齐）。

Airbnb 住宿数据已暂停集成，不再读取 airbnb_crawled.json。

说明：当前 RN 工程使用 Watermelon 自建库文件名 jtraveller；本文件为独立 SQLite，
便于校验与后续「从 assets 预置导入」对接。时间戳使用毫秒，与 Mock 中 Date.now() 一致。
"""
from __future__ import annotations

import argparse
import json
import sqlite3
import time
from collections import defaultdict
from pathlib import Path
from typing import Any, Optional

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

from seed_common import (  # noqa: E402
    DATA_DIR,
    POI_PER_CATEGORY_PER_CITY,
    PROJECT_ROOT,
    SEED_CITIES_CN,
    SEED_CITIES_CN_FULL,
)

DDL_POIS = """
CREATE TABLE IF NOT EXISTS pois (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  category TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  rating REAL,
  avg_price REAL,
  visit_duration REAL,
  description TEXT,
  images_json TEXT NOT NULL,
  opening_hours_json TEXT,
  data_source TEXT NOT NULL,
  osm_id TEXT,
  booking_affiliate_url TEXT,
  booking_deep_link TEXT,
  booking_open_url TEXT,
  review_count INTEGER,
  trip_search_json TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS pois_city_idx ON pois (city);
CREATE INDEX IF NOT EXISTS pois_category_idx ON pois (category);
CREATE INDEX IF NOT EXISTS pois_osm_id_idx ON pois (osm_id);
"""


def load_json(path: Path) -> list | dict | None:
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def images_from_map(images_map: dict[str, list], poi_id: str) -> list[dict]:
    entry = images_map.get(poi_id)
    if not entry:
        return []
    return list(entry)


def images_from_thumbnail(p: dict) -> list[dict]:
    u = p.get("thumbnailUrl")
    if not u:
        return []
    src = p.get("dataSource") or "crawl"
    return [{"url": u, "source": src, "license": "unknown", "attribution": src}]


def row_from_poi_json(
    p: dict[str, Any],
    images: list[dict],
    now_ms: int,
) -> Optional[tuple[Any, ...]]:
    loc = p.get("location") or {}
    lat = loc.get("lat")
    lng = loc.get("lng")
    if lat is None or lng is None:
        return None
    desc = p.get("description")
    if desc is None:
        desc = ""
    osm = p.get("osmId") or p.get("osm_id")
    ds = p.get("dataSource") or p.get("data_source") or "unknown"
    avg = p.get("pricePerNightAvg")
    if avg is not None:
        try:
            avg = float(avg)
        except (TypeError, ValueError):
            avg = None
    if avg is None:
        ph = p.get("priceHint")
        if ph:
            digits = "".join(c for c in str(ph) if c.isdigit())
            if digits:
                try:
                    avg = float(int(digits[:6]))
                except ValueError:
                    avg = None
    rating_val = p.get("stars") if p.get("stars") is not None else p.get("rating")
    if rating_val is not None:
        try:
            rating_val = float(rating_val)
        except (TypeError, ValueError):
            rating_val = None
    def _strip_url(v: Any) -> str | None:
        if v is None:
            return None
        s = str(v).strip()
        return s or None

    book_aff = _strip_url(p.get("bookingAffiliateUrl") or p.get("booking_affiliate_url"))
    book_deep = _strip_url(p.get("bookingDeepLink") or p.get("booking_deep_link"))
    book_open = _strip_url(p.get("bookingOpenUrl") or p.get("booking_open_url"))
    if not book_open:
        book_open = book_deep or book_aff

    rc = p.get("reviewCount")
    if rc is not None:
        try:
            rc = int(rc)
        except (TypeError, ValueError):
            rc = None

    trip_keys = (
        "tripSearchCheckIn",
        "tripSearchCheckOut",
        "tripSearchAdults",
        "tripSearchChildren",
        "tripSearchSortBy",
        "tripSearchSortKey",
        "tripSearchFreeCancellation",
        "priceCurrency",
    )
    trip_obj = {k: p[k] for k in trip_keys if k in p and p[k] is not None}
    trip_json = json.dumps(trip_obj, ensure_ascii=False) if trip_obj else None

    return (
        p.get("id"),
        p.get("name") or "",
        p.get("city") or "",
        p.get("category") or "other",
        float(lat),
        float(lng),
        float(rating_val) if rating_val is not None else None,
        avg,
        None,
        str(desc),
        json.dumps(images, ensure_ascii=False),
        None,
        str(ds),
        str(osm) if osm else None,
        book_aff,
        book_deep,
        book_open,
        rc,
        trip_json,
        now_ms,
        now_ms,
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="构建 seed_pois.db")
    parser.add_argument("--pois", type=Path, default=DATA_DIR / "pois_with_descriptions.json")
    parser.add_argument("--images", type=Path, default=DATA_DIR / "poi_images.json")
    parser.add_argument("--hotels", type=Path, default=DATA_DIR / "hotels_crawled.json")
    parser.add_argument("--output", type=Path, default=DATA_DIR / "seed_pois.db")
    parser.add_argument(
        "--hotels-per-city",
        type=int,
        default=POI_PER_CATEGORY_PER_CITY,
        help=f"每城写入酒店条数（默认 {POI_PER_CATEGORY_PER_CITY}，与 POI 三类别对齐）",
    )
    parser.add_argument(
        "--max-attraction-per-city",
        type=int,
        default=POI_PER_CATEGORY_PER_CITY,
        help=f"每城景点上限（默认 {POI_PER_CATEGORY_PER_CITY}；0 表示不限制）",
    )
    parser.add_argument(
        "--max-food-per-city",
        type=int,
        default=POI_PER_CATEGORY_PER_CITY,
        help=f"每城美食上限（默认 {POI_PER_CATEGORY_PER_CITY}；0 表示不限制）",
    )
    parser.add_argument(
        "--all-cn-cities",
        action="store_true",
        help="景点/美食包含全部 5 个国内城（默认仅 SEED_CITIES_CN 测试城）",
    )
    args = parser.parse_args()

    if load_dotenv:
        load_dotenv(PROJECT_ROOT / ".env")

    now_ms = int(time.time() * 1000)

    raw_pois = load_json(args.pois)
    if not isinstance(raw_pois, list):
        print(f"错误: 未找到或无法解析 {args.pois}")
        return

    img_raw = load_json(args.images)
    images_by_id: dict[str, list] = {}
    if isinstance(img_raw, list):
        for block in img_raw:
            if not isinstance(block, dict):
                continue
            pid = block.get("poiId")
            if pid:
                images_by_id[str(pid)] = block.get("images") or []

    hotels_raw = load_json(args.hotels) or []
    if not isinstance(hotels_raw, list):
        hotels_raw = []
    hotels_by_city: defaultdict[str, list] = defaultdict(list)
    for h in hotels_raw:
        c = h.get("city")
        if isinstance(c, str) and c.strip():
            hotels_by_city[c.strip()].append(h)

    cities_cn = SEED_CITIES_CN_FULL if args.all_cn_cities else SEED_CITIES_CN

    rows: list[tuple] = []

    for city in cities_cn:
        attractions = [
            p
            for p in raw_pois
            if p.get("city") == city and p.get("category") == "attraction"
        ]
        foods = [p for p in raw_pois if p.get("city") == city and p.get("category") == "food"]
        if args.max_attraction_per_city > 0:
            attractions = attractions[: args.max_attraction_per_city]
        if args.max_food_per_city > 0:
            foods = foods[: args.max_food_per_city]

        for p in attractions + foods:
            pid = p.get("id")
            imgs = images_from_map(images_by_id, str(pid)) if pid else []
            r = row_from_poi_json(p, imgs, now_ms)
            if r and r[0]:
                rows.append(r)

        for h in hotels_by_city.get(city, [])[: args.hotels_per_city]:
            imgs = images_from_thumbnail(h)
            r = row_from_poi_json(h, imgs, now_ms)
            if r and r[0]:
                rows.append(r)

    for city in sorted(hotels_by_city.keys()):
        if city in cities_cn:
            continue
        for h in hotels_by_city[city][: args.hotels_per_city]:
            imgs = images_from_thumbnail(h)
            r = row_from_poi_json(h, imgs, now_ms)
            if r and r[0]:
                rows.append(r)

    args.output.parent.mkdir(parents=True, exist_ok=True)
    if args.output.exists():
        args.output.unlink()

    conn = sqlite3.connect(str(args.output))
    try:
        conn.executescript(DDL_POIS)
        conn.executemany(
            """INSERT INTO pois (
            id, name, city, category, lat, lng, rating, avg_price, visit_duration,
            description, images_json, opening_hours_json, data_source, osm_id,
            booking_affiliate_url, booking_deep_link, booking_open_url, review_count,
            trip_search_json, created_at, updated_at
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            rows,
        )
        conn.commit()
    finally:
        conn.close()

    size_mb = args.output.stat().st_size / (1024 * 1024)
    print(f"完成: {args.output}  {len(rows)} 行  约 {size_mb:.2f} MB")
    if size_mb < 5.0:
        print(
            "提示: 文件小于 5MB 时，Development-Plan 验收区间 5–30MB 可能不满足。\n"
            "      可减小 --max-* 限制（当前默认不限制景点/美食），或扩充 pois_with_descriptions / 图片 JSON。"
        )

    # 按城市统计
    conn = sqlite3.connect(str(args.output))
    try:
        cur = conn.execute(
            "SELECT city, category, COUNT(*) FROM pois GROUP BY city, category ORDER BY city, category"
        )
        print("统计 (city, category, count):")
        for line in cur.fetchall():
            print(f"  {line}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
