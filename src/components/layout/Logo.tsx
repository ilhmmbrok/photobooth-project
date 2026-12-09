import { Link } from 'react-router-dom';

export function Logo({ className = 'text-ink' }: { className?: string }) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-2.5 rounded-md font-display text-xl font-bold tracking-tight ${className}`}
      aria-label="Cekrek — ke beranda"
    >
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true" fill="none">
        <rect x="1.5" y="7.5" width="29" height="21" rx="6" fill="currentColor" />
        <circle cx="16" cy="18" r="7" fill="#e4552b" />
        <circle cx="16" cy="18" r="3.4" fill="var(--color-cream)" />
        <rect x="11" y="4" width="10" height="5" rx="2" fill="currentColor" />
        <circle cx="25" cy="12" r="1.4" fill="var(--color-cream)" />
      </svg>
      <span>
        Cekrek<span className="text-accent">.</span>
      </span>
    </Link>
  );
}
