import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface StoredPhoto {
  key: string;
  blob: Blob;
  month: number;
}

interface MosaicPhotoDB extends DBSchema {
  photos: {
    key: string;
    value: StoredPhoto;
  };
}

const DB_NAME = 'mosaic_journeys_photos_v1';
const STORE_NAME = 'photos';

let dbPromise: Promise<IDBPDatabase<MosaicPhotoDB>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<MosaicPhotoDB>(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      }
    });
  }
  return dbPromise;
}

export async function savePhoto(key: string, blob: Blob, month: number): Promise<void> {
  const db = await getDB();
  await db.put(STORE_NAME, { key, blob, month });
}

export async function getPhoto(key: string): Promise<StoredPhoto | undefined> {
  try {
    const db = await getDB();
    return await db.get(STORE_NAME, key);
  } catch {
    return undefined;
  }
}

export async function clearAllPhotos(): Promise<void> {
  try {
    const db = await getDB();
    await db.clear(STORE_NAME);
  } catch {
    // Ignore if IDB unavailable
  }
}
