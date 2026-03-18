import { POI } from '../../types/DataContract';
import { MockData } from './MockData';
import { simulateDelay, MOCK_DELAYS, UX_MOCK } from './MockConfig';

export class MockPOIService {
  async getCityPOIs(city: string, category?: 'attraction' | 'food' | 'accommodation'): Promise<POI[]> {
    if (UX_MOCK) await simulateDelay(MOCK_DELAYS.poiSearch);
    return MockData.getPOIs(city, category);
  }

  async searchPOIs(keyword: string): Promise<POI[]> {
    if (UX_MOCK) await simulateDelay(MOCK_DELAYS.poiSearch);
    return MockData.searchPOIs(keyword);
  }

  async getPOIDetail(poiId: string): Promise<POI> {
    if (UX_MOCK) await simulateDelay(MOCK_DELAYS.poiSearch);
    const poi = MockData.getPOIById(poiId);
    if (!poi) throw new Error(`POI with id ${poiId} not found`);
    return poi;
  }
}
