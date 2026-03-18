import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import schema from './schema';
import POIModel from './POIModel';

const adapter = new SQLiteAdapter({
  schema,
  // (Optional) Database file name
  dbName: 'jtraveller',
  // (Optional) JS-based migration logic
  // migrations,
  // (Optional) Synchronous mode (faster, but may block UI)
  jsi: false,
  onSetUpError: (error) => {
    console.error('Database failed to load', error);
  },
});

export const database = new Database({
  adapter,
  modelClasses: [POIModel],
});
