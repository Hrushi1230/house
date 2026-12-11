'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Eye,
  Footprints,
  LayoutGrid,
  MousePointerClick,
  Palette as PaletteIcon,
  Play,
  RotateCcw,
  Share2,
  Sliders,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { STYLES_CATALOG, getStyleById } from '@/data/stylesCatalog';
import { evaluateActiveStyleColors, getBestFitPalettesForStyle } from '@/data/researchMetrics';
import { getEffectiveStyle, useHouseStore, type ExploreMode } from '@/stores/useHouseStore';

const hexStr = (v: number) => `#${v.toString(16).padStart(6, '0')}`;

const MODE_OPTIONS: Array<{ id: ExploreMode; label: string; icon: typeof Eye }> = [
  { id: 'orbit', label: 'Orbit', icon: Eye },
  { id: 'scroll', label: 'Scroll Tour', icon: MousePointerClick },
  { id: 'tour', label: 'Cinema', icon: Play },
  { id: 'walk', label: 'Walk', icon: Footprints },
  { id: 'plan2', label: '2nd Plan', icon: LayoutGrid },
  { id: 'plan1', label: 'Ground', icon: LayoutGrid },
];

export function StudioSidebar() {
  const collapsed = !useHouseStore((s) => s.designDrawerOpen);
  const setCollapsed = (c: boolean) => useHouseStore.getState().setDesignDrawerOpen(!c);
  const [activeTab, setActiveTab] = useState<'styles' | 'colors' | 'layout'>('styles');
  const [styleFilter, setStyleFilter] = useState<'all' | 'new' | 'classic'>('all');
  const [copiedLink, setCopiedLink] = useState(false);

  const styleId = useHouseStore((s) => s.styleId);
  const colorOverrides = useHouseStore((s) => s.colorOverrides);
  const compareMode = useHouseStore((s) => s.compareMode);
  const compareStyleId = useHouseStore((s) => s.compareStyleId);
  const activePaletteId = useHouseStore((s) => s.activePaletteId);
  const layoutVariant = useHouseStore((s) => s.layoutVariant);
  const mode = useHouseStore((s) => s.mode);
  const shortlist = useHouseStore((s) => s.shortlist);

  const setStyleId = useHouseStore((s) => s.setStyleId);
  const setCompareMode = useHouseStore((s) => s.setCompareMode);
  const setCompareStyleId = useHouseStore((s) => s.setCompareStyleId);
  const applyPalette = useHouseStore((s) => s.applyPalette);
  const setStyleColorChannel = useHouseStore((s) => s.setStyleColorChannel);
  const resetStyleColors = useHouseStore((s) => s.resetStyleColors);
  const setLayoutVariant = useHouseStore((s) => s.setLayoutVariant);
  const setMode = useHouseStore((s) => s.setMode);
  const pinCurrentToShortlist = useHouseStore((s) => s.pinCurrentToShortlist);
  const removeShortlistItem = useHouseStore((s) => s.removeShortlistItem);
  const loadShortlistItem = useHouseStore((s) => s.loadShortlistItem);

  const handleCopyShareLink = async () => {
    const params = new URLSearchParams();
    params.set('style', String(styleId));
    if (activePaletteId) params.set('palette', activePaletteId);
    const ov = colorOverrides[styleId];
    if (ov && !activePaletteId) {
      if (ov.wall !== undefined) params.set('wall', ov.wall.toString(16).padStart(6, '0'));
      if (ov.g !== undefined) params.set('g', ov.g.toString(16).padStart(6, '0'));
      if (ov.tower !== undefined) params.set('tower', ov.tower.toString(16).padStart(6, '0'));
      if (ov.trim !== undefined) params.set('trim', ov.trim.toString(16).padStart(6, '0'));
      if (ov.wood !== undefined) params.set('wood', ov.wood.toString(16).padStart(6, '0'));
      if (ov.accent !== undefined) params.set('accent', ov.accent.toString(16).padStart(6, '0'));
    }
    if (layoutVariant !== 'canonical') params.set('layout', layoutVariant);
    const url = `${window.location.origin}/studio?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      window.prompt('Copy shareable design URL:', url);
    }
  };

  const activeStyle = getEffectiveStyle(styleId, colorOverrides);
  const rankedPalettes = getBestFitPalettesForStyle(activeStyle);
  const colorEval = evaluateActiveStyleColors(activeStyle);
  const newCount = STYLES_CATALOG.filter((s) => s.isNew).length;
  const classicCount = STYLES_CATALOG.filter((s) => !s.isNew && !s.original).length;
  const filteredStyles = STYLES_CATALOG.filter((s) =>
    styleFilter === 'new' ? Boolean(s.isNew) : styleFilter === 'classic' ? !s.isNew : true
  );

  return (
    <>
      <AnimatePresence>
        {collapsed && (
          <motion.button
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            onClick={() => setCollapsed(false)}
            data-ui-scroll-guard
            className="fixed left-2.5 top-[68px] z-30 flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#0f1319]/90 px-2.5 py-1.5 text-xs font-medium text-white shadow-xl backdrop-blur-xl hover:border-white/25 lg:left-3 lg:top-20 lg:gap-2 lg:px-3 lg:py-2"
          >
            <Sliders className="h-3.5 w-3.5 text-[#c9a45c]" />
            <span>Design Panel</span>
            <ChevronRight className="h-3.5 w-3.5 text-[#9da6b3]" />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!collapsed && (
          <motion.aside
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            data-ui-scroll-guard
            className="fixed bottom-28 left-2.5 right-2.5 top-[68px] z-40 flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0f1319]/92 shadow-2xl shadow-black/60 backdrop-blur-xl sm:right-auto sm:w-[304px] lg:bottom-24 lg:left-3 lg:top-20 lg:z-30 lg:bg-[#0f1319]/86"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-white/10 px-4 py-3">
              <div>
                <h1 className="text-sm font-semibold tracking-tight text-white">
                  House 30 × 37 ft Studio
                </h1>
                <p className="text-[11px] text-[#9da6b3]">
                  {STYLES_CATALOG.length} elevation studies · 21°N west-facing
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse panel"
                className="rounded-lg border border-white/10 p-1 text-[#9da6b3] transition hover:border-white/25 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>

            {/* Explore Mode Grid */}
            <div className="border-b border-white/10 px-3 py-2.5">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#9da6b3]">
                Explore Mode
              </div>
              <div className="grid grid-cols-3 gap-1">
                {MODE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const on = mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMode(opt.id)}
                      className={`relative flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                        on ? 'text-[#0b0d10]' : 'bg-white/[0.04] text-[#c9cfd8] hover:bg-white/[0.09]'
                      }`}
                    >
                      {on && (
                        <motion.span
                          layoutId="studio-mode-pill"
                          transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[#c9a45c]"
                        />
                      )}
                      <Icon className="relative z-10 h-3 w-3" />
                      <span className="relative z-10">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Panel Tabs */}
            <div className="flex border-b border-white/10 px-3 pt-2 text-[11px] font-medium">
              {[
                { id: 'styles', label: `${STYLES_CATALOG.length} Styles` },
                { id: 'colors', label: 'Palette & Paint' },
                { id: 'layout', label: 'Compare & Plan' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as typeof activeTab)}
                  className={`relative flex-1 pb-2 text-center transition ${
                    activeTab === t.id ? 'text-[#c9a45c]' : 'text-[#9da6b3] hover:text-white'
                  }`}
                >
                  {t.label}
                  {activeTab === t.id && (
                    <motion.span
                      layoutId="studio-tab-line"
                      className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#c9a45c]"
                    />
                  )}
                </button>
              ))}
            </div>

            {/* Scrollable Tab Body */}
            <div className="flex-1 space-y-3 overflow-y-auto p-3">
              {activeTab === 'styles' && (
                <>
                  <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/30 p-1 text-[10.5px]">
                    {([
                      ['all', `All (${STYLES_CATALOG.length})`],
                      ['new', `New Best (${newCount})`],
                      ['classic', `Classic (${classicCount})`],
                    ] as const).map(([fId, label]) => (
                      <button
                        key={fId}
                        type="button"
                        onClick={() => setStyleFilter(fId)}
                        className={`rounded-lg py-1 font-medium transition ${
                          styleFilter === fId
                            ? 'bg-[#c9a45c] text-[#0b0d10]'
                            : 'text-[#b7bfcc] hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    {filteredStyles.map((st) => {
                      const on = styleId === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setStyleId(st.id)}
                          className={`group w-full rounded-xl border p-2.5 text-left transition ${
                            on
                              ? 'border-[#c9a45c]/70 bg-[#c9a45c]/12 shadow-lg shadow-black/20'
                              : 'border-white/8 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-start gap-2 pt-0.5">
                              <span
                                className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/25"
                                style={{ backgroundColor: st.accentHex }}
                              />
                              <span className="text-xs font-semibold leading-snug text-white">{st.name}</span>
                            </div>
                            <span className="font-mono-tech shrink-0 rounded bg-white/8 px-1.5 py-0.5 text-[10px] text-[#c9cfd8]">
                              {st.scores.westShading}% shade
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between gap-1.5 text-[10.5px] text-[#9da6b3]">
                            <div className="flex min-w-0 items-center gap-1.5">
                              {st.isNew && (
                                <span className="shrink-0 rounded bg-emerald-400/20 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-emerald-300 uppercase">
                                  {st.badge ?? 'NEW'}
                                </span>
                              )}
                              <span className="truncate">{st.tag}</span>
                            </div>
                            <span className="shrink-0 pl-1 text-[10px] text-[#c9a45c]">{st.costTier}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Style Architectural Brief */}
                  <div className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs leading-relaxed">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-semibold text-[#c9a45c]">{activeStyle.name}</span>
                      <span className="font-mono-tech text-[10px] text-[#9da6b3]">{activeStyle.category}</span>
                    </div>
                    <p className="text-[11.5px] text-[#d4d8df]">{activeStyle.info}</p>
                    <div className="mt-2 rounded-lg bg-white/[0.04] p-2 text-[11px] text-[#9da6b3]">
                      <strong className="text-white">Climate thesis:</strong> {activeStyle.climateStrategy}
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'colors' && (
                <>
                  {activeStyle.original ? (
                    <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-xs text-amber-200">
                      Original As-Built reflects your measured existing plaster palette. Select any proposed style (1–14) to customize finishes.
                    </div>
                  ) : (
                    <>
                      {/* Intelligent Active Color Fit Readout */}
                      <div className="rounded-xl border border-[#c9a45c]/30 bg-[#c9a45c]/10 p-2.5 text-[11px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1 font-semibold text-white">
                            <Sparkles className="h-3.5 w-3.5 text-[#c9a45c]" />
                            Color Intelligence ({activeStyle.shortName})
                          </span>
                          <span className="font-mono-tech rounded bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            {colorEval.activeFitScore}% Fit
                          </span>
                        </div>
                        <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg bg-black/30 p-1.5 text-center">
                          <div>
                            <div className="text-[9px] uppercase text-[#9da6b3]">Wall SRI</div>
                            <div className="font-mono-tech text-[11px] font-semibold text-emerald-300">
                              {colorEval.metrics.sri}
                            </div>
                          </div>
                          <div>
                            <div className="text-[9px] uppercase text-[#9da6b3]">4pm Wall</div>
                            <div className="font-mono-tech text-[11px] font-semibold text-amber-300">
                              {colorEval.metrics.peakWallTempC}°C
                            </div>
                          </div>
                          <div>
                            <div className="text-[9px] uppercase text-[#9da6b3]">Contrast</div>
                            <div className="font-mono-tech text-[11px] font-semibold text-white">
                              {colorEval.metrics.contrastRatio}:1
                            </div>
                          </div>
                        </div>
                        {activePaletteId !== colorEval.nearestBestPalette.palette.id && (
                          <button
                            type="button"
                            onClick={() => applyPalette(colorEval.nearestBestPalette.palette.id)}
                            className="mt-2 flex w-full items-center justify-between rounded-lg bg-[#c9a45c] px-2.5 py-1.5 text-[10.5px] font-semibold text-[#0b0d10] transition hover:brightness-110"
                          >
                            <span>Apply Best: {colorEval.nearestBestPalette.palette.n}</span>
                            <span>{colorEval.nearestBestPalette.fitScore}%</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9da6b3]">
                          <PaletteIcon className="h-3.5 w-3.5 text-[#c9a45c]" />
                          Best-Fit Palettes ({rankedPalettes.length})
                        </span>
                        <button
                          type="button"
                          onClick={resetStyleColors}
                          className="flex items-center gap-1 text-[11px] text-[#9da6b3] hover:text-white"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Reset
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {rankedPalettes.map((fit, idx) => {
                          const p = fit.palette;
                          const on = activePaletteId === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => applyPalette(p.id)}
                              className={`w-full rounded-xl border px-2.5 py-2 text-left text-xs transition ${
                                on
                                  ? 'border-[#c9a45c]/75 bg-[#c9a45c]/14 text-white'
                                  : 'border-white/8 bg-white/[0.03] text-[#d4d8df] hover:border-white/20'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  <span className="flex shrink-0 gap-0.5">
                                    {[p.g, p.wall, p.tower, p.wood, p.accent].map((c, cIdx) => (
                                      <i
                                        key={cIdx}
                                        className="inline-block h-3 w-2.5 rounded-sm border border-white/20"
                                        style={{ backgroundColor: hexStr(c) }}
                                      />
                                    ))}
                                  </span>
                                  <span className="truncate text-[11px] font-semibold">{p.n}</span>
                                </div>
                                <span
                                  className={`font-mono-tech shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-bold ${
                                    idx === 0
                                      ? 'bg-emerald-400/20 text-emerald-300'
                                      : 'bg-white/10 text-[#c9cfd8]'
                                  }`}
                                >
                                  {fit.fitScore}% fit
                                </span>
                              </div>
                              <div className="mt-1 flex items-center justify-between text-[10px] text-[#9da6b3]">
                                <span>{idx === 0 ? 'Top Match · ' : ''}{p.mood}</span>
                                <span className="font-mono-tech">SRI {fit.metrics.sri} · {fit.metrics.peakWallTempC}°C</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="pt-2">
                        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#9da6b3]">
                          Live Material Channels
                        </div>
                        <div className="space-y-2 rounded-xl border border-white/10 bg-black/25 p-3">
                          {(
                            [
                              ['Upper Walls', 'wall', activeStyle.wall],
                              ['Ground Walls', 'g', activeStyle.g],
                              ['Stair Tower', 'tower', activeStyle.tower ?? activeStyle.wall],
                              ['Trim & Frames', 'trim', activeStyle.trim],
                              ['Wood / Oak Accents', 'wood', activeStyle.wood],
                              ['Metallic / Accent', 'accent', activeStyle.accent],
                            ] as const
                          ).map(([label, key, val]) => (
                            <label key={key} className="flex items-center justify-between text-xs text-[#d4d8df]">
                              <span>{label}</span>
                              <div className="flex items-center gap-2">
                                <span className="font-mono-tech text-[10px] text-[#9da6b3] uppercase">
                                  {hexStr(val)}
                                </span>
                                <input
                                  type="color"
                                  value={hexStr(val)}
                                  onChange={(e) =>
                                    setStyleColorChannel(key, parseInt(e.target.value.slice(1), 16))
                                  }
                                  className="h-6 w-10 cursor-pointer rounded border border-white/20 bg-transparent p-0"
                                />
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}

              {activeTab === 'layout' && (
                <div className="space-y-4">
                  {/* Pin & Share Shortlist */}
                  <div className="rounded-xl border border-[#c9a45c]/30 bg-[#c9a45c]/8 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                        <Bookmark className="h-3.5 w-3.5 text-[#c9a45c]" />
                        Saved Shortlist ({shortlist.length}/4)
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyShareLink}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[10px] font-medium text-white hover:bg-white/20"
                      >
                        {copiedLink ? <Check className="h-3 w-3 text-emerald-400" /> : <Share2 className="h-3 w-3 text-[#c9a45c]" />}
                        {copiedLink ? 'Copied URL' : 'Share Link'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => pinCurrentToShortlist()}
                      className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#c9a45c] py-1.5 text-[11px] font-semibold text-[#0b0d10] transition hover:brightness-110"
                    >
                      <Bookmark className="h-3 w-3" />
                      Pin Current Design + Colors
                    </button>

                    {shortlist.length > 0 && (
                      <div className="mt-2.5 space-y-1.5">
                        {shortlist.map((item) => {
                          const st = getStyleById(item.styleId);
                          return (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-1.5 rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5"
                            >
                              <button
                                type="button"
                                onClick={() => loadShortlistItem(item.id)}
                                className="min-w-0 flex-1 text-left"
                              >
                                <div className="truncate text-[11px] font-semibold text-white">{item.label}</div>
                                <div className="truncate text-[9.5px] text-[#9da6b3]">
                                  {st.shortName} · {item.paletteId ?? 'Custom'} · {item.savedAt}
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => removeShortlistItem(item.id)}
                                aria-label="Remove saved option"
                                className="rounded p-1 text-[#9da6b3] hover:text-rose-400"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Split-Screen A/B Compare */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                        <Columns2 className="h-4 w-4 text-[#c9a45c]" />
                        Split-Wipe Compare
                      </span>
                      <button
                        type="button"
                        onClick={() => setCompareMode(!compareMode)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          compareMode ? 'bg-[#c9a45c] text-[#0b0d10]' : 'bg-white/10 text-[#c9cfd8]'
                        }`}
                      >
                        {compareMode ? 'Active' : 'Enable'}
                      </button>
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#9da6b3]">
                      Slice the 3D viewport between your active elevation and a comparison design under identical solar light.
                    </p>
                    <label className="mt-2.5 block text-[11px] text-[#c9cfd8]">
                      Right-side style
                      <select
                        value={compareStyleId}
                        onChange={(e) => setCompareStyleId(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b0d10] px-2.5 py-1.5 text-xs text-white"
                      >
                        {STYLES_CATALOG.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Second Floor Plan Variant */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="text-xs font-semibold text-white">2nd Floor Plan Variant</div>
                    <p className="mt-1 text-[11px] text-[#9da6b3]">
                      Compare the canonical open sit-out + store plan against the enclosed V1 Room 3 prototype.
                    </p>
                    <div className="mt-2.5 grid grid-cols-1 gap-1.5">
                      {[
                        {
                          id: 'canonical' as const,
                          title: 'Canonical V2 (Sit-out + Store)',
                          sub: '7×18 open sit-out, 7×23 store, 7×14 tower',
                        },
                        {
                          id: 'enclosed_v1' as const,
                          title: 'Prototype V1 (Enclosed Room 3)',
                          sub: 'Adds 7×14 enclosed front room over patika',
                        },
                      ].map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setLayoutVariant(v.id)}
                          className={`rounded-lg border px-2.5 py-2 text-left transition ${
                            layoutVariant === v.id
                              ? 'border-[#c9a45c] bg-[#c9a45c]/15 text-white'
                              : 'border-white/10 bg-black/20 text-[#c9cfd8] hover:border-white/25'
                          }`}
                        >
                          <div className="text-xs font-medium">{v.title}</div>
                          <div className="text-[10.5px] text-[#9da6b3]">{v.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
