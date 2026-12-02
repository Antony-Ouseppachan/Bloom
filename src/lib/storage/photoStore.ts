import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { FaceReferenceEntry } from '@/domain/face/match';

export interface StoredPhoto {
  key: string;
  blob: Blob;
  month: number;
}

export interface StoredFaceRecord {
  key: 'avatar' | 'gallery';
  avatarBlob?: Blob;
  gallery?: FaceReferenceEntry[];
}

interface MosaicPhotoDB extends DBSchema {
  photos: {
    key: string;
    value: StoredPhoto;
  };
  faceData: {
    key: 'avatar' | 'gallery';
    value: StoredFaceRecord;
  };
}

const DB_NAME = 'mosaic_journeys_photos_v1';
const STORE_NAME = 'photos';
const FACE_STORE_NAME = 'faceData';

let dbPromise: Promise<IDBPDatabase<MosaicPhotoDB>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<MosaicPhotoDB>(DB_NAME, 2, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(FACE_STORE_NAME)) {
          db.createObjectStore(FACE_STORE_NAME, { keyPath: 'key' });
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

export async function deletePhotoByKey(key: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete(STORE_NAME, key);
  } catch {
    // Ignore if IDB unavailable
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

export async function saveFaceAvatar(blob: Blob): Promise<void> {
  const db = await getDB();
  await db.put(FACE_STORE_NAME, { key: 'avatar', avatarBlob: blob });
}

export async function getFaceAvatar(): Promise<Blob | undefined> {
  try {
    const db = await getDB();
    const rec = await db.get(FACE_STORE_NAME, 'avatar');
    return rec?.avatarBlob;
  } catch {
    return undefined;
  }
}

export async function saveFaceGallery(gallery: FaceReferenceEntry[]): Promise<void> {
  const db = await getDB();
  await db.put(FACE_STORE_NAME, { key: 'gallery', gallery });
}

export async function getFaceGallery(): Promise<FaceReferenceEntry[]> {
  try {
    const db = await getDB();
    const rec = await db.get(FACE_STORE_NAME, 'gallery');
    return rec?.gallery ?? [];
  } catch {
    return [];
  }
}

export async function clearAllFaceData(): Promise<void> {
  try {
    const db = await getDB();
    await db.clear(FACE_STORE_NAME);
    await db.clear(STORE_NAME);
  } catch {
    // Ignore if IDB unavailable
  }
}
