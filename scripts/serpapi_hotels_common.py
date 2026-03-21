# -*- coding: utf-8 -*-
"""Task 04a/04c 共用：SerpApi Google Hotels 拉取与酒店行结构（避免 04a/04c 重复实现）。"""
from __future__ import annotations

import os
import re
import time
import uuid
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any
from urllib.parse import urlencode

import requests

from seed_common import CHINA_CITIES, CITY_BOOKING_QUERY_EN, REQUEST_SLEEP, USER_AGENT

SERPAPI_SEARCH_URL = "https://serpapi.com/search.json"
SORT_BY_CHOICES = {"lowest_price": "3", "highest_rating": "8", "most_reviewed": "13"}


@dataclass
class TripSearchParams:
    check_in: date
    check_out: date
    adults: int
    children: int
    children_ages: str
    sort_by: str
    sort_key: str
    free_cancellation: bool
    currency: str


def _serpapi_key() -> str:
    return (os.environ.get("SERPAPI_API_KEY") or os.environ.get("SERPAPI_KEY") or "").strip()


def _booking_affiliate_params() -> tuple[str | None, str | None]:
    aid = (os.environ.get("BOOKING_AFFILIATE_AID") or os.environ.get("BOOKING_AID") or "").strip() or None
    label = (os.environ.get("BOOKING_AFFILIATE_LABEL") or os.environ.get("BOOKING_LABEL") or "").strip() or None
    return aid, label


def _nights(check_in: date, check_out: date) -> int:
    n = (check_out - check_in).days
    return max(n, 1)


def build_booking_affiliate_search_url(
    destination_ss: str,
    check_in: date | None = None,
    check_out: date | None = None,
    adults: int = 2,
    children: int = 0,
) -> str:
    aid, label = _booking_affiliate_params()
    ci = (check_in or (date.today() + timedelta(days=60))).isoformat()
    co = (check_out or (date.today() + timedelta(days=62))).isoformat()
    params: list[tuple[str, str]] = [
        ("ss", destination_ss),
        ("checkin", ci),
        ("checkout", co),
        ("group_adults", str(max(1, adults))),
        ("no_rooms", "1"),
        ("group_children", str(max(0, children))),
        ("order", "popularity"),
    ]
    if aid:
        params.append(("aid", aid))
    if label:
        params.append(("label", label))
    return "https://www.booking.com/searchresults.zh-cn.html?" + urlencode(params)


def _gl_hl_for_city(city: str, country: str) -> tuple[str, str]:
    if city in CHINA_CITIES or country == "中国":
        return "cn", "zh-cn"
    if country == "日本":
        return "jp", "ja"
    if country == "韩国":
        return "kr", "ko"
    if country == "泰国":
        return "th", "th"
    if country == "美国":
        return "us", "en"
    if country == "法国":
        return "fr", "fr"
    return "us", "en"


def _google_hotels_query(city: str, country: str) -> str:
    en = CITY_BOOKING_QUERY_EN.get(city, city)
    if city in CHINA_CITIES or country == "中国":
        return f"{city} 酒店"
    return f"hotels in {en} {country}"


def _find_booking_link_from_ads(hotel_name: str, ads: list[dict]) -> str | None:
    if not hotel_name or not ads:
        return None
    hn = re.sub(r"\s+", "", hotel_name.lower())
    booking_ads = [a for a in ads if "booking" in (a.get("source") or "").lower()]
    if not booking_ads:
        return None
    for ad in booking_ads:
        an = re.sub(r"\s+", "", (ad.get("name") or "").lower())
        if not an:
            continue
        if hn in an or an in hn or hn[: min(8, len(hn))] in an:
            return ad.get("link")
    return booking_ads[0].get("link")


def _find_booking_in_prices(prices: list[dict]) -> str | None:
    for p in prices or []:
        src = (p.get("source") or "").lower()
        if "booking" in src:
            return p.get("link") or p.get("url")
    return None


