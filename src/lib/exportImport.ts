import type { CustomFrameRecord, FrameSize, Slot, SlotMethod } from '../types';
import { blobToDataURL, dataURLToBlob } from './image';

const APP_ID = 'cekrek';
const VERSION = 1;

interface FrameBundle {
  app: typeof APP_ID;
  version: number;
  frame: {
    name: string;
    tags: string[];
    description?: string;
    width: number;
    height: number;
    size: FrameSize;
    slots: Slot[];
    hasAlpha: boolean;
    method: SlotMethod;
    image: string;
  };
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'frame'
  );
}

export async function buildFrameBundle(record: CustomFrameRecord): Promise<{ blob: Blob; filename: string }> {
  const bundle: FrameBundle = {
    app: APP_ID,
    version: VERSION,
    frame: {
      name: record.name,
      tags: record.tags,
      description: record.description,
      width: record.width,
      height: record.height,
      size: record.size,
      slots: record.slots,
      hasAlpha: record.hasAlpha,
      method: record.method,
      image: await blobToDataURL(record.imageBlob),
    },
  };
  return {
    blob: new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }),
    filename: `${slugify(record.name)}.cekrek.json`,
  };
}

export async function parseFrameBundle(file: File): Promise<Omit<CustomFrameRecord, 'id' | 'createdAt' | 'updatedAt'>> {
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('File bukan JSON yang valid.');
  }

  const bundle = parsed as Partial<FrameBundle>;
  if (!bundle || bundle.app !== APP_ID || !bundle.frame) {
    throw new Error('File bukan bundle frame Cekrek.');
  }
  const frame = bundle.frame;
  if (typeof frame.name !== 'string' || typeof frame.image !== 'string') {
    throw new Error('Data frame tidak lengkap.');
  }
  if (!Array.isArray(frame.slots) || frame.slots.length === 0) {
    throw new Error('Frame tidak punya slot.');
  }

  const width = Math.max(1, Math.round(Number(frame.width) || 0));
  const height = Math.max(1, Math.round(Number(frame.height) || 0));
  const sizes: FrameSize[] = ['1:3', '2:3', 'A5', 'A4', 'custom'];
  const size = sizes.includes(frame.size as FrameSize) ? (frame.size as FrameSize) : 'custom';

  const slots: Slot[] = frame.slots.map((slot, index) => {
    const x = Math.max(0, Math.min(width - 8, Math.round(Number(slot.x) || 0)));
    const y = Math.max(0, Math.min(height - 8, Math.round(Number(slot.y) || 0)));
    return {
      id: typeof slot.id === 'string' ? slot.id : `slot-${index + 1}`,
      photoIndex: Number.isFinite(slot.photoIndex) ? Math.max(0, Math.floor(slot.photoIndex)) : index,
      x,
      y,
      w: Math.max(8, Math.min(width - x, Math.round(Number(slot.w) || 8))),
      h: Math.max(8, Math.min(height - y, Math.round(Number(slot.h) || 8))),
      rotation: slot.rotation === 90 ? 90 : 0,
    };
  });

  const imageBlob = dataURLToBlob(frame.image);

  return {
    name: frame.name.slice(0, 80),
    tags: Array.isArray(frame.tags) ? frame.tags.filter((tag): tag is string => typeof tag === 'string').slice(0, 8) : [],
    description: typeof frame.description === 'string' ? frame.description.slice(0, 240) : undefined,
    width,
    height,
    size,
    slots,
    imageBlob,
    hasAlpha: Boolean(frame.hasAlpha),
    method: (frame.method ?? 'manual') as SlotMethod,
  };
}
