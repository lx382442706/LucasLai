import { z } from 'zod';

/**
 * POI 图片信息
 */
export const POIImageSchema = z.object({
  url: z.string().url(),
  width: z.number().optional(),
  height: z.number().optional(),
  caption: z.string().optional(),
  isPrimary: z.boolean().default(false),
});

export type POIImage = z.infer<typeof POIImageSchema>;

/**
 * 营业时间段
 */
export const OpenPeriodSchema = z.object({
  day: z.number().min(0).max(6), // 0-6 代表周日到周六
  open: z.string().regex(/^([01]\d|2[0-3])[0-5]\d$/), // HHmm 格式
  close: z.string().regex(/^([01]\d|2[0-3])[0-5]\d$/),
});

export type OpenPeriod = z.infer<typeof OpenPeriodSchema>;

/**
 * POI (Point of Interest) 核心模型
 */
export const POISchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  category: z.enum(['attraction', 'food', 'accommodation']),
  lat: z.number(),
  lng: z.number(),
  rating: z.number().optional(),
  avgPrice: z.number().optional(),
  visitDuration: z.number().optional(), // 建议停留时长（分钟）
  description: z.string().optional(),
  images: z.array(POIImageSchema).default([]),
  openingHours: z.array(OpenPeriodSchema).optional(),
  dataSource: z.enum(['osm', 'manual', 'llm', 'mock']),
  osmId: z.string().optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export type POI = z.infer<typeof POISchema>;

/**
 * 用户信息
 */
export const UserSchema = z.object({
  id: z.string(),
  nickname: z.string(),
  avatar: z.string().optional(),
  email: z.string().email().optional(),
  preferences: z.record(z.any()).optional(),
  createdAt: z.number(),
});

export type User = z.infer<typeof UserSchema>;

/**
 * 旅行计划
 */
export const TripSchema = z.object({
  id: z.string(),
  userId: z.string(),
  title: z.string(),
  destination: z.string(),
  startDate: z.number(), // 时间戳
  endDate: z.number(),
  coverImage: z.string().optional(),
  status: z.enum(['planning', 'ongoing', 'completed', 'archived']),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export type Trip = z.infer<typeof TripSchema>;

/**
 * 每日行程
 */
export const DailyPlanSchema = z.object({
  id: z.string(),
  tripId: z.string(),
  dayNumber: z.number(), // 第几天
  date: z.number(),
  note: z.string().optional(),
});

export type DailyPlan = z.infer<typeof DailyPlanSchema>;

/**
 * 行程条目 (POI 或 交通)
 */
export const ItineraryItemSchema = z.object({
  id: z.string(),
  dailyPlanId: z.string(),
  poiId: z.string().optional(),
  type: z.enum(['poi', 'transport', 'rest']),
  startTime: z.number().optional(),
  endTime: z.number().optional(),
  orderIndex: z.number(),
  note: z.string().optional(),
  transportType: z.enum(['walk', 'drive', 'transit', 'bike']).optional(),
});

export type ItineraryItem = z.infer<typeof ItineraryItemSchema>;

/**
 * 灵感导入记录 (如小红书链接)
 */
export const InspirationImportSchema = z.object({
  id: z.string(),
  userId: z.string(),
  sourceUrl: z.string().url(),
  platform: z.enum(['xhs', 'manual']),
  rawContent: z.string().optional(),
  parsedPois: z.array(z.string()).default([]), // 解析出的 POI ID 列表
  status: z.enum(['pending', 'processing', 'completed', 'failed']),
  createdAt: z.number(),
});

export type InspirationImport = z.infer<typeof InspirationImportSchema>;

/**
 * 用户对 POI 的决策 (收藏、排除等)
 */
export const UserPOIDecisionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  poiId: z.string(),
  decision: z.enum(['like', 'dislike', 'visited']),
  updatedAt: z.number(),
});

export type UserPOIDecision = z.infer<typeof UserPOIDecisionSchema>;
