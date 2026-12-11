'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  DOOR_WINDOW_SCHEDULE,
  ftin,
  FURN,
  GROUND_SLAB_TOP as GH,
  ROOMS_CANONICAL,
  ROOMS_V1_VARIANT,
  SOCKET,
  SUBSURFACE_UTILITIES,
  SWITCH,
  type LayoutVariant,
} from '@/data/houseSpec';
import type { StyleSpec } from '@/data/stylesCatalog';
import {
  DEFAULT_VALUE_ENG,
  computeCantileverSafetyAudit,
  computeContractorTakeOff,
  computeStageSchedule,
  computeValueEngDelta,
  evaluateActiveStyleColors,
  type ValueEngSpec,
} from '@/data/researchMetrics';
import { BuildContext } from '@/engine/builders/geometryHelpers';
import { buildStaticGround, buildStyleGeometry } from '@/engine/builders/houseFloorsBuilder';
import { MaterialRegistry } from '@/engine/materials/materialRegistry';
import type { SceneLightFixture, WallSegmentRecord } from '@/engine/types';
import * as THREE from 'three';

const K = 5.08;
const OX = 40;
const OY = 22;
const PX = (x: number) => Number((OX + x * K).toFixed(2));
const PY = (z: number) => Number((OY + z * K).toFixed(2));

interface ExtractedPlanData {
  walls: WallSegmentRecord[];
  lights: SceneLightFixture[];
  fans: Array<{ x: number; z: number; lv: 0 | 1 }>;
}

function extractPlanGeometry(style: StyleSpec, layoutVariant: LayoutVariant): ExtractedPlanData {
  const mats = new MaterialRegistry(null);
  const ctx = new BuildContext(mats);
  const world = new THREE.Group();
  const staticH = buildStaticGround(ctx, world);
  buildStyleGeometry(ctx, style, layoutVariant, world, staticH.gStairUp);

  const fans: Array<{ x: number; z: number; lv: 0 | 1 }> = [];
  world.updateMatrixWorld(true);
  for (const f of [...ctx.fansStatic, ...ctx.fansStyle]) {
    const wp = new THREE.Vector3();
    f.getWorldPosition(wp);
    fans.push({ x: wp.x + 15, z: wp.z + 18.5, lv: wp.y > GH - 0.1 ? 1 : 0 });
  }

  const walls = [...ctx.wallsStatic, ...ctx.wallsStyle];
  const lights = [...ctx.lightsStatic, ...ctx.lightsStyle];

  world.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
  });
  mats.dispose();

  return { walls, lights, fans };
}

function SheetFrame({
  title,
  sheetNum,
  totalSheets,
  showScale,
  children,
}: {
  title: string;
  sheetNum: number;
  totalSheets: number;
  showScale: boolean;
  children: React.ReactNode;
}) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="a3-sheet mx-auto my-4 w-full max-w-[1160px] overflow-hidden rounded-lg bg-white text-black shadow-2xl">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 297" fontFamily="Arial, sans-serif" className="block h-auto w-full">
        <rect x="8" y="8" width="404" height="281" fill="none" stroke="#222" strokeWidth="0.5" />
        {children}
        {showScale && (
          <>
            <g transform="translate(40 250)">
              <line x1="0" y1="0" x2="50.8" y2="0" stroke="#222" strokeWidth="0.5" />
              <line x1="0" y1="-1.5" x2="0" y2="1.5" stroke="#222" strokeWidth="0.4" />
              <line x1="25.4" y1="-1" x2="25.4" y2="1" stroke="#222" strokeWidth="0.4" />
              <line x1="50.8" y1="-1.5" x2="50.8" y2="1.5" stroke="#222" strokeWidth="0.4" />
              <text x="0" y="5" fontSize="2.4">0</text>
              <text x="23" y="5" fontSize="2.4">5 ft</text>
              <text x="47" y="5" fontSize="2.4">10 ft</text>
            </g>
            <g transform="translate(120 250)">
              <line x1="14" y1="0" x2="0" y2="0" stroke="#222" strokeWidth="0.5" />
              <polygon points="0,0 4,-1.8 4,1.8" fill="#222" />
              <text x="16" y="1" fontSize="3" fontWeight="700">N</text>
              <text x="-2" y="7" fontSize="2.2">Front (road) is at the bottom and faces west</text>
            </g>
          </>
        )}
        <rect x="8" y="265" width="404" height="24" fill="#f4f4f1" stroke="#222" strokeWidth="0.5" />
        <text x="14" y="275" fontSize="4.2" fontWeight="700">
          House 30 x 37 ft, ground + second floor
        </text>
        <text x="14" y="283" fontSize="3">{title}</text>
        <text x="230" y="274" fontSize="2.6">Scale 1:60 when printed on A3</text>
        <text x="230" y="279" fontSize="2.6">All sizes in feet and inches</text>
        <text x="230" y="284" fontSize="2.6" fill="#b71c1c">
          Design intent only. Structural engineer to check before building.
        </text>
        <text x="405" y="275" fontSize="3.4" textAnchor="end" fontWeight="700">
          Sheet {sheetNum} of {totalSheets}
        </text>
        <text x="405" y="283" fontSize="2.6" textAnchor="end">{today}</text>
      </svg>
    </div>
  );
}

