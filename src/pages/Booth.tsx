import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Camera, ImagePlus, RotateCcw, ShieldCheck } from 'lucide-react';
import { DEFAULT_TRANSFORM, type FrameMeta, type LiveCapture } from '../types';
import { getFrameById } from '../lib/frames';
import { useBooth } from '../context/boothStore';
import { PageHeader } from '../components/layout/PageHeader';
import { CameraCapture } from '../components/booth/CameraCapture';
import { UploadCapture } from '../components/booth/UploadCapture';
import { StripCanvas } from '../components/StripCanvas';

export function Booth() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { setPending } = useBooth();

  const [state, setState] = useState<{ id: string; frame: FrameMeta | null; loading: boolean }>({
    id: '',
    frame: null,
    loading: true,
  });
  const [mode, setMode] = useState<'camera' | 'upload'>('camera');
  const [captured, setCaptured] = useState<string[] | null>(null);
  const [capturedLive, setCapturedLive] = useState<LiveCapture | null>(null);

  useEffect(() => {
    let alive = true;
    getFrameById(id)
      .then((result) => {
        if (alive) setState({ id, frame: result, loading: false });
      })
      .catch(() => {
        if (alive) setState({ id, frame: null, loading: false });
      });
    return () => {
      alive = false;
    };
  }, [id]);

  const loading = state.id !== id || state.loading;
  const frame = state.id === id ? state.frame : null;

  const normalizedPhotos = useMemo(() => {
    if (!frame || !captured || captured.length === 0) return [];
    return Array.from({ length: frame.photoCount }, (_, index) => captured[index % captured.length]);
  }, [frame, captured]);

  const proceed = () => {
    if (!frame || normalizedPhotos.length === 0) return;
    const transforms = Object.fromEntries(
      frame.slots.map((slot) => [slot.id, { ...DEFAULT_TRANSFORM }]),
    );
    const live =
      capturedLive && capturedLive.clips.length > 0
        ? {
            mirrored: capturedLive.mirrored,
            clips: Array.from(
              { length: frame.photoCount },
              (_, index) => capturedLive.clips[index % capturedLive.clips.length],
            ),
          }
        : undefined;
    setPending({ frame, photos: normalizedPhotos, transforms, live });
    navigate('/result');
  };

  if (loading) {
    return (
      <div className="wrap py-20">
        <div className="card mx-auto flex max-w-lg flex-col items-center gap-4 p-10 text-center">
          <div className="size-10 animate-spin rounded-full border-4 border-surface border-t-accent" />
          <p className="text-sm font-semibold text-muted">Menyiapkan frame…</p>
        </div>
      </div>
    );
  }

  if (!frame) {
    return (
      <div className="wrap py-20">
        <div className="card mx-auto max-w-lg p-10 text-center">
          <h1 className="font-display text-2xl font-bold">Frame tidak ditemukan</h1>
          <p className="mt-2 text-sm text-muted">
            Frame ini mungkin sudah dihapus atau tautannya salah.
          </p>
          <Link to="/templates" className="btn-primary mt-6">
            Kembali ke katalog
          </Link>
        </div>
      </div>
    );
  }

  const privacyNote = (
    <p className="flex items-start gap-2 rounded-xl bg-surface/70 px-4 py-3 text-xs text-muted">
      <ShieldCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-moss" />
      Foto hanya ada di perangkatmu. Tidak ada yang diunggah ke server.
    </p>
  );

  return (
    <>
      <PageHeader
        eyebrow={`${frame.size} · ${frame.photoCount} foto`}
        title={captured ? 'Cek hasil jepretan.' : `Siap foto dengan ${frame.name}.`}
        description={
          captured
            ? 'Kalau sudah pas, lanjut atur posisi foto di tiap slot lalu unduh.'
            : 'Gunakan kamera atau unggah foto. Semua diproses di perangkatmu.'
        }
        backTo="/templates"
        backLabel="Katalog template"
      />

      <section
        className={`wrap grid gap-8 py-8 sm:py-10 ${
          captured ? 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]' : ''
        }`}
      >
        <div className={captured ? '' : 'mx-auto w-full max-w-5xl'}>
          {captured ? (
            <div className="card p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">
                  Foto terpilih{capturedLive ? ' · Live' : ''}
                </h2>
                <button
                  type="button"
                  className="btn-ghost min-h-9 px-3 text-sm"
                  onClick={() => {
                    setCaptured(null);
                    setCapturedLive(null);
                  }}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  Ambil ulang
                </button>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {captured.map((photo, index) => (
                  <img
                    key={index}
                    src={photo}
                    alt={`Foto ${index + 1}`}
                    className="aspect-[4/3] w-full rounded-lg object-cover"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              <div
                className="mb-4 inline-flex rounded-full border border-line bg-paper p-1"
                role="tablist"
                aria-label="Sumber foto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'camera'}
                  className={`inline-flex min-h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
                    mode === 'camera' ? 'bg-ink text-white' : 'text-ink-soft hover:bg-surface'
                  }`}
                  onClick={() => setMode('camera')}
                >
                  <Camera size={16} aria-hidden="true" />
                  Kamera
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'upload'}
                  className={`inline-flex min-h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
                    mode === 'upload' ? 'bg-ink text-white' : 'text-ink-soft hover:bg-surface'
                  }`}
                  onClick={() => setMode('upload')}
                >
                  <ImagePlus size={16} aria-hidden="true" />
                  Unggah
                </button>
              </div>

              {mode === 'camera' ? (
                <CameraCapture
                  photoCount={frame.photoCount}
                  onDone={(photos, live) => {
                    setCaptured(photos);
                    setCapturedLive(live ?? null);
                  }}
                  onUseUpload={() => setMode('upload')}
                />
              ) : (
                <UploadCapture
                  photoCount={frame.photoCount}
                  onDone={(photos) => {
                    setCaptured(photos);
                    setCapturedLive(null);
                  }}
                />
              )}

              <div className="mt-4">{privacyNote}</div>
            </>
          )}
        </div>

        {captured && (
          <aside className="space-y-4">
            <div className="card p-5">
              <p className="label">Pratinjau strip</p>
              <div className="mx-auto mt-2 w-full max-w-[220px] overflow-hidden rounded-xl bg-surface p-3">
                <StripCanvas
                  frame={frame}
                  photoUrls={normalizedPhotos}
                  maxSize={Math.max(frame.width, frame.height)}
                  alt={`Pratinjau ${frame.name}`}
                />
              </div>
              <dl className="mt-4 space-y-1.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Frame</dt>
                  <dd className="font-semibold">{frame.name}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Ukuran</dt>
                  <dd className="font-semibold">{frame.size}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Jumlah foto</dt>
                  <dd className="font-semibold">{frame.photoCount}</dd>
                </div>
              </dl>
            </div>

            <button type="button" className="btn-primary w-full" onClick={proceed}>
              Atur posisi & unduh
            </button>

            {privacyNote}
          </aside>
        )}
      </section>
    </>
  );
}