import type { FrameSize, Slot, SlotMethod } from '../types';
import { getScaledPixels } from './image';

export function inferSize(width: number, height: number): FrameSize {
  const ratio = width / height;
  const near = (target: number, tolerance = 0.02) => Math.abs(ratio - target) < tolerance;

  if (near(1 / 3)) return '1:3';
  if (near(2 / 3)) return '2:3';

  // A5 (1748×2480) dan A4/A3 (2480×3508) sama-sama mendekati √2.
  if (near(1 / Math.SQRT2, 0.02)) {
    return width >= 2300 || height >= 3300 ? 'A4' : 'A5';
  }

  return 'custom';
}

export function photoCountFromSlots(slots: Slot[]): number {
  if (slots.length === 0) return 1;
  return Math.max(1, ...slots.map((slot) => slot.photoIndex + 1));
}

export function sortSlotsTopDown(slots: Slot[]): Slot[] {
  return [...slots].sort((a, b) => {
    if (Math.abs(a.y - b.y) > 8) return a.y - b.y;
    return a.x - b.x;
  });
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  area: number;
}

interface Detection {
  rects: Rect[];
  method: SlotMethod;
}

function findComponents(
  mask: Uint8Array,
  width: number,
  height: number,
): Array<{ minX: number; minY: number; maxX: number; maxY: number; area: number; touchesBorder: boolean }> {
  const seen = new Uint8Array(mask.length);
  const stack = new Int32Array(mask.length);
  const out: Array<{
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    area: number;
    touchesBorder: boolean;
  }> = [];

  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || seen[start]) continue;
    let top = 0;
    stack[top++] = start;
    seen[start] = 1;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    let area = 0;
    let touchesBorder = false;

    while (top > 0) {
      const index = stack[--top];
      const x = index % width;
      const y = (index - x) / width;
      area++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) touchesBorder = true;

      if (x > 0 && mask[index - 1] && !seen[index - 1]) {
        seen[index - 1] = 1;
        stack[top++] = index - 1;
      }
      if (x < width - 1 && mask[index + 1] && !seen[index + 1]) {
        seen[index + 1] = 1;
        stack[top++] = index + 1;
      }
      if (y > 0 && mask[index - width] && !seen[index - width]) {
        seen[index - width] = 1;
        stack[top++] = index - width;
      }
      if (y < height - 1 && mask[index + width] && !seen[index + width]) {
        seen[index + width] = 1;
        stack[top++] = index + width;
      }
    }

    out.push({ minX, minY, maxX, maxY, area, touchesBorder });
  }

  return out;
}

function detectAlpha(width: number, height: number, pixels: Uint8ClampedArray): Detection {
  const mask = new Uint8Array(width * height);
  let transparent = 0;
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    if (pixels[p + 3] < 40) {
      mask[i] = 1;
      transparent++;
    }
  }
  if (transparent === 0) return { rects: [], method: 'none' };

  const total = width * height;
  const rects: Rect[] = [];
  for (const comp of findComponents(mask, width, height)) {
    if (comp.touchesBorder) continue;
    const w = comp.maxX - comp.minX + 1;
    const h = comp.maxY - comp.minY + 1;
    if (w < 6 || h < 6) continue;
    const fill = comp.area / (w * h);
    if (comp.area < total * 0.0015 || comp.area > total * 0.6) continue;
    if (fill < 0.55) continue;
    rects.push({ x: comp.minX, y: comp.minY, w, h, area: comp.area });
  }

  return { rects, method: rects.length ? 'alpha' : 'none' };
}