def _property_to_hotel(
    prop: dict[str, Any],
    city: str,
    country: str,
    trip: TripSearchParams,
    ads: list[dict],
    nights: int,
) -> dict[str, Any] | None:
    name = (prop.get("name") or "").strip()
    if len(name) < 2:
        return None
    gps = prop.get("gps_coordinates") or {}
    try:
        lat = float(gps["latitude"])
        lng = float(gps["longitude"])
    except (KeyError, TypeError, ValueError):
        return None

    rating = prop.get("overall_rating")
    try:
        rating_f = float(rating) if rating is not None else None
    except (TypeError, ValueError):
        rating_f = None
    reviews = prop.get("reviews")
    try:
        review_count = int(reviews) if reviews is not None else None
    except (TypeError, ValueError):
        review_count = None

    rpn = prop.get("rate_per_night") or {}
    price_night = rpn.get("extracted_lowest")
    if price_night is None:
        tr = prop.get("total_rate") or {}
        total_low = tr.get("extracted_lowest")
        if total_low is not None and nights > 0:
            try:
                price_night = float(total_low) / nights
            except (TypeError, ValueError):
                price_night = None
    try:
        price_night_f = float(price_night) if price_night is not None else None
    except (TypeError, ValueError):
        price_night_f = None

    thumb = None
    imgs = prop.get("images") or []
    if imgs and isinstance(imgs[0], dict):
        thumb = imgs[0].get("thumbnail") or imgs[0].get("original_image")

    desc_parts = []
    if prop.get("description"):
        desc_parts.append(str(prop["description"])[:300])
    if rating_f is not None:
        desc_parts.append(f"评分 {rating_f}")
    if review_count is not None:
        desc_parts.append(f"{review_count} 条评价")
    if price_night_f is not None:
        desc_parts.append(f"约 {trip.currency} {price_night_f:.0f}/晚")

    en_city = CITY_BOOKING_QUERY_EN.get(city, city)
    booking_deep = _find_booking_link_from_ads(name, ads)
    if not booking_deep:
        booking_deep = _find_booking_in_prices(prop.get("prices") or [])
    if not booking_deep and prop.get("link"):
        link = prop["link"]
        if "booking.com" in link.lower():
            booking_deep = link

    affiliate = build_booking_affiliate_search_url(
        f"{name} {city} {en_city}", trip.check_in, trip.check_out, trip.adults, trip.children
    )
    primary_booking = booking_deep or affiliate

    return {
        "id": str(uuid.uuid4()),
        "name": name,
        "nameEn": CITY_BOOKING_QUERY_EN.get(city),
        "category": "accommodation",
        "city": city,
        "country": country,
        "location": {"lat": lat, "lng": lng},
        "address": (prop.get("address") or "").strip(),
        "description": "；".join(desc_parts) if desc_parts else "酒店（SerpApi Google Hotels）",
        "stars": rating_f,
        "rating": rating_f,
        "reviewCount": review_count,
        "pricePerNightAvg": price_night_f,
        "priceCurrency": trip.currency,
        "priceHint": f"{trip.currency} {price_night_f:.0f}/晚" if price_night_f is not None else None,
        "thumbnailUrl": thumb,
        "osmId": None,
        "osmType": None,
        "dataSource": "serpapi_google_hotels",
        "amapPoiId": None,
        "googlePlaceId": prop.get("property_token"),
        "googleMapsUri": None,
        "bookingDeepLink": booking_deep,
        "bookingAffiliateUrl": affiliate,
        "bookingOpenUrl": primary_booking,
        "tripSearchCheckIn": trip.check_in.isoformat(),
        "tripSearchCheckOut": trip.check_out.isoformat(),
        "tripSearchAdults": trip.adults,
        "tripSearchChildren": trip.children,
        "tripSearchSortBy": trip.sort_by,
        "tripSearchSortKey": trip.sort_key,
        "tripSearchFreeCancellation": trip.free_cancellation,
        "lastSyncAt": int(time.time()),
    }


def serpapi_hotels_for_city(city: str, country: str, target: int, trip: TripSearchParams) -> list[dict]:
    api_key = _serpapi_key()
    if not api_key:
        print(f"[{city}] 未配置 SERPAPI_API_KEY，跳过 SerpApi Google Hotels")
        return []

    gl, hl = _gl_hl_for_city(city, country)
    q = _google_hotels_query(city, country)
    nights = _nights(trip.check_in, trip.check_out)
    seen: set[tuple[str, str, str]] = set()
    out: list[dict] = []
    next_token: str | None = None
    pages = 0

    while len(out) < target and pages < 8:
        params: dict[str, Any] = {
            "engine": "google_hotels",
            "q": q,
            "check_in_date": trip.check_in.isoformat(),
            "check_out_date": trip.check_out.isoformat(),
            "adults": trip.adults,
            "currency": trip.currency,
            "hl": hl,
            "gl": gl,
            "sort_by": trip.sort_by,
            "api_key": api_key,
        }
        if trip.children > 0:
            params["children"] = trip.children
            ages = trip.children_ages.strip() or ",".join(["8"] * trip.children)
            params["children_ages"] = ages
        if trip.free_cancellation:
            params["free_cancellation"] = "true"
        if next_token:
            params["next_page_token"] = next_token

        try:
            time.sleep(max(REQUEST_SLEEP, 1.0))
            r = requests.get(SERPAPI_SEARCH_URL, params=params, headers={"User-Agent": USER_AGENT}, timeout=60)
            r.raise_for_status()
            data = r.json()
        except Exception as e:
            print(f"[{city}] SerpApi 请求失败: {e}")
            break

        meta = data.get("search_metadata") or {}
        if meta.get("status") and meta.get("status") != "Success":
            err = data.get("error") or meta.get("status")
            print(f"[{city}] SerpApi 状态异常: {err}")
            break

        ads = list(data.get("ads") or [])
        props = data.get("properties")
        if props is None:
            props = []
        if isinstance(props, dict):
            props = [props]

        for prop in props:
            if len(out) >= target:
                break
            if not isinstance(prop, dict):
                continue
            row = _property_to_hotel(prop, city, country, trip, ads, nights)
            if not row:
                continue
            key = (row["name"].lower(), f"{row['location']['lat']:.4f}", f"{row['location']['lng']:.4f}")
            if key in seen:
                continue
            seen.add(key)
            out.append(row)

        pag = data.get("serpapi_pagination") or {}
        next_token = pag.get("next_page_token")
        if not next_token:
            break
        pages += 1

    print(f"[{city}] SerpApi Google Hotels → {len(out)} 条")
    return out[:target]
