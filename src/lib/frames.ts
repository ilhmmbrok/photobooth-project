import type { CustomFrameRecord, FrameManifestEntry, FrameMeta, Slot, SlotMethod } from '../types';
import { loadImage } from './image';
import { detectSlots, inferSize, photoCountFromSlots } from './slots';
import { getCustomFrameRecord, listCustomFrameRecords } from './storage';

const BASE = import.meta.env.BASE_URL;
export const FRAME_BASE = `${BASE}frames/`;

const builtinCache = new Map<string, FrameMeta>();
let builtinPromise: Promise<FrameMeta[]> | null = null;

export function frameIdFromFile(file: string): string {
  return file
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function titleFromFile(file: string): string {
  return file
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

async function loadManifest(): Promise<FrameManifestEntry[]> {
  try {
    const response = await fetch(`${FRAME_BASE}manifest.json`, { cache: 'no-cache' });
    if (!response.ok) return [];
    const json = (await response.json()) as { frames?: FrameManifestEntry[] };
    return Array.isArray(json.frames) ? json.frames : [];
  } catch {
    return [];
  }
}

async function resolveBuiltin(entry: FrameManifestEntry): Promise<FrameMeta | null> {
  const file = entry.file;
  const id = frameIdFromFile(file);
  const cached = builtinCache.get(id);
  if (cached) return cached;

  const imageUrl = `${FRAME_BASE}${encodeURI(file)}`;
  try {
    const image = await loadImage(imageUrl);
    const width = image.naturalWidth;
    const height = image.naturalHeight;

    let slots: Slot[];
    let hasAlpha: boolean;
    let method: SlotMethod;
    if (entry.slots && entry.slots.length > 0) {
      slots = entry.slots.map((slot, index) => ({ ...slot, photoIndex: slot.photoIndex ?? index }));
      hasAlpha = false;
      method = 'manual';
    } else {
      const detection = detectSlots(image);
      slots = detection.slots;
      hasAlpha = detection.hasAlpha;
      method = detection.method;
    }

    if (slots.length === 0) {
      // Frame tanpa slot terdeteksi: buat satu slot besar agar tetap bisa dipakai.
      slots = [
        {
          id: 'slot-1',
          photoIndex: 0,
          x: Math.round(width * 0.08),
          y: Math.round(height * 0.08),
          w: Math.round(width * 0.84),
          h: Math.round(height * 0.84),
          rotation: 0,
        },
      ];
    }

    const meta: FrameMeta = {
      id,
      name: entry.name || titleFromFile(file),
      tags: entry.tags ?? [],
      description: entry.description,
      width,
      height,
      size: entry.size ?? inferSize(width, height),
      slots,
      photoCount: photoCountFromSlots(slots),
      source: 'builtin',
      image,
      imageUrl,
      hasAlpha,
      method,
    };
    builtinCache.set(id, meta);
    return meta;
  } catch {
    return null;
  }
}

export async function loadBuiltinFrames(): Promise<FrameMeta[]> {
  if (builtinPromise) return builtinPromise;
  builtinPromise = (async () => {
    const entries = await loadManifest();
    const results = await Promise.all(entries.map((entry) => resolveBuiltin(entry)));
    return results.filter((frame): frame is FrameMeta => frame !== null);
  })();
  return builtinPromise;
}

export async function resolveCustomFrame(record: CustomFrameRecord): Promise<FrameMeta> {
  const objectUrl = URL.createObjectURL(record.imageBlob);
  try {
    const image = await loadImage(objectUrl);
    return {
      id: `custom:${record.id}`,
      name: record.name,
      tags: record.tags,
      description: record.description,
      width: record.width,
      height: record.height,
      size: record.size,
      slots: record.slots,
      photoCount: photoCountFromSlots(record.slots),
      source: 'custom',
      image,
      imageUrl: objectUrl,
      hasAlpha: record.hasAlpha,
      method: record.method,
      objectUrl,
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

export async function loadCustomFrames(): Promise<FrameMeta[]> {
  const records = await listCustomFrameRecords();
  const results = await Promise.all(
    records.map(async (record) => {
      try {
        return await resolveCustomFrame(record);
      } catch {
        return null;
      }
    }),
  );
  return results.filter((frame): frame is FrameMeta => frame !== null);
}

export async function getFrameById(id: string): Promise<FrameMeta | null> {
  if (id.startsWith('custom:')) {
    const record = await getCustomFrameRecord(id.slice('custom:'.length));
    if (!record) return null;
    return resolveCustomFrame(record);
  }
  const builtin = await loadBuiltinFrames();
  return builtin.find((frame) => frame.id === id) ?? null;
}

export function releaseFrame(frame: FrameMeta | null): void {
  if (frame?.objectUrl) URL.revokeObjectURL(frame.objectUrl);
}
