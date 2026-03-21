import type { Database } from '@nozbe/watermelondb';
import { NativeModules, Platform } from 'react-native';
import schema from './schema';
import POIModel from './POIModel';

/**
 * WatermelonDB 需要原生模块。仅含 JSI Package 时 WMDatabaseBridge 未注册会导致启动崩溃。
 * 若仍不可用（如 Expo Go），跳过初始化，应用可启动，本地 POI 持久化不可用。
 */
function hasWatermelonNativeBridge(): boolean {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return false;
  return NativeModules.WMDatabaseBridge != null;
}

let databaseInstance: Database | null = null;

if (hasWatermelonNativeBridge()) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Database: WMDatabase } = require('@nozbe/watermelondb');
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const SQLiteAdapter = require('@nozbe/watermelondb/adapters/sqlite').default;

    const adapter = new SQLiteAdapter({
      schema,
      dbName: 'jtraveller',
      jsi: true,
      onSetUpError: (error: Error) => {
        console.error('[WatermelonDB] setup error', error);
      },
    });

    databaseInstance = new WMDatabase({
      adapter,
      modelClasses: [POIModel],
    });
  } catch (e) {
    console.warn('[WatermelonDB] 初始化失败，已禁用本地数据库', e);
    databaseInstance = null;
  }
} else {
  console.warn(
    '[WatermelonDB] 原生模块不可用：请使用 `npx expo run:android` 等自定义构建（勿用 Expo Go），并确保 MainApplication 已注册 WatermelonDBPackage。',
  );
}

export const database = databaseInstance;

export const isWatermelonDatabaseEnabled = databaseInstance != null;
