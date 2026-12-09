import { useEffect, useState } from 'react';
import type { FrameMeta } from '../types';
import { loadBuiltinFrames, loadCustomFrames } from '../lib/frames';

export function useBuiltinFrames() {
  const [frames, setFrames] = useState<FrameMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadBuiltinFrames()
      .then((result) => {
        if (!alive) return;
        setFrames(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!alive) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat frame.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  return { frames, loading, error };
}

export function useCustomFrames() {
  const [frames, setFrames] = useState<FrameMeta[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    loadCustomFrames()
      .then((result) => {
        if (alive) setFrames(result);
      })
      .catch(() => {
        if (alive) setFrames([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  return { frames, loading };
}
