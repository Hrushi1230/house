'use client';

import {
  computeDailySolarCurve,
  computeStyleShadingAtHour,
  computeSunMetrics,
  evaluateActiveStyleColors,
  formatHour,
} from '@/data/researchMetrics';
import { STYLES_CATALOG } from '@/data/stylesCatalog';
import { getEffectiveStyle, useHouseStore } from '@/stores/useHouseStore';

export function SolarLabChart() {
  const styleId = useHouseStore((s) => s.styleId);
  const colorOverrides = useHouseStore((s) => s.colorOverrides);
  const season = useHouseStore((s) => s.season);
  const sunHour = useHouseStore((s) => s.sunHour);
  const setStyleId = useHouseStore((s) => s.setStyleId);
  const setSeason = useHouseStore((s) => s.setSeason);
  const setSunHour = useHouseStore((s) => s.setSunHour);

  const activeStyle = getEffectiveStyle(styleId, colorOverrides);
  const curve = computeDailySolarCurve(styleId, season);
  const sun = computeSunMetrics(sunHour, season);
  const activeShading = computeStyleShadingAtHour(activeStyle, sun);
  const colorEval = evaluateActiveStyleColors(activeStyle);
  const dailyUnshadedKwh = Number(
    (curve.reduce((a, p) => a + p.unshadedWm2, 0) * 1.15 / 1000).toFixed(2)
  );
  const dailyEffectiveKwh = Number(
    (curve.reduce((a, p) => a + p.effectiveWm2, 0) * 1.15 / 1000).toFixed(2)
  );

  const W = 680;
  const H = 240;
  const padL = 48;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const maxWm2 = 950;

  const px = (hr: number) => padL + ((hr - 6) / 13) * (W - padL - padR);
  const py = (wm2: number) => H - padB - (Math.min(maxWm2, wm2) / maxWm2) * (H - padT - padB);

  const unshadedPath = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${px(pt.hour).toFixed(1)} ${py(pt.unshadedWm2).toFixed(1)}`)
    .join(' ');
  const shadedPath = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${px(pt.hour).toFixed(1)} ${py(pt.effectiveWm2).toFixed(1)}`)
    .join(' ');
  const shadedArea = `${shadedPath} L ${px(19).toFixed(1)} ${py(0).toFixed(1)} L ${px(6).toFixed(1)} ${py(0).toFixed(1)} Z`;

  // Afternoon 4pm peak comparison across all 9 styles
  const peakSun = computeSunMetrics(16, season);
  const rankedByShading = [...STYLES_CATALOG]
    .map((st) => ({ st, ...computeStyleShadingAtHour(st, peakSun) }))
    .sort((a, b) => b.shadingPct - a.shadingPct);

  return (
    <div className="rounded-3xl border border-white/12 bg-[#12161f] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-[#f6c453]">
            21°N Latitude · West-Facing Facade Study
          </div>
          <h2 className="mt-1 text-xl font-semibold text-white sm:text-2xl">
            Hourly West Solar Heat Gain & Facade Shading Mitigation
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            ['Summer Solstice', 1],
            ['Equinox', 0],
            ['Winter Solstice', -1],
          ].map(([label, val]) => (
            <button
              key={label}
              type="button"
              onClick={() => setSeason(val as -1 | 0 | 1)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                season === val
                  ? 'bg-[#f6c453] text-[#0b0d10]'
                  : 'border border-white/10 bg-white/[0.04] text-[#c9cfd8] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Hour Control */}
      <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
        <span className="text-xs font-medium text-[#c9cfd8]">Inspect Hour:</span>
        <input
          type="range"
          min={6}
          max={19}
          step={0.25}
          value={sunHour}
          onChange={(e) => setSunHour(Number(e.target.value))}
          className="h-1.5 min-w-[120px] flex-1 accent-[#f6c45c]"
        />
        <span className="font-mono-tech text-xs font-semibold text-[#f6c453]">{formatHour(sunHour)}</span>
        <div className="flex flex-wrap gap-3 text-xs text-[#c9cfd8]">
          <span>
            Elev: <strong className="font-mono-tech text-white">{sun.elevDeg}°</strong>
          </span>
          <span>
            Azimuth: <strong className="font-mono-tech text-white">{sun.azimuthDeg}°</strong>
          </span>
          <span>
            Shading: <strong className="font-mono-tech text-emerald-400">{activeShading.shadingPct}%</strong>
          </span>
          <span>
            Paint SRI: <strong className="font-mono-tech text-sky-300">{colorEval.metrics.sri}</strong>
          </span>
          <span>
            4pm Wall: <strong className="font-mono-tech text-amber-300">{colorEval.metrics.peakWallTempC}°C</strong>
          </span>
        </div>
      </div>

      {/* Daily West Solar Energy Comparison Strip */}
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        {[
          ['Unshaded West Energy', `${dailyUnshadedKwh} kWh/m²·day`, 'Baseline unshaded exposure'],
          ['After Facade Shade', `${dailyEffectiveKwh} kWh/m²·day`, `${activeStyle.shortName} transmitted load`],
          ['Wall Reflectance (SRI)', `${colorEval.metrics.sri} / 100`, `LRV ${colorEval.metrics.lrvWall}% upper · ${colorEval.metrics.contrastRatio}:1 trim`],
          ['Est. Annual AC Saved', `${colorEval.metrics.coolingKwhSavedPerYr} kWh/yr`, `~₹${colorEval.metrics.coolingInrSavedPerYr.toLocaleString('en-IN')}/yr vs as-built`],
        ].map(([lbl, val, sub]) => (
          <div key={lbl} className="rounded-xl border border-white/8 bg-[#0b0e14] px-3.5 py-2.5">
            <div className="text-[10px] uppercase tracking-wider text-[#9da6b3]">{lbl}</div>
            <div className="font-mono-tech mt-0.5 text-sm font-semibold text-white">{val}</div>
            <div className="text-[10.5px] text-[#9da6b3]">{sub}</div>
          </div>
        ))}
      </div>

      {/* Grid: Curve + Style Leaderboard */}
      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="rounded-2xl border border-white/10 bg-[#0b0e14] p-4">
            <div className="mb-2 flex items-center justify-between text-xs text-[#9da6b3]">
              <span>Direct West Irradiance (W/m²): Unshaded vs {activeStyle.shortName}</span>
              <span className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <i className="inline-block h-0.5 w-3 bg-amber-400/70" /> Unshaded West
                </span>
                <span className="flex items-center gap-1">
                  <i className="inline-block h-2 w-2 rounded-sm bg-emerald-400" /> After Facade Shade
                </span>
              </span>
            </div>

            <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
              {/* Afternoon Peak Zone (14:00 - 17:30) */}
              <rect
                x={px(14)}
                y={padT}
                width={px(17.5) - px(14)}
                height={H - padT - padB}
                fill="rgba(245, 158, 11, 0.08)"
              />
              <text x={(px(14) + px(17.5)) / 2} y={padT + 12} textAnchor="middle" fill="#fbbf24" fontSize="9.5">
                WEST HEAT PEAK
              </text>

              {/* Horizontal grid */}
              {[0, 300, 600, 900].map((v) => (
                <g key={v}>
                  <line x1={padL} y1={py(v)} x2={W - padR} y2={py(v)} stroke="rgba(255,255,255,0.08)" />
                  <text x={padL - 8} y={py(v) + 3} textAnchor="end" fill="#9da6b3" fontSize="9.5">
                    {v}
                  </text>
                </g>
              ))}

              {/* X-axis ticks */}
              {[6, 8, 10, 12, 14, 16, 18].map((hr) => (
                <text key={hr} x={px(hr)} y={H - 12} textAnchor="middle" fill="#9da6b3" fontSize="9.5">
                  {hr > 12 ? `${hr - 12}pm` : hr === 12 ? '12pm' : `${hr}am`}
                </text>
              ))}

              <path d={shadedArea} fill="rgba(52, 211, 153, 0.18)" />
              <path d={unshadedPath} fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 3" />
              <path d={shadedPath} fill="none" stroke="#34d399" strokeWidth="2.5" />

              {/* Current hour marker */}
              {sunHour >= 6 && sunHour <= 19 && (
                <g>
                  <line
                    x1={px(sunHour)}
                    y1={padT}
                    x2={px(sunHour)}
                    y2={H - padB}
                    stroke="#f6c453"
                    strokeWidth="1.5"
                    strokeDasharray="2 2"
                  />
                  <circle cx={px(sunHour)} cy={py(activeShading.effectiveWestWm2)} r="4.5" fill="#34d399" stroke="#fff" strokeWidth="1.5" />
                  <circle cx={px(sunHour)} cy={py(sun.clearSkyWm2)} r="4" fill="#fbbf24" />
                </g>
              )}
            </svg>
          </div>
        </div>

        {/* 4:00 PM Peak Shading Leaderboard */}
        <div className="lg:col-span-2">
          <div className="h-full rounded-2xl border border-white/10 bg-[#0b0e14] p-4">
            <div className="mb-3 flex items-center justify-between text-xs font-semibold text-white">
              <span>4:00 PM Peak West Shading ({rankedByShading.length} Designs)</span>
            </div>
            <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
              {rankedByShading.map(({ st, shadingPct, effectiveWestWm2 }) => {
                const on = st.id === styleId;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStyleId(st.id)}
                    className={`w-full rounded-xl border p-2 text-left transition ${
                      on
                        ? 'border-[#c9a45c] bg-[#c9a45c]/15'
                        : 'border-white/5 bg-white/[0.03] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-white">
                        {st.shortName}
                        {st.isNew && (
                          <span className="rounded bg-emerald-400/20 px-1 py-0.5 text-[8.5px] font-bold uppercase text-emerald-300">
                            New
                          </span>
                        )}
                      </span>
                      <span className="font-mono-tech text-[11px] text-emerald-400">
                        {shadingPct}% shaded · {effectiveWestWm2} W/m²
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${shadingPct}%`,
                          backgroundColor: st.accentHex,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
