import { database, isWatermelonDatabaseEnabled } from './index';
import POIModel from './POIModel';
import { POI } from '../types/DataContract';

function requireDatabase() {
  if (!database) {
    throw new Error(
      'WatermelonDB 未启用：请使用包含原生模块的开发构建（expo run:android），勿在 Expo Go 中依赖本地 POI 库。',
    );
  }
  return database;
}

export class POIDAO {
  static async getAllPOIs(): Promise<POIModel[]> {
    if (!isWatermelonDatabaseEnabled) return [];
    return await requireDatabase().get<POIModel>('pois').query().fetch();
  }

  static async getPOIById(id: string): Promise<POIModel | null> {
    if (!isWatermelonDatabaseEnabled) return null;
    try {
      return await requireDatabase().get<POIModel>('pois').find(id);
    } catch {
      return null;
    }
  }

  static async createPOI(poiData: Omit<POI, 'id' | 'createdAt' | 'updatedAt'>): Promise<POIModel> {
    const db = requireDatabase();
    return await db.write(async () => {
      return await db.get<POIModel>('pois').create((poi) => {
        poi.name = poiData.name;
        poi.city = poiData.city;
        poi.category = poiData.category;
        poi.lat = poiData.lat;
        poi.lng = poiData.lng;
        poi.rating = poiData.rating;
        poi.avgPrice = poiData.avgPrice;
        poi.visitDuration = poiData.visitDuration;
        poi.description = poiData.description;
        poi.images = poiData.images;
        poi.openingHours = poiData.openingHours;
        poi.dataSource = poiData.dataSource;
        poi.osmId = poiData.osmId;
      });
    });
  }

  static async updatePOI(id: string, updateData: Partial<POI>): Promise<POIModel> {
    const poi = await this.getPOIById(id);
    if (!poi) throw new Error(`POI with id ${id} not found`);

    const db = requireDatabase();
    return await db.write(async () => {
      return await poi.update((p) => {
        if (updateData.name !== undefined) p.name = updateData.name;
        if (updateData.city !== undefined) p.city = updateData.city;
        if (updateData.category !== undefined) p.category = updateData.category;
        if (updateData.lat !== undefined) p.lat = updateData.lat;
        if (updateData.lng !== undefined) p.lng = updateData.lng;
        if (updateData.rating !== undefined) p.rating = updateData.rating;
        if (updateData.avgPrice !== undefined) p.avgPrice = updateData.avgPrice;
        if (updateData.visitDuration !== undefined) p.visitDuration = updateData.visitDuration;
        if (updateData.description !== undefined) p.description = updateData.description;
        if (updateData.images !== undefined) p.images = updateData.images;
        if (updateData.openingHours !== undefined) p.openingHours = updateData.openingHours;
        if (updateData.dataSource !== undefined) p.dataSource = updateData.dataSource;
        if (updateData.osmId !== undefined) p.osmId = updateData.osmId;
      });
    });
  }

  static async deletePOI(id: string): Promise<void> {
    const poi = await this.getPOIById(id);
    if (!poi) return;

    const db = requireDatabase();
    await db.write(async () => {
      await poi.markAsDeleted(); // WatermelonDB uses soft delete by default
      await poi.destroyPermanently(); // If you want to delete it from disk
    });
  }
}
