import { createContext, useContext } from 'react';
import type { FrameMeta, LiveCapture, SlotTransform } from '../types';

export interface PendingResult {
  frame: FrameMeta;
  photos: string[];
  transforms: Record<string, SlotTransform>;
  live?: LiveCapture;
}

export interface BoothContextValue {
  pending: PendingResult | null;
  setPending: (value: PendingResult | null) => void;
}

export const BoothContext = createContext<BoothContextValue | null>(null);

export function useBooth(): BoothContextValue {
  const context = useContext(BoothContext);
  if (!context) throw new Error('useBooth harus dipakai di dalam BoothProvider.');
  return context;
}