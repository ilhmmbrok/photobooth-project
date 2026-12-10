import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Film,
  Image as ImageIcon,
  ImagePlus,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { DEFAULT_TRANSFORM, type Slot, type SlotTransform } from '../types';
import { canvasToBlob, composeStrip } from '../lib/canvas';
import { downloadBlob } from '../lib/image';
import { exportLiveVideo, startLivePreview } from '../lib/liveStrip';
import { pickRecorderMime } from '../lib/liveClip';
import { useBooth } from '../context/boothStore';
import { useImageElements } from '../hooks/useImageElements';
import { PageHeader } from '../components/layout/PageHeader';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function safeSlug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'cekrek';
}

function defaultFileName(frameName: string): string {
  return `${safeSlug(frameName)}-${new Date().toISOString().slice(0, 10)}`;
}

// Buang karakter yang tidak boleh ada di nama file, dan ekstensi kalau pengguna mengetiknya sendiri
function cleanFileName(value: string): string {
  return value
    .replace(/\.(png|webm|mp4)$/i, '')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 100);
}

function slotBoxSize(slot: Slot, rotation: number): { w: number; h: number } {
  return rotation === 90 ? { w: slot.h, h: slot.w } : { w: slot.w, h: slot.h };
}

function overflowFor(
  slot: Slot,
  image: HTMLImageElement | null,
  transform: SlotTransform,
): { x: number; y: number } {
  if (!image) return { x: 0, y: 0 };
  const box = slotBoxSize(slot, slot.rotation);
  const imgW = image.naturalWidth || image.width;
  const imgH = image.naturalHeight || image.height;
  const cover = Math.max(box.w / imgW, box.h / imgH);
  const scale = cover * Math.max(1, transform.scale);
  return {
    x: Math.max(0, (imgW * scale - box.w) / 2),
    y: Math.max(0, (imgH * scale - box.h) / 2),
  };
}

