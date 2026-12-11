'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { DOOR_WINDOW_SCHEDULE, SUBSURFACE_UTILITIES } from '@/data/houseSpec';
import {
  computeCantileverSafetyAudit,
  computeContractorTakeOff,
  computeStageSchedule,
  evaluateActiveStyleColors,
} from '@/data/researchMetrics';
import { STYLES_CATALOG } from '@/data/stylesCatalog';
import { HouseEngine } from '@/engine/HouseEngine';
import { getEffectiveStyle, useHouseStore } from '@/stores/useHouseStore';

const DrawingSheets = dynamic(
  () => import('@/components/contractor/DrawingSheets').then((m) => m.DrawingSheets),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-3xl border border-white/10 bg-[#12161f] p-12 text-center text-sm text-[#9da6b3]">
        Loading A3 Vector Drawing Sheets...
      </div>
    ),
  }
);

const StlStudio = dynamic(
  () => import('@/components/contractor/StlStudio').then((m) => m.StlStudio),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-3xl border border-white/10 bg-[#12161f] p-12 text-center text-sm text-[#9da6b3]">
        Preparing 1:100 Binary STL Studio...
      </div>
    ),
  }
);

export default function ContractorPage() {
  const styleId = useHouseStore((s) => s.styleId);
  const colorOverrides = useHouseStore((s) => s.colorOverrides);
  const layoutVariant = useHouseStore((s) => s.layoutVariant);
  const ratePerSqFtInr = useHouseStore((s) => s.ratePerSqFtInr);
  const valueEng = useHouseStore((s) => s.valueEng);
  const setStyleId = useHouseStore((s) => s.setStyleId);

  const [sheetFilter, setSheetFilter] = useState<number | 'all'>('all');
  const [captures, setCaptures] = useState<[string, string, string] | null>(null);
  const offscreenRef = useRef<HTMLDivElement>(null);

  const activeStyle = getEffectiveStyle(styleId, colorOverrides);

  const handleDownloadBomCsv = () => {
    const takeOff = computeContractorTakeOff(activeStyle, layoutVariant, ratePerSqFtInr, valueEng);
    const audit = computeCantileverSafetyAudit(activeStyle, valueEng);
    const colEval = evaluateActiveStyleColors(activeStyle);
    const stages = computeStageSchedule(takeOff.totalMaterialLaborInrLakh);
    const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;

    const rows: string[] = [
      ['Section', 'Category / Stage', 'Item / Description', 'Spec / QA Gate', 'Quantity / Timing', 'Notes', 'Est INR Lakh']
        .map(esc)
        .join(','),
      ...takeOff.items.map((it) =>
        ['BOM', it.category, it.item, it.spec, it.quantity, it.unitRateNote, it.estCostInrLakh].map(esc).join(',')
      ),
      [
        'Cantilever Audit',
        audit.loadTier,
        `Front 4ft Slab Edge Load (~${audit.estimatedFrontEdgeLoadKgPerFt} kg/ft)`,
        audit.deflectionRiskNote,
        `${audit.totalAddedFrontKg} kg`,
        audit.contractorInstruction,
        '',
      ]
        .map(esc)
        .join(','),
      [
        'Paint System',
        `SRI ${colEval.metrics.sri}`,
        colEval.coatingSpec,
        `Wall ${activeStyle.wall.toString(16)} / Ground ${activeStyle.g.toString(16)} / Trim ${activeStyle.trim.toString(16)}`,
        `Repaint ~${colEval.repaintsEveryYears} yrs`,
        `Est 4pm wall temp ${colEval.metrics.peakWallTempC} C`,
        '',
      ]
        .map(esc)
        .join(','),
      ...stages.map((st) =>
        [`Schedule`, `Stage ${st.stage}`, st.title, st.qcChecklist, st.weeks, `${st.paymentSharePct}% split`, st.trancheInrLakh]
          .map(esc)
          .join(',')
      ),
      ...DOOR_WINDOW_SCHEDULE.map((dw) =>
        ['Door/Window', dw.code, dw.location, dw.spec, `${dw.sizeFtIn} (${dw.qty})`, `Sill ${dw.sillFtIn} / Lintel ${dw.lintelFtIn}`, '']
          .map(esc)
          .join(',')
      ),
      ...SUBSURFACE_UTILITIES.map((ut) =>
        ['Utilities', ut.sizeLabel, ut.label, ut.spec, `x=${ut.coords[0]}ft z=${ut.coords[1]}ft`, ut.capacityOrDepth, '']
          .map(esc)
          .join(',')
      ),
    ];

    const blob = new Blob([rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `house-30x37-${activeStyle.slug}-bom-scope.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Offscreen high-res snapshot generator for A3 Sheet 6 (Front, Corner, 2nd Floor Cutaway)
  useEffect(() => {
    const host = offscreenRef.current;
    if (!host) return;
    let cancelled = false;

    const labels = document.createElement('div');
    const engine = new HouseEngine(host, labels, activeStyle);
    engine.showSunArc = false;
    engine.applySolar(false);

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        const c0 = engine.captureView([0, 12, 250], [0, 12, 0], 10.5, false);
        const c1 = engine.captureView([44, 30, 78], [0, 10, 4], 34, false);
        const c2 = engine.captureView([0, 78, 30], [0, 10.5, 2], 34, true);
        if (!cancelled) setCaptures([c0, c1, c2]);
      } finally {
        engine.dispose();
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      engine.dispose();
    };
  }, [activeStyle, layoutVariant]);

  return (
    <main className="min-h-screen bg-[#0b0d10] px-4 pb-24 pt-20 text-[#f5f2eb] sm:px-6 sm:pt-24">
      {/* Hidden 960x540 renderer target for crisp Sheet 6 views */}
      <div
        ref={offscreenRef}
        aria-hidden
        className="no-print pointer-events-none fixed -left-[9999px] top-0 h-[540px] w-[960px] opacity-0"
      />

      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header Toolbar */}
        <div className="no-print flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#c9a45c]">
              <FileText className="h-4 w-4" />
              Contractor Execution Package
            </div>
            <h1 className="font-serif-display mt-1 text-3xl font-semibold text-white sm:text-5xl">
              A3 Vector Drawings &amp; 1:100 STL Fabrication
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#9da6b3]">
              Print-ready 1:60 A3 landscape drawing set (Ground, 2nd Floor Dimensioned, Furniture, Electrical MEP, Roof Terrace, 3D Elevations &amp; BOM Scope) plus stackable binary STL models.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={styleId}
              onChange={(e) => setStyleId(Number(e.target.value))}
              className="rounded-xl border border-white/15 bg-[#12161f] px-3 py-2 text-xs text-white"
            >
              {STYLES_CATALOG.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleDownloadBomCsv}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-[#c9a45c]"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
              Export BOM (.csv)
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-full bg-[#c9a45c] px-5 py-2.5 text-xs font-semibold text-[#0b0d10] transition hover:brightness-110"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF (A3 Landscape)
            </button>
          </div>
        </div>

        {/* 1:100 STL Fabrication Studio */}
        <div className="no-print">
          <StlStudio />
        </div>

        {/* Sheet Tabs Filter */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/12 bg-[#12161f] px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              ['all', 'All 8 A3 Sheets'],
              [1, '1 · Ground'],
              [2, '2 · 2nd Sizes'],
              [3, '3 · Furniture'],
              [4, '4 · MEP Lights'],
              [5, '5 · Roof Plan'],
              [6, '6 · 3D Views'],
              [7, '7 · BOM & Scope'],
              [8, '8 · Doors & VE'],
            ].map(([id, label]) => (
              <button
                key={String(id)}
                type="button"
                onClick={() => setSheetFilter(id as number | 'all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  sheetFilter === id
                    ? 'bg-[#c9a45c] font-semibold text-[#0b0d10]'
                    : 'bg-white/[0.04] text-[#c9cfd8] hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[#9da6b3]">
            Print setup: Paper A3 · Landscape · Margins None
          </span>
        </div>

        {/* Drawing Sheets */}
        <DrawingSheets
          activeStyle={activeStyle}
          layoutVariant={layoutVariant}
          captures={captures}
          sheetFilter={sheetFilter}
          ratePerSqFtInr={ratePerSqFtInr}
          ve={valueEng}
        />
      </div>
    </main>
  );
}
