import { useMemo, useState, type ReactNode } from 'react';
import { BoothContext, type PendingResult } from './boothStore';

export function BoothProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingResult | null>(null);
  const value = useMemo(() => ({ pending, setPending }), [pending]);
  return <BoothContext.Provider value={value}>{children}</BoothContext.Provider>;
}
