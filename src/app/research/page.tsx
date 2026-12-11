'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BrainCircuit,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  HardHat,
  Layers,
  Palette,
  ShieldCheck,
  Sparkles,
  ThermometerSun,
} from 'lucide-react';
import { SolarLabChart } from '@/components/research/SolarLabChart';
import {
  ROOMS_CANONICAL,
  ROOMS_V1_VARIANT,
  STRUCTURAL_STACKS,
} from '@/data/houseSpec';
import {
  MISSION_PRESETS,
  computeCantileverSafetyAudit,
  computeContractorTakeOff,
  computeParametricBOQ,
  computeRoomMicroclimate,
  computeStageSchedule,
  computeValueEngDelta,
  evaluateActiveStyleColors,
  getBestFitPalettesForStyle,
  rankDesignAndBestColor,
  type PriorityWeights,
} from '@/data/researchMetrics';
import { STYLES_CATALOG, getStyleById } from '@/data/stylesCatalog';
import { getEffectiveStyle, useHouseStore } from '@/stores/useHouseStore';

const hexStr = (v: number) => `#${v.toString(16).padStart(6, '0')}`;

export default function ResearchPage() {
  const router = useRouter();
  const [showAllRanked, setShowAllRanked] = useState(false);
  const [showAllPalettes, setShowAllPalettes] = useState(false);

  const styleId = useHouseStore((s) => s.styleId);
  const colorOverrides = useHouseStore((s) => s.colorOverrides);
  const activePaletteId = useHouseStore((s) => s.activePaletteId);
  const season = useHouseStore((s) => s.season);
  const layoutVariant = useHouseStore((s) => s.layoutVariant);
  const ratePerSqFtInr = useHouseStore((s) => s.ratePerSqFtInr);
  const shortlist = useHouseStore((s) => s.shortlist);
  const valueEng = useHouseStore((s) => s.valueEng);

  const setStyleId = useHouseStore((s) => s.setStyleId);
  const applyPalette = useHouseStore((s) => s.applyPalette);
  const applyStyleAndPalette = useHouseStore((s) => s.applyStyleAndPalette);
  const setLayoutVariant = useHouseStore((s) => s.setLayoutVariant);
  const setRatePerSqFtInr = useHouseStore((s) => s.setRatePerSqFtInr);
  const setValueEng = useHouseStore((s) => s.setValueEng);
  const hydrateShortlist = useHouseStore((s) => s.hydrateShortlist);
  const loadShortlistItem = useHouseStore((s) => s.loadShortlistItem);

  useEffect(() => {
    hydrateShortlist();
  }, [hydrateShortlist]);

  const [weights, setWeights] = useState<PriorityWeights>(MISSION_PRESETS[0].weights);

  const activeStyle = getEffectiveStyle(styleId, colorOverrides);
  const ranked = rankDesignAndBestColor(weights);
  const rankedPalettes = getBestFitPalettesForStyle(activeStyle);
  const colorEval = evaluateActiveStyleColors(activeStyle);
  const roomMicroclimate = computeRoomMicroclimate(activeStyle, season);
  const boq = computeParametricBOQ(styleId, layoutVariant, ratePerSqFtInr);
  const takeOff = computeContractorTakeOff(activeStyle, layoutVariant, ratePerSqFtInr, valueEng);
  const cantileverAudit = computeCantileverSafetyAudit(activeStyle, valueEng);
  const veDelta = computeValueEngDelta(valueEng);
  const stageSchedule = computeStageSchedule(takeOff.totalMaterialLaborInrLakh);
  const rooms = layoutVariant === 'canonical' ? ROOMS_CANONICAL : ROOMS_V1_VARIANT;

  const launchInStudio = (id: number, paletteId?: string | null) => {
    applyStyleAndPalette(id, paletteId);
    const qs = paletteId ? `?style=${id}&palette=${encodeURIComponent(paletteId)}` : `?style=${id}`;
    router.push(`/studio${qs}`);
  };

  return (
    <main className="min-h-screen bg-[#0b0d10] px-4 pb-24 pt-20 text-[#f5f2eb] sm:px-6 sm:pt-24">
      <div className="mx-auto max-w-7xl space-y-10">
        {/* Header */}
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#c9a45c]">
              <Compass className="h-4 w-4" />
              Construction & Climate Research Lab
            </div>
            <h1 className="font-serif-display mt-1 text-4xl font-semibold text-white sm:text-5xl">
              Architectural Performance, Solar Study & BOQ
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#9da6b3]">
              Quantitative evaluation of all {STYLES_CATALOG.filter((s) => !s.original).length} facade strategies over the 30×37 ft structural footprint—combining 21°N solar physics, weighted design intelligence, structural stacking, and parametric quantities.
            </p>
          </div>
          <Link
            href="/studio"
            className="inline-flex items-center gap-2 rounded-full bg-[#c9a45c] px-5 py-2.5 text-xs font-semibold text-[#0b0d10] transition hover:brightness-110"
          >
            Inspect Active Style in 3D
            <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>

        {/* 1. 21°N Solar Lab */}
        <SolarLabChart />

        {/* 2. Intelligent Design & Best-Fit Color Matcher */}
        <section className="rounded-3xl border border-white/12 bg-[#12161f] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#c9a45c]">
                <BrainCircuit className="h-4 w-4" />
                Multi-Criteria Architectural & Color Intelligence
              </div>
              <h2 className="mt-1 text-2xl font-semibold text-white">
                Intelligent Design + Best-Fit Color Matcher
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#c9a45c]/30 bg-[#c9a45c]/10 px-3.5 py-1 text-xs font-semibold text-[#c9a45c]">
                #1 Match: {ranked[0].style.shortName} + {ranked[0].bestPaletteFit.palette.n} ({ranked[0].jointScore}%)
              </span>
              <button
                type="button"
                onClick={() => launchInStudio(ranked[0].style.id, ranked[0].bestPaletteFit.palette.id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#c9a45c] px-4 py-1.5 text-xs font-semibold text-[#0b0d10] transition hover:brightness-110"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Apply Best in 3D
              </button>
            </div>
          </div>

          {/* One-Click Mission Presets */}
          <div className="mt-5 flex flex-wrap gap-2">
            {MISSION_PRESETS.map((mp) => (
              <button
                key={mp.id}
                type="button"
                onClick={() => setWeights(mp.weights)}
                className="rounded-xl border border-white/12 bg-[#0b0e14] px-3 py-2 text-left transition hover:border-[#c9a45c]/60"
              >
                <div className="text-xs font-semibold text-white">{mp.label}</div>
                <div className="text-[10px] text-[#9da6b3]">{mp.subtitle}</div>
              </button>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {/* Weight Sliders */}
            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0b0e14] p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#9da6b3]">
                Project Priority Weights
              </div>
              {(
                [
                  ['West-Sun Heat Reduction', 'westHeat'],
                  ['Construction Economy', 'economy'],
                  ['Low Long-Term Maintenance', 'lowMaintenance'],
                  ['Road-Facing Privacy', 'privacy'],
                  ['Monsoon Rain Protection', 'rainProtection'],
                  ['Minimal ↔ Heritage Character', 'heritageVsModern'],
                ] as const
              ).map(([label, key]) => (
                <label key={key} className="block text-xs">
                  <div className="flex justify-between text-[#d4d8df]">
                    <span>{label}</span>
                    <span className="font-mono-tech font-semibold text-[#c9a45c]">{weights[key]}/10</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={weights[key]}
                    onChange={(e) => setWeights({ ...weights, [key]: Number(e.target.value) })}
                    className="mt-1 h-1.5 w-full accent-[#c9a45c]"
                  />
                </label>
              ))}
            </div>

            {/* Ranked Recommendations + Paired Best-Fit Palette */}
            <div className="space-y-3 lg:col-span-2">
              <div className="grid gap-3 sm:grid-cols-2">
                {(showAllRanked ? ranked : ranked.slice(0, 6)).map((item, idx) => {
                  const selected = item.style.id === styleId;
                  const bestPal = item.bestPaletteFit.palette;
                  return (
                    <div
                      key={item.style.id}
                      className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                        selected
                          ? 'border-[#c9a45c] bg-[#c9a45c]/12'
                          : 'border-white/10 bg-[#0b0e14] hover:border-white/25'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
                            <span className="font-mono-tech text-xs text-[#c9a45c]">#{idx + 1}</span>
                            {item.style.name}
                            {item.style.isNew && (
                              <span className="rounded bg-emerald-400/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-300">
                                New
                              </span>
                            )}
                          </span>
                          <span className="font-mono-tech shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold text-emerald-400">
                            {item.jointScore}%
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#9da6b3]">{item.style.tag}</p>

                        {/* Auto-paired best color strip */}
                        <div className="mt-2.5 rounded-xl border border-white/8 bg-white/[0.03] p-2">
                          <div className="flex items-center justify-between gap-2 text-[10.5px]">
                            <span className="flex items-center gap-1.5 font-medium text-[#c9a45c]">
                              <span className="flex gap-0.5">
                                {[bestPal.g, bestPal.wall, bestPal.tower, bestPal.wood, bestPal.accent].map((c, k) => (
                                  <i
                                    key={k}
                                    className="inline-block h-2.5 w-2.5 rounded-sm border border-white/20"
                                    style={{ backgroundColor: hexStr(c) }}
                                  />
                                ))}
                              </span>
                              {bestPal.n}
                            </span>
                            <span className="font-mono-tech text-emerald-300">
                              SRI {item.bestPaletteFit.metrics.sri}
                            </span>
                          </div>
                          <div className="mt-1 flex justify-between text-[10px] text-[#9da6b3]">
                            <span>4pm wall ~{item.bestPaletteFit.metrics.peakWallTempC}°C</span>
                            <span>Save ₹{item.bestPaletteFit.metrics.coolingInrSavedPerYr.toLocaleString('en-IN')}/yr</span>
                          </div>
                        </div>

                        <ul className="mt-2.5 space-y-1 text-[11.5px] text-[#cfd5de]">
                          {item.reasons.slice(0, 2).map((r) => (
                            <li key={r} className="flex gap-1.5">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c9a45c]" />
                              <span>{r}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/8 pt-2.5">
                        <span className="font-mono-tech text-[11px] text-[#9da6b3]">
                          +₹{item.style.facadeAddonCostInrLakh}L
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => applyStyleAndPalette(item.style.id, bestPal.id)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                              selected
                                ? 'bg-white/20 text-white'
                                : 'bg-white/10 text-white hover:bg-white/20'
                            }`}
                          >
                            {selected ? 'Active' : 'Select Fit'}
                          </button>
                          <button
                            type="button"
                            onClick={() => launchInStudio(item.style.id, bestPal.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#c9a45c] px-2.5 py-1 text-[11px] font-semibold text-[#0b0d10] hover:brightness-110"
                          >
                            3D <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {ranked.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllRanked(!showAllRanked)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-2 text-xs font-medium text-[#c9cfd8] hover:border-white/25 hover:text-white"
                >
                  {showAllRanked ? 'Show Top 6 Flagship Matches' : `View All ${ranked.length} Ranked Elevations`}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* 2B. Per-Style Color Science & Harmony Studio */}
        <section className="rounded-3xl border border-white/12 bg-[#12161f] p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-emerald-400">
                <Palette className="h-4 w-4" />
                Architectural Color Physics & Contrast Telemetry
              </div>
              <h2 className="mt-1 text-2xl font-semibold text-white">
                Best-Fit Color Schemes for {activeStyle.name}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                Active Color Fit: {colorEval.activeFitScore}% · SRI {colorEval.metrics.sri} · {colorEval.metrics.peakWallTempC}°C
              </span>
              <select
                value={styleId}
                onChange={(e) => setStyleId(Number(e.target.value))}
                className="rounded-lg border border-white/15 bg-[#0b0e14] px-3 py-1.5 text-xs text-white"
              >
                {STYLES_CATALOG.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {(showAllPalettes ? rankedPalettes : rankedPalettes.slice(0, 6)).map((fit, idx) => {
              const p = fit.palette;
              const isApplied = activePaletteId === p.id;
              return (
                <div
                  key={p.id}
                  className={`flex min-w-0 flex-col justify-between rounded-2xl border p-4 transition ${
                    isApplied
                      ? 'border-[#c9a45c] bg-[#c9a45c]/12'
                      : 'border-white/10 bg-[#0b0e14] hover:border-white/25'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">
                        #{idx + 1} {p.n}
                      </span>
                      <span
                        className={`font-mono-tech rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                          fit.fitScore >= 90
                            ? 'bg-emerald-400/20 text-emerald-300'
                            : 'bg-white/10 text-[#c9a45c]'
                        }`}
                      >
                        {fit.fitScore}% Fit
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[10.5px] text-[#9da6b3]">
                      <span className="rounded bg-white/8 px-1.5 py-0.5 text-[#c9cfd8]">{fit.verdict}</span>
                      <span>{p.mood}</span>
                    </div>

                    {/* 5-Channel Palette Swatch Bar */}
                    <div className="mt-3 grid grid-cols-5 gap-1">
                      {[
                        ['Ground', p.g],
                        ['Upper', p.wall],
                        ['Tower', p.tower],
                        ['Trim', p.trim],
                        ['Accent', p.accent],
                      ].map(([ch, hex]) => (
                        <div key={ch as string} className="text-center">
                          <div
                            className="h-6 rounded border border-white/15"
                            style={{ backgroundColor: hexStr(hex as number) }}
                          />
                          <div className="mt-0.5 text-[9px] text-[#9da6b3]">{ch}</div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-white/[0.03] p-2 text-center text-[10.5px]">
                      <div>
                        <div className="text-[9px] text-[#9da6b3]">Wall SRI</div>
                        <div className="font-mono-tech font-semibold text-emerald-300">{fit.metrics.sri}</div>
                      </div>
                      <div>
                        <div className="text-[9px] text-[#9da6b3]">4pm Wall</div>
                        <div className="font-mono-tech font-semibold text-amber-300">{fit.metrics.peakWallTempC}°C</div>
                      </div>
                      <div>
                        <div className="text-[9px] text-[#9da6b3]">Dust Proof</div>
                        <div className="font-mono-tech font-semibold text-sky-300">{fit.metrics.dustResilience}/100</div>
                      </div>
                    </div>

                    <p className="mt-2.5 text-[11px] leading-relaxed text-[#b9c1cd]">
                      {fit.strengths[0]}
                    </p>
                  </div>

                  <div className="mt-3 flex min-w-0 items-center justify-between gap-2 border-t border-white/8 pt-2.5">
                    <span className="min-w-0 flex-1 truncate text-[10px] text-[#9da6b3]">{p.finishSpec}</span>
                    <button
                      type="button"
                      onClick={() => {
                        applyPalette(p.id);
                      }}
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        isApplied
                          ? 'bg-[#c9a45c] text-[#0b0d10]'
                          : 'bg-white/10 text-white hover:bg-[#c9a45c] hover:text-[#0b0d10]'
                      }`}
                    >
                      {isApplied ? 'Active' : 'Apply'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {rankedPalettes.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllPalettes(!showAllPalettes)}
              className="mt-4 w-full rounded-xl border border-white/10 bg-white/[0.03] py-2 text-xs font-medium text-[#c9cfd8] hover:border-white/25 hover:text-white"
            >
              {showAllPalettes ? 'Show Top 6 Colorways' : `Compare All ${rankedPalettes.length} Architectural Palettes`}
            </button>
          )}
        </section>

        {/* 2C. Room-by-Room Microclimate & Exterior Coating Intelligence */}
        <section className="rounded-3xl border border-white/12 bg-[#12161f] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-amber-300">
                <ThermometerSun className="h-4 w-4" />
                Room-Level Thermal & Repaint Lifecycle Intelligence
              </div>
              <h2 className="mt-1 text-2xl font-semibold text-white">
                West-Exposure Microclimate Impact ({activeStyle.shortName})
              </h2>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0b0e14] px-3.5 py-2 text-xs">
              <span className="text-[#9da6b3]">Recommended Finish: </span>
              <span className="font-medium text-white">{colorEval.coatingSpec}</span>
              <span className="ml-2 font-mono-tech text-[#c9a45c]">
                · Repaint Cycle ~{colorEval.repaintsEveryYears} yrs
              </span>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {roomMicroclimate.map((rm) => (
              <div key={rm.roomId} className="rounded-2xl border border-white/10 bg-[#0b0e14] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">{rm.label}</span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${
                      rm.comfortVerdict === 'Cool Shielded'
                        ? 'bg-emerald-400/20 text-emerald-300'
                        : rm.comfortVerdict === 'Comfortable'
                        ? 'bg-sky-400/20 text-sky-300'
                        : 'bg-amber-400/20 text-amber-300'
                    }`}
                  >
                    {rm.comfortVerdict}
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] text-[#9da6b3]">{rm.orientation}</div>
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-white/[0.03] p-2 text-center">
                  <div>
                    <div className="text-[9px] text-[#9da6b3]">Cooler vs Orig</div>
                    <div className="font-mono-tech text-xs font-semibold text-emerald-300">
                      -{rm.coolerByDegC}°C
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#9da6b3]">Daylight Est</div>
                    <div className="font-mono-tech text-xs font-semibold text-white">
                      {rm.daylightLuxEst} lux
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 text-[10.5px] leading-relaxed text-[#b9c1cd]">{rm.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Parametric Area, Facade Delta & BOQ Research */}
        <section className="rounded-3xl border border-white/12 bg-[#12161f] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-sky-400">
                <Calculator className="h-4 w-4" />
                Parametric Quantities & Cost Research
              </div>
              <h2 className="mt-1 text-2xl font-semibold text-white">
                {activeStyle.name} — Construction Schedule & Material Deltas
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex rounded-lg border border-white/10 bg-[#0b0e14] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setLayoutVariant('canonical')}
                  className={`rounded-md px-3 py-1 transition ${
                    layoutVariant === 'canonical' ? 'bg-[#c9a45c] font-semibold text-[#0b0d10]' : 'text-[#9da6b3]'
                  }`}
                >
                  Canonical V2 Plan
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutVariant('enclosed_v1')}
                  className={`rounded-md px-3 py-1 transition ${
                    layoutVariant === 'enclosed_v1' ? 'bg-[#c9a45c] font-semibold text-[#0b0d10]' : 'text-[#9da6b3]'
                  }`}
                >
                  V1 Enclosed Room 3
                </button>
              </div>

              <select
                value={styleId}
                onChange={(e) => setStyleId(Number(e.target.value))}
                className="rounded-lg border border-white/15 bg-[#0b0e14] px-3 py-1.5 text-xs text-white"
              >
                {STYLES_CATALOG.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Summary KPI Cards */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ['Ground Covered', `${boq.groundCoveredSqFt} sq ft`, `${boq.groundRoomCount} ground zones`],
              ['2nd Floor Enclosed', `${boq.upperEnclosedSqFt} sq ft`, `${boq.upperRoomCount} upper zones`],
              ['Balcony + Sit-Out', `${boq.upperOutdoorSqFt} sq ft`, 'Includes 120 sq ft 4 ft front slab'],
              ['Roof Terrace', `${boq.roofTerraceSqFt} sq ft`, 'Excludes 98 sq ft tower shaft'],
              [
                'Est. 2nd-Floor Expansion',
                activeStyle.original ? '₹0 L (Baseline)' : `₹${boq.totalProjectEstInrLakh} L`,
                `Base ₹${boq.baseStructureEstInrLakh}L + Facade ₹${boq.facadeAddonCostInrLakh}L`,
              ],
            ].map(([lbl, val, sub]) => (
              <div key={lbl} className="rounded-2xl border border-white/10 bg-[#0b0e14] p-4">
                <div className="text-[11px] uppercase tracking-wider text-[#9da6b3]">{lbl}</div>
                <div className="font-mono-tech mt-1 text-xl font-semibold text-white">{val}</div>
                <div className="mt-0.5 text-[11px] text-[#9da6b3]">{sub}</div>
              </div>
            ))}
          </div>

          {/* Rate Slider + Facade Assemblies */}
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#0b0e14] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Base RCC + Finishing Rate Assumption</span>
                <span className="font-mono-tech text-sm font-semibold text-[#c9a45c]">
                  ₹{ratePerSqFtInr.toLocaleString('en-IN')} / sq ft
                </span>
              </div>
              <input
                type="range"
                min={1400}
                max={3000}
                step={50}
                value={ratePerSqFtInr}
                onChange={(e) => setRatePerSqFtInr(Number(e.target.value))}
                className="mt-2 h-1.5 w-full accent-[#c9a45c]"
              />

              <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#9da6b3]">
                Style-Specific Facade Assemblies ({activeStyle.shortName})
              </div>
              <div className="mt-2 space-y-2">
                {activeStyle.facadeAssemblies.map((asm) => (
                  <div
                    key={asm.item}
                    className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-medium text-white">{asm.item}</div>
                      <div className="text-[11px] text-[#9da6b3]">{asm.spec}</div>
                    </div>
                    <span className="font-mono-tech shrink-0 pl-3 text-[11px] text-[#c9a45c]">
                      {asm.quantity}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Structural & MEP Summary */}
            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0b0e14] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Layers className="h-4 w-4 text-sky-400" />
                Structural Stacking & MEP Point Totals
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  ['Switches', boq.mepCounts.switchBoards],
                  ['Sockets', boq.mepCounts.sockets],
                  ['Lights (Est)', boq.mepCounts.ceilingLightsEst],
                  ['Ceiling Fans', boq.mepCounts.fans],
                ].map(([k, v]) => (
                  <div key={k as string} className="rounded-xl bg-white/[0.04] p-2.5">
                    <div className="font-mono-tech text-lg font-semibold text-white">{v}</div>
                    <div className="text-[10px] text-[#9da6b3]">{k}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-2 pt-1">
                {STRUCTURAL_STACKS.map((st) => (
                  <div key={st.id} className="flex items-start gap-2 rounded-xl bg-white/[0.03] p-2.5 text-xs">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <div>
                      <span className="font-medium text-white">{st.title}:</span>{' '}
                      <span className="text-[#b9c1cd]">{st.description}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Complete Room Schedule Table */}
          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-[#0b0e14]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.04] text-[10.5px] uppercase tracking-wider text-[#9da6b3]">
                <tr>
                  <th className="px-4 py-3">Level</th>
                  <th className="px-4 py-3">Zone / Room</th>
                  <th className="px-4 py-3">Dimensions</th>
                  <th className="px-4 py-3">Area</th>
                  <th className="px-4 py-3">Floor Finish</th>
                  <th className="px-4 py-3">Ceiling Spec</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {rooms.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-2.5 font-mono-tech text-[11px] text-[#c9a45c]">
                      {r.lv === 0 ? 'Ground' : '2nd Floor'}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-white">{r.name}</td>
                    <td className="px-4 py-2.5 font-mono-tech text-[#c9cfd8]">{r.size}</td>
                    <td className="px-4 py-2.5 font-mono-tech text-sky-300">{r.areaSqFt} sq ft</td>
                    <td className="px-4 py-2.5 text-[#cfd5de]">{r.floor}</td>
                    <td className="px-4 py-2.5 text-[#9da6b3]">{r.ceil}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3B. Contractor Material Take-Off, 4ft Cantilever Audit & 6-Stage Execution Schedule */}
        <section className="rounded-3xl border border-white/12 bg-[#12161f] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-amber-300">
                <HardHat className="h-4 w-4" />
                Site Execution & Structural Engineering Pack
              </div>
              <h2 className="mt-1 text-2xl font-semibold text-white">
                Material Take-Off, 4 ft Cantilever Audit &amp; 6-Stage Schedule
              </h2>
            </div>
            <Link
              href="/contractor"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#c9a45c] px-4 py-2 text-xs font-semibold text-[#0b0d10] transition hover:brightness-110"
            >
              Open A3 Sheet 7–8 &amp; CSV BOM
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Interactive Value-Engineering Spec Swapper */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-[#0b0e14] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#c9a45c]">
                Interactive Value-Engineering Material Swaps
              </span>
              <span className="font-mono-tech text-xs text-emerald-300">
                Adjusted Project Total: ₹{takeOff.totalMaterialLaborInrLakh}L ({veDelta.costDeltaInrLakh >= 0 ? `+₹${veDelta.costDeltaInrLakh}L` : `-₹${Math.abs(veDelta.costDeltaInrLakh)}L`}) · Repaint ~{veDelta.repaintCycleYears} yrs
              </span>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <div className="mb-1 text-[10.5px] text-[#9da6b3]">Masonry Wall Spec</div>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-black/30 p-0.5 text-[11px]">
                  {[
                    ['aac', 'AAC Light'],
                    ['red_brick', 'Red Brick'],
                  ].map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setValueEng({ masonry: k as 'aac' | 'red_brick' })}
                      className={`rounded-md py-1 transition ${
                        valueEng.masonry === k ? 'bg-[#c9a45c] font-semibold text-[#0b0d10]' : 'text-[#c9cfd8]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1 text-[10.5px] text-[#9da6b3]">Facade Louvers / Battens</div>
                <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-black/30 p-0.5 text-[10.5px]">
                  {[
                    ['wpc_alum', 'WPC/Alum'],
                    ['natural_teak', 'Teak'],
                    ['ms_powder', 'MS Steel'],
                  ].map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setValueEng({ louverMaterial: k as 'wpc_alum' | 'natural_teak' | 'ms_powder' })}
                      className={`rounded-md py-1 transition ${
                        valueEng.louverMaterial === k ? 'bg-[#c9a45c] font-semibold text-[#0b0d10]' : 'text-[#c9cfd8]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1 text-[10.5px] text-[#9da6b3]">Balcony Guardrail</div>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-black/30 p-0.5 text-[11px]">
                  {[
                    ['glass_12mm', '12mm Glass'],
                    ['ss_ms_bars', 'MS / SS Rail'],
                  ].map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setValueEng({ railing: k as 'glass_12mm' | 'ss_ms_bars' })}
                      className={`rounded-md py-1 transition ${
                        valueEng.railing === k ? 'bg-[#c9a45c] font-semibold text-[#0b0d10]' : 'text-[#c9cfd8]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1 text-[10.5px] text-[#9da6b3]">Exterior Paint Coating</div>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-black/30 p-0.5 text-[11px]">
                  {[
                    ['elastomeric_matte', 'Cool Coat (9y)'],
                    ['standard_acrylic', 'Std Acrylic (5y)'],
                  ].map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setValueEng({ paintSystem: k as 'elastomeric_matte' | 'standard_acrylic' })}
                      className={`rounded-md py-1 transition ${
                        valueEng.paintSystem === k ? 'bg-[#c9a45c] font-semibold text-[#0b0d10]' : 'text-[#c9cfd8]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Quantity Summary Pills */}
          <div className="mt-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ['Cement (50 kg)', `${takeOff.cementBags} bags`],
              ['TMT Steel (Fe-500D)', `${takeOff.tmtSteelKg.toLocaleString('en-IN')} kg`],
              ['AAC Masonry Blocks', `${takeOff.aacBlocksNos.toLocaleString('en-IN')} nos`],
              ['Sand + Aggregate', `${takeOff.sandCuFt + takeOff.aggregateCuFt} cu ft`],
              ['Tiles (All Zones)', `${takeOff.flooringTilesSqFt} sq ft`],
              ['Exterior Paint + WP', `${takeOff.exteriorPaintLiters}L + ${takeOff.waterproofingLiters}L`],
            ].map(([lbl, val]) => (
              <div key={lbl} className="rounded-xl border border-white/8 bg-[#0b0e14] p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#9da6b3]">{lbl}</div>
                <div className="font-mono-tech mt-1 text-sm font-semibold text-white">{val}</div>
              </div>
            ))}
          </div>

          {/* 4 ft Cantilever Structural Safety Card */}
          <div
            className={`mt-5 rounded-2xl border p-4 ${
              cantileverAudit.loadTier.startsWith('Heavy')
                ? 'border-amber-400/35 bg-amber-400/10'
                : cantileverAudit.loadTier.startsWith('Moderate')
                ? 'border-sky-400/30 bg-sky-400/8'
                : 'border-emerald-400/30 bg-emerald-400/8'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-semibold text-white">
                <AlertTriangle className="h-4 w-4 text-[#f6c453]" />
                4 ft Front Cantilever Slab Check — {activeStyle.shortName}
              </span>
              <span className="font-mono-tech rounded-full bg-black/40 px-3 py-0.5 text-xs font-semibold text-white">
                {cantileverAudit.loadTier} · ~{cantileverAudit.estimatedFrontEdgeLoadKgPerFt} kg/ft
              </span>
            </div>
            <p className="mt-2 text-xs text-[#e0e4eb]">{cantileverAudit.deflectionRiskNote}</p>
            <p className="mt-1 text-xs font-medium text-[#f6c453]">
              Contractor Instruction: {cantileverAudit.contractorInstruction}
            </p>
          </div>

          {/* 6-Stage Execution Schedule */}
          <div className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {stageSchedule.map((st) => (
              <div key={st.stage} className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0b0e14] p-4">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-tech font-bold text-[#c9a45c]">
                      Stage {st.stage} · {st.weeks}
                    </span>
                    <span className="font-mono-tech rounded bg-white/10 px-2 py-0.5 text-[10.5px] text-emerald-300">
                      {st.paymentSharePct}% (₹{st.trancheInrLakh}L)
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-white">{st.title}</div>
                  <p className="mt-1.5 text-[11.5px] text-[#cfd5de]">{st.deliverables}</p>
                </div>
                <div className="mt-3 flex items-start gap-1.5 border-t border-white/8 pt-2 text-[10.5px] text-[#9da6b3]">
                  <ClipboardCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
                  <span>{st.qcChecklist}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Saved Shortlist Side-by-Side Comparison when pinned in Studio */}
          {shortlist.length > 0 && (
            <div className="mt-6 rounded-2xl border border-[#c9a45c]/30 bg-[#0b0e14] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Bookmark className="h-4 w-4 text-[#c9a45c]" />
                  Pinned Client Shortlist Side-by-Side ({shortlist.length})
                </span>
                <span className="text-[11px] text-[#9da6b3]">Click any slot to load & inspect</span>
              </div>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                {shortlist.map((cand) => {
                  const st = getStyleById(cand.styleId);
                  const eff = { ...st, ...(cand.colorOverride ?? {}) };
                  const cEval = evaluateActiveStyleColors(eff);
                  const cAudit = computeCantileverSafetyAudit(eff);
                  const cBoq = computeParametricBOQ(eff.id, cand.layoutVariant, ratePerSqFtInr);
                  return (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() => loadShortlistItem(cand.id)}
                      className="rounded-xl border border-white/12 bg-white/[0.03] p-3 text-left transition hover:border-[#c9a45c]"
                    >
                      <div className="text-xs font-semibold text-white">{cand.label}</div>
                      <div className="text-[10.5px] text-[#c9a45c]">{st.name}</div>
                      <div className="mt-2 space-y-1 text-[10.5px] text-[#cfd5de]">
                        <div>Est Total: ₹{cBoq.totalProjectEstInrLakh}L</div>
                        <div>West Shade: {st.scores.westShading}% · SRI {cEval.metrics.sri}</div>
                        <div>4pm Wall: {cEval.metrics.peakWallTempC}°C</div>
                        <div>Slab Load: {cAudit.estimatedFrontEdgeLoadKgPerFt} kg/ft</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