function detectCheckerboard(width: number, height: number, pixels: Uint8ClampedArray): Detection {
  const total = width * height;
  const gray = new Uint8Array(total);
  let grayCount = 0;

  for (let i = 0, p = 0; i < total; i++, p += 4) {
    const r = pixels[p];
    const g = pixels[p + 1];
    const b = pixels[p + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const lum = (r + g + b) / 3;
    // Kotak-kotak transparan biasanya abu-abu netral terang.
    if (max - min < 18 && lum >= 168 && lum <= 244) {
      gray[i] = 1;
      grayCount++;
    }
  }

  if (grayCount < total * 0.01) return { rects: [], method: 'none' };

  // Integral image untuk box filter.
  const stride = width + 1;
  const integral = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    const row = (y + 1) * stride;
    const prev = y * stride;
    for (let x = 0; x < width; x++) {
      rowSum += gray[y * width + x];
      integral[row + x + 1] = integral[prev + x + 1] + rowSum;
    }
  }

  const boxSum = (x0: number, y0: number, x1: number, y1: number): number =>
    integral[y1 * stride + x1] - integral[y0 * stride + x1] - integral[y1 * stride + x0] + integral[y0 * stride + x0];

  const window = Math.max(9, Math.round(width * 0.04));
  const half = Math.floor(window / 2);
  const dense = new Uint8Array(total);
  const threshold = 0.26;

  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - half);
    const y1 = Math.min(height, y + half + 1);
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - half);
      const x1 = Math.min(width, x + half + 1);
      if (boxSum(x0, y0, x1, y1) / ((y1 - y0) * (x1 - x0)) >= threshold) dense[y * width + x] = 1;
    }
  }

  const rects: Rect[] = [];
  for (const comp of findComponents(dense, width, height)) {
    const coreW = comp.maxX - comp.minX + 1;
    const coreH = comp.maxY - comp.minY + 1;
    if (comp.area < total * 0.0025) continue;
    if (coreW < 12 || coreH < 12) continue;

    const cx = Math.round((comp.minX + comp.maxX) / 2);
    const cy = Math.round((comp.minY + comp.maxY) / 2);
    const bandH = Math.max(12, Math.round(coreH * 0.5));
    const bandW = Math.max(12, Math.round(coreW * 0.5));
    const by0 = Math.max(0, cy - (bandH >> 1));
    const by1 = Math.min(height, by0 + bandH);
    const bx0 = Math.max(0, cx - (bandW >> 1));
    const bx1 = Math.min(width, bx0 + bandW);

    const colFraction = (x: number): number => boxSum(x, by0, x + 1, by1) / (by1 - by0);
    const rowFraction = (y: number): number => boxSum(bx0, y, bx1, y + 1) / (bx1 - bx0);
    const edgeThreshold = 0.18;

    let left = cx;
    while (left > 0 && colFraction(left - 1) >= edgeThreshold) left--;
    let right = cx;
    while (right < width - 1 && colFraction(right + 1) >= edgeThreshold) right++;
    let top = cy;
    while (top > 0 && rowFraction(top - 1) >= edgeThreshold) top--;
    let bottom = cy;
    while (bottom < height - 1 && rowFraction(bottom + 1) >= edgeThreshold) bottom++;

    const w = right - left + 1;
    const h = bottom - top + 1;
    const area = w * h;
    if (w < 12 || h < 12) continue;
    if (area < total * 0.0025 || area > total * 0.65) continue;
    const aspect = w / h;
    if (aspect < 0.18 || aspect > 8) continue;

    rects.push({ x: left, y: top, w, h, area });
  }

  return { rects, method: rects.length ? 'checkerboard' : 'none' };
}

function dedupe(rects: Rect[]): Rect[] {
  const kept: Rect[] = [];
  for (const rect of [...rects].sort((a, b) => b.area - a.area)) {
    const overlaps = kept.some((other) => {
      const ix = Math.max(0, Math.min(rect.x + rect.w, other.x + other.w) - Math.max(rect.x, other.x));
      const iy = Math.max(0, Math.min(rect.y + rect.h, other.y + other.h) - Math.max(rect.y, other.y));
      const inter = ix * iy;
      const union = rect.area + other.area - inter;
      return inter / union > 0.6;
    });
    if (!overlaps) kept.push(rect);
  }
  return kept;
}

export interface SlotDetection {
  slots: Slot[];
  hasAlpha: boolean;
  method: SlotMethod;
}

/**
 * Deteksi slot foto dari area transparan (alpha) atau pola kotak-kotak
 * yang sering ikut ter-export pada PNG tanpa alpha.
 */
export function detectSlots(img: HTMLImageElement): SlotDetection {
  const { data, width, height, scale } = getScaledPixels(img, 800);
  const pixels = data.data;

  let hasAlpha = false;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] < 250) {
      hasAlpha = true;
      break;
    }
  }

  let detection: Detection;
  if (hasAlpha) {
    detection = detectAlpha(width, height, pixels);
    if (detection.rects.length === 0) detection = detectCheckerboard(width, height, pixels);
  } else {
    detection = detectCheckerboard(width, height, pixels);
  }

  const rects = dedupe(detection.rects);
  const inverse = scale > 0 ? 1 / scale : 1;
  const slots: Slot[] = sortSlotsTopDown(
    rects.map((rect, index) => ({
      id: `slot-${index + 1}`,
      photoIndex: index,
      x: Math.round(rect.x * inverse),
      y: Math.round(rect.y * inverse),
      w: Math.round(rect.w * inverse),
      h: Math.round(rect.h * inverse),
      rotation: 0 as const,
    })),
  ).map((slot, index) => ({ ...slot, photoIndex: index }));

  return { slots, hasAlpha, method: detection.method };
}

export function createSlot(partial: Partial<Slot> = {}): Slot {
  return {
    id: `slot-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    photoIndex: 0,
    x: 0,
    y: 0,
    w: 200,
    h: 200,
    rotation: 0,
    ...partial,
  };
}

export function normalizeSlots(slots: Slot[], width: number, height: number): Slot[] {
  return slots.map((slot, index) => ({
    ...slot,
    photoIndex: Number.isFinite(slot.photoIndex) ? Math.max(0, Math.floor(slot.photoIndex)) : index,
    x: Math.max(0, Math.min(width - 4, Math.round(slot.x))),
    y: Math.max(0, Math.min(height - 4, Math.round(slot.y))),
    w: Math.max(8, Math.min(width - Math.max(0, slot.x), Math.round(slot.w))),
    h: Math.max(8, Math.min(height - Math.max(0, slot.y), Math.round(slot.h))),
    rotation: slot.rotation === 90 ? 90 : 0,
  }));
}