export function Result() {
  const navigate = useNavigate();
  const { pending } = useBooth();
  const frame = pending?.frame ?? null;
  const photos = pending?.photos ?? [];
  const live = pending?.live ?? null;

  const images = useImageElements(photos);
  const [transforms, setTransforms] = useState<Record<string, SlotTransform>>(pending?.transforms ?? {});
  const [selectedId, setSelectedId] = useState<string | null>(frame?.slots[0]?.id ?? null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [format, setFormat] = useState<'live' | 'photo'>(live ? 'live' : 'photo');
  const [livePlaying, setLivePlaying] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const transformsRef = useRef(transforms);
  const dragRef = useRef<{
    slot: Slot;
    startX: number;
    startY: number;
    transform: SlotTransform;
    framePerPixel: number;
  } | null>(null);

  const selectedSlot = useMemo(
    () => frame?.slots.find((slot) => slot.id === selectedId) ?? null,
    [frame, selectedId],
  );
  const selectedTransform = selectedId ? transforms[selectedId] ?? DEFAULT_TRANSFORM : DEFAULT_TRANSFORM;

  const ready = images.length > 0;
  const defaultName = frame ? defaultFileName(frame.name) : 'cekrek';
  const liveExt = pickRecorderMime()?.includes('mp4') ? 'mp4' : 'webm';
  const extension = format === 'live' && live ? liveExt : 'png';

  useEffect(() => {
    transformsRef.current = transforms;
  }, [transforms]);

  // Pratinjau gambar diam
  useEffect(() => {
    if (!frame || images.length === 0) return;
    if (live && livePlaying) return; // canvas sedang dipakai pratinjau live
    const target = canvasRef.current;
    if (!target) return;
    const composed = composeStrip({
      frame,
      photos: images,
      transforms,
      background: '#f8f2e7',
    });
    target.width = composed.width;
    target.height = composed.height;
    const ctx = target.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(composed, 0, 0);
  }, [frame, images, transforms, live, livePlaying]);

  // Pratinjau live (klip berputar)
  useEffect(() => {
    if (!live || !livePlaying || !frame) return;
    const target = canvasRef.current;
    if (!target) return;

    let cancelled = false;
    let stop: (() => void) | null = null;

    startLivePreview({
      frame,
      clips: live.clips,
      mirror: live.mirrored,
      background: '#f8f2e7',
      target,
      getTransforms: () => transformsRef.current,
    })
      .then((dispose) => {
        if (cancelled) dispose();
        else stop = dispose;
      })
      .catch(() => setLivePlaying(false));

    return () => {
      cancelled = true;
      stop?.();
    };
  }, [live, livePlaying, frame]);

  const updateSelected = useCallback(
    (patch: Partial<SlotTransform>) => {
      if (!selectedId) return;
      setTransforms((current) => ({
        ...current,
        [selectedId]: { ...DEFAULT_TRANSFORM, ...current[selectedId], ...patch },
      }));
    },
    [selectedId],
  );

  const findSlotAt = (frameX: number, frameY: number): Slot | null => {
    if (!frame) return null;
    for (let index = frame.slots.length - 1; index >= 0; index--) {
      const slot = frame.slots[index];
      if (frameX >= slot.x && frameX <= slot.x + slot.w && frameY >= slot.y && frameY <= slot.y + slot.h) {
        return slot;
      }
    }
    return null;
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!frame) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const frameX = ((event.clientX - rect.left) / rect.width) * frame.width;
    const frameY = ((event.clientY - rect.top) / rect.height) * frame.height;
    const slot = findSlotAt(frameX, frameY);
    if (!slot) return;
    setSelectedId(slot.id);
    dragRef.current = {
      slot,
      startX: event.clientX,
      startY: event.clientY,
      transform: { ...DEFAULT_TRANSFORM, ...transforms[slot.id] },
      framePerPixel: frame.width / rect.width,
    };
    canvas.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || !frame) return;
    const dx = (event.clientX - drag.startX) * drag.framePerPixel;
    const dy = (event.clientY - drag.startY) * drag.framePerPixel;
    const image = images[drag.slot.photoIndex] ?? images[0] ?? null;
    const overflow = overflowFor(drag.slot, image, drag.transform);
    const localDx = drag.slot.rotation === 90 ? dy : dx;
    const localDy = drag.slot.rotation === 90 ? -dx : dy;
    const nextX = overflow.x > 0 ? clamp(drag.transform.offsetX + localDx / overflow.x, -1, 1) : 0;
    const nextY = overflow.y > 0 ? clamp(drag.transform.offsetY + localDy / overflow.y, -1, 1) : 0;
    setTransforms((current) => ({
      ...current,
      [drag.slot.id]: { ...drag.transform, offsetX: nextX, offsetY: nextY },
    }));
  };

  const endDrag = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current) {
      dragRef.current = null;
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    }
  };

  const download = async () => {
    if (!frame || images.length === 0) return;
    setDownloading(true);
    setDownloadError(null);
    try {
      const name = cleanFileName(fileName) || defaultName;
      if (format === 'live' && live) {
        const result = await exportLiveVideo({
          frame,
          clips: live.clips,
          transforms,
          mirror: live.mirrored,
          background: '#f8f2e7',
        });
        downloadBlob(result.blob, `${name}.${result.ext}`);
      } else {
        const composed = composeStrip({ frame, photos: images, transforms });
        const blob = await canvasToBlob(composed, 'image/png');
        downloadBlob(blob, `${name}.png`);
      }
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Gagal membuat file.');
    } finally {
      setDownloading(false);
    }
  };

  if (!pending || !frame) {
    return (
      <div className="wrap py-20">
        <div className="card mx-auto max-w-lg p-10 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-surface text-accent">
            <ImagePlus size={24} aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold">Belum ada sesi foto</h1>
          <p className="mt-2 text-sm text-muted">
            Pilih frame dan ambil foto dulu, lalu hasilnya bisa diatur di sini.
          </p>
          <Link to="/templates" className="btn-primary mt-6">
            Pilih frame
          </Link>
        </div>
      </div>
    );
  }

  const selectedImage = selectedSlot ? images[selectedSlot.photoIndex] ?? images[0] ?? null : null;
  const overflow = selectedSlot ? overflowFor(selectedSlot, selectedImage, selectedTransform) : { x: 0, y: 0 };

  return (
    <>
      <PageHeader
        eyebrow="Atur & unduh"
        title="Geser foto sampai pas."
        description="Klik slot di pratinjau lalu geser fotonya. Gunakan pengatur di samping untuk hasil yang lebih presisi."
        backTo={`/booth/${frame.id}`}
        backLabel="Ambil foto lagi"
      />

      <section className="wrap grid items-start gap-8 py-8 sm:py-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="card p-4 sm:p-6">
          <div className="mx-auto w-fit max-w-full">
            <div className="relative inline-block max-w-full">
              <canvas
                ref={canvasRef}
                className="block h-auto max-h-[60dvh] w-auto max-w-full touch-none rounded-xl lg:max-h-none"
                style={{ cursor: selectedSlot ? 'grab' : 'default' }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                aria-label="Pratinjau strip yang bisa digeser"
              />
              {selectedSlot && (
                <div
                  className="pointer-events-none absolute rounded-md border-2 border-dashed border-accent"
                  style={{
                    left: `${(selectedSlot.x / frame.width) * 100}%`,
                    top: `${(selectedSlot.y / frame.height) * 100}%`,
                    width: `${(selectedSlot.w / frame.width) * 100}%`,
                    height: `${(selectedSlot.h / frame.height) * 100}%`,
                  }}
                  aria-hidden="true"
                />
              )}
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-muted">
            {ready ? 'Klik slot lalu geser untuk mengatur posisi foto.' : 'Menyiapkan pratinjau…'}
          </p>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20">
          <div className="card p-5">
            <p className="label">Pilih slot</p>
            <div className="flex flex-wrap gap-2">
              {frame.slots.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setSelectedId(slot.id)}
                  className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition-colors ${
                    selectedId === slot.id
                      ? 'border-accent-strong bg-accent-strong text-white'
                      : 'border-line bg-paper hover:bg-surface'
                  }`}
                >
                  Foto {slot.photoIndex + 1}
                </button>
              ))}
            </div>

            {selectedSlot && (
              <div className="mt-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="zoom" className="text-sm font-semibold">
                      Perbesar
                    </label>
                    <span className="text-xs text-muted">{selectedTransform.scale.toFixed(2)}×</span>
                  </div>
                  <input
                    id="zoom"
                    type="range"
                    min={1}
                    max={3}
                    step={0.01}
                    value={selectedTransform.scale}
                    onChange={(event) => updateSelected({ scale: Number(event.target.value) })}
                    className="mt-2 w-full accent-[var(--color-accent)]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="offset-x" className="text-sm font-semibold">
                      Geser horizontal
                    </label>
                    <span className="text-xs text-muted">{selectedTransform.offsetX.toFixed(2)}</span>
                  </div>
                  <input
                    id="offset-x"
                    type="range"
                    min={-1}
                    max={1}
                    step={0.01}
                    value={selectedTransform.offsetX}
                    disabled={overflow.x === 0}
                    onChange={(event) => updateSelected({ offsetX: Number(event.target.value) })}
                    className="mt-2 w-full accent-[var(--color-accent)] disabled:opacity-40"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="offset-y" className="text-sm font-semibold">
                      Geser vertikal
                    </label>
                    <span className="text-xs text-muted">{selectedTransform.offsetY.toFixed(2)}</span>
                  </div>
                  <input
                    id="offset-y"
                    type="range"
                    min={-1}
                    max={1}
                    step={0.01}
                    value={selectedTransform.offsetY}
                    disabled={overflow.y === 0}
                    onChange={(event) => updateSelected({ offsetY: Number(event.target.value) })}
                    className="mt-2 w-full accent-[var(--color-accent)] disabled:opacity-40"
                  />
                </div>

                <button
                  type="button"
                  className="btn-secondary w-full"
                  onClick={() => updateSelected({ ...DEFAULT_TRANSFORM })}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  Reset slot ini
                </button>
              </div>
            )}
          </div>

          {live && (
            <div className="card p-5">
              <p className="label">Format unduhan</p>
              <div className="grid grid-cols-2 gap-2">
                {(['live', 'photo'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={format === value}
                    onClick={() => setFormat(value)}
                    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
                      format === value
                        ? 'border-accent-strong bg-accent-strong text-white'
                        : 'border-line bg-paper hover:bg-surface'
                    }`}
                  >
                    {value === 'live' ? (
                      <Film size={16} aria-hidden="true" />
                    ) : (
                      <ImageIcon size={16} aria-hidden="true" />
                    )}
                    {value === 'live' ? 'Live' : 'Foto'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn-secondary mt-3 w-full"
                onClick={() => setLivePlaying((value) => !value)}
              >
                {livePlaying ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                {livePlaying ? 'Jeda pratinjau' : 'Putar pratinjau live'}
              </button>
            </div>
          )}

          <div className="card p-5">
            <label htmlFor="file-name" className="label">
              Nama file
            </label>
            <div className="flex items-center gap-2">
              <input
                id="file-name"
                type="text"
                className="field"
                value={fileName}
                placeholder={defaultName}
                maxLength={100}
                autoComplete="off"
                onChange={(event) => setFileName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && ready && !downloading) void download();
                }}
              />
              <span className="shrink-0 text-sm font-semibold text-muted">.{extension}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => void download()}
            disabled={downloading || !ready}
          >
            <Download size={18} aria-hidden="true" />
            {downloading
              ? format === 'live'
                ? 'Merekam video…'
                : 'Menyiapkan…'
              : format === 'live' && live
                ? 'Unduh Live'
                : 'Unduh PNG'}
          </button>
          {downloadError && (
            <p role="alert" className="text-sm font-semibold text-accent-strong">
              {downloadError}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-secondary" onClick={() => navigate(`/booth/${frame.id}`)}>
              <ArrowLeft size={16} aria-hidden="true" />
              Ganti foto
            </button>
            <button type="button" className="btn-secondary" onClick={() => navigate('/templates')}>
              Ganti frame
            </button>
          </div>

          <p className="flex items-start gap-2 rounded-xl bg-surface/70 px-4 py-3 text-xs text-muted">
            <ShieldCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-moss" />
            Unduhan dibuat di browser pada resolusi asli frame ({frame.width}×{frame.height} px).
          </p>
        </aside>
      </section>
    </>
  );
}