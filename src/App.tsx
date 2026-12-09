import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { BoothProvider } from './context/BoothContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Home } from './pages/Home';
import { Templates } from './pages/Templates';
import { Booth } from './pages/Booth';
import { Result } from './pages/Result';
import { FrameEditor } from './pages/FrameEditor';

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function NotFound() {
  return (
    <div className="wrap py-20">
      <div className="card mx-auto max-w-lg p-10 text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-2 font-display text-3xl font-bold">Halaman tidak ditemukan.</h1>
        <p className="mt-2 text-sm text-muted">Tautannya mungkin salah atau halaman sudah dipindah.</p>
        <Link to="/" className="btn-primary mt-6">
          Kembali ke beranda
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <BoothProvider>
        <ScrollManager />
        <div className="flex min-h-dvh flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/templates" element={<Templates />} />
              <Route path="/booth/:id" element={<Booth />} />
              <Route path="/result" element={<Result />} />
              <Route path="/frame-editor" element={<FrameEditor />} />
              <Route path="/frame-editor/:id" element={<FrameEditor />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BoothProvider>
    </BrowserRouter>
  );
}
