export type TripStatus = 'draft' | 'confirmed' | 'active' | 'completed' | 'archived';
export type ItemType = 'visit' | 'meal' | 'transport' | 'accommodation' | 'luggage_storage';
export type TransportMode = 'walk' | 'bus' | 'subway' | 'taxi' | 'flight' | 'train';

export interface GenerationParams {
  mustGoPoiIds: string[];
  candidatePoiIds: string[];
  totalDays: number;
  budget: number;
  travelStyle: string;
  startCity: string;
}

export interface ItineraryItem {
  id: string;
  dailyPlanId: string;
  poiId?: string;
  sequence: number;
  startTime: string; // "09:00"
  endTime: string; // "11:00"
  type: ItemType;
  transportMode?: TransportMode;
  transportDurationMinutes?: number;
  transportDistanceKm?: number;
  estimatedCost?: number;
  notes?: string;
  isCompleted: boolean;
  completedAt?: number;
}

export interface DailyPlan {
  id: string;
  tripId: string;
  day: number;
  date: string;
  city: string;
  items: ItineraryItem[];
  totalEstimatedCost: number;
  totalDurationMinutes: number;
}

export interface Trip {
  id: string;
  userId: string;
  title: string;
  coverImage?: string;
  cities: string[];
  startDate: string; // ISO 日期 "2026-04-01"
  endDate: string;
  totalBudget: number;
  currency: string;
  status: TripStatus;
  travelStyle: string;
  generationParams?: GenerationParams;
  generatedAt?: number;
  lastEditedAt: number;
  sharedAt?: number;
  shareToken?: string;
  clonedFrom?: string;
  version: number;
}
