export type FrameSize = '1:3' | '2:3' | 'A5' | 'A4' | 'custom';

export type SlotRotation = 0 | 90;

export interface Slot {
  id: string;
  /** Foto ke berapa (0-based) yang dipakai slot ini. */
  photoIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: SlotRotation;
}

export interface FrameManifestEntry {
  file: string;
  name?: string;
  tags?: string[];
  description?: string;
  size?: FrameSize;
  /** Jika diisi, dipakai apa adanya dan deteksi otomatis dilewati. */
  slots?: Slot[];
}

export interface FrameManifest {
  frames: FrameManifestEntry[];
}

export type SlotMethod = 'alpha' | 'checkerboard' | 'none' | 'manual';

export interface FrameMeta {
  id: string;
  name: string;
  tags: string[];
  description?: string;
  width: number;
  height: number;
  size: FrameSize;
  slots: Slot[];
  photoCount: number;
  source: 'builtin' | 'custom';
  image: HTMLImageElement;
  imageUrl: string;
  hasAlpha: boolean;
  method: SlotMethod;
  objectUrl?: string;
}

export interface CustomFrameRecord {
  id: string;
  name: string;
  tags: string[];
  description?: string;
  width: number;
  height: number;
  size: FrameSize;
  slots: Slot[];
  imageBlob: Blob;
  hasAlpha: boolean;
  method: SlotMethod;
  createdAt: number;
  updatedAt: number;
}

export interface SlotTransform {
  /** 1 = cover pas. Di atas 1 memperbesar foto. */
  scale: number;
  /** Pergeseran relatif terhadap lebar slot (-1..1). */
  offsetX: number;
  /** Pergeseran relatif terhadap tinggi slot (-1..1). */
  offsetY: number;
}

export interface BoothSession {
  frameId: string;
  frameName: string;
  frameSource: 'builtin' | 'custom';
  photos: string[];
  transforms: Record<string, SlotTransform>;
  createdAt: number;
}

export interface LiveCapture {
  /** Satu klip per foto, urutannya sama dengan foto. */
  clips: Blob[];
  /** true jika berasal dari kamera depan (klip perlu dibalik horizontal). */
  mirrored: boolean;
}

export const DEFAULT_TRANSFORM: SlotTransform = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
};
