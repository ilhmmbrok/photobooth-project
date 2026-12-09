import { Link } from "react-router-dom";
import {
  ArrowRight,
  Camera,
  Download,
  ImagePlus,
  Layers,
  ScanSearch,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { useBuiltinFrames } from "../hooks/useFrames";
import { DEMO_PHOTO_URLS } from "../data/demo";
import { StripCanvas } from "../components/StripCanvas";

const steps = [
  {
    icon: Layers,
    title: "Pilih frame",
    text: "Ambil dari katalog atau pakai PNG buatanmu sendiri.",
  },
  {
    icon: Camera,
    title: "Jepret atau unggah",
    text: "Gunakan kamera perangkat atau pilih foto dari galeri.",
  },
  {
    icon: SlidersHorizontal,
    title: "Atur posisi",
    text: "Geser dan perbesar foto di tiap slot sampai pas.",
  },
  {
    icon: Download,
    title: "Unduh",
    text: "Simpan photostrip PNG resolusi penuh, siap dibagikan.",
  },
];

const highlights = [
  {
    icon: ImagePlus,
    title: "Frame custom",
    text: "Unggah PNG dengan area foto transparan. Slot dideteksi otomatis, lalu bisa disunting manual.",
  },
  {
    icon: ScanSearch,
    title: "Semua ukuran",
    text: "1:3, 2:3, A5, sampai A4/A3. Hasil diunduh pada resolusi asli frame.",
  },
  {
    icon: ShieldCheck,
    title: "Privasi nyata",
    text: "Foto tidak pernah dikirim ke server. Semua komposisi terjadi di perangkatmu.",
  },
];

export function Home() {
  const { frames, loading } = useBuiltinFrames();
  const heroFrame = frames[0] ?? null;

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div
          className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-accent-soft blur-3xl"
          aria-hidden="true"
        />
        <div className="wrap flex flex-col items-center py-12 text-center sm:py-16 lg:py-20">
          <div className="mx-auto max-w-2xl">
            <p className="eyebrow inline-flex items-center justify-center gap-1.5">
              <Sparkles size={14} aria-hidden="true" />
              Photobooth digital
            </p>
            <h1 className="mt-3 text-balance font-display text-4xl font-bold leading-[1.02] sm:text-5xl lg:text-6xl">
              Pose, jepret, jadi strip.
            </h1>
            <p className="mx-auto mt-5 max-w-lg text-pretty text-lg leading-relaxed text-ink-soft">
              Photobooth dengan frame buatanmu sendiri. Pilih template, ambil
              atau unggah foto, atur posisinya, lalu unduh photostrip. Semua
              diproses di browser.
            </p>

            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/templates" className="btn-primary">
                Mulai foto
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to="/frame-editor" className="btn-secondary">
                <ImagePlus size={18} aria-hidden="true" />
                Buat frame
              </Link>
            </div>

            <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold text-muted">
              <li className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  size={15}
                  className="text-moss"
                  aria-hidden="true"
                />
                Tanpa unggah ke server
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Layers size={15} className="text-accent" aria-hidden="true" />
                1:3 sampai A4/A3
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Sparkles
                  size={15}
                  className="text-accent"
                  aria-hidden="true"
                />
                Gratis, tanpa akun
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section id="cara-kerja" className="wrap scroll-mt-20 py-14 sm:py-20">
        <div className="max-w-2xl">
          <p className="eyebrow">Cara kerja</p>
          <h2 className="mt-2 text-balance font-display text-3xl font-bold sm:text-4xl">
            Empat langkah, tanpa setup.
          </h2>
          <p className="mt-3 text-pretty text-base text-muted">
            Dari frame sampai unduhan, semuanya berjalan di browser. Tidak perlu
            memasang aplikasi atau membuat akun.
          </p>
        </div>

        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <li key={step.title} className="card p-5">
                <div className="flex items-center justify-between">
                  <div className="grid size-10 place-items-center rounded-full bg-surface text-accent">
                    <Icon size={18} aria-hidden="true" />
                  </div>
                  <span
                    className="font-display text-2xl font-bold text-muted"
                    aria-hidden="true"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold">
                  {step.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {step.text}
                </p>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="border-y border-line bg-surface/50">
        <div className="wrap py-14 sm:py-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow">Frame unggulan</p>
              <h2 className="mt-2 text-balance font-display text-3xl font-bold sm:text-4xl">
                Mulai dari frame yang sudah siap.
              </h2>
              <p className="mt-3 text-pretty text-base text-muted">
                Setiap frame menyimpan konfigurasi slotnya sendiri. Tinggal
                pilih dan jepret.
              </p>
            </div>
            <Link to="/templates" className="btn-secondary shrink-0">
              Lihat semua template
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {loading
              ? Array.from({ length: 3 }).map((_, index) => (
                  <div
                    key={index}
                    className="card h-80 animate-pulse bg-paper"
                  />
                ))
              : frames.slice(0, 3).map((frame) => (
                  <article key={frame.id} className="card overflow-hidden p-5">
                    <div className="flex items-start justify-center rounded-xl bg-surface/60 p-4">
                      <div className="w-full max-w-[170px] overflow-hidden rounded-lg shadow-lift">
                        <StripCanvas
                          frame={frame}
                          photoUrls={DEMO_PHOTO_URLS}
                          maxSize={360}
                          alt={`Contoh ${frame.name}`}
                        />
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-lg font-bold">
                          {frame.name}
                        </h3>
                        <p className="text-sm text-muted">
                          {frame.size} · {frame.photoCount} foto
                        </p>
                      </div>
                      <Link
                        to={`/booth/${frame.id}`}
                        className="btn-secondary px-4"
                        aria-label={`Mulai foto dengan frame ${frame.name}`}
                      >
                        Pakai
                      </Link>
                    </div>
                  </article>
                ))}
          </div>
        </div>
      </section>

      <section className="wrap py-14 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <div>
            <p className="eyebrow">Keunggulan</p>
            <h2 className="mt-2 text-balance font-display text-3xl font-bold sm:text-4xl">
              Frame milikmu, aturanmu.
            </h2>
            <p className="mt-3 max-w-lg text-pretty text-base text-muted">
              Cekrek dibuat untuk frame custom: unggah desainmu, biarkan
              aplikasi menemukan area fotonya, lalu rapikan manual kalau perlu.
            </p>

            <ul className="mt-8 space-y-4">
              {highlights.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.title} className="flex gap-4">
                    <div className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-strong">
                      <Icon size={20} aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted">
                        {item.text}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="card bg-ink p-6 text-cream sm:p-8">
            <p className="eyebrow text-accent-soft">Contoh hasil</p>
            <h3 className="mt-2 font-display text-2xl font-bold">
              Tiga foto, satu strip.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-cream/70">
              Foto ditempatkan ke slot, digeser sampai pas, lalu frame ditumpuk
              di atasnya.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              {heroFrame ? (
                <>
                  <div className="overflow-hidden rounded-xl bg-white p-2">
                    <StripCanvas
                      frame={heroFrame}
                      photoUrls={[
                        DEMO_PHOTO_URLS[0],
                        DEMO_PHOTO_URLS[1],
                        DEMO_PHOTO_URLS[2],
                      ]}
                      maxSize={300}
                      alt="Contoh strip pertama"
                    />
                  </div>
                  <div className="overflow-hidden rounded-xl bg-white p-2">
                    <StripCanvas
                      frame={heroFrame}
                      photoUrls={[
                        DEMO_PHOTO_URLS[3],
                        DEMO_PHOTO_URLS[4],
                        DEMO_PHOTO_URLS[5],
                      ]}
                      maxSize={300}
                      alt="Contoh strip kedua"
                    />
                  </div>
                </>
              ) : (
                <div className="col-span-2 rounded-xl border border-dashed border-white/20 p-8 text-center text-sm text-cream/60">
                  Pratinjau muncul setelah frame tersedia.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="wrap pb-16 sm:pb-24">
        <div className="relative overflow-hidden rounded-[28px] bg-accent-strong px-6 py-12 text-center text-white sm:px-12 sm:py-16">
          <div
            className="pointer-events-none absolute -left-16 -top-16 size-56 rounded-full bg-white/10 blur-2xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-20 -right-10 size-64 rounded-full bg-ink/10 blur-2xl"
            aria-hidden="true"
          />
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-white">
            Siap jepret?
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl text-balance font-display text-3xl font-bold sm:text-5xl">
            Frame-mu sudah menunggu.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-white/95">
            Pilih template, ambil foto, dan unduh strip dalam hitungan menit.
            Tanpa akun, tanpa unggahan.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/templates"
              className="btn bg-white text-ink hover:bg-cream"
            >
              Mulai foto
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link
              to="/frame-editor"
              className="btn border border-white/40 text-white hover:bg-white/10"
            >
              Buat frame sendiri
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
