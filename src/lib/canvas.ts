import { DEFAULT_TRANSFORM } from "../types";
import type { FrameMeta, Slot, SlotTransform } from "../types";

export type MediaSource = HTMLImageElement | HTMLVideoElement;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function sourceSize(source: MediaSource): { w: number; h: number } {
  if (source instanceof HTMLVideoElement)
    return { w: source.videoWidth, h: source.videoHeight };
  return {
    w: source.naturalWidth || source.width,
    h: source.naturalHeight || source.height,
  };
}

function drawPhotoInSlot(
  ctx: CanvasRenderingContext2D,
  img: MediaSource,
  slot: Slot,
  transform: SlotTransform | undefined,
  mirror = false,
): void {
  const t = transform ?? DEFAULT_TRANSFORM;
  const { w: imgW, h: imgH } = sourceSize(img);
  if (!imgW || !imgH) return; // video belum punya frame
  const radius = Math.min(48, Math.min(slot.w, slot.h) * 0.06);

  ctx.save();
  roundedRectPath(ctx, slot.x, slot.y, slot.w, slot.h, radius);
  ctx.clip();
  ctx.translate(slot.x + slot.w / 2, slot.y + slot.h / 2);
  if (slot.rotation === 90) ctx.rotate(Math.PI / 2);

  const boxW = slot.rotation === 90 ? slot.h : slot.w;
  const boxH = slot.rotation === 90 ? slot.w : slot.h;
  const cover = Math.max(boxW / imgW, boxH / imgH);
  const userScale = Number.isFinite(t.scale) ? Math.max(1, t.scale) : 1;
  const scale = cover * userScale;
  const dw = imgW * scale;
  const dh = imgH * scale;
  const overflowX = Math.max(0, (dw - boxW) / 2);
  const overflowY = Math.max(0, (dh - boxH) / 2);
  // Saat dibalik, arah geser horizontal ikut dibalik agar sama dengan foto diam
  const side = mirror ? -1 : 1;
  const dx = -dw / 2 + side * clamp(t.offsetX ?? 0, -1, 1) * overflowX;
  const dy = -dh / 2 + clamp(t.offsetY ?? 0, -1, 1) * overflowY;

  if (mirror) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

export interface ComposeInput {
  frame: FrameMeta;
  photos: Array<MediaSource | null | undefined>;
  transforms?: Record<string, SlotTransform>;
  /** Batas dimensi terbesar untuk pratinjau. Default: resolusi asli frame. */
  maxSize?: number;
  /** Warna latar opsional (mis. untuk pratinjau di halaman). */
  background?: string;
  /** Balik horizontal semua sumber (klip kamera depan). */
  mirror?: boolean;
  /** Gambar ke canvas yang sudah ada, bukan membuat canvas baru (untuk animasi). */
  target?: HTMLCanvasElement;
}

export function composeStrip({
  frame,
  photos,
  transforms,
  maxSize,
  background,
  mirror,
  target,
}: ComposeInput): HTMLCanvasElement {
  const longest = Math.max(frame.width, frame.height);
  const scale = maxSize ? Math.min(1, maxSize / longest) : 1;

  const canvas = target ?? document.createElement("canvas");
  const width = Math.max(1, Math.round(frame.width * scale));
  const height = Math.max(1, Math.round(frame.height * scale));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D tidak tersedia.");

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.scale(scale, scale);

  const drawPhotos = () => {
    for (const slot of frame.slots) {
      const img = photos[slot.photoIndex] ?? photos[0];
      if (img) drawPhotoInSlot(ctx, img, slot, transforms?.[slot.id], mirror);
    }
  };

  if (frame.hasAlpha) {
    // Frame transparan: foto dulu, frame ditumpuk di atasnya.
    drawPhotos();
    ctx.drawImage(frame.image, 0, 0, frame.width, frame.height);
  } else {
    // Frame dengan area foto kotak-kotak: gambar frame dulu, foto menutup slot.
    ctx.drawImage(frame.image, 0, 0, frame.width, frame.height);
    drawPhotos();
  }

  return canvas;
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type = "image/png",
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal membuat gambar."));
      },
      type,
      quality,
    );
  });
}
