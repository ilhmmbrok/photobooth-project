import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  Download,
  ImagePlus,
  Plus,
  ScanSearch,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CustomFrameRecord, FrameMeta, FrameSize, Slot, SlotMethod } from '../types';
import { PageHeader } from '../components/layout/PageHeader';
import { SlotCanvas } from '../components/editor/SlotCanvas';
import { StripCanvas } from '../components/StripCanvas';
import { DEMO_PHOTO_URLS } from '../data/demo';
import { createSlot, detectSlots, inferSize, normalizeSlots, photoCountFromSlots } from '../lib/slots';
import { blobToDataURL, downloadBlob, loadImage, uid } from '../lib/image';
import { getCustomFrameRecord, saveCustomFrameRecord, deleteCustomFrameRecord } from '../lib/storage';
import { buildFrameBundle, parseFrameBundle } from '../lib/exportImport';
import { titleFromFile } from '../lib/frames';

const SIZE_OPTIONS: Array<{ value: FrameSize; label: string }> = [
  { value: '1:3', label: '1:3 · photostrip 600×1800' },
  { value: '2:3', label: '2:3 · 4×6 1200×1800' },
  { value: 'A5', label: 'A5 · 1748×2480' },
  { value: 'A4', label: 'A4 / A3 · 2480×3508' },
  { value: 'custom', label: 'Custom (mengikuti gambar)' },
];

interface Message {
  type: 'ok' | 'err' | 'info';
  text: string;
}

