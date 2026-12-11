'use client';

import {
  Camera,
  Car,
  Crosshair,
  Download,
  Film,
  Grid2x2,
  Layers,
  Lightbulb,
  Ruler,
  Shield,
  Sofa,
  Sparkles,
  SplitSquareVertical,
  Wrench,
  X,
} from 'lucide-react';
import { GO_SPOTS } from '@/data/houseSpec';
import { useHouseStore, type CameraPreset } from '@/stores/useHouseStore';

const CAM_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'corner', label: 'Corner' },
  { id: 'front', label: 'Front' },
  { id: 'low', label: 'Street' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'back', label: 'Back' },
  { id: 'top', label: 'Top' },
];

interface BottomStudioBarProps {
  onStartPhotoRender: () => void;
  onDownloadSnapshot: () => void;
  onOpenContactSheet: () => void;
  onToggleVideoRecord: () => void;
  videoRecording: boolean;
  videoProgress: number;
}

export function BottomStudioBar({
  onStartPhotoRender,
  onDownloadSnapshot,
  onOpenContactSheet,
  onToggleVideoRecord,
  videoRecording,
  videoProgress,
}: BottomStudioBarProps) {
  const explodeFactor = useHouseStore((s) => s.explodeFactor);
  const showStructuralStacks = useHouseStore((s) => s.showStructuralStacks);
  const layers = useHouseStore((s) => s.layers);
  const fxOn = useHouseStore((s) => s.fxOn);
  const mode = useHouseStore((s) => s.mode);
  const measureMode = useHouseStore((s) => s.measureMode);
  const lastMeasurement = useHouseStore((s) => s.lastMeasurement);
  const sitePropsVisible = useHouseStore((s) => s.sitePropsVisible);
  const compoundWallVisible = useHouseStore((s) => s.compoundWallVisible);

  const setExplodeFactor = useHouseStore((s) => s.setExplodeFactor);
  const setShowStructuralStacks = useHouseStore((s) => s.setShowStructuralStacks);
  const toggleLayer = useHouseStore((s) => s.toggleLayer);
  const setFxOn = useHouseStore((s) => s.setFxOn);
  const setMeasureMode = useHouseStore((s) => s.setMeasureMode);
  const clearMeasurements = useHouseStore((s) => s.clearMeasurements);
  const setSitePropsVisible = useHouseStore((s) => s.setSitePropsVisible);
  const setCompoundWallVisible = useHouseStore((s) => s.setCompoundWallVisible);
  const requestCameraPreset = useHouseStore((s) => s.requestCameraPreset);
  const requestTeleport = useHouseStore((s) => s.requestTeleport);

  const inPlanOrScroll = mode === 'plan1' || mode === 'plan2' || mode === 'scroll';

  return (
    <div
      data-ui-scroll-guard
      className="fixed inset-x-2 bottom-2 z-30 flex flex-col items-center gap-1.5 pointer-events-none sm:inset-x-3 sm:bottom-3 sm:gap-2"
    >
      {/* 3D Laser Tape Measure Readout Banner */}
      {measureMode && (
        <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-xl border border-[#c9a45c]/45 bg-[#0f1319]/92 px-3 py-1.5 text-xs text-white shadow-xl backdrop-blur-xl sm:gap-3 sm:px-3.5">
          <Crosshair className="h-3.5 w-3.5 text-[#c9a45c]" />
          {lastMeasurement ? (
            <span className="flex items-center gap-2">
              <strong className="font-mono-tech text-[#f6c453]">{lastMeasurement.ftIn}</strong>
              <span className="font-mono-tech text-[11px] text-[#9da6b3]">
                ({lastMeasurement.feet} ft · {lastMeasurement.mm.toLocaleString('en-IN')} mm)
              </span>
            </span>
          ) : (
            <span className="text-[11px] text-[#d4d8df]">
              Click any 2 surfaces on the 3D model to measure distance
            </span>
          )}
          <button
            type="button"
            onClick={clearMeasurements}
            className="rounded bg-white/10 px-2 py-0.5 text-[10px] text-[#c9cfd8] hover:bg-white/20"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => setMeasureMode(false)}
            aria-label="Exit measure mode"
            className="rounded p-0.5 text-[#9da6b3] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {/* Electrical Legend when MEP layer is active */}
      {layers.elec && inPlanOrScroll && (
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border border-white/15 bg-[#0f1319]/90 px-3.5 py-2 text-[11px] text-[#e6e9ef] shadow-xl backdrop-blur-xl">
          <span className="font-semibold text-[#c9a45c]">MEP Symbols:</span>
          <span className="flex items-center gap-1.5">
            <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#ffb300]" /> Ceiling Lamp
          </span>
          <span className="flex items-center gap-1.5">
            <i className="inline-block h-2 w-2 rounded-full bg-[#ffd54f]" /> Spot
          </span>
          <span className="flex items-center gap-1.5">
            <i className="inline-block h-1 w-3 bg-[#00acc1]" /> Profile LED
          </span>
          <span className="flex items-center gap-1.5">
            <i className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#1e88e5]" /> Fan
          </span>
          <span className="flex items-center gap-1.5">
            <i className="inline-block h-2.5 w-2.5 bg-[#e53935]" /> Switch (4 ft)
          </span>
          <span className="flex items-center gap-1.5">
            <i className="inline-block h-2.5 w-2.5 bg-[#43a047]" /> Socket
          </span>
        </div>
      )}

      {/* Main Dock: horizontal swipe strip on mobile, multi-group dock on desktop */}
      <div className="pointer-events-auto flex max-w-full flex-col items-stretch gap-1.5 rounded-2xl border border-white/12 bg-[#0f1319]/90 px-2.5 py-1.5 shadow-2xl shadow-black/60 backdrop-blur-xl md:flex-row md:flex-wrap md:items-center md:justify-center md:gap-2 md:px-3 md:py-2">
        {/* Row 1: Camera Angles, Teleport & Strata/Layers */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 md:contents md:pb-0">
          {/* Camera Angles */}
          <div className="flex shrink-0 items-center gap-1 border-r border-white/10 pr-2">
            <Camera className="mr-1 h-3.5 w-3.5 shrink-0 text-[#9da6b3]" />
            {CAM_PRESETS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => requestCameraPreset(c.id)}
                className="shrink-0 rounded-lg bg-white/[0.04] px-2 py-1 text-[11px] text-[#d4d8df] transition hover:bg-white/12 hover:text-white"
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Teleport Go-To */}
          <div className="flex shrink-0 items-center gap-1.5 border-r border-white/10 pr-2">
            <select
              aria-label="Teleport to room"
              defaultValue=""
              onChange={(e) => {
                const idx = Number(e.target.value);
                const spot = GO_SPOTS[idx];
                if (spot) requestTeleport(spot.x, spot.z, spot.lv);
              }}
              className="rounded-lg border border-white/12 bg-[#0b0d10] px-2 py-1 text-[11px] text-[#f5f2eb]"
            >
              <option value="" disabled>
                Go to room...
              </option>
              {GO_SPOTS.map((s, idx) => (
                <option key={s.label} value={idx}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {/* Exploded Tectonic Slider */}
          <div className="flex shrink-0 items-center gap-2 border-r border-white/10 pr-2.5">
            <SplitSquareVertical className="h-3.5 w-3.5 text-[#c9a45c]" />
            <span className="text-[11px] text-[#c9cfd8]">Explode</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={explodeFactor}
              onChange={(e) => setExplodeFactor(Number(e.target.value))}
              className="h-1.5 w-16 accent-[#c9a45c] sm:w-20"
            />
            <span className="font-mono-tech w-7 text-[10px] text-[#9da6b3]">
              {Math.round(explodeFactor * 100)}%
            </span>
          </div>

          {/* Structural & Cutaway Layers */}
          <div className="flex shrink-0 items-center gap-1 md:border-r md:border-white/10 md:pr-2">
            <button
              type="button"
              onClick={() => setShowStructuralStacks(!showStructuralStacks)}
              className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition ${
                showStructuralStacks ? 'bg-sky-500 text-white' : 'bg-white/[0.04] text-[#c9cfd8] hover:bg-white/10'
              }`}
            >
              <Layers className="h-3 w-3" />
              Stacks
            </button>
            <button
              type="button"
              onClick={() => toggleLayer('size')}
              className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition ${
                layers.size ? 'bg-blue-600 text-white' : 'bg-white/[0.04] text-[#c9cfd8] hover:bg-white/10'
              }`}
            >
              <Ruler className="h-3 w-3" />
              Sizes
            </button>
            <button
              type="button"
              onClick={() => toggleLayer('furn')}
              className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition ${
                layers.furn ? 'bg-amber-700 text-white' : 'bg-white/[0.04] text-[#c9cfd8] hover:bg-white/10'
              }`}
            >
              <Sofa className="h-3 w-3" />
              Furniture
            </button>
            <button
              type="button"
              onClick={() => toggleLayer('elec')}
              className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition ${
                layers.elec ? 'bg-teal-600 text-white' : 'bg-white/[0.04] text-[#c9cfd8] hover:bg-white/10'
              }`}
            >
              <Lightbulb className="h-3 w-3" />
              MEP
            </button>
          </div>
        </div>

        {/* Row 2: FX, Gate, Scale Props, Laser Measure & Media Exports */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto md:flex-wrap md:justify-center md:overflow-visible">
          <button
            type="button"
            onClick={() => setCompoundWallVisible(!compoundWallVisible)}
            title="Toggle Style-Matched Front Compound Wall & Entry Gate"
            className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition ${
              compoundWallVisible ? 'border border-amber-400/35 bg-amber-400/20 font-semibold text-amber-200' : 'bg-white/[0.04] text-[#9da6b3] hover:bg-white/10'
            }`}
          >
            <Shield className="h-3 w-3" />
            Gate
          </button>
          <button
            type="button"
            onClick={() => setSitePropsVisible(!sitePropsVisible)}
            title="Toggle Roof Tank, 3kW Solar Array, RWH Hatch & Driveway Car"
            className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition ${
              sitePropsVisible ? 'bg-emerald-500/85 font-semibold text-[#0b0d10]' : 'bg-white/[0.04] text-[#c9cfd8] hover:bg-white/10'
            }`}
          >
            <Car className="h-3 w-3" />
            Props
          </button>
          <button
            type="button"
            onClick={() => setMeasureMode(!measureMode)}
            title="3D Point-to-Point Laser Measure"
            className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition ${
              measureMode ? 'bg-[#f6c453] font-semibold text-[#0b0d10]' : 'bg-white/[0.04] text-[#c9cfd8] hover:bg-white/10'
            }`}
          >
            <Crosshair className="h-3 w-3" />
            Measure
          </button>
          <button
            type="button"
            onClick={() => setFxOn(!fxOn)}
            className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition ${
              fxOn ? 'bg-white/15 text-white' : 'bg-white/[0.04] text-[#9da6b3]'
            }`}
          >
            <Sparkles className="h-3 w-3 text-[#c9a45c]" />
            FX
          </button>
          <button
            type="button"
            onClick={onOpenContactSheet}
            title="Generate 4-Hour Solar & Dusk Comparison Board"
            className="flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/[0.06] px-2 py-1 text-[11px] font-medium text-white transition hover:bg-white/15"
          >
            <Grid2x2 className="h-3 w-3 text-sky-300" />
            4-Hr Study
          </button>
          <button
            type="button"
            onClick={onToggleVideoRecord}
            title="Record 10s 360° Presentation Video (.webm)"
            className={`flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
              videoRecording
                ? 'animate-pulse border-rose-400 bg-rose-500 text-white'
                : 'border-white/15 bg-white/[0.06] text-white hover:bg-white/15'
            }`}
          >
            <Film className="h-3 w-3 text-rose-300" />
            {videoRecording ? `Rec ${Math.round(videoProgress * 100)}%` : '360° Video'}
          </button>
          <button
            type="button"
            onClick={onDownloadSnapshot}
            title="Download High-Res PNG Render"
            className="flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-white/15"
          >
            <Download className="h-3 w-3 text-[#c9a45c]" />
            Snapshot
          </button>
          <button
            type="button"
            onClick={onStartPhotoRender}
            className="flex shrink-0 items-center gap-1 rounded-lg bg-[#c9a45c] px-2.5 py-1 text-[11px] font-semibold text-[#0b0d10] transition hover:brightness-110"
          >
            <Wrench className="h-3 w-3" />
            Path Trace
          </button>
        </div>
      </div>
    </div>
  );
}
