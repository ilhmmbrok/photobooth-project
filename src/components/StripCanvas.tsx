import { useEffect, useRef, useState } from 'react';
import type { FrameMeta, SlotTransform } from '../types';
import { composeStrip } from '../lib/canvas';
import { loadImage } from '../lib/image';

interface StripCanvasProps {
  frame: FrameMeta;
  photoUrls: string[];
  transforms?: Record<string, SlotTransform>;
  maxSize?: number;
  background?: string;
  className?: string;
  alt?: string;
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadCached(url: string): Promise<HTMLImageElement> {
  let promise = imageCache.get(url);
  if (!promise) {
    promise = loadImage(url);
    imageCache.set(url, promise);
  }
  return promise;
}

interface LoadedPhotos {
  key: string;
  images: Array<HTMLImageElement | null>;
}

export function StripCanvas({
  frame,
  photoUrls,
  transforms,
  maxSize = 640,
  background,
  className,
  alt,
}: StripCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState<LoadedPhotos>({ key: '', images: [] });

  const photosKey = photoUrls.join('|');

  useEffect(() => {
    let alive = true;
    Promise.all(photoUrls.map((url) => loadCached(url).catch(() => null))).then((images) => {
      if (alive) setLoaded({ key: photosKey, images });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photosKey]);

  const ready = loaded.key === photosKey && loaded.images.length > 0;

  useEffect(() => {
    const target = canvasRef.current;
    if (!target || !ready) return;
    const composed = composeStrip({
      frame,
      photos: loaded.images,
      transforms,
      maxSize,
      background,
    });
    target.width = composed.width;
    target.height = composed.height;
    const ctx = target.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(composed, 0, 0);
  }, [frame, loaded, ready, transforms, maxSize, background]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      role="img"
      aria-label={alt ?? `Pratinjau strip ${frame.name}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
    />
  );
}
