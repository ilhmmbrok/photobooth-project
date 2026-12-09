import { createStore, del, get, set, values } from 'idb-keyval';
import type { CustomFrameRecord } from '../types';

const frameStore = createStore('cekrek-db', 'custom-frames');

export async function saveCustomFrameRecord(record: CustomFrameRecord): Promise<void> {
  await set(record.id, record, frameStore);
}

export async function getCustomFrameRecord(id: string): Promise<CustomFrameRecord | undefined> {
  return get<CustomFrameRecord>(id, frameStore);
}

export async function listCustomFrameRecords(): Promise<CustomFrameRecord[]> {
  const records = await values<CustomFrameRecord>(frameStore);
  return records.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deleteCustomFrameRecord(id: string): Promise<void> {
  await del(id, frameStore);
}
