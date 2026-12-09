import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  backTo?: string;
  backLabel?: string;
  action?: React.ReactNode;
}

export function PageHeader({ eyebrow, title, description, backTo, backLabel, action }: PageHeaderProps) {
  return (
    <div className="border-b border-line bg-cream">
      <div className="wrap py-8 sm:py-10">
        {backTo && (
          <Link
            to={backTo}
            className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"
          >
            <ChevronLeft /> {backLabel ?? 'Kembali'}
          </Link>
        )}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
            <h1 className="text-balance font-display text-3xl font-bold leading-tight sm:text-4xl">
              {title}
            </h1>
            {description && <p className="mt-2 text-pretty text-base text-muted">{description}</p>}
          </div>
          {action}
        </div>
      </div>
    </div>
  );
}
