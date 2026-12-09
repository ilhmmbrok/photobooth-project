import { Link } from 'react-router-dom';
import { ArrowUpRight, Pencil } from 'lucide-react';
import type { FrameMeta } from '../../types';
import { StripCanvas } from '../StripCanvas';
import { DEMO_PHOTO_URLS } from '../../data/demo';

export function FrameCard({ frame }: { frame: FrameMeta }) {
  const customId = frame.source === 'custom' ? frame.id.slice('custom:'.length) : null;

  return (
    <article className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-lift">
      <div className="relative flex items-start justify-center bg-surface/70 p-5">
        <div className="w-full max-w-[190px] overflow-hidden rounded-lg shadow-lift transition-transform duration-300 group-hover:-translate-y-0.5">
          <StripCanvas
            frame={frame}
            photoUrls={DEMO_PHOTO_URLS}
            maxSize={380}
            alt={`Contoh strip ${frame.name}`}
          />
        </div>
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          <span className="badge bg-ink text-white">{frame.size}</span>
          <span className="badge bg-paper/90 text-ink">{frame.photoCount} foto</span>
        </div>
        {frame.source === 'custom' && (
          <span className="badge absolute right-4 top-4 bg-accent-strong text-white">Frame saya</span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-bold leading-tight">{frame.name}</h3>
        <p className="mt-1 line-clamp-1 text-sm text-muted">
          {frame.tags.length > 0
            ? frame.tags.map((tag) => `#${tag}`).join(' · ')
            : frame.source === 'custom'
              ? 'Frame buatanmu'
              : 'Frame original'}
        </p>

        <div className="mt-4 flex gap-2">
          <Link to={`/booth/${frame.id}`} className="btn-primary flex-1">
            Mulai foto
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          {customId && (
            <Link
              to={`/frame-editor/${customId}`}
              className="btn-secondary px-3"
              aria-label={`Edit frame ${frame.name}`}
            >
              <Pencil size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