function parseTags(value: string): string[] {
  return value
    .split(',')
    .map((tag) => tag.trim().replace(/^#/, ''))
    .filter(Boolean)
    .slice(0, 8);
}

export function FrameEditor() {
  const { id: editingId } = useParams();
  const navigate = useNavigate();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [size, setSize] = useState<FrameSize>('1:3');
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hasAlpha, setHasAlpha] = useState(false);
  const [method, setMethod] = useState<SlotMethod>('none');
  const [detecting, setDetecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editingRecord, setEditingRecord] = useState<CustomFrameRecord | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    if (!editingId) return;
    let alive = true;
    getCustomFrameRecord(editingId)
      .then(async (record) => {
        if (!alive) return;
        if (!record) {
          setMessage({ type: 'err', text: 'Frame tidak ditemukan di perangkat ini.' });
          return;
        }
        try {
          const dataUrl = await blobToDataURL(record.imageBlob);
          const img = await loadImage(dataUrl);
          if (!alive) return;
          setEditingRecord(record);
          setImage(img);
          setImageUrl(dataUrl);
          setImageBlob(record.imageBlob);
          setWidth(record.width);
          setHeight(record.height);
          setSize(record.size);
          setSlots(record.slots);
          setHasAlpha(record.hasAlpha);
          setMethod(record.method);
          setName(record.name);
          setTagsText(record.tags.join(', '));
          setSelectedId(record.slots[0]?.id ?? null);
          setMessage(null);
        } catch {
          if (alive) setMessage({ type: 'err', text: 'Gagal memuat gambar frame.' });
        }
      })
      .catch(() => {
        if (alive) setMessage({ type: 'err', text: 'Gagal membaca frame dari penyimpanan.' });
      });
    return () => {
      alive = false;
    };
  }, [editingId]);

  const runDetection = (img: HTMLImageElement) => {
    setDetecting(true);
    // Beri kesempatan UI menyatakan status sebelum kerja sinkron.
    window.setTimeout(() => {
      try {
        const detection = detectSlots(img);
        setSlots(detection.slots);
        setHasAlpha(detection.hasAlpha);
        setMethod(detection.method);
        setSelectedId(detection.slots[0]?.id ?? null);
        if (detection.slots.length === 0) {
          setMessage({
            type: 'info',
            text: 'Tidak ada slot terdeteksi. Tambahkan slot manual, atau pakai PNG dengan area transparan.',
          });
        } else {
          setMessage({
            type: 'ok',
            text: `${detection.slots.length} slot terdeteksi otomatis. Sesuaikan bila perlu.`,
          });
        }
      } finally {
        setDetecting(false);
      }
    }, 30);
  };

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'err', text: 'Pilih file gambar (PNG, JPG, atau WebP).' });
      return;
    }
    try {
      const dataUrl = await blobToDataURL(file);
      const img = await loadImage(dataUrl);
      setImage(img);
      setImageUrl(dataUrl);
      setImageBlob(file);
      setWidth(img.naturalWidth);
      setHeight(img.naturalHeight);
      setSize(inferSize(img.naturalWidth, img.naturalHeight));
      if (!name.trim()) setName(titleFromFile(file.name));
      if (file.size > 20 * 1024 * 1024) {
        setMessage({ type: 'info', text: 'File lebih dari 20 MB. Sebaiknya gunakan gambar yang lebih kecil.' });
      } else {
        setMessage(null);
      }
      runDetection(img);
    } catch {
      setMessage({ type: 'err', text: 'Gagal membaca gambar. Coba file lain.' });
    }
  };

  const redetect = () => {
    if (!image) return;
    runDetection(image);
  };

  const updateSlot = (id: string, patch: Partial<Slot>) => {
    setSlots((current) =>
      normalizeSlots(
        current.map((slot) => (slot.id === id ? { ...slot, ...patch } : slot)),
        width,
        height,
      ),
    );
  };

  const addSlot = () => {
    const slot = createSlot({
      photoIndex: slots.length,
      x: Math.round(width * 0.1),
      y: Math.round(height * 0.1),
      w: Math.round(width * 0.8),
      h: Math.round(height * 0.2),
    });
    setSlots((current) => [...current, slot]);
    setSelectedId(slot.id);
  };

  const duplicateSlot = () => {
    const selected = slots.find((slot) => slot.id === selectedId);
    if (!selected) return;
    const copy = createSlot({
      photoIndex: selected.photoIndex,
      rotation: selected.rotation,
      w: selected.w,
      h: selected.h,
      x: Math.min(width - selected.w, selected.x + 16),
      y: Math.min(height - selected.h, selected.y + 16),
    });
    setSlots((current) => [...current, copy]);
    setSelectedId(copy.id);
  };

  const removeSlot = (id: string) => {
    setSlots((current) => current.filter((slot) => slot.id !== id));
    setSelectedId((current) => (current === id ? null : current));
  };

  const previewFrame: FrameMeta | null = useMemo(() => {
    if (!image || !imageUrl || width <= 0 || height <= 0) return null;
    return {
      id: editingRecord ? `custom:${editingRecord.id}` : 'preview',
      name: name.trim() || 'Frame baru',
      tags: parseTags(tagsText),
      width,
      height,
      size,
      slots,
      photoCount: photoCountFromSlots(slots),
      source: 'custom',
      image,
      imageUrl,
      hasAlpha,
      method,
    };
  }, [image, imageUrl, width, height, size, slots, name, tagsText, hasAlpha, method, editingRecord]);

  const buildRecord = (): CustomFrameRecord | null => {
    if (!imageBlob || width <= 0 || height <= 0 || slots.length === 0) return null;
    const now = Date.now();
    return {
      id: editingRecord?.id ?? uid('frame'),
      name: (name.trim() || 'Frame baru').slice(0, 80),
      tags: parseTags(tagsText),
      description: editingRecord?.description,
      width,
      height,
      size,
      slots: normalizeSlots(slots, width, height),
      imageBlob,
      hasAlpha,
      method,
      createdAt: editingRecord?.createdAt ?? now,
      updatedAt: now,
    };
  };

  const save = async () => {
    if (!imageBlob) {
      setMessage({ type: 'err', text: 'Unggah gambar frame terlebih dahulu.' });
      return;
    }
    if (slots.length === 0) {
      setMessage({ type: 'err', text: 'Tambahkan minimal satu slot foto.' });
      return;
    }
    const record = buildRecord();
    if (!record) {
      setMessage({ type: 'err', text: 'Data frame belum lengkap.' });
      return;
    }
    setSaving(true);
    try {
      await saveCustomFrameRecord(record);
      setEditingRecord(record);
      setMessage({ type: 'ok', text: 'Frame disimpan di perangkat ini.' });
      navigate('/templates');
    } catch {
      setMessage({ type: 'err', text: 'Gagal menyimpan frame. Coba lagi.' });
    } finally {
      setSaving(false);
    }
  };

  const removeFrame = async () => {
    if (!editingRecord) return;
    const confirmed = window.confirm(
      `Hapus frame “${editingRecord.name}” dari perangkat ini? Tindakan ini tidak bisa dibatalkan.`,
    );
    if (!confirmed) return;
    setDeleting(true);
    try {
      await deleteCustomFrameRecord(editingRecord.id);
      navigate('/templates');
    } catch {
      setMessage({ type: 'err', text: 'Gagal menghapus frame. Coba lagi.' });
      setDeleting(false);
    }
  };

  const exportFrame = async () => {
    const record = buildRecord();
    if (!record) {
      setMessage({ type: 'err', text: 'Lengkapi frame sebelum mengekspor.' });
      return;
    }
    const bundle = await buildFrameBundle(record);
    downloadBlob(bundle.blob, bundle.filename);
  };

  const importFrame = async (file: File) => {
    try {
      const parsed = await parseFrameBundle(file);
      const dataUrl = await blobToDataURL(parsed.imageBlob);
      const img = await loadImage(dataUrl);
      setEditingRecord(null);
      setImage(img);
      setImageUrl(dataUrl);
      setImageBlob(parsed.imageBlob);
      setWidth(parsed.width || img.naturalWidth);
      setHeight(parsed.height || img.naturalHeight);
      setSize(parsed.size);
      setSlots(parsed.slots);
      setHasAlpha(parsed.hasAlpha);
      setMethod(parsed.method);
      setName(parsed.name);
      setTagsText(parsed.tags.join(', '));
      setSelectedId(parsed.slots[0]?.id ?? null);
      setMessage({ type: 'ok', text: 'Frame diimpor. Simpan untuk menambahkannya ke katalog.' });
    } catch (error) {
      setMessage({
        type: 'err',
        text: error instanceof Error ? error.message : 'Gagal mengimpor frame.',
      });
    }
  };

  const selectedSlot = slots.find((slot) => slot.id === selectedId) ?? null;

  return (
    <>
      <PageHeader
        eyebrow="Frame custom"
        title={editingRecord ? `Edit ${editingRecord.name}.` : 'Buat frame custom sendiri.'}
        description="Unggah PNG, deteksi slot otomatis, lalu rapikan manual. Frame disimpan di perangkatmu."
        backTo="/templates"
        backLabel="Katalog template"
        action={
          <div className="flex flex-wrap gap-2">
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Impor bundle frame Cekrek"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void importFrame(file);
                event.target.value = '';
              }}
            />
            <button type="button" className="btn-secondary" onClick={() => importInputRef.current?.click()}>
              <Upload size={16} aria-hidden="true" />
              Impor
            </button>
            <Link to="/templates" className="btn-secondary">
              <ArrowLeft size={16} aria-hidden="true" />
              Katalog
            </Link>
          </div>
        }
      />

      <section className="wrap grid gap-8 py-8 sm:py-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label="Pilih gambar frame"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
              event.target.value = '';
            }}
          />

          {!image ? (
            <div
              className="card flex flex-col items-center justify-center border-dashed px-6 py-20 text-center"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const file = event.dataTransfer.files?.[0];
                if (file) void handleFile(file);
              }}
            >
              <div className="grid size-14 place-items-center rounded-full bg-surface text-accent">
                <ImagePlus size={24} aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold">Unggah gambar frame</h2>
              <p className="mt-1 max-w-sm text-sm text-muted">
                PNG dengan area foto transparan paling akurat. Frame dengan area kotak-kotak juga
                didukung. Maks. 20 MB.
              </p>
              <button
                type="button"
                className="btn-primary mt-5"
                onClick={() => imageInputRef.current?.click()}
              >
                <Upload size={18} aria-hidden="true" />
                Pilih PNG
              </button>
            </div>
          ) : (
            <>
              <SlotCanvas
                imageUrl={imageUrl ?? ''}
                width={width}
                height={height}
                slots={slots}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onChange={setSlots}
              />

              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-secondary" onClick={redetect} disabled={detecting}>
                  <ScanSearch size={16} aria-hidden="true" />
                  {detecting ? 'Mendeteksi…' : 'Deteksi slot'}
                </button>
                <button type="button" className="btn-secondary" onClick={addSlot}>
                  <Plus size={16} aria-hidden="true" />
                  Tambah slot
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={duplicateSlot}
                  disabled={!selectedSlot}
                >
                  <Copy size={16} aria-hidden="true" />
                  Duplikat
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => selectedSlot && removeSlot(selectedSlot.id)}
                  disabled={!selectedSlot}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  Hapus
                </button>
                <button type="button" className="btn-secondary" onClick={() => imageInputRef.current?.click()}>
                  <Upload size={16} aria-hidden="true" />
                  Ganti gambar
                </button>
              </div>

              <p className="text-xs text-muted">
                Seret kotak untuk memindahkan slot. Tarik handle sudut untuk mengubah ukuran.
              </p>
            </>
          )}

          {message && (
            <p
              className={`rounded-xl px-4 py-3 text-sm font-medium ${
                message.type === 'ok'
                  ? 'bg-moss/10 text-moss'
                  : message.type === 'err'
                    ? 'bg-accent-soft text-accent-strong'
                    : 'bg-surface text-ink-soft'
              }`}
              role="status"
            >
              {message.text}
            </p>
          )}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="font-display text-lg font-bold">Detail frame</h2>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="label">Nama frame</span>
                <input
                  className="field"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Mis. Botanical Strip"
                />
              </label>
              <label className="block">
                <span className="label">Tag (pisahkan koma)</span>
                <input
                  className="field"
                  value={tagsText}
                  onChange={(event) => setTagsText(event.target.value)}
                  placeholder="wisuda, wedding, ulang tahun"
                />
              </label>
              <label className="block">
                <span className="label">Ukuran</span>
                <select className="field" value={size} onChange={(event) => setSize(event.target.value as FrameSize)}>
                  {SIZE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {previewFrame && (
              <div className="mt-4">
                <p className="label">Pratinjau</p>
                <div className="mx-auto w-full max-w-[190px] overflow-hidden rounded-xl bg-surface p-3">
                  <StripCanvas
                    frame={previewFrame}
                    photoUrls={DEMO_PHOTO_URLS}
                    maxSize={480}
                    alt={`Pratinjau ${previewFrame.name}`}
                  />
                </div>
              </div>
            )}
          </div>

          {slots.length > 0 && (
            <div className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">Semua slot</h2>
                <span className="badge bg-surface text-ink-soft">{slots.length} slot</span>
              </div>
              <div className="mt-3 space-y-2">
                {slots.map((slot, index) => (
                  <div
                    key={slot.id}
                    className={`rounded-xl border p-3 ${
                      slot.id === selectedId ? 'border-accent bg-accent-soft/40' : 'border-line'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        className="text-sm font-bold"
                        onClick={() => setSelectedId(slot.id)}
                      >
                        Slot {index + 1}
                      </button>
                      <button
                        type="button"
                        className="text-xs font-semibold text-muted hover:text-accent-strong"
                        onClick={() => removeSlot(slot.id)}
                      >
                        Hapus
                      </button>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <label className="text-xs">
                        <span className="text-muted">X</span>
                        <input
                          type="number"
                          className="field mt-0.5 px-2 py-1.5"
                          value={slot.x}
                          onChange={(event) => updateSlot(slot.id, { x: Number(event.target.value) })}
                        />
                      </label>
                      <label className="text-xs">
                        <span className="text-muted">Y</span>
                        <input
                          type="number"
                          className="field mt-0.5 px-2 py-1.5"
                          value={slot.y}
                          onChange={(event) => updateSlot(slot.id, { y: Number(event.target.value) })}
                        />
                      </label>
                      <label className="text-xs">
                        <span className="text-muted">Lebar</span>
                        <input
                          type="number"
                          className="field mt-0.5 px-2 py-1.5"
                          value={slot.w}
                          onChange={(event) => updateSlot(slot.id, { w: Number(event.target.value) })}
                        />
                      </label>
                      <label className="text-xs">
                        <span className="text-muted">Tinggi</span>
                        <input
                          type="number"
                          className="field mt-0.5 px-2 py-1.5"
                          value={slot.h}
                          onChange={(event) => updateSlot(slot.id, { h: Number(event.target.value) })}
                        />
                      </label>
                      <label className="text-xs">
                        <span className="text-muted">Foto ke</span>
                        <input
                          type="number"
                          min={1}
                          className="field mt-0.5 px-2 py-1.5"
                          value={slot.photoIndex + 1}
                          onChange={(event) =>
                            updateSlot(slot.id, { photoIndex: Math.max(0, Number(event.target.value) - 1) })
                          }
                        />
                      </label>
                      <label className="text-xs">
                        <span className="text-muted">Orientasi</span>
                        <select
                          className="field mt-0.5 px-2 py-1.5"
                          value={slot.rotation}
                          onChange={(event) =>
                            updateSlot(slot.id, { rotation: Number(event.target.value) === 90 ? 90 : 0 })
                          }
                        >
                          <option value={0}>Landscape</option>
                          <option value={90}>Portrait</option>
                        </select>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card space-y-2 p-5">
            <button
              type="button"
              className="btn-primary w-full"
              onClick={() => void save()}
              disabled={saving || !imageBlob}
            >
              {saving ? 'Menyimpan…' : editingRecord ? 'Simpan perubahan' : 'Simpan frame'}
            </button>
            <button
              type="button"
              className="btn-secondary w-full"
              onClick={() => void exportFrame()}
              disabled={!imageBlob || slots.length === 0}
            >
              <Download size={16} aria-hidden="true" />
              Ekspor .cekrek.json
            </button>
            {editingRecord && (
              <button
                type="button"
                className="btn-ghost w-full text-accent-strong hover:bg-accent-soft"
                onClick={() => void removeFrame()}
                disabled={deleting}
              >
                <Trash2 size={16} aria-hidden="true" />
                {deleting ? 'Menghapus…' : 'Hapus frame ini'}
              </button>
            )}
            <p className="pt-1 text-xs text-muted">
              Ekspor berisi gambar + konfigurasi slot, bisa dibagikan dan diimpor di perangkat lain.
            </p>
          </div>
        </aside>
      </section>
    </>
  );
}
