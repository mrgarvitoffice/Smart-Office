import Dexie, { type Table } from 'dexie';
import type { DocumentConversation, SmartDocument } from '@/types/documents';

export interface AppSettingsRecord {
  key: string;
  value: unknown;
}

class SmartOfficeDB extends Dexie {
  documents!: Table<SmartDocument, string>;
  conversations!: Table<DocumentConversation, string>;
  settings!: Table<AppSettingsRecord, string>;

  constructor() {
    super('smart-office-db');
    this.version(1).stores({
      documents: 'id, type, title, updatedAt, createdAt, starred',
      conversations: 'docId, updatedAt',
      settings: 'key',
    });
  }
}

export const db = typeof window !== 'undefined' ? new SmartOfficeDB() : (null as unknown as SmartOfficeDB);

export async function saveDocumentToDB(doc: SmartDocument): Promise<void> {
  if (!db) return;
  await db.documents.put(doc);
}

export async function getDocumentFromDB(id: string): Promise<SmartDocument | undefined> {
  if (!db) return undefined;
  return db.documents.get(id);
}

export async function listDocumentsFromDB(): Promise<SmartDocument[]> {
  if (!db) return [];
  return db.documents.orderBy('updatedAt').reverse().toArray();
}

export async function deleteDocumentFromDB(id: string): Promise<void> {
  if (!db) return;
  await db.transaction('rw', db.documents, db.conversations, async () => {
    await db.documents.delete(id);
    await db.conversations.delete(id);
  });
}

export async function clearAllDocumentsFromDB(): Promise<void> {
  if (!db) return;
  await db.transaction('rw', db.documents, db.conversations, async () => {
    await db.documents.clear();
    await db.conversations.clear();
  });
}

export async function getConversationFromDB(docId: string): Promise<DocumentConversation | undefined> {
  if (!db) return undefined;
  return db.conversations.get(docId);
}

export async function saveConversationToDB(conv: DocumentConversation): Promise<void> {
  if (!db) return;
  await db.conversations.put(conv);
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  if (!db) return fallback;
  const rec = await db.settings.get(key);
  return rec ? (rec.value as T) : fallback;
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  if (!db) return;
  await db.settings.put({ key, value });
}
