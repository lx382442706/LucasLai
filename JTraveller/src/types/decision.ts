import { POICategory } from './poi';

export interface UserPOIDecision {
  userId: string;
  poiId: string;
  action: 'must_go' | 'candidate' | 'excluded';
  decidedAt: number;
  sessionId?: string;
}

export interface FilterSession {
  id: string;
  userId: string;
  selectedCities: string[];
  selectedTags: string[];
  selectedCategories: POICategory[];
  startedAt: number;
  completedAt?: number;
}
