import { Model } from '@nozbe/watermelondb';
import { field, text, readonly, date, json } from '@nozbe/watermelondb/decorators';
import { POIImage, OpenPeriod } from '../types/DataContract';

export default class POIModel extends Model {
  static table = 'pois';

  @text('name') name!: string;
  @text('city') city!: string;
  @text('category') category!: string;
  @field('lat') lat!: number;
  @field('lng') lng!: number;
  @field('rating') rating?: number;
  @field('avg_price') avgPrice?: number;
  @field('visit_duration') visitDuration?: number;
  @text('description') description?: string;
  @json('images_json', (raw) => raw as POIImage[]) images!: POIImage[];
  @json('opening_hours_json', (raw) => raw as OpenPeriod[]) openingHours?: OpenPeriod[];
  @text('data_source') dataSource!: string;
  @text('osm_id') osmId?: string;
  @readonly @date('created_at') createdAt!: number;
  @readonly @date('updated_at') updatedAt!: number;
}