function PlanSheetContent({
  lv,
  title,
  opts,
  data,
  layoutVariant,
}: {
  lv: 0 | 1;
  title: string;
  opts: { dims?: boolean; furn?: boolean; elec?: boolean };
  data: ExtractedPlanData;
  layoutVariant: LayoutVariant;
}) {
  const rooms = (layoutVariant === 'canonical' ? ROOMS_CANONICAL : ROOMS_V1_VARIANT).filter((r) => r.lv === lv);
  const furnItems = FURN.filter((f) => f[0] === lv);
  const levelWalls = data.walls.filter((w) => w.lv === lv && w.h >= 4);

  const cnt = { lamp: 0, spot: 0, prof: 0, fan: 0, sw: 0, so: 0 };
  const levelLights = data.lights.filter((f) => (f.p.y > 10.4 ? 1 : 0) === lv);
  const levelFans = data.fans.filter((f) => f.lv === lv);
  const levelSw = SWITCH.filter((s) => s[0] === lv);
  const levelSo = SOCKET.filter((s) => s[0] === lv);

  if (opts.elec) {
    levelLights.forEach((f) => {
      if (f.kind === 'down' && f.k >= 1) cnt.lamp++;
      else if (f.kind === 'down') cnt.spot++;
      else if (f.kind === 'rect') cnt.prof++;
    });
    cnt.fan = levelFans.length;
    cnt.sw = levelSw.length;
    cnt.so = levelSo.length;
  }

  let sideY = 30;
  const tx = 232;

  return (
    <>
      {lv === 1 && (
        <>
          <rect
            x={PX(-0.6)}
            y={PY(37)}
            width={31.2 * K}
            height={4 * K}
            fill="none"
            stroke="#555"
            strokeWidth="0.3"
            strokeDasharray="1.5 1"
          />
          <rect
            x={PX(-0.6)}
            y={PY(23)}
            width={7.6 * K}
            height={18 * K}
            fill="none"
            stroke="#555"
            strokeWidth="0.3"
            strokeDasharray="1.5 1"
          />
        </>
      )}
      {lv === 0 && (
        <>
          <rect
            x={PX(0)}
            y={PY(37)}
            width={7 * K}
            height={4 * K}
            fill="none"
            stroke="#555"
            strokeWidth="0.3"
            strokeDasharray="1.5 1"
          />
          <text x={PX(3.5)} y={PY(39.4)} fontSize="2.2" textAnchor="middle">
            Porch
          </text>
          {/* Subsurface Utilities: RWH Pit, 4,000L Sump & Inspection Chamber + Front Gate Bay */}
          <circle cx={PX(2.0)} cy={PY(42.5)} r="6.5" fill="#e3f2fd" stroke="#1565c0" strokeWidth="0.35" strokeDasharray="1.2 0.8" />
          <text x={PX(2.0)} y={PY(42.6)} fontSize="1.6" textAnchor="middle" fill="#0d47a1" fontWeight="700">
            RWH
          </text>
          <rect x={PX(1.8)} y={PY(17.5)} width={4 * K} height={3.5 * K} fill="#e8f5e9" stroke="#2e7d32" strokeWidth="0.35" strokeDasharray="1.2 0.8" />
          <text x={PX(3.8)} y={PY(19.6)} fontSize="1.6" textAnchor="middle" fill="#1b5e20" fontWeight="700">
            Sump 4kL
          </text>
          <rect x={PX(15.8)} y={PY(39.2)} width={2.2 * K} height={2 * K} fill="#fff3e0" stroke="#e65100" strokeWidth="0.3" />
          <text x={PX(16.9)} y={PY(40.5)} fontSize="1.4" textAnchor="middle" fill="#bf360c">
            IC
          </text>
          <line x1={PX(10.2)} y1={PY(43.2)} x2={PX(31.2)} y2={PY(43.2)} stroke="#333" strokeWidth="0.6" />
          <line x1={PX(0)} y1={PY(43.2)} x2={PX(8.8)} y2={PY(43.2)} stroke="#1565c0" strokeWidth="0.4" strokeDasharray="1.5 1" />
          <text x={PX(4.4)} y={PY(44.6)} fontSize="1.7" textAnchor="middle" fill="#1565c0">
            8&apos;-10&quot; Sliding Gate Bay
          </text>
        </>
      )}

      {/* Furniture */}
      {furnItems.map((f, idx) => (
        <g key={`f-${idx}`}>
          <rect
            x={PX(f[2])}
            y={PY(f[4])}
            width={(f[3] - f[2]) * K}
            height={(f[5] - f[4]) * K}
            fill={opts.furn ? '#f1e7d2' : '#f6f4ef'}
            stroke="#9a8f7c"
            strokeWidth="0.2"
          />
          {opts.furn && (
            <text
              x={PX((f[2] + f[3]) / 2)}
              y={PY((f[4] + f[5]) / 2 + 0.35)}
              fontSize="1.9"
              textAnchor="middle"
              fill="#5b4a2f"
            >
              {f[1]}
            </text>
          )}
        </g>
      ))}

      {/* Stair steps */}
      {Array.from({ length: 9 }).map((_, i) => {
        const z = 26.5 + i * 0.875;
        return (
          <g key={`st-${i}`}>
            <line x1={PX(7.4)} y1={PY(z)} x2={PX(10.4)} y2={PY(z)} stroke="#777" strokeWidth="0.2" />
            <line x1={PX(10.9)} y1={PY(z)} x2={PX(13.9)} y2={PY(z)} stroke="#777" strokeWidth="0.2" />
          </g>
        );
      })}
      <line x1={PX(10.65)} y1={PY(26.5)} x2={PX(10.65)} y2={PY(33.5)} stroke="#777" strokeWidth="0.3" />
      <text x={PX(8.9)} y={PY(30.3)} fontSize="2" textAnchor="middle" fill="#555">
        UP
      </text>

      {/* Walls & Openings */}
      {levelWalls.map((w, wi) => {
        const t = w.thk / 2;
        let cur = w.a;
        const ops = [...w.ops].sort((p, q) => p.a - q.a);
        const pieces: React.ReactNode[] = [];
        const addSeg = (a: number, b: number, key: string) => {
          if (b - a < 0.01) return;
          pieces.push(
            w.axis === 'x' ? (
              <rect
                key={key}
                x={PX(a)}
                y={PY(w.fixed - t)}
                width={(b - a) * K}
                height={w.thk * K}
                fill="#2b2b2b"
              />
            ) : (
              <rect
                key={key}
                x={PX(w.fixed - t)}
                y={PY(a)}
                width={w.thk * K}
                height={(b - a) * K}
                fill="#2b2b2b"
              />
            )
          );
        };
        ops.forEach((op, oi) => {
          if ((op.y0 ?? 0) >= 9) return;
          addSeg(cur, op.a, `s-${wi}-${oi}`);
          const isD = (op.y0 ?? 0) < 0.5;
          const m = (op.a + op.b) / 2;
          if (!isD) {
            pieces.push(
              w.axis === 'x' ? (
                <g key={`op-${wi}-${oi}`}>
                  <rect
                    x={PX(op.a)}
                    y={PY(w.fixed - t)}
                    width={(op.b - op.a) * K}
                    height={w.thk * K}
                    fill="#fff"
                    stroke="#2b2b2b"
                    strokeWidth="0.25"
                  />
                  <line x1={PX(op.a)} y1={PY(w.fixed)} x2={PX(op.b)} y2={PY(w.fixed)} stroke="#1565c0" strokeWidth="0.35" />
                </g>
              ) : (
                <g key={`op-${wi}-${oi}`}>
                  <rect
                    x={PX(w.fixed - t)}
                    y={PY(op.a)}
                    width={w.thk * K}
                    height={(op.b - op.a) * K}
                    fill="#fff"
                    stroke="#2b2b2b"
                    strokeWidth="0.25"
                  />
                  <line x1={PX(w.fixed)} y1={PY(op.a)} x2={PX(w.fixed)} y2={PY(op.b)} stroke="#1565c0" strokeWidth="0.35" />
                </g>
              )
            );
          } else {
            pieces.push(
              w.axis === 'x' ? (
                <line
                  key={`dr-${wi}-${oi}`}
                  x1={PX(op.a)}
                  y1={PY(w.fixed)}
                  x2={PX(op.a + (op.b - op.a) * 0.7)}
                  y2={PY(w.fixed + (op.b - op.a) * 0.7)}
                  stroke="#8d6e63"
                  strokeWidth="0.3"
                />
              ) : (
                <line
                  key={`dr-${wi}-${oi}`}
                  x1={PX(w.fixed)}
                  y1={PY(op.a)}
                  x2={PX(w.fixed + (op.b - op.a) * 0.7)}
                  y2={PY(op.a + (op.b - op.a) * 0.7)}
                  stroke="#8d6e63"
                  strokeWidth="0.3"
                />
              )
            );
          }
          if (opts.dims) {
            pieces.push(
              <text
                key={`dw-${wi}-${oi}`}
                x={PX(w.axis === 'x' ? m : w.fixed + 1.5)}
                y={PY(w.axis === 'x' ? w.fixed - 0.7 : m + 0.3)}
                fontSize="1.7"
                textAnchor="middle"
                fill="#1565c0"
              >
                {`${isD ? 'D ' : 'W '}${ftin(op.b - op.a)}`}
              </text>
            );
          }
          cur = op.b;
        });
        addSeg(cur, w.b, `end-${wi}`);
        return <g key={`w-${wi}`}>{pieces}</g>;
      })}

      {/* Rooms & dimensions */}
      {rooms.map((r) => {
        const cx = (r.r[0] + r.r[1]) / 2;
        const cz = (r.r[2] + r.r[3]) / 2;
        const [x0, x1, z0, z1] = r.r;
        return (
          <g key={r.id}>
            <text x={PX(cx)} y={PY(cz - 0.3)} fontSize="2.5" fontWeight="700" textAnchor="middle">
              {r.name}
            </text>
            <text x={PX(cx)} y={PY(cz + 0.55)} fontSize="2.1" fill="#444" textAnchor="middle">
              {r.size}
            </text>
            {opts.dims && (
              <>
                <line x1={PX(x0 + 0.3)} y1={PY(z0 + 1.2)} x2={PX(x1 - 0.3)} y2={PY(z0 + 1.2)} stroke="#0d47a1" strokeWidth="0.2" />
                <line x1={PX(x0 + 0.3)} y1={PY(z0 + 0.9)} x2={PX(x0 + 0.3)} y2={PY(z0 + 1.5)} stroke="#0d47a1" strokeWidth="0.2" />
                <line x1={PX(x1 - 0.3)} y1={PY(z0 + 0.9)} x2={PX(x1 - 0.3)} y2={PY(z0 + 1.5)} stroke="#0d47a1" strokeWidth="0.2" />
                <text x={PX(cx)} y={PY(z0 + 1.05)} fontSize="1.8" textAnchor="middle" fill="#0d47a1">
                  {ftin(x1 - x0)}
                </text>
                <line x1={PX(x0 + 1.2)} y1={PY(z0 + 0.3)} x2={PX(x0 + 1.2)} y2={PY(z1 - 0.3)} stroke="#0d47a1" strokeWidth="0.2" />
                <line x1={PX(x0 + 0.9)} y1={PY(z0 + 0.3)} x2={PX(x0 + 1.5)} y2={PY(z0 + 0.3)} stroke="#0d47a1" strokeWidth="0.2" />
                <line x1={PX(x0 + 0.9)} y1={PY(z1 - 0.3)} x2={PX(x0 + 1.5)} y2={PY(z1 - 0.3)} stroke="#0d47a1" strokeWidth="0.2" />
                <text
                  x={PX(x0 + 1.05)}
                  y={PY(cz + 1.6)}
                  fontSize="1.8"
                  textAnchor="middle"
                  fill="#0d47a1"
                  transform={`rotate(-90 ${PX(x0 + 1.05)} ${PY(cz + 1.6)})`}
                >
                  {ftin(z1 - z0)}
                </text>
              </>
            )}
          </g>
        );
      })}

      {opts.dims && (
        <g>
          <line x1={PX(0)} y1={PY(-2)} x2={PX(30)} y2={PY(-2)} stroke="#0d47a1" strokeWidth="0.25" />
          <line x1={PX(0)} y1={PY(-2.5)} x2={PX(0)} y2={PY(-1.5)} stroke="#0d47a1" strokeWidth="0.25" />
          <line x1={PX(30)} y1={PY(-2.5)} x2={PX(30)} y2={PY(-1.5)} stroke="#0d47a1" strokeWidth="0.25" />
          <text x={PX(15)} y={PY(-2.4)} fontSize="2.2" textAnchor="middle" fill="#0d47a1">
            {"30'-0\" overall"}
          </text>
          <line x1={PX(32.5)} y1={PY(0)} x2={PX(32.5)} y2={PY(37)} stroke="#0d47a1" strokeWidth="0.25" />
          <line x1={PX(32)} y1={PY(0)} x2={PX(33)} y2={PY(0)} stroke="#0d47a1" strokeWidth="0.25" />
          <line x1={PX(32)} y1={PY(37)} x2={PX(33)} y2={PY(37)} stroke="#0d47a1" strokeWidth="0.25" />
          <text
            x={PX(33.3)}
            y={PY(18.5)}
            fontSize="2.2"
            textAnchor="middle"
            fill="#0d47a1"
            transform={`rotate(90 ${PX(33.3)} ${PY(18.5)})`}
          >
            {"37'-0\" overall"}
          </text>
        </g>
      )}

      {/* Electrical Markers */}
      {opts.elec && (
        <g>
          {levelLights.map((f, idx) => {
            const x = f.p.x + 15;
            const z = f.p.z + 18.5;
            if (f.kind === 'down' && f.k >= 1) {
              return (
                <g key={`el-${idx}`}>
                  <circle cx={PX(x)} cy={PY(z)} r="1.5" fill="#ffe082" stroke="#e65100" strokeWidth="0.3" />
                  <line x1={PX(x - 0.2)} y1={PY(z - 0.2)} x2={PX(x + 0.2)} y2={PY(z + 0.2)} stroke="#e65100" strokeWidth="0.3" />
                  <line x1={PX(x - 0.2)} y1={PY(z + 0.2)} x2={PX(x + 0.2)} y2={PY(z - 0.2)} stroke="#e65100" strokeWidth="0.3" />
                </g>
              );
            }
            if (f.kind === 'down') {
              return <circle key={`el-${idx}`} cx={PX(x)} cy={PY(z)} r="0.75" fill="#ffb300" />;
            }
            return (
              <rect
                key={`el-${idx}`}
                x={PX(x - Math.max(f.w ?? 0.3, 0.3) / 2)}
                y={PY(z - Math.max(f.l ?? 0.3, 0.3) / 2)}
                width={Math.max(f.w ?? 0.3, 0.3) * K}
                height={Math.max(f.l ?? 0.3, 0.3) * K}
                fill="#00acc1"
              />
            );
          })}
          {levelFans.map((f, idx) => (
            <g key={`fn-${idx}`}>
              <circle cx={PX(f.x)} cy={PY(f.z)} r="2.4" fill="none" stroke="#1e88e5" strokeWidth="0.4" />
              <text x={PX(f.x)} y={PY(f.z + 0.18)} fontSize="2" textAnchor="middle" fill="#1e88e5">
                F
              </text>
            </g>
          ))}
          {levelSw.map((s, idx) => (
            <rect key={`sw-${idx}`} x={PX(s[1] - 0.3)} y={PY(s[2] - 0.3)} width={0.6 * K} height={0.6 * K} fill="#e53935" />
          ))}
          {levelSo.map((s, idx) => (
            <polygon
              key={`so-${idx}`}
              points={`${PX(s[1])},${PY(s[2] - 0.4)} ${PX(s[1] - 0.4)},${PY(s[2] + 0.3)} ${PX(s[1] + 0.4)},${PY(s[2] + 0.3)}`}
              fill="#43a047"
            />
          ))}
        </g>
      )}

      {/* Side Schedule Panel */}
      <text x={tx} y={sideY} fontSize="4" fontWeight="700">
        {title}
      </text>
      {(() => {
        sideY += 9;
        const nodes: React.ReactNode[] = [];
        if (opts.elec) {
          nodes.push(
            <text key="leg-h" x={tx} y={sideY} fontSize="3" fontWeight="700">
              Legend and count
            </text>
          );
          sideY += 6;
          const items = [
            ['Ceiling lamp', cnt.lamp, <circle key="c" cx="4" cy="-1" r="1.5" fill="#ffe082" stroke="#e65100" strokeWidth="0.3" />],
            ['Spot light', cnt.spot, <circle key="c" cx="4" cy="-1" r="0.75" fill="#ffb300" />],
            ['Profile light strip', cnt.prof, <rect key="r" x="1" y="-1.5" width="6" height="1" fill="#00acc1" />],
            ['Ceiling fan', cnt.fan, <circle key="c" cx="4" cy="-1" r="2" fill="none" stroke="#1e88e5" strokeWidth="0.4" />],
            ['Switch board, 4 ft high', cnt.sw, <rect key="r" x="2.5" y="-2.5" width="3" height="3" fill="#e53935" />],
            ['Socket', cnt.so, <polygon key="p" points="4,-3 2,0 6,0" fill="#43a047" />],
          ] as const;
          items.forEach(([label, count, sym], i) => {
            nodes.push(
              <g key={`li-${i}`} transform={`translate(${tx} ${sideY})`}>
                {sym}
                <text x="11" y="0" fontSize="2.8">
                  {label}: {count}
                </text>
              </g>
            );
            sideY += 6.5;
          });
          sideY += 4;
        }
        nodes.push(
          <text key="rm-h" x={tx} y={sideY} fontSize="3" fontWeight="700">
            Rooms
          </text>
        );
        sideY += 5.5;
        rooms.forEach((r) => {
          nodes.push(
            <g key={`rm-${r.id}`}>
              <text x={tx} y={sideY} fontSize="2.5">
                <tspan fontWeight="700">{r.name}</tspan> {r.size}
              </text>
              <text x={tx} y={sideY + 3.3} fontSize="2.1" fill="#555">
                Floor: {r.floor}. Ceiling: {r.ceil}
              </text>
            </g>
          );
          sideY += 8.2;
        });
        if (opts.furn) {
          nodes.push(
            <text key="fn-note" x={tx} y={sideY + 2} fontSize="2.4" fill="#555">
              Furniture positions are a guide; confirm on site.
            </text>
          );
        }
        return nodes;
      })()}
    </>
  );
}

