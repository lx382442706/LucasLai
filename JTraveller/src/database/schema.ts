import { appSchema, tableSchema } from '@nozbe/watermelondb';

export default appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'users',
      columns: [
        { name: 'nickname', type: 'string' },
        { name: 'avatar', type: 'string', isOptional: true },
        { name: 'email', type: 'string', isOptional: true },
        { name: 'preferences', type: 'string', isOptional: true }, // JSON 字符串
        { name: 'created_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'pois',
      columns: [
        { name: 'name', type: 'string' },
        { name: 'city', type: 'string', isIndexed: true },
        { name: 'category', type: 'string', isIndexed: true },
        { name: 'lat', type: 'number' },
        { name: 'lng', type: 'number' },
        { name: 'rating', type: 'number', isOptional: true },
        { name: 'avg_price', type: 'number', isOptional: true },
        { name: 'visit_duration', type: 'number', isOptional: true },
        { name: 'description', type: 'string', isOptional: true },
        { name: 'images_json', type: 'string' }, // JSON 字符串存储 POIImage[]
        { name: 'opening_hours_json', type: 'string', isOptional: true }, // JSON 字符串存储 OpenPeriod[]
        { name: 'data_source', type: 'string' },
        { name: 'osm_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'trips',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'title', type: 'string' },
        { name: 'destination', type: 'string' },
        { name: 'start_date', type: 'number' },
        { name: 'end_date', type: 'number' },
        { name: 'cover_image', type: 'string', isOptional: true },
        { name: 'status', type: 'string', isIndexed: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'daily_plans',
      columns: [
        { name: 'trip_id', type: 'string', isIndexed: true },
        { name: 'day_number', type: 'number' },
        { name: 'date', type: 'number' },
        { name: 'note', type: 'string', isOptional: true },
      ],
    }),
    tableSchema({
      name: 'itinerary_items',
      columns: [
        { name: 'daily_plan_id', type: 'string', isIndexed: true },
        { name: 'poi_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'type', type: 'string' },
        { name: 'start_time', type: 'number', isOptional: true },
        { name: 'end_time', type: 'number', isOptional: true },
        { name: 'order_index', type: 'number' },
        { name: 'note', type: 'string', isOptional: true },
        { name: 'transport_type', type: 'string', isOptional: true },
      ],
    }),
    tableSchema({
      name: 'inspiration_imports',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'source_url', type: 'string' },
        { name: 'platform', type: 'string' },
        { name: 'raw_content', type: 'string', isOptional: true },
        { name: 'parsed_pois_json', type: 'string' }, // JSON 字符串
        { name: 'status', type: 'string', isIndexed: true },
        { name: 'created_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'user_poi_decisions',
      columns: [
        { name: 'user_id', type: 'string', isIndexed: true },
        { name: 'poi_id', type: 'string', isIndexed: true },
        { name: 'decision', type: 'string' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
  ],
});
