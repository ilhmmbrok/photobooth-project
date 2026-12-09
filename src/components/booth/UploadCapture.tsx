import { useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { fileToDataURL } from '../../lib/image';

interface UploadCaptureProps {
  photoCount: number;
  onDone: (photos: string[]) => void;
}

export function UploadCapture({ photoCount, onDone }: UploadCaptureProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setReading(true);
    setError(null);
    try {
      const accepted = Array.from(files).filter((file) => file.type.startsWith('image/'));
      if (accepted.length === 0) {
        setError('Pilih file gambar (JPG, PNG, atau WebP).');
        return;
      }
      const urls = await Promise.all(accepted.map((file) => fileToDataURL(file)));
      setPhotos((current) => [...current, ...urls].slice(0, photoCount));
    } catch {
      setError('Gagal membaca foto. Coba file lain.');
    } finally {
      setReading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div
        className="card flex flex-col items-center justify-center border-dashed px-6 py-12 text-center"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void handleFiles(event.dataTransfer.files);
        }}
      >
        <div className="grid size-14 place-items-center rounded-full bg-surface text-accent">
          <ImagePlus size={24} aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-display text-xl font-bold">Unggah foto dari perangkat</h2>
        <p className="mt-1 max-w-sm text-sm text-muted">
          Pilih {photoCount} foto untuk mengisi strip. Bisa juga kurang dari {photoCount} — foto akan
          dipakai bergiliran.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(event) => void handleFiles(event.target.files)}
        />
        <button
          type="button"
          className="btn-primary mt-5"
          onClick={() => inputRef.current?.click()}
          disabled={reading}
        >
          <Upload size={18} aria-hidden="true" />
          {reading ? 'Membaca foto…' : 'Pilih foto'}
        </button>
        <p className="mt-3 text-xs text-muted">Foto tidak diunggah ke server mana pun.</p>
      </div>

      {error && (
        <p className="rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-sm font-medium text-accent-strong">
          {error}
        </p>
      )}

      {photos.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <p className="label mb-0">Foto terpilih ({photos.length})</p>
            <button
              type="button"
              className="text-sm font-semibold text-muted hover:text-accent-strong"
              onClick={() => setPhotos([])}
            >
              Hapus semua
            </button>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {photos.map((photo, index) => (
              <div key={`${photo.slice(0, 24)}-${index}`} className="group relative">
                <img
                  src={photo}
                  alt={`Foto ${index + 1}`}
                  className="aspect-[4/3] w-full rounded-lg object-cover"
                />
                <button
                  type="button"
                  className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80"
                  onClick={() => setPhotos((current) => current.filter((_, i) => i !== index))}
                  aria-label={`Hapus foto ${index + 1}`}
                >
                  <Trash2 size={13} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          className="btn-primary"
          disabled={photos.length === 0}
          onClick={() => onDone(photos)}
        >
          Lanjut atur posisi
        </button>
      </div>
    </div>
  );
}
