import { useEffect, useState } from 'react';
import type { Slot } from '../../types';

type Corner = 'nw' | 'ne' | 'sw' | 'se';

interface DragState {
  mode: 'move' | 'resize';
  corner?: Corner;
  startPointerX: number;
  startPointerY: number;
  slot: Slot;
  framePerPixel: number;
}

interface SlotCanvasProps {
  imageUrl: string;
  width: number;
  height: number;
  slots: Slot[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onChange: React.Dispatch<React.SetStateAction<Slot[]>>;
}

const MIN_SIZE = 24;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function SlotCanvas({
  imageUrl,
  width,
  height,
  slots,
  selectedId,
  onSelect,
  onChange,
}: SlotCanvasProps) {
  const [drag, setDrag] = useState<DragState | null>(null);

  const startDrag = (
    event: React.PointerEvent,
    slot: Slot,
    mode: 'move' | 'resize',
    corner?: Corner,
  ) => {
    const container = event.currentTarget.closest('[data-slot-container]');
    if (!container) return;
    event.preventDefault();
    event.stopPropagation();
    onSelect(slot.id);
    const rect = container.getBoundingClientRect();
    setDrag({
      mode,
      corner,
      startPointerX: event.clientX,
      startPointerY: event.clientY,
      slot: { ...slot },
      framePerPixel: width / rect.width,
    });
  };

  useEffect(() => {
    if (!drag) return;

    const onMove = (event: PointerEvent) => {
      const dx = (event.clientX - drag.startPointerX) * drag.framePerPixel;
      const dy = (event.clientY - drag.startPointerY) * drag.framePerPixel;
      const start = drag.slot;
      let x = start.x;
      let y = start.y;
      let w = start.w;
      let h = start.h;

      if (drag.mode === 'move') {
        x = clamp(start.x + dx, 0, width - start.w);
        y = clamp(start.y + dy, 0, height - start.h);
      } else {
        const corner = drag.corner;
        if (corner?.includes('e')) w = clamp(start.w + dx, MIN_SIZE, width - start.x);
        if (corner?.includes('s')) h = clamp(start.h + dy, MIN_SIZE, height - start.y);
        if (corner?.includes('w')) {
          const nextX = clamp(start.x + dx, 0, start.x + start.w - MIN_SIZE);
          x = nextX;
          w = start.w - (nextX - start.x);
        }
        if (corner?.includes('n')) {
          const nextY = clamp(start.y + dy, 0, start.y + start.h - MIN_SIZE);
          y = nextY;
          h = start.h - (nextY - start.y);
        }
      }

      onChange((current) =>
        current.map((slot) =>
          slot.id === drag.slot.id
            ? {
                ...slot,
                x: Math.round(x),
                y: Math.round(y),
                w: Math.round(w),
                h: Math.round(h),
              }
            : slot,
        ),
      );
    };

    const onUp = () => setDrag(null);

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [drag, width, height, onChange]);

  return (
    <div
      data-slot-container=""
      className="relative select-none touch-none overflow-hidden rounded-xl border border-line bg-surface"
    >
      <img src={imageUrl} alt="Frame yang sedang diedit" className="block w-full" draggable={false} />

      {slots.map((slot) => {
        const selected = slot.id === selectedId;
        return (
          <div
            key={slot.id}
            className={`absolute cursor-move rounded-sm border-2 ${
              selected ? 'border-accent bg-accent/15' : 'border-white/90 bg-white/10 hover:bg-white/20'
            }`}
            style={{
              left: `${(slot.x / width) * 100}%`,
              top: `${(slot.y / height) * 100}%`,
              width: `${(slot.w / width) * 100}%`,
              height: `${(slot.h / height) * 100}%`,
            }}
            onPointerDown={(event) => startDrag(event, slot, 'move')}
            role="presentation"
          >
            <span
              className={`absolute -top-6 left-0 rounded px-1.5 py-0.5 text-[11px] font-bold ${
                selected ? 'bg-accent-strong text-white' : 'bg-ink/80 text-white'
              }`}
            >
              Foto {slot.photoIndex + 1}
            </span>

            {selected &&
              (['nw', 'ne', 'sw', 'se'] as Corner[]).map((corner) => (
                <button
                  key={corner}
                  type="button"
                  aria-label={`Ubah ukuran slot dari sudut ${corner}`}
                  className="absolute size-3.5 rounded-sm border border-white bg-accent"
                  style={{
                    left: corner.includes('w') ? -8 : undefined,
                    right: corner.includes('e') ? -8 : undefined,
                    top: corner.includes('n') ? -8 : undefined,
                    bottom: corner.includes('s') ? -8 : undefined,
                    cursor: corner === 'nw' || corner === 'se' ? 'nwse-resize' : 'nesw-resize',
                  }}
                  onPointerDown={(event) => startDrag(event, slot, 'resize', corner)}
                />
              ))}
          </div>
        );
      })}
    </div>
  );
}
