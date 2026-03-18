import { POI } from '../types/DataContract';

export class RealPOIService {
  async getCityPOIs(city: string, category?: 'attraction' | 'food' | 'accommodation'): Promise<POI[]> {
    // TODO: 实现真实 API 调用 (OSM 或 后端)
    console.log(`[RealPOIService] Fetching POIs for ${city}, category: ${category}`);
    return [];
  }

  async searchPOIs(keyword: string): Promise<POI[]> {
    // TODO: 实现真实 API 调用
    console.log(`[RealPOIService] Searching POIs for keyword: ${keyword}`);
    return [];
  }

  async getPOIDetail(poiId: string): Promise<POI> {
    // TODO: 实现真实 API 调用
    console.log(`[RealPOIService] Fetching POI detail for id: ${poiId}`);
    throw new Error('RealPOIService not implemented');
  }
}
