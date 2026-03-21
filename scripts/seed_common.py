# -*- coding: utf-8 -*-
"""Task 04a/04c 共用：路径、城市列表、节流常量。"""
from __future__ import annotations

import time
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SCRIPT_DIR.parent
DATA_DIR = PROJECT_ROOT / "assets" / "data"

# 国内城（高德 / SerpApi gl&hl 等）
CHINA_CITIES = ["北京", "上海", "广州", "深圳", "成都"]

# 城市边界框 (south, west, north, east)，国外 Overpass bbox；酒店脚本 locationBias 等
CITIES: dict[str, dict] = {
    "北京": {"bbox": (39.44, 115.42, 41.06, 117.51), "country": "中国"},
    "上海": {"bbox": (30.89, 121.19, 31.45, 121.97), "country": "中国"},
    "广州": {"bbox": (22.26, 112.94, 23.56, 114.06), "country": "中国"},
    "深圳": {"bbox": (22.45, 113.75, 22.86, 114.62), "country": "中国"},
    "成都": {"bbox": (30.39, 103.78, 30.92, 104.57), "country": "中国"},
    "东京": {"bbox": (35.54, 139.58, 35.80, 139.93), "country": "日本"},
    "首尔": {"bbox": (37.41, 126.77, 37.70, 127.18), "country": "韩国"},
    "曼谷": {"bbox": (13.50, 100.35, 13.94, 100.91), "country": "泰国"},
    "洛杉矶": {"bbox": (33.70, -118.67, 34.34, -118.16), "country": "美国"},
    "纽约": {"bbox": (40.48, -74.26, 40.92, -73.70), "country": "美国"},
    "巴黎": {"bbox": (48.82, 2.22, 48.90, 2.47), "country": "法国"},
}

# 用于 Booking.com 搜索的英文名（仅作搜索关键词）
CITY_BOOKING_QUERY_EN = {
    "北京": "Beijing",
    "上海": "Shanghai",
    "广州": "Guangzhou",
    "深圳": "Shenzhen",
    "成都": "Chengdu",
    "东京": "Tokyo",
    "首尔": "Seoul",
    "曼谷": "Bangkok",
    "洛杉矶": "Los Angeles",
    "纽约": "New York",
    "巴黎": "Paris",
}

USER_AGENT = "JTraveller-SeedScript/1.0 (offline data build; +https://github.com/j-traveller)"

REQUEST_SLEEP = 1.6

# 每城每类 POI 条数上限：景点 / 美食 / 住宿（04a 采集、04c 酒店、crawl_hotels、build_seed 默认对齐）
POI_PER_CATEGORY_PER_CITY = 5


def throttle() -> None:
    time.sleep(REQUEST_SLEEP)


# 默认采数：国内 2 + 国外 2（省 SerpApi / Overpass 调用）；全量加 --full
POI_DEFAULT_CITY_KEYS = ["北京", "上海", "东京", "首尔"]
HOTEL_DEFAULT_CITY_KEYS = ["北京", "上海", "东京", "首尔"]

# build_seed_db：默认仅打包下列国内城的景点/美食；全量加 --all-cn-cities
SEED_CITIES_CN = ["北京", "上海"]
SEED_CITIES_CN_FULL = ["北京", "上海", "广州", "深圳", "成都"]

# crawl_hotels --full 时追加的国外城（须在 CITIES 内）
FOREIGN_HOTEL_CITIES_FULL = ["东京", "首尔", "曼谷"]
FOREIGN_HOTEL_CITIES = FOREIGN_HOTEL_CITIES_FULL
