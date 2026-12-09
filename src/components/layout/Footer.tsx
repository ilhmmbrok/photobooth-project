import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Logo } from './Logo';
import { DEMO_PHOTO_CREDIT } from '../../data/demo';

export function Footer() {
  return (
    <footer className="border-t border-line bg-ink text-cream">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo className="text-cream" />
          <p className="mt-4 text-sm leading-relaxed text-cream/70">
            Photobooth digital dengan frame custom. Pilih frame, jepret atau unggah foto, atur
            posisi, lalu unduh photostrip. Semua diproses di perangkat.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-cream/80">
            <ShieldCheck size={14} aria-hidden="true" />
            Tanpa unggah ke server
          </p>
        </div>

        <nav aria-label="Tautan produk">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-cream/50">
            Produk
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link className="text-cream/80 hover:text-white" to="/templates">
                Katalog template
              </Link>
            </li>
            <li>
              <Link className="text-cream/80 hover:text-white" to="/frame-editor">
                Buat frame custom
              </Link>
            </li>
            <li>
              <a className="text-cream/80 hover:text-white" href="/#cara-kerja">
                Cara kerja
              </a>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-cream/50">
            Catatan
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/70">
            <li>Tanpa akun. Tanpa iklan.</li>
            <li>Semua ukuran frame: 1:3, 2:3, A5, A4/A3.</li>
            <li>Foto hanya diproses di browser Anda.</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="wrap flex flex-col gap-2 py-5 text-xs text-cream/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Cekrek. Dibuat untuk momenmu.</p>
          <p>{DEMO_PHOTO_CREDIT} Lisensi foto mengikuti sumbernya.</p>
        </div>
      </div>
    </footer>
  );
}
