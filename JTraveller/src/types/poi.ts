export type POICategory = 'attraction' | 'food' | 'accommodation' | 'transport' | 'other';

export interface POIImage {
  url: string;
  source: 'wikimedia' | 'unsplash' | 'user' | 'scraped';
  license?: string;
  attribution?: string;
  width?: number;
  height?: number;
}

export interface OpenPeriod {
  dayOfWeek: number[]; // 0=周日, 1=周一 ...
  open: string; // "09:00"
  close: string; // "18:00"
}

export interface OpeningHours {
  raw?: string;
  periods: OpenPeriod[];
  isAlwaysOpen?: boolean;
  isClosed?: boolean;
}

export type DataSource = 'osm' | 'wikimedia' | 'xhs_spider' | 'manual' | 'booking_spider';

export interface POI {
  id: string;
  name: string;
  nameEn?: string;
  category: POICategory;
  subCategory?: string;
  city: string;
  country: string;
  location: {
    lat: number;
    lng: number;
  };
  address: string;
  description?: string;
  images: POIImage[];
  openingHours: OpeningHours;
  avgDurationMinutes: number;
  avgPrice: number;
  currency: string;
  rating?: number;
  tags: string[];
  osmId?: string;
  osmType?: 'node' | 'way' | 'relation';
  dataSource: DataSource;
  lastSyncAt: number;
}
