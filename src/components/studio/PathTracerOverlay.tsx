'use client';

import { Download, X } from 'lucide-react';
import { useHouseStore } from '@/stores/useHouseStore';

interface PathTracerOverlayProps {
  onSave: () => void;
  onStop: () => void;
}

export function PathTracerOverlay({ onSave, onStop }: PathTracerOverlayProps) {
  const pathTrace = useHouseStore((s) => s.pathTrace);

  if (!pathTrace.active && !pathTrace.message) return null;

  const pct = Math.min(100, Math.round((pathTrace.samples / Math.max(1, pathTrace.maxSamples)) * 100));

  return (
    <div className="fixed left-1/2 top-20 z-40 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-[#c9a45c]/40 bg-[#0f1319]/92 px-4 py-2.5 text-xs text-white shadow-2xl backdrop-blur-xl">
      <div>
        <div className="font-semibold text-[#c9a45c]">{pathTrace.message}</div>
        {pathTrace.active && (
          <div className="mt-1 h-1.5 w-52 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-[#c9a45c] transition-all duration-200" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>

      {pathTrace.active && !pathTrace.compiling && (
        <button
          type="button"
          onClick={onSave}
          className="flex items-center gap-1 rounded-lg bg-[#c9a45c] px-2.5 py-1.5 font-semibold text-[#0b0d10] hover:brightness-110"
        >
          <Download className="h-3.5 w-3.5" />
          Save PNG
        </button>
      )}

      <button
        type="button"
        onClick={onStop}
        className="flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-[#c9cfd8] hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
        Close
      </button>
    </div>
  );
}
