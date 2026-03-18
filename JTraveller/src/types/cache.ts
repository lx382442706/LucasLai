export interface ExchangeRate {
  baseCurrency: string;
  rates: Record<string, number>;
  updatedAt: number;
  expiresAt: number;
}

export interface VisaRecord {
  id: string;
  destinationCountry: string;
  passportNationality: string;
  visaType: 'visa_free' | 'visa_on_arrival' | 'e_visa' | 'visa_required';
  maxStayDays?: number;
  notes: string;
  referenceUrl?: string;
  updatedAt: number;
  dataVersion: string;
}

export interface OSMCache {
  queryHash: string;
  result: string;
  createdAt: number;
  expiresAt: number;
}
