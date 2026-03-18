export interface InspirationImport {
  id: string;
  userId: string;
  sourceUrl: string;
  platform: 'xiaohongshu' | 'instagram' | 'weibo' | 'manual';
  status: 'pending' | 'parsing' | 'success' | 'failed';
  parsedAt?: number;
  errorMessage?: string;
  poiIds: string[];
  rawContent?: string;
  createdAt: number;
}
