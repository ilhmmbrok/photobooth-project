import { composeStrip } from './canvas';
import { pickRecorderMime } from './liveClip';
import type { FrameMeta, SlotTransform } from '../types';

interface LoadedClips {
  videos: HTMLVideoElement[];
  dispose: () => void;
}

function loadClips(blobs: Blob[]): Promise<LoadedClips> {
  const urls = blobs.map((blob) => URL.createObjectURL(blob));
  const videos = urls.map((url) => {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = url;
    return video;
  });

  const dispose = () => {
    videos.forEach((video) => {
      video.pause();
      video.removeAttribute('src');
      video.load();
    });
    urls.forEach((url) => URL.revokeObjectURL(url));
  };

  return Promise.all(
    videos.map(
      (video) =>
        new Promise<void>((resolve, reject) => {
          video.addEventListener('loadeddata', () => resolve(), { once: true });
          video.addEventListener('error', () => reject(new Error('Klip live tidak bisa dibaca.')), {
            once: true,
          });
        }),
    ),
  ).then(
    () => ({ videos, dispose }),
    (error) => {
      dispose();
      throw error;
    },
  );
}

interface LivePreviewInput {
  frame: FrameMeta;
  clips: Blob[];
  mirror: boolean;
  background?: string;
  target: HTMLCanvasElement;
  /** Dibaca tiap frame, jadi geseran slot langsung terlihat. */
  getTransforms: () => Record<string, SlotTransform>;
}

/** Memutar semua klip berulang di canvas. Mengembalikan fungsi untuk berhenti. */
export async function startLivePreview(input: LivePreviewInput): Promise<() => void> {
  const { videos, dispose } = await loadClips(input.clips);
  let raf = 0;
  let stopped = false;
  let endedCount = 0;

  const playAll = () => {
    videos.forEach((video) => {
      video.currentTime = 0;
      void video.play().catch(() => undefined);
    });
  };

  // Semua klip diulang bersamaan supaya antar-slot tidak bergeser
  videos.forEach((video) => {
    video.addEventListener('ended', () => {
      endedCount += 1;
      if (endedCount >= videos.length) {
        endedCount = 0;
        playAll();
      }
    });
  });

  const tick = () => {
    if (stopped) return;
    composeStrip({
      frame: input.frame,
      photos: videos,
      transforms: input.getTransforms(),
      mirror: input.mirror,
      background: input.background,
      target: input.target,
    });
    raf = requestAnimationFrame(tick);
  };

  playAll();
  tick();

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    dispose();
  };
}

interface ExportLiveInput {
  frame: FrameMeta;
  clips: Blob[];
  transforms: Record<string, SlotTransform>;
  mirror: boolean;
  background?: string;
}

/** Merekam strip yang bergerak (waktu nyata, ±2–3 detik) menjadi satu video. */
export async function exportLiveVideo(
  input: ExportLiveInput,
): Promise<{ blob: Blob; ext: 'webm' | 'mp4' }> {
  const mimeType = pickRecorderMime();
  if (!mimeType) throw new Error('Browser ini belum mendukung perekaman video.');

  const { videos, dispose } = await loadClips(input.clips);
  try {
    const canvas = document.createElement('canvas');
    const draw = () =>
      composeStrip({
        frame: input.frame,
        photos: videos,
        transforms: input.transforms,
        mirror: input.mirror,
        background: input.background,
        target: canvas,
      });
    draw();

    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    const ended = Promise.all(
      videos.map(
        (video) =>
          new Promise<void>((resolve) => video.addEventListener('ended', () => resolve(), { once: true })),
      ),
    );
    const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, 8000));

    recorder.start();
    await Promise.all(videos.map((video) => video.play()));

    let raf = 0;
    const tick = () => {
      draw();
      raf = requestAnimationFrame(tick);
    };
    tick();

    await Promise.race([ended, timeout]);
    cancelAnimationFrame(raf);
    draw();
    recorder.stop();
    await stopped;
    stream.getTracks().forEach((track) => track.stop());

    const type = recorder.mimeType || mimeType;
    return {
      blob: new Blob(chunks, { type: type.split(';')[0] }),
      ext: type.includes('mp4') ? 'mp4' : 'webm',
    };
  } finally {
    dispose();
  }
}