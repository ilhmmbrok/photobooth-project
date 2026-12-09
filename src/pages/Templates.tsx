import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ImagePlus, Search, SlidersHorizontal } from 'lucide-react';
import type { FrameMeta, FrameSize } from '../types';
import { useBuiltinFrames, useCustomFrames } from '../hooks/useFrames';
import { FrameCard } from '../components/catalog/FrameCard';
import { PageHeader } from '../components/layout/PageHeader';

const SIZE_LABEL: Record<FrameSize, string> = {
  '1:3': '1:3 · photostrip',
  '2:3': '2:3 · 4×6',
  A5: 'A5',
  A4: 'A4 / A3',
  custom: 'Custom',
};

function SkeletonCard() {
  return (
    <div className="card overflow-hidden">
      <div className="h-64 animate-pulse bg-surface" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-2/3 animate-pulse rounded bg-surface" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-surface" />
        <div className="h-11 w-full animate-pulse rounded-full bg-surface" />
      </div>
    </div>
  );
}

function filterFrames(frames: FrameMeta[], query: string, size: string, count: string): FrameMeta[] {
  const needle = query.trim().toLowerCase();
  return frames.filter((frame) => {
    if (size !== 'all' && frame.size !== size) return false;
    if (count !== 'all' && frame.photoCount !== Number(count)) return false;
    if (!needle) return true;
    return (
      frame.name.toLowerCase().includes(needle) ||
      frame.tags.some((tag) => tag.toLowerCase().includes(needle))
    );
  });
}

export function Templates() {
  const { frames: builtin, loading: loadingBuiltin } = useBuiltinFrames();
  const { frames: custom, loading: loadingCustom } = useCustomFrames();
  const [query, setQuery] = useState('');
  const [size, setSize] = useState('all');
  const [count, setCount] = useState('all');

  const all = useMemo(() => [...custom, ...builtin], [custom, builtin]);
  const visible = useMemo(() => filterFrames(all, query, size, count), [all, query, size, count]);

  const sizes = useMemo(() => {
    const set = new Set(all.map((frame) => frame.size));
    return Array.from(set);
  }, [all]);

  const counts = useMemo(() => {
    const set = new Set(all.map((frame) => frame.photoCount));
    return Array.from(set).sort((a, b) => a - b);
  }, [all]);

  const loading = loadingBuiltin || loadingCustom;
  const hasFilter = query.trim() !== '' || size !== 'all' || count !== 'all';

  return (
    <>
      <PageHeader
        eyebrow="Katalog template"
        title="Pilih frame, lalu mulai jepret."
        description="Semua frame berjalan di browser. Pilih frame bawaan atau buat frame custom sendiri dari PNG."
        action={
          <Link to="/frame-editor" className="btn-primary">
            <ImagePlus size={18} aria-hidden="true" />
            Buat frame
          </Link>
        }
      />

      <section className="wrap py-8 sm:py-10">
        <div className="card p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-[1.6fr_1fr_1fr_auto]">
            <label className="relative block">
              <span className="sr-only">Cari frame</span>
              <Search
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari nama atau tag…"
                className="field pl-10"
              />
            </label>

            <label className="block">
              <span className="sr-only">Filter ukuran</span>
              <select className="field" value={size} onChange={(event) => setSize(event.target.value)}>
                <option value="all">Semua ukuran</option>
                {sizes.map((value) => (
                  <option key={value} value={value}>
                    {SIZE_LABEL[value]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="sr-only">Filter jumlah foto</span>
              <select className="field" value={count} onChange={(event) => setCount(event.target.value)}>
                <option value="all">Semua jumlah foto</option>
                {counts.map((value) => (
                  <option key={value} value={value}>
                    {value} foto
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setQuery('');
                setSize('all');
                setCount('all');
              }}
              disabled={!hasFilter}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-muted" role="status" aria-live="polite">
            {loading ? 'Memuat frame…' : `${visible.length} frame tersedia`}
          </p>
          {custom.length > 0 && (
            <p className="text-sm text-muted">{custom.length} frame buatanmu</p>
          )}
        </div>

        {loading ? (
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="card mt-4 flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
            <div className="grid size-14 place-items-center rounded-full bg-surface text-accent">
              <ImagePlus size={24} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold">
                {all.length === 0 ? 'Belum ada frame' : 'Tidak ada frame yang cocok'}
              </h2>
              <p className="mt-1 max-w-md text-sm text-muted">
                {all.length === 0
                  ? 'Tambahkan PNG ke public/frames lalu jalankan npm run frames:index, atau buat frame custom sekarang.'
                  : 'Coba hapus filter atau gunakan kata kunci lain.'}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/frame-editor" className="btn-primary">
                Buat frame custom
              </Link>
              {hasFilter && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setQuery('');
                    setSize('all');
                    setCount('all');
                  }}
                >
                  Reset filter
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((frame) => (
              <FrameCard key={frame.id} frame={frame} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
