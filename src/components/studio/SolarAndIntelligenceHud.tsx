'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BrainCircuit, ChevronLeft, ChevronRight, Pause, Play, SkipForward, Sun, ThermometerSun } from 'lucide-react';
import { CHAPTER_CARDS } from '@/data/houseSpec';
import {
  MISSION_PRESETS,
  computeStyleShadingAtHour,
  computeSunMetrics,
  evaluateActiveStyleColors,
  formatHour,
  rankDesignAndBestColor,
  type PriorityWeights,
} from '@/data/researchMetrics';
import { TOUR_CHAPTERS } from '@/data/tourWaypoints';
import { getEffectiveStyle, useHouseStore } from '@/stores/useHouseStore';

const DEFAULT_WEIGHTS: PriorityWeights = MISSION_PRESETS[0].weights;

export function SolarAndIntelligenceHud() {
  const collapsed = !useHouseStore((s) => s.solarDrawerOpen);
  const setCollapsed = (c: boolean) => useHouseStore.getState().setSolarDrawerOpen(!c);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [weights, setWeights] = useState<PriorityWeights>(DEFAULT_WEIGHTS);

  const styleId = useHouseStore((s) => s.styleId);
  const colorOverrides = useHouseStore((s) => s.colorOverrides);
  const mode = useHouseStore((s) => s.mode);
  const sunHour = useHouseStore((s) => s.sunHour);
  const season = useHouseStore((s) => s.season);
  const sunTimelapse = useHouseStore((s) => s.sunTimelapse);
  const showSunArc = useHouseStore((s) => s.showSunArc);
  const currentChapter = useHouseStore((s) => s.currentChapter);
  const tourPaused = useHouseStore((s) => s.tourPaused);
  const tourProgress = useHouseStore((s) => s.tourProgress);

  const setSunHour = useHouseStore((s) => s.setSunHour);
  const setSeason = useHouseStore((s) => s.setSeason);
  const setSunTimelapse = useHouseStore((s) => s.setSunTimelapse);
  const setShowSunArc = useHouseStore((s) => s.setShowSunArc);
  const applyStyleAndPalette = useHouseStore((s) => s.applyStyleAndPalette);
  const requestTourCommand = useHouseStore((s) => s.requestTourCommand);

  const activeStyle = getEffectiveStyle(styleId, colorOverrides);
  const sun = computeSunMetrics(sunHour, season);
  const shading = computeStyleShadingAtHour(activeStyle, sun);
  const colorEval = evaluateActiveStyleColors(activeStyle);
  const ranked = rankDesignAndBestColor(weights);
  const chapterCard = CHAPTER_CARDS[currentChapter];

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        data-ui-scroll-guard
        className="fixed right-2.5 top-[68px] z-30 flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#0f1319]/90 px-2.5 py-1.5 text-xs font-medium text-white shadow-xl backdrop-blur-xl hover:border-white/25 lg:right-3 lg:top-20 lg:gap-2 lg:px-3 lg:py-2"
      >
        <ChevronLeft className="h-3.5 w-3.5 text-[#9da6b3]" />
        <Sun className="h-3.5 w-3.5 text-[#f6c453]" />
        <span>Solar & Lab</span>
      </button>
    );
  }

  return (
    <aside
      data-ui-scroll-guard
      className="fixed bottom-28 left-2.5 right-2.5 top-[68px] z-40 flex flex-col gap-2.5 overflow-y-auto pointer-events-none sm:left-auto sm:w-[280px] lg:bottom-24 lg:right-3 lg:top-20 lg:z-30"
    >
      {/* 21°N Solar & Shading Telemetry Card */}
      <div className="pointer-events-auto rounded-2xl border border-white/12 bg-[#0f1319]/86 p-3.5 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <Sun className="h-4 w-4 text-[#f6c453]" />
            21°N West-Sun Study
          </span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono-tech rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-[#f6c453]">
              {formatHour(sunHour)}
            </span>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse solar panel"
              className="rounded-lg border border-white/10 p-0.5 text-[#9da6b3] transition hover:border-white/25 hover:text-white"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Hour Scrubber & Timelapse */}
        <div className="mt-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSunTimelapse(!sunTimelapse)}
            aria-label="Toggle 24-hour sun timelapse"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
              sunTimelapse ? 'bg-[#f6c453] text-[#0b0d10]' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {sunTimelapse ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <input
            type="range"
            min={5.5}
            max={20}
            step={0.25}
            value={sunHour}
            onChange={(e) => {
              if (sunTimelapse) setSunTimelapse(false);
              setSunHour(Number(e.target.value));
            }}
            className="h-1.5 flex-1 accent-[#f6c453]"
          />
        </div>

        {/* Time Presets */}
        <div className="mt-2 grid grid-cols-4 gap-1">
          {[
            ['9 am', 9],
            ['4 pm', 16],
            ['Twilight', 18.25],
            ['Night', 20],
          ].map(([label, h]) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setSunTimelapse(false);
                setSunHour(h as number);
              }}
              className={`rounded-lg py-1 text-[10.5px] font-medium transition ${
                Math.abs(sunHour - (h as number)) < 0.2
                  ? 'bg-[#f6c453] text-[#0b0d10]'
                  : 'bg-white/[0.05] text-[#c9cfd8] hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Season & Arc Toggle */}
        <div className="mt-2 flex items-center justify-between gap-1">
          <div className="flex gap-1">
            {[
              ['Summer', 1],
              ['Equinox', 0],
              ['Winter', -1],
            ].map(([label, s]) => (
              <button
                key={label}
                type="button"
                onClick={() => setSeason(s as -1 | 0 | 1)}
                className={`rounded-md px-2 py-0.5 text-[10px] transition ${
                  season === s ? 'bg-white/20 text-white' : 'bg-white/[0.03] text-[#9da6b3] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowSunArc(!showSunArc)}
            className={`rounded-md px-2 py-0.5 text-[10px] transition ${
              showSunArc ? 'bg-amber-500/20 text-amber-300' : 'bg-white/[0.03] text-[#9da6b3]'
            }`}
          >
            Sun Arc
          </button>
        </div>

        {/* Live Facade Shading Analytics */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl border border-white/8 bg-black/30 p-2 text-center">
          <div>
            <div className="text-[9.5px] uppercase text-[#9da6b3]">Altitude</div>
            <div className="font-mono-tech text-xs font-semibold text-white">{sun.elevDeg}°</div>
          </div>
          <div>
            <div className="text-[9.5px] uppercase text-[#9da6b3]">West Load</div>
            <div className="font-mono-tech text-xs font-semibold text-amber-300">{sun.clearSkyWm2} W/m²</div>
          </div>
          <div>
            <div className="text-[9.5px] uppercase text-[#9da6b3]">Shaded</div>
            <div className="font-mono-tech text-xs font-semibold text-emerald-400">
              {shading.shadingPct}%
            </div>
          </div>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-[#9da6b3]">
          <span className="flex items-center gap-1">
            <ThermometerSun className="h-3 w-3 text-[#c9a45c]" />
            Effective facade load:
          </span>
          <span className="font-mono-tech font-medium text-white">
            {shading.effectiveWestWm2} W/m² ({shading.thermalRating})
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-[#9da6b3]">
          <span className="shrink-0">Paint SRI {colorEval.metrics.sri} · 4pm:</span>
          <span className="font-mono-tech truncate text-emerald-300">
            {colorEval.metrics.peakWallTempC}°C ({colorEval.metrics.coolingKwhSavedPerYr} kWh/yr)
          </span>
        </div>
      </div>

      {/* Intelligent Style Advisor Quick Card */}
      <div className="pointer-events-auto rounded-2xl border border-white/12 bg-[#0f1319]/86 p-3.5 shadow-2xl backdrop-blur-xl">
        <button
          type="button"
          onClick={() => setAdvisorOpen(!advisorOpen)}
          className="flex w-full items-center justify-between text-left"
        >
          <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <BrainCircuit className="h-4 w-4 text-[#c9a45c]" />
            Design + Color AI
          </span>
          <span className="rounded-md bg-[#c9a45c]/20 px-2 py-0.5 text-[10px] font-semibold text-[#c9a45c]">
            #{1} {ranked[0].style.shortName} ({ranked[0].jointScore}%)
          </span>
        </button>

        <AnimatePresence>
          {advisorOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-3 space-y-2 border-t border-white/10 pt-2.5 text-[11px]">
                <div className="flex flex-wrap gap-1">
                  {MISSION_PRESETS.slice(0, 4).map((mp) => (
                    <button
                      key={mp.id}
                      type="button"
                      onClick={() => setWeights(mp.weights)}
                      className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9.5px] text-[#c9cfd8] hover:border-[#c9a45c] hover:text-white"
                    >
                      {mp.label}
                    </button>
                  ))}
                </div>
                {(
                  [
                    ['West Sun Cooling', 'westHeat'],
                    ['Budget Economy', 'economy'],
                    ['Road Privacy', 'privacy'],
                    ['Monsoon Shield', 'rainProtection'],
                    ['Heritage ↔ Modern', 'heritageVsModern'],
                  ] as const
                ).map(([label, key]) => (
                  <label key={key} className="block">
                    <div className="flex justify-between text-[#c9cfd8]">
                      <span>{label}</span>
                      <span className="font-mono-tech text-[#c9a45c]">{weights[key]}/10</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      value={weights[key]}
                      onChange={(e) => setWeights({ ...weights, [key]: Number(e.target.value) })}
                      className="h-1 w-full accent-[#c9a45c]"
                    />
                  </label>
                ))}

                <div className="space-y-1.5 pt-1">
                  {ranked.slice(0, 3).map((rec, idx) => {
                    const pal = rec.bestPaletteFit.palette;
                    return (
                      <button
                        key={rec.style.id}
                        type="button"
                        onClick={() => applyStyleAndPalette(rec.style.id, pal.id)}
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-left transition ${
                          styleId === rec.style.id
                            ? 'border-[#c9a45c] bg-[#c9a45c]/15'
                            : 'border-white/10 bg-black/25 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold text-white">
                          <span>
                            #{idx + 1} {rec.style.shortName}
                          </span>
                          <span className="font-mono-tech text-[#c9a45c]">{rec.jointScore}% fit</span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-[9.5px] text-emerald-300">
                          <span className="flex gap-0.5">
                            {[pal.g, pal.wall, pal.trim, pal.accent].map((c, k) => (
                              <i
                                key={k}
                                className="inline-block h-2 w-2 rounded-sm"
                                style={{ backgroundColor: `#${c.toString(16).padStart(6, '0')}` }}
                              />
                            ))}
                          </span>
                          <span className="truncate">+ {pal.n}</span>
                        </div>
                        <p className="mt-0.5 text-[10px] text-[#9da6b3]">{rec.reasons[0]}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Tour / Scroll Walkthrough Chapter Dossier */}
      {(mode === 'scroll' || mode === 'tour') && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="pointer-events-auto rounded-2xl border border-white/12 bg-[#0f1319]/88 p-3.5 shadow-2xl backdrop-blur-xl"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#c9a45c]">
              {mode === 'scroll' ? 'Scroll Walkthrough' : 'Cinema Tour'}
            </span>
            <div className="flex items-center gap-1">
              {mode === 'tour' && (
                <button
                  type="button"
                  onClick={() => requestTourCommand(tourPaused ? 'resume' : 'pause')}
                  className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] text-white hover:bg-white/20"
                >
                  {tourPaused ? 'Resume' : 'Pause'}
                </button>
              )}
              <button
                type="button"
                onClick={() => requestTourCommand('next')}
                className="flex items-center gap-0.5 rounded-md bg-white/10 px-2 py-0.5 text-[10px] text-white hover:bg-white/20"
              >
                Next <SkipForward className="h-2.5 w-2.5" />
              </button>
            </div>
          </div>

          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-[#c9a45c] transition-all duration-150"
              style={{ width: `${Math.round(tourProgress * 100)}%` }}
            />
          </div>

          {chapterCard && (
            <div className="mt-2.5">
              <div className="text-sm font-semibold text-white">{chapterCard.title}</div>
              <div className="font-mono-tech text-[11px] text-sky-300">{chapterCard.size}</div>
              <ul className="mt-1.5 space-y-1 text-[11px] text-[#c9cfd8]">
                {chapterCard.bullets.map((b) => (
                  <li key={b} className="flex gap-1.5">
                    <span className="text-[#c9a45c]">•</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Quick Chapter Jump Pills */}
          <div className="mt-3 max-h-32 space-y-0.5 overflow-y-auto border-t border-white/10 pt-2">
            {TOUR_CHAPTERS.map((ch) => (
              <button
                key={ch.cap}
                type="button"
                onClick={() => requestTourCommand('chapter', ch.cap)}
                className={`block w-full rounded px-2 py-1 text-left text-[11px] transition ${
                  currentChapter === ch.cap
                    ? 'bg-[#c9a45c] font-semibold text-[#0b0d10]'
                    : 'text-[#9da6b3] hover:bg-white/8 hover:text-white'
                }`}
              >
                {ch.cap}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </aside>
  );
}