export function DrawingSheets({
  activeStyle,
  layoutVariant,
  captures,
  sheetFilter,
  ratePerSqFtInr = 1950,
  ve = DEFAULT_VALUE_ENG,
}: {
  activeStyle: StyleSpec;
  layoutVariant: LayoutVariant;
  captures: [string, string, string] | null;
  sheetFilter: number | 'all';
  ratePerSqFtInr?: number;
  ve?: ValueEngSpec;
}) {
  const data = useMemo(() => extractPlanGeometry(activeStyle, layoutVariant), [activeStyle, layoutVariant]);
  const takeOff = useMemo(
    () => computeContractorTakeOff(activeStyle, layoutVariant, ratePerSqFtInr, ve),
    [activeStyle, layoutVariant, ratePerSqFtInr, ve]
  );
  const cantileverAudit = useMemo(() => computeCantileverSafetyAudit(activeStyle, ve), [activeStyle, ve]);
  const veDelta = useMemo(() => computeValueEngDelta(ve), [ve]);
  const colorEval = useMemo(() => evaluateActiveStyleColors(activeStyle), [activeStyle]);
  const stages = useMemo(
    () => computeStageSchedule(takeOff.totalMaterialLaborInrLakh),
    [takeOff.totalMaterialLaborInrLakh]
  );
  const hexOf = (n: number) => `#${n.toString(16).padStart(6, '0').toUpperCase()}`;

  const sheets = [
    {
      num: 1,
      title: 'Ground floor plan (as built)',
      showScale: true,
      node: <PlanSheetContent lv={0} title="Ground floor plan (as built)" opts={{ dims: true }} data={data} layoutVariant={layoutVariant} />,
    },
    {
      num: 2,
      title: 'Second floor plan with sizes',
      showScale: true,
      node: <PlanSheetContent lv={1} title="Second floor plan with sizes" opts={{ dims: true }} data={data} layoutVariant={layoutVariant} />,
    },
    {
      num: 3,
      title: 'Second floor furniture layout',
      showScale: true,
      node: <PlanSheetContent lv={1} title="Second floor furniture layout" opts={{ furn: true }} data={data} layoutVariant={layoutVariant} />,
    },
    {
      num: 4,
      title: 'Second floor lights and switches',
      showScale: true,
      node: <PlanSheetContent lv={1} title="Second floor lights and switches" opts={{ elec: true }} data={data} layoutVariant={layoutVariant} />,
    },
    {
      num: 5,
      title: 'Roof plan',
      showScale: true,
      node: (
        <>
          <rect x={PX(-0.6)} y={PY(37)} width={31.2 * K} height={4 * K} fill="none" stroke="#555" strokeWidth="0.3" strokeDasharray="1.5 1" />
          <rect x={PX(-0.6)} y={PY(23)} width={7.6 * K} height={18 * K} fill="none" stroke="#555" strokeWidth="0.3" strokeDasharray="1.5 1" />
          <text x={PX(18)} y={PY(39.4)} fontSize="2.2" textAnchor="middle">Balcony below</text>
          <text x={PX(3.2)} y={PY(31)} fontSize="2.2" textAnchor="middle">Sit-out below</text>
          <rect x={PX(0)} y={PY(0)} width={30 * K} height={23 * K} fill="#efede6" stroke="#2b2b2b" strokeWidth="1.2" />
          <rect x={PX(14)} y={PY(23)} width={16 * K} height={14 * K} fill="#efede6" stroke="#2b2b2b" strokeWidth="1.2" />
          <rect x={PX(7)} y={PY(23)} width={7 * K} height={14 * K} fill="#d9c2a8" stroke="#2b2b2b" strokeWidth="1.2" />
          <text x={PX(10.5)} y={PY(29.5)} fontSize="2.5" textAnchor="middle">Stair tower</text>
          <text x={PX(10.5)} y={PY(30.6)} fontSize="1.8" textAnchor="middle">7 x 14 ft, 18 ft above 2nd floor</text>
          <text x={PX(13)} y={PY(14)} fontSize="3" textAnchor="middle">Roof terrace</text>
          <text x={PX(13)} y={PY(15.3)} fontSize="2.1" textAnchor="middle">Parapet 3 ft high</text>
          <text x={PX(22)} y={PY(31)} fontSize="2.6" textAnchor="middle">Roof terrace</text>
          <circle cx={PX(26)} cy={PY(5)} r={1.5 * K} fill="#555" />
          <text x={PX(26)} y={PY(8)} fontSize="2.1" textAnchor="middle">Water tank</text>
          <rect x={PX(15.6)} y={PY(9.6)} width={14.2 * K} height={3 * K} fill="#1d2a44" />
          <text x={PX(22.7)} y={PY(14)} fontSize="2.1" textAnchor="middle">Solar panels</text>
          <rect x={PX(8.4)} y={PY(15.4)} width={3.8 * K} height={5.4 * K} fill="#c8a36a" />
          <text x={PX(10.3)} y={PY(22)} fontSize="2.1" textAnchor="middle">Seating</text>
          <rect x={PX(10.9)} y={PY(22.75)} width={3 * K} height={0.5 * K} fill="#8d6e63" />
          <text x={PX(12.4)} y={PY(22.2)} fontSize="1.9" textAnchor="middle">Door</text>
          <text x="232" y="30" fontSize="4" fontWeight="700">Roof plan</text>
        </>
      ),
    },
    {
      num: 6,
      title: 'Front view and 3D views',
      showScale: false,
      node: (
        <>
          {captures ? (
            <>
              <image href={captures[0]} x="14" y="14" width="250" height="141" preserveAspectRatio="xMidYMid slice" />
              <image href={captures[1]} x="270" y="14" width="136" height="110" preserveAspectRatio="xMidYMid slice" />
              <image href={captures[2]} x="270" y="136" width="136" height="110" preserveAspectRatio="xMidYMid slice" />
            </>
          ) : (
            <g>
              <rect x="14" y="14" width="250" height="141" fill="#f1efe9" stroke="#ccc" strokeWidth="0.4" />
              <text x="139" y="84" fontSize="4" textAnchor="middle" fill="#666">
                Generating 3D Elevation Captures...
              </text>
            </g>
          )}
          <text x="14" y="161" fontSize="3">Front view (west)</text>
          <text x="270" y="130" fontSize="3">View from the front-right</text>
          <text x="270" y="252" fontSize="3">Second floor, roof lifted off</text>
          <text x="14" y="175" fontSize="3.2" fontWeight="700">
            Front: {activeStyle.name}
          </text>
          <text x="14" y="182" fontSize="2.6" fill="#444">
            {activeStyle.tag}
          </text>
          <text x="14" y="191" fontSize="2.2" fill="#555">
            {activeStyle.climateStrategy}
          </text>
        </>
      ),
    },
    {
      num: 7,
      title: 'Contractor BOM, Color Coat Schedule & Cantilever Structural Audit',
      showScale: false,
      node: (
        <>
          <text x="14" y="20" fontSize="4.2" fontWeight="700">
            Contractor Material Take-Off, Color Coat Schedule & Execution Scope
          </text>
          <text x="14" y="26.5" fontSize="2.5" fill="#555">
            Selected Style: {activeStyle.name} ({activeStyle.costTier}) · Plan: {layoutVariant === 'canonical' ? 'Canonical V2 (Sit-out + Store)' : 'Prototype V1 (Room 3)'} · Est. Total: INR {takeOff.totalMaterialLaborInrLakh} Lakh
          </text>

          {/* Left Column Top: Structural Cantilever Load Check */}
          <rect x="14" y="31" width="192" height="44" fill="#faf8f3" stroke="#999" strokeWidth="0.35" />
          <text x="18" y="37" fontSize="3" fontWeight="700" fill="#1a1a1a">
            4 ft Front Cantilever Slab Audit ({cantileverAudit.loadTier})
          </text>
          <text x="18" y="42.5" fontSize="2.3" fill="#333">
            Est. Edge Line Load: ~{cantileverAudit.estimatedFrontEdgeLoadKgPerFt} kg/lin ft ({cantileverAudit.totalAddedFrontKg} kg total on 30 ft slab)
          </text>
          <text x="18" y="48" fontSize="2.1" fill="#444">
            Finding: {cantileverAudit.deflectionRiskNote.slice(0, 92)}
          </text>
          <text x="18" y="53" fontSize="2.1" fill="#444">
            {cantileverAudit.deflectionRiskNote.slice(92, 184)}
          </text>
          <text x="18" y="59.5" fontSize="2.1" fontWeight="700" fill="#8b2500">
            Site Directive: {cantileverAudit.contractorInstruction.slice(0, 86)}
          </text>
          <text x="18" y="64.5" fontSize="2.1" fill="#8b2500">
            {cantileverAudit.contractorInstruction.slice(86, 172)}
          </text>
          <text x="18" y="70.5" fontSize="2.1" fill="#2e5939">
            Thermal Paint Performance: Wall SRI {colorEval.metrics.sri} · 4pm Wall ~{colorEval.metrics.peakWallTempC} C · Cycle ~{colorEval.repaintsEveryYears} yrs
          </text>

          {/* Right Column Top: Approved Color Coat & Finish Schedule */}
          <rect x="212" y="31" width="194" height="44" fill="#faf8f3" stroke="#999" strokeWidth="0.35" />
          <text x="216" y="37" fontSize="3" fontWeight="700" fill="#1a1a1a">
            Exterior Paint & Material Swatch Schedule
          </text>
          <text x="216" y="42" fontSize="2.1" fill="#444">
            System: {colorEval.coatingSpec.slice(0, 74)}
          </text>
          {(
            [
              ['Upper Plaster', activeStyle.wall],
              ['Ground Plaster', activeStyle.g],
              ['Stair Tower', activeStyle.tower ?? activeStyle.wall],
              ['Trim / Fascia', activeStyle.trim],
              ['Wood / Battens', activeStyle.wood],
              ['Metal Accent', activeStyle.accent],
            ] as const
          ).map(([label, hexVal], idx) => {
            const col = idx % 3;
            const row = Math.floor(idx / 3);
            const sx = 216 + col * 63;
            const sy = 46 + row * 13.5;
            const hStr = hexOf(hexVal);
            return (
              <g key={label}>
                <rect x={sx} y={sy} width="10" height="9" fill={hStr} stroke="#222" strokeWidth="0.3" />
                <text x={sx + 12} y={sy + 3.8} fontSize="2.1" fontWeight="700">{label}</text>
                <text x={sx + 12} y={sy + 7.5} fontSize="2" fill="#444">{hStr}</text>
              </g>
            );
          })}

          {/* Middle Section: Material Take-Off BOM Table */}
          <text x="14" y="83" fontSize="3.1" fontWeight="700">
            Estimated Material Take-Off & Trade Breakdown (Base RCC @ INR {ratePerSqFtInr}/sq ft)
          </text>
          <rect x="14" y="86" width="392" height="6.5" fill="#e9e6dc" stroke="#555" strokeWidth="0.3" />
          <text x="17" y="90.3" fontSize="2.2" fontWeight="700">Category</text>
          <text x="48" y="90.3" fontSize="2.2" fontWeight="700">Item & Architectural Specification</text>
          <text x="236" y="90.3" fontSize="2.2" fontWeight="700">Quantity</text>
          <text x="328" y="90.3" fontSize="2.2" fontWeight="700">Rate Note</text>
          <text x="403" y="90.3" fontSize="2.2" fontWeight="700" textAnchor="end">Est. (INR L)</text>

          {takeOff.items.map((it, idx) => {
            const ry = 92.5 + idx * 11;
            return (
              <g key={it.item}>
                <rect x="14" y={ry} width="392" height="11" fill={idx % 2 === 0 ? '#fff' : '#f8f7f3'} stroke="#ccc" strokeWidth="0.25" />
                <text x="17" y={ry + 4.5} fontSize="2.1" fontWeight="700" fill="#444">{it.category}</text>
                <text x="48" y={ry + 4.5} fontSize="2.2" fontWeight="700">{it.item.slice(0, 52)}</text>
                <text x="48" y={ry + 8.5} fontSize="1.9" fill="#555">{it.spec.slice(0, 82)}</text>
                <text x="236" y={ry + 5.8} fontSize="2.1" fill="#0d47a1">{it.quantity.slice(0, 34)}</text>
                <text x="328" y={ry + 5.8} fontSize="2" fill="#444">{it.unitRateNote}</text>
                <text x="403" y={ry + 5.8} fontSize="2.2" fontWeight="700" textAnchor="end">{it.estCostInrLakh.toFixed(2)}</text>
              </g>
            );
          })}

          {/* Bottom Section: 6-Stage Construction & Inspection Milestones */}
          <text x="14" y="179" fontSize="3.1" fontWeight="700">
            6-Stage Site Execution Roadmap, Milestone Tranches & QA Sign-Off
          </text>
          <rect x="14" y="182" width="392" height="6.5" fill="#e9e6dc" stroke="#555" strokeWidth="0.3" />
          <text x="17" y="186.3" fontSize="2.2" fontWeight="700">Stage</text>
          <text x="40" y="186.3" fontSize="2.2" fontWeight="700">Work Package & Quality Sign-Off Gate</text>
          <text x="292" y="186.3" fontSize="2.2" fontWeight="700">Timeline</text>
          <text x="346" y="186.3" fontSize="2.2" fontWeight="700">Split</text>
          <text x="403" y="186.3" fontSize="2.2" fontWeight="700" textAnchor="end">Tranche (INR L)</text>

          {stages.map((st, idx) => {
            const sy = 188.5 + idx * 12;
            return (
              <g key={st.stage}>
                <rect x="14" y={sy} width="392" height="12" fill={idx % 2 === 0 ? '#fff' : '#f8f7f3'} stroke="#ccc" strokeWidth="0.25" />
                <text x="17" y={sy + 5} fontSize="2.2" fontWeight="700">Stage {st.stage}</text>
                <text x="40" y={sy + 4.5} fontSize="2.2" fontWeight="700">{st.title}</text>
                <text x="40" y={sy + 8.8} fontSize="1.9" fill="#444">QA: {st.qcChecklist.slice(0, 96)}</text>
                <text x="292" y={sy + 6} fontSize="2.1">{st.weeks}</text>
                <text x="346" y={sy + 6} fontSize="2.1" fill="#2e5939">{st.paymentSharePct}%</text>
                <text x="403" y={sy + 6} fontSize="2.2" fontWeight="700" textAnchor="end">{st.trancheInrLakh.toFixed(2)}</text>
              </g>
            );
          })}
        </>
      ),
    },
    {
      num: 8,
      title: 'Door & Window Schedule, Subsurface Utilities & Value-Engineering Specs',
      showScale: false,
      node: (
        <>
          <text x="14" y="20" fontSize="4.2" fontWeight="700">
            Door / Window Schedule, Subsurface RWH/Sump &amp; Approved Material Specs
          </text>
          <text x="14" y="26.5" fontSize="2.4" fill="#555">
            Style: {activeStyle.name} · Front Plot Compound + 8&apos;-10&quot; Sliding Gate Bay · Masonry: {ve.masonry.toUpperCase()} · Rail: {ve.railing.toUpperCase()}
          </text>

          {/* Door & Window Schedule Table */}
          <text x="14" y="34" fontSize="3.1" fontWeight="700">
            1. Door, Window &amp; Ventilator Opening Schedule
          </text>
          <rect x="14" y="37" width="392" height="6.5" fill="#e9e6dc" stroke="#555" strokeWidth="0.3" />
          <text x="17" y="41.3" fontSize="2.2" fontWeight="700">Tag</text>
          <text x="34" y="41.3" fontSize="2.2" fontWeight="700">Location / Room Zone</text>
          <text x="150" y="41.3" fontSize="2.2" fontWeight="700">Clear Size</text>
          <text x="196" y="41.3" fontSize="2.2" fontWeight="700">Sill / Lintel</text>
          <text x="242" y="41.3" fontSize="2.2" fontWeight="700">Qty</text>
          <text x="275" y="41.3" fontSize="2.2" fontWeight="700">Frame &amp; Glazing Specification</text>

          {DOOR_WINDOW_SCHEDULE.map((row, idx) => {
            const ry = 43.5 + idx * 14.5;
            return (
              <g key={row.code}>
                <rect x="14" y={ry} width="392" height="14.5" fill={idx % 2 === 0 ? '#fff' : '#f8f7f3'} stroke="#ccc" strokeWidth="0.25" />
                <text x="17" y={ry + 6.5} fontSize="2.4" fontWeight="700" fill="#0d47a1">{row.code}</text>
                <text x="34" y={ry + 6.2} fontSize="2.1" fontWeight="700">{row.location.slice(0, 44)}</text>
                <text x="150" y={ry + 6.5} fontSize="2.1">{row.sizeFtIn}</text>
                <text x="196" y={ry + 6.5} fontSize="2.1" fill="#444">{row.sillFtIn} / {row.lintelFtIn}</text>
                <text x="242" y={ry + 6.5} fontSize="2.1" fill="#2e5939">{row.qty}</text>
                <text x="275" y={ry + 5.8} fontSize="2" fill="#333">{row.spec.slice(0, 56)}</text>
                <text x="275" y={ry + 10.5} fontSize="1.9" fill="#555">{row.spec.slice(56, 112)}</text>
              </g>
            );
          })}

          {/* Bottom Left: Subsurface Water & Compound Gate Package */}
          <rect x="14" y="153" width="210" height="104" fill="#faf8f3" stroke="#999" strokeWidth="0.35" />
          <text x="19" y="160" fontSize="3.1" fontWeight="700" fill="#1a1a1a">
            2. Subsurface RWH, 4,000L Sump &amp; Front Gate
          </text>
          {SUBSURFACE_UTILITIES.map((ut, idx) => {
            const uy = 166 + idx * 24;
            return (
              <g key={ut.id}>
                <text x="19" y={uy} fontSize="2.3" fontWeight="700" fill="#0d47a1">
                  {ut.label} ({ut.sizeLabel})
                </text>
                <text x="19" y={uy + 4.8} fontSize="2" fill="#2e5939">
                  Coords: x={ut.coords[0]}ft, z={ut.coords[1]}ft · {ut.capacityOrDepth}
                </text>
                <text x="19" y={uy + 9.6} fontSize="1.9" fill="#444">
                  {ut.spec.slice(0, 82)}
                </text>
                <text x="19" y={uy + 14.0} fontSize="1.9" fill="#444">
                  {ut.spec.slice(82, 160)}
                </text>
              </g>
            );
          })}
          <text x="19" y="242" fontSize="2.1" fontWeight="700" fill="#333">
            Perimeter Wall &amp; Gate: 4&apos;-4&quot; plinth-wall + 8&apos;-10&quot; clear sliding gate bay + illuminated piers
          </text>

          {/* Bottom Right: Value-Engineering Trade Configuration */}
          <rect x="230" y="153" width="176" height="104" fill="#faf8f3" stroke="#999" strokeWidth="0.35" />
          <text x="235" y="160" fontSize="3.1" fontWeight="700" fill="#1a1a1a">
            3. Approved Value-Engineering Specs
          </text>
          <text x="235" y="167" fontSize="2.2" fill="#444">
            Net Budget Delta vs Base: {veDelta.costDeltaInrLakh >= 0 ? `+INR ${veDelta.costDeltaInrLakh}L` : `-INR ${Math.abs(veDelta.costDeltaInrLakh)}L`}
          </text>
          <text x="235" y="173" fontSize="2.2" fill="#444">
            Front Edge Weight Shift: {veDelta.frontLoadDeltaKgPerFt >= 0 ? `+${veDelta.frontLoadDeltaKgPerFt}` : veDelta.frontLoadDeltaKgPerFt} kg/lin ft
          </text>
          <text x="235" y="179" fontSize="2.2" fill="#2e5939">
            Expected Repaint Interval: ~{veDelta.repaintCycleYears} years
          </text>
          {veDelta.summary.map((line, idx) => (
            <text key={line} x="235" y={189 + idx * 13} fontSize="2" fill="#333">
              • {line.slice(0, 66)}
            </text>
          ))}
        </>
      ),
    },
  ];

  const visibleSheets = sheetFilter === 'all' ? sheets : sheets.filter((s) => s.num === sheetFilter);

  return (
    <div className="print-sheets-container space-y-6">
      {visibleSheets.map((sh) => (
        <SheetFrame
          key={sh.num}
          title={sh.title}
          sheetNum={sh.num}
          totalSheets={8}
          showScale={sh.showScale}
        >
          {sh.node}
        </SheetFrame>
      ))}
    </div>
  );
}
