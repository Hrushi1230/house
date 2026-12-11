'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Download, Layers, Printer } from 'lucide-react';
import {
  buildStlPart,
  generateWallsForExport,
  triggerStlDownload,
  type StlPartName,
  type StlPartResult,
} from '@/engine/exporters/stlExporter';
import { useHouseStore } from '@/stores/useHouseStore';

const PARTS: Array<{ id: StlPartName; title: string; desc: string }> = [
  { id: 'ground', title: 'Ground Floor', desc: 'Plinth, ground walls, 16-step U-stair, porch column' },
  { id: 'floor2', title: 'Second Floor', desc: '10.5 ft slab deck, upper walls, 4 ft balcony parapet' },
  { id: 'roof', title: 'Roof Plate', desc: 'Main terrace slab with 7x14 tower opening' },
  { id: 'tower_cap', title: 'Tower Cap', desc: 'Roof over 18 ft stair tower with snug lip' },
];

export function StlStudio() {
  const styleId = useHouseStore((s) => s.styleId);
  const layoutVariant = useHouseStore((s) => s.layoutVariant);
  const [selectedPart, setSelectedPart] = useState<StlPartName>('ground');

  const mountRef = useRef<HTMLDivElement>(null);

  const builtParts = useMemo(() => {
    const { wallsStatic, wallsStyle, dispose } = generateWallsForExport(styleId, layoutVariant);
    const map: Record<StlPartName, StlPartResult> = {
      ground: buildStlPart('ground', wallsStatic, wallsStyle),
      floor2: buildStlPart('floor2', wallsStatic, wallsStyle),
      roof: buildStlPart('roof', wallsStatic, wallsStyle),
      tower_cap: buildStlPart('tower_cap', wallsStatic, wallsStyle),
    };
    dispose();
    return map;
  }, [styleId, layoutVariant]);

  useEffect(() => {
    return () => {
      Object.values(builtParts).forEach((p) => p.geometry.dispose());
    };
  }, [builtParts]);

  const activeResult = builtParts[selectedPart];

  // Interactive 3D preview of active STL part
  useEffect(() => {
    const el = mountRef.current;
    if (!el || !activeResult) return;

    const w = Math.max(1, el.clientWidth);
    const h = Math.max(1, el.clientHeight);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 1000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.4;

    scene.add(new THREE.HemisphereLight(0xfff8ef, 0x3b4252, 1.1));
    const dir = new THREE.DirectionalLight(0xffe6c0, 2.1);
    dir.position.set(120, 180, 140);
    scene.add(dir);

    const grid = new THREE.GridHelper(160, 16, 0xc9a45c, 0x2b303a);
    scene.add(grid);

    const geom = activeResult.geometry.clone();
    // Center horizontally in X/Z while keeping Z-up STL rotated flat onto Y-up preview plane
    geom.rotateX(-Math.PI / 2);
    geom.computeBoundingBox();
    const bb = geom.boundingBox!;
    const center = new THREE.Vector3();
    bb.getCenter(center);
    geom.translate(-center.x, -bb.min.y, -center.z);

    const mat = new THREE.MeshStandardMaterial({
      color: 0xe6dfd3,
      roughness: 0.45,
      metalness: 0.08,
    });
    const mesh = new THREE.Mesh(geom, mat);
    scene.add(mesh);

    const maxDim = Math.max(...activeResult.size);
    camera.position.set(maxDim * 1.15, maxDim * 0.85, maxDim * 1.25);
    controls.target.set(0, activeResult.size[2] * 0.4, 0);
    controls.update();

    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    const ro = new ResizeObserver(() => {
      const nw = Math.max(1, el.clientWidth);
      const nh = Math.max(1, el.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      geom.dispose();
      mat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [activeResult]);

  return (
    <div className="rounded-3xl border border-white/12 bg-[#12161f] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#c9a45c]">
            <Printer className="h-4 w-4" />
            1:100 Physical Scale Model Fabrication (Millimetres)
          </div>
          <h2 className="mt-1 text-xl font-semibold text-white sm:text-2xl">
            4-Part Stackable Binary STL Export Studio
          </h2>
        </div>

        <button
          type="button"
          onClick={() => triggerStlDownload(activeResult)}
          className="inline-flex items-center gap-2 rounded-full bg-[#c9a45c] px-5 py-2.5 text-xs font-semibold text-[#0b0d10] transition hover:brightness-110"
        >
          <Download className="h-4 w-4" />
          Download {activeResult.name}.stl
        </button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        {/* Part Selector & Telemetry */}
        <div className="space-y-2.5 lg:col-span-2">
          {PARTS.map((p) => {
            const res = builtParts[p.id];
            const on = selectedPart === p.id;
            return (
              <div
                key={p.id}
                onClick={() => setSelectedPart(p.id)}
                className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                  on
                    ? 'border-[#c9a45c] bg-[#c9a45c]/12'
                    : 'border-white/10 bg-[#0b0e14] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Layers className="h-4 w-4 text-[#c9a45c]" />
                    {p.title}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerStlDownload(res);
                    }}
                    className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#c9a45c] hover:text-black"
                  >
                    .STL
                  </button>
                </div>
                <p className="mt-1 text-xs text-[#9da6b3]">{p.desc}</p>
                <div className="mt-2.5 flex flex-wrap gap-3 font-mono-tech text-[11px] text-[#d4d8df]">
                  <span>
                    {res.size[0]} × {res.size[1]} × {res.size[2]} mm
                  </span>
                  <span className="text-emerald-400">Min wall: {res.minT} mm</span>
                  <span className="text-[#9da6b3]">{res.tris} tris</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live 3D STL Viewport */}
        <div className="flex flex-col rounded-2xl border border-white/10 bg-[#0b0e14] p-3 lg:col-span-3">
          <div className="mb-2 flex items-center justify-between px-1 text-xs text-[#9da6b3]">
            <span>Interactive STL Mesh Preview ({activeResult.name}_1to100.stl)</span>
            <span className="font-mono-tech text-emerald-400">
              {activeResult.minT >= 1.2 ? 'FDM 0.4mm Print-Safe ✓' : 'Thin feature check'}
            </span>
          </div>
          <div ref={mountRef} className="h-[250px] w-full overflow-hidden rounded-xl bg-[#07090d] sm:h-[340px]" />
        </div>
      </div>
    </div>
  );
}
