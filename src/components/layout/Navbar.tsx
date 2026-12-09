import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Logo } from './Logo';

const links = [
  { to: '/templates', label: 'Template' },
  { to: '/#cara-kerja', label: 'Cara kerja' },
  { to: '/frame-editor', label: 'Buat frame' },
];

// Jarak scroll (px) sebelum navbar berubah jadi pill
const SCROLL_THRESHOLD = 12;

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(
    () => typeof window !== 'undefined' && window.scrollY > SCROLL_THRESHOLD,
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    // Tinggi tetap h-16 supaya layout halaman tidak bergeser saat navbar berubah bentuk
    <header className="sticky top-0 z-50 h-16 shrink-0">
      <div
        className={`absolute inset-x-0 top-0 transition-[padding] duration-300 ease-out ${
          scrolled ? 'px-4 pt-3' : 'px-0 pt-0'
        }`}
      >
        <div
          className={`mx-auto w-full border backdrop-blur-md transition-all duration-300 ease-out ${
            scrolled
              ? 'max-w-[48rem] rounded-[28px] border-line bg-paper/80 shadow-lift'
              : 'max-w-[100%] rounded-[0px] border-transparent bg-cream/85 shadow-[0_1px_0_0_var(--color-line)]'
          }`}
        >
          <div
            className={`mx-auto flex items-center justify-between gap-4 transition-all duration-300 ease-out ${
              scrolled ? 'h-14 max-w-[100%] pl-5 pr-2.5' : 'h-16 max-w-6xl px-5 sm:px-8'
            }`}
          >
            <Logo />

            <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
              {links.map((link) =>
                link.to.startsWith('/#') ? (
                  <a
                    key={link.to}
                    href={link.to}
                    className="rounded-full px-4 py-2 text-sm font-semibold text-ink-soft transition-colors hover:bg-surface"
                  >
                    {link.label}
                  </a>
                ) : (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    className={({ isActive }) =>
                      `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                        isActive ? 'bg-surface text-ink' : 'text-ink-soft hover:bg-surface'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                ),
              )}
            </nav>

            <div className="hidden items-center gap-2 md:flex">
              <Link to="/templates" className="btn-primary">
                Mulai foto
              </Link>
            </div>

            <button
              type="button"
              className="grid size-11 place-items-center md:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Tutup menu' : 'Buka menu'}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {open && (
          <div
            id="mobile-menu"
            className={`md:hidden ${
              scrolled
                ? 'mx-auto mt-2 max-w-[48rem] rounded-3xl border border-line bg-paper/95 shadow-float backdrop-blur-md'
                : 'border-t border-line bg-cream'
            }`}
          >
            <nav className="wrap flex flex-col gap-1 py-4" aria-label="Navigasi seluler">
              {links.map((link) =>
                link.to.startsWith('/#') ? (
                  <a
                    key={link.to}
                    href={link.to}
                    className="rounded-xl px-4 py-3 text-base font-semibold text-ink hover:bg-surface"
                    onClick={() => setOpen(false)}
                  >
                    {link.label}
                  </a>
                ) : (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    className={({ isActive }) =>
                      `rounded-xl px-4 py-3 text-base font-semibold ${
                        isActive ? 'bg-surface text-ink' : 'text-ink-soft hover:bg-surface'
                      }`
                    }
                    onClick={() => setOpen(false)}
                  >
                    {link.label}
                  </NavLink>
                ),
              )}
              <Link to="/templates" className="btn-primary mt-2 w-full" onClick={() => setOpen(false)}>
                Mulai foto
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}