'use client';

import { useRef } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { getEffectiveStyle, useHouseStore } from '@/stores/useHouseStore';

export function CompareSliderOverlay() {
  const compareMode = useHouseStore((s) => s.compareMode);
  const styleId = useHouseStore((s) => s.styleId);
  const compareStyleId = useHouseStore((s) => s.compareStyleId);
  const compareSplit = useHouseStore((s) => s.compareSplit);
  const colorOverrides = useHouseStore((s) => s.colorOverrides);
  const setCompareSplit = useHouseStore((s) => s.setCompareSplit);

  const draggingRef = useRef(false);

  if (!compareMode) return null;

  const leftStyle = getEffectiveStyle(styleId, colorOverrides);
  const rightStyle = getEffectiveStyle(compareStyleId, colorOverrides);
  const pct = `${(compareSplit * 100).toFixed(2)}%`;

  const updateFromClientX = (clientX: number) => {
    const w = window.innerWidth || 1;
    setCompareSplit(clientX / w);
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20"
      onPointerMove={(e) => {
        if (draggingRef.current) updateFromClientX(e.clientX);
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
    >
      {/* Vertical divider line */}
      <div
        className="absolute inset-y-0 w-0.5 bg-white/80 shadow-[0_0_20px_rgba(0,0,0,0.8)]"
        style={{ left: pct }}
      />

      {/* Interactive handle */}
      <button
        type="button"
        aria-label="Drag to compare styles"
        onPointerDown={(e) => {
          draggingRef.current = true;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateFromClientX(e.clientX);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        className="pointer-events-auto absolute top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border border-white/30 bg-[#0f1319]/90 text-white shadow-2xl backdrop-blur-md transition hover:scale-105"
        style={{ left: pct }}
      >
        <MoveHorizontal className="h-5 w-5 text-[#c9a45c]" />
      </button>

      {/* Left & Right floating badges */}
      <div
        className="absolute top-20 -translate-x-full pr-3"
        style={{ left: pct }}
      >
        <div className="rounded-lg border border-white/15 bg-[#0f1319]/85 px-3 py-1.5 text-right backdrop-blur-md">
          <div className="text-[10px] uppercase tracking-wider text-[#9da6b3]">Primary</div>
          <div className="text-xs font-semibold text-white">{leftStyle.name}</div>
        </div>
      </div>

      <div
        className="absolute top-20 pl-3"
        style={{ left: pct }}
      >
        <div className="rounded-lg border border-white/15 bg-[#0f1319]/85 px-3 py-1.5 backdrop-blur-md">
          <div className="text-[10px] uppercase tracking-wider text-[#9da6b3]">Comparison</div>
          <div className="text-xs font-semibold text-white">{rightStyle.name}</div>
        </div>
      </div>
    </div>
  );
}
