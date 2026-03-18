import { database } from './index';
import POIModel from './POIModel';
import { POI } from '../types/DataContract';

export class POIDAO {
  static async getAllPOIs(): Promise<POIModel[]> {
    return await database.get<POIModel>('pois').query().fetch();
  }

  static async getPOIById(id: string): Promise<POIModel | null> {
    try {
      return await database.get<POIModel>('pois').find(id);
    } catch {
      return null;
    }
  }

  static async createPOI(poiData: Omit<POI, 'id' | 'createdAt' | 'updatedAt'>): Promise<POIModel> {
    return await database.write(async () => {
      return await database.get<POIModel>('pois').create((poi) => {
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

    return await database.write(async () => {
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

    await database.write(async () => {
      await poi.markAsDeleted(); // WatermelonDB uses soft delete by default
      await poi.destroyPermanently(); // If you want to delete it from disk
    });
  }
}
