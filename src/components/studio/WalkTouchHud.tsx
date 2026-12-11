'use client';

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import type { HouseCanvasHandle } from './HouseCanvas';
import { useHouseStore } from '@/stores/useHouseStore';

interface WalkTouchHudProps {
  canvasRef: React.RefObject<HouseCanvasHandle | null>;
}

export function WalkTouchHud({ canvasRef }: WalkTouchHudProps) {
  const mode = useHouseStore((s) => s.mode);
  if (mode !== 'walk') return null;

  const setMove = (f: number, s: number) => {
    canvasRef.current?.getEngine()?.setTouchMove(f, s);
  };

  return (
    <>
      {/* Crosshair */}
      <div className="pointer-events-none fixed left-1/2 top-1/2 z-20 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/75 shadow" />

      {/* Desktop keyboard hint */}
      <div className="pointer-events-none fixed left-1/2 top-20 z-20 hidden -translate-x-1/2 rounded-full border border-white/15 bg-[#0f1319]/80 px-4 py-1.5 text-[11.5px] text-[#e6e9ef] backdrop-blur-md md:block">
        <span className="font-mono-tech text-[#c9a45c]">W A S D</span> move · Drag or click mouse to look ·{' '}
        <span className="font-mono-tech text-[#c9a45c]">Shift</span> run
      </div>

      {/* Touch / quick step buttons */}
      <div className="fixed bottom-32 left-1/2 z-30 flex -translate-x-1/2 touch-none select-none items-center gap-1.5 rounded-2xl border border-white/15 bg-[#0f1319]/85 p-2 backdrop-blur-xl md:hidden">
        <button
          type="button"
          onPointerDown={() => setMove(0, -1)}
          onPointerUp={() => setMove(0, 0)}
          onPointerLeave={() => setMove(0, 0)}
          className="rounded-lg bg-white/10 p-2.5 text-white active:bg-[#c9a45c] active:text-black"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onPointerDown={() => setMove(1, 0)}
            onPointerUp={() => setMove(0, 0)}
            onPointerLeave={() => setMove(0, 0)}
            className="rounded-lg bg-white/10 p-2.5 text-white active:bg-[#c9a45c] active:text-black"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            onPointerDown={() => setMove(-1, 0)}
            onPointerUp={() => setMove(0, 0)}
            onPointerLeave={() => setMove(0, 0)}
            className="rounded-lg bg-white/10 p-2.5 text-white active:bg-[#c9a45c] active:text-black"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
        </div>
        <button
          type="button"
          onPointerDown={() => setMove(0, 1)}
          onPointerUp={() => setMove(0, 0)}
          onPointerLeave={() => setMove(0, 0)}
          className="rounded-lg bg-white/10 p-2.5 text-white active:bg-[#c9a45c] active:text-black"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </>
  );
}
