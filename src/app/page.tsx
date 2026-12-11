'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Lenis from 'lenis';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  FileSpreadsheet,
  Layers3,
  Printer,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { HouseCanvas } from '@/components/studio/HouseCanvas';
import { STRUCTURAL_STACKS } from '@/data/houseSpec';
import { getBestFitPalettesForStyle } from '@/data/researchMetrics';
import { STYLES_CATALOG } from '@/data/stylesCatalog';
import { useHouseStore } from '@/stores/useHouseStore';

export default function ShowcaseHomePage() {
  const router = useRouter();
  const [galleryFilter, setGalleryFilter] = useState<'all' | 'new' | 'classic'>('all');
  const styleId = useHouseStore((s) => s.styleId);
  const setStyleId = useHouseStore((s) => s.setStyleId);
  const applyStyleAndPalette = useHouseStore((s) => s.applyStyleAndPalette);

  const visibleGallery = STYLES_CATALOG.filter((s) =>
    galleryFilter === 'new' ? Boolean(s.isNew) : galleryFilter === 'classic' ? !s.isNew : true
  );

  useEffect(() => {
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    let rafId = 0;
    const loop = (t: number) => {
      lenis.raf(t);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  const activeStyle = STYLES_CATALOG.find((s) => s.id === styleId) ?? STYLES_CATALOG[0];

  const openInStudio = (id: number, paletteId?: string | null) => {
    applyStyleAndPalette(id, paletteId);
    const qs = paletteId ? `?style=${id}&palette=${encodeURIComponent(paletteId)}` : `?style=${id}`;
    router.push(`/studio${qs}`);
  };

  return (
    <main className="min-h-screen bg-[#0b0d10] text-[#f5f2eb]">
      {/* Section 1: Live 3D Architectural Hero */}
      <section className="relative flex min-h-screen flex-col justify-between overflow-hidden pt-20 pb-8">
        {/* Live 3D Backdrop Stage */}
        <div className="absolute inset-0 z-0">
          <HouseCanvas heroPreview />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b0d10]/90 via-[#0b0d10]/35 to-transparent" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0d10]/90 via-transparent to-[#0b0d10]/45" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="max-w-2xl"
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[10.5px] tracking-wider text-[#c9a45c] uppercase backdrop-blur-md sm:px-3.5 sm:py-1.5 sm:text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              30 × 37 ft · Two-Storey Transformation Research
            </div>

            <h1 className="font-serif-display text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-7xl">
              West-Facing Craft,{' '}
              <span className="italic" style={{ color: activeStyle.accentHex }}>
                Fifteen Editions.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#cfd5de] sm:text-lg">
              An interactive architectural & construction research showcase comparing your{' '}
              <span className="text-white font-medium">as-built ground floor</span> against{' '}
              <span className="text-white font-medium">fourteen bespoke front elevations</span>—featuring 6 flagship modernist, parametric, colonnade & biophilic fronts with{' '}
              21°N solar shading telemetry, exploded tectonic strata, A3 contractor drawings, and 1:100 3D-print STL exports.
            </p>

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/studio"
                className="inline-flex items-center gap-2 rounded-full bg-[#c9a45c] px-6 py-3 text-sm font-semibold text-[#0b0d10] shadow-lg shadow-[#c9a45c]/20 transition hover:brightness-110"
              >
                Launch 3D Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/research"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-5 py-3 text-sm font-medium text-white backdrop-blur-md transition hover:bg-white/12"
              >
                <Compass className="h-4 w-4 text-[#c9a45c]" />
                Solar & BOQ Research
              </Link>
              <Link
                href="/contractor"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-5 py-3 text-sm font-medium text-white backdrop-blur-md transition hover:bg-white/12"
              >
                <Printer className="h-4 w-4 text-[#c9a45c]" />
                A3 Sheets & STL
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Live Hero Style Switcher Strip */}
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6">
          <div className="rounded-2xl border border-white/12 bg-[#0f1319]/80 p-3 backdrop-blur-xl">
            <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-[#9da6b3]">
              <span>PREVIEW LIVE ELEVATION IN HERO STAGE:</span>
              <span className="font-mono-tech text-[#c9a45c]">
                Active: {activeStyle.name} · {activeStyle.scores.westShading}% West Shading
              </span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {STYLES_CATALOG.map((st) => {
                const on = st.id === styleId;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStyleId(st.id)}
                    className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      on
                        ? 'border-[#c9a45c] bg-[#c9a45c]/15 text-white'
                        : 'border-white/8 bg-white/[0.03] text-[#c9cfd8] hover:border-white/25'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: st.accentHex }}
                    />
                    <span>{st.shortName}</span>
                    {st.isNew && (
                      <span className="rounded bg-emerald-400/20 px-1 py-0.5 text-[9px] font-bold uppercase text-emerald-300">
                        {st.badge === 'Best Front' ? 'BEST' : 'NEW'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Key Plot & Structural Engineering Metrics */}
      <section className="border-y border-white/8 bg-[#10141b] py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-6 md:grid-cols-4">
            {[
              { label: 'Plot & Envelope', value: '30 × 37 ft', sub: '+ 4 ft existing front cantilever slab' },
              { label: 'Solar Orientation', value: '21° N West', sub: 'Peak thermal analysis 2:00 – 5:30 pm' },
              { label: 'Elevation Catalog', value: '8 + Original', sub: 'Unified from minimal to Bangla terracotta' },
              { label: 'Contractor Outputs', value: '6 A3 + 4 STL', sub: '1:60 vector plans & 1:100 mm 3D print' },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
              >
                <div className="text-xs uppercase tracking-wider text-[#9da6b3]">{stat.label}</div>
                <div className="font-serif-display mt-2 text-4xl font-semibold text-white">{stat.value}</div>
                <div className="mt-1 text-xs text-[#9da6b3]">{stat.sub}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Complete Architectural Gallery */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#c9a45c]">
              Architectural Catalogue · 6 New Flagships + 8 Classics + Original
            </div>
            <h2 className="font-serif-display mt-1 text-3xl font-semibold text-white sm:text-5xl">
              Fifteen Elevation Studies on One Structural Grid
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-full border border-white/12 bg-white/[0.04] p-1 text-xs">
              {([
                ['all', `All (${STYLES_CATALOG.length})`],
                ['new', 'New Flagships (6)'],
                ['classic', 'Previous Studies (9)'],
              ] as const).map(([fId, label]) => (
                <button
                  key={fId}
                  type="button"
                  onClick={() => setGalleryFilter(fId)}
                  className={`rounded-full px-3.5 py-1.5 font-medium transition ${
                    galleryFilter === fId ? 'bg-[#c9a45c] text-[#0b0d10]' : 'text-[#c9cfd8] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <Link
              href="/research"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#c9a45c] hover:underline"
            >
              Compare full solar & cost matrix <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleGallery.map((st, idx) => {
            const topColor = getBestFitPalettesForStyle(st)[0];
            return (
              <motion.div
                key={st.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: Math.min(idx * 0.05, 0.3) }}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition hover:border-[#c9a45c]/50 ${
                  st.isNew ? 'border-[#c9a45c]/30 bg-[#141923]' : 'border-white/10 bg-[#12161f]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-tech rounded-md bg-white/8 px-2 py-0.5 text-[10px] uppercase text-[#c9cfd8]">
                        {st.category}
                      </span>
                      {st.badge && (
                        <span className="rounded-md bg-emerald-400/20 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                          {st.badge}
                        </span>
                      )}
                    </div>
                    <span className="font-mono-tech text-xs font-semibold text-[#c9a45c]">
                      {st.costTier}
                    </span>
                  </div>

                  <h3 className="mt-3 text-xl font-semibold text-white">{st.name}</h3>
                  <p className="mt-1 text-xs font-medium text-[#c9a45c]">{st.tag}</p>
                  <p className="mt-3 text-xs leading-relaxed text-[#b9c1cd]">{st.info}</p>

                  {/* Material Swatch Strip */}
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {[st.g, st.wall, st.tower ?? st.wall, st.trim, st.accent].map((c, k) => (
                        <span
                          key={k}
                          className="h-4 w-7 rounded border border-white/15"
                          style={{ backgroundColor: `#${c.toString(16).padStart(6, '0')}` }}
                        />
                      ))}
                    </div>
                    <span className="font-mono-tech text-[10px] text-emerald-300">
                      SRI {topColor.metrics.sri}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[10.5px] text-[#9da6b3]">
                    Best-fit colorway: <span className="text-white">{topColor.palette.n}</span> ({topColor.fitScore}% fit)
                  </div>

                  {/* Mini Research Metrics */}
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-black/30 p-2.5 text-center">
                    <div>
                      <div className="text-[10px] text-[#9da6b3]">West Shade</div>
                      <div className="font-mono-tech text-xs font-semibold text-emerald-400">
                        {st.scores.westShading}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#9da6b3]">Rain Shield</div>
                      <div className="font-mono-tech text-xs font-semibold text-sky-300">
                        {st.scores.rainProtection}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#9da6b3]">Facade Delta</div>
                      <div className="font-mono-tech text-xs font-semibold text-amber-300">
                        {st.facadeAddonCostInrLakh ? `+₹${st.facadeAddonCostInrLakh}L` : 'Baseline'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => openInStudio(st.id)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] py-2.5 text-xs font-semibold text-white transition hover:bg-[#c9a45c] hover:text-[#0b0d10]"
                  >
                    Inspect 3D
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  {!st.original && (
                    <button
                      type="button"
                      onClick={() => openInStudio(st.id, topColor.palette.id)}
                      className="rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-2.5 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-400 hover:text-[#0b0d10]"
                    >
                      Best Color
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Section 4: Structural Continuity & Research Architecture */}
      <section className="border-t border-white/8 bg-[#10141b] py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-10 max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#c9a45c]">
              Structural & Plumbing Integrity
            </div>
            <h2 className="font-serif-display mt-1 text-4xl font-semibold text-white">
              Engineered Over Your Existing Ground Slab
            </h2>
            <p className="mt-2 text-sm text-[#9da6b3]">
              Every second-floor room and bathroom stacks vertically over existing masonry walls and wet zones—minimizing slab deflection and drainage offsets.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {STRUCTURAL_STACKS.map((stack) => (
              <div key={stack.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-semibold text-white">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    {stack.title}
                  </span>
                  <span className="font-mono-tech text-[11px] text-[#c9a45c]">{stack.coords}</span>
                </div>
                <div className="mt-1 text-xs font-medium text-sky-300">{stack.zone}</div>
                <p className="mt-2 text-xs leading-relaxed text-[#b9c1cd]">{stack.description}</p>
              </div>
            ))}
          </div>

          {/* Footer quick links */}
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            <Link
              href="/studio"
              className="group flex items-center justify-between rounded-2xl border border-white/12 bg-[#141923] p-5 transition hover:border-[#c9a45c]"
            >
              <div>
                <Layers3 className="h-5 w-5 text-[#c9a45c]" />
                <div className="mt-2 font-semibold text-white">Interactive 3D & Split Compare</div>
                <div className="text-xs text-[#9da6b3]">Exploded strata, WASD walk, GPU path-tracing</div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#9da6b3] transition group-hover:translate-x-1 group-hover:text-white" />
            </Link>
            <Link
              href="/research"
              className="group flex items-center justify-between rounded-2xl border border-white/12 bg-[#141923] p-5 transition hover:border-[#c9a45c]"
            >
              <div>
                <Sun className="h-5 w-5 text-[#f6c453]" />
                <div className="mt-2 font-semibold text-white">21°N Solar & BOQ Research Lab</div>
                <div className="text-xs text-[#9da6b3]">Hourly west thermal curves & intelligent matcher</div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#9da6b3] transition group-hover:translate-x-1 group-hover:text-white" />
            </Link>
            <Link
              href="/contractor"
              className="group flex items-center justify-between rounded-2xl border border-white/12 bg-[#141923] p-5 transition hover:border-[#c9a45c]"
            >
              <div>
                <FileSpreadsheet className="h-5 w-5 text-sky-400" />
                <div className="mt-2 font-semibold text-white">A3 Drawings & 1:100 STL Studio</div>
                <div className="text-xs text-[#9da6b3]">Print-ready vector sheets & binary STL download</div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#9da6b3] transition group-hover:translate-x-1 group-hover:text-white" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
