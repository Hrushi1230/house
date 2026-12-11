import * as THREE from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { LayoutVariant } from '@/data/houseSpec';
import { STYLES_CATALOG, getStyleById } from '@/data/stylesCatalog';
import { BuildContext } from '@/engine/builders/geometryHelpers';
import { buildStaticGround, buildStyleGeometry } from '@/engine/builders/houseFloorsBuilder';
import { MaterialRegistry } from '@/engine/materials/materialRegistry';
import type { WallSegmentRecord } from '@/engine/types';

export type StlPartName = 'ground' | 'floor2' | 'roof' | 'tower_cap';

const MM = 3.048; // 1 ft at 1:100 scale = 3.048 mm

function wallBoxes(arr: Array<[number, number, number, number, number, number]>, w: WallSegmentRecord, y0b: number): void {
  const t = Math.max(w.thk, 0.4) / 2;
  const h = w.h;
  const ops = [...w.ops].sort((p, q) => p.a - q.a);
  let cur = w.a;
  const seg = (a: number, b: number, y0: number, y1: number) => {
    if (b - a < 0.39 || y1 - y0 < 0.3) return;
    if (w.axis === 'x') arr.push([a, b, w.fixed - t, w.fixed + t, y0b + y0, y0b + y1]);
    else arr.push([w.fixed - t, w.fixed + t, a, b, y0b + y0, y0b + y1]);
  };
  for (const o of ops) {
    seg(cur, o.a, 0, h);
    seg(o.a, o.b, 0, o.y0 ?? 0);
    seg(o.a, o.b, Math.min(o.y1, h), h);
    cur = o.b;
  }
  seg(cur, w.b, 0, h);
}

export interface StlPartResult {
  name: StlPartName;
  data: DataView;
  tris: number;
  size: [number, number, number];
  minT: number;
  boxes: number;
  geometry: THREE.BufferGeometry;
}

export function buildStlPart(
  name: StlPartName,
  wallsStatic: WallSegmentRecord[],
  wallsStyle: WallSegmentRecord[]
): StlPartResult {
  const bx: Array<[number, number, number, number, number, number]> = [];
  const walls = [...wallsStatic, ...wallsStyle];

  if (name === 'ground') {
    bx.push([-0.3, 30.3, -0.3, 41, -0.66, 0]);
    walls.filter((w) => w.lv === 0).forEach((w) => wallBoxes(bx, w, 0));
    for (let i = 1; i <= 8; i++) {
      bx.push([7.3, 10.4, 26.5 + (i - 1) * 0.875, 26.5 + i * 0.875, 0, i * 0.656]);
      bx.push([
        10.9,
        13.93,
        33.5 - i * 0.875 + (i === 8 ? 0.07 : 0),
        33.5 - (i - 1) * 0.875,
        0,
        5.25 + i * 0.656 - (i === 8 ? 0.05 : 0),
      ]);
    }
    bx.push(
      [7.07, 13.93, 33.5, 36.93, 0, 5.25],
      [7.07, 7.87, 36.13, 36.93, 5.25, 10.45],
      [13.13, 13.93, 36.13, 36.93, 5.25, 10.45],
      [0.4, 1.9, 39.5, 41, 0, 9.1]
    );
  } else if (name === 'floor2') {
    bx.push(
      [-0.6, 7, -0.6, 41, 0, 1.4],
      [7, 14, -0.6, 26.5, 0, 1.4],
      [14, 30.6, -0.6, 41, 0, 1.4],
      [7, 14, 37, 41, 0, 1.4]
    );
    walls.filter((w) => w.lv === 1).forEach((w) => wallBoxes(bx, w, 1.4));
    bx.push([-0.6, 30.6, 40.6, 41, 1.4, 5], [30.2, 30.6, 37.4, 41, 1.4, 5], [-0.6, -0.2, 23, 41, 1.4, 5]);
  } else if (name === 'roof') {
    bx.push([0.45, 29.55, 0.45, 22.55, 0, 0.5], [14.32, 29.55, 22.5, 36.55, 0, 0.5]);
  } else {
    bx.push([6.6, 14.4, 22.6, 37.4, 0, 0.5], [7.45, 13.68, 23.33, 36.55, 0.5, 1.1]);
  }

  const geos = bx.map(([x0, x1, z0, z1, y0, y1]) => {
    const g = new THREE.BoxGeometry((x1 - x0) * MM, (z1 - z0) * MM, (y1 - y0) * MM);
    g.translate(((x0 + x1) / 2) * MM, -((z0 + z1) / 2) * MM, ((y0 + y1) / 2) * MM);
    return g;
  });

  const geo = mergeGeometries(geos);
  geos.forEach((g) => g.dispose());
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  geo.translate(-bb.min.x, -bb.min.y, -bb.min.z);
  geo.computeBoundingBox();

  const sizeVec = geo.boundingBox!.getSize(new THREE.Vector3());
  const mesh = new THREE.Mesh(geo);
  const data = new STLExporter().parse(mesh, { binary: true }) as DataView;
  const minT = Math.min(...bx.map((b) => Math.min(b[1] - b[0], b[3] - b[2]))) * MM;

  return {
    name,
    data,
    tris: geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3,
    size: [+sizeVec.x.toFixed(1), +sizeVec.y.toFixed(1), +sizeVec.z.toFixed(1)],
    minT: +minT.toFixed(2),
    boxes: bx.length,
    geometry: geo,
  };
}

export function generateWallsForExport(
  styleId: number,
  layoutVariant: LayoutVariant
): { wallsStatic: WallSegmentRecord[]; wallsStyle: WallSegmentRecord[]; dispose: () => void } {
  const mats = new MaterialRegistry(null);
  const ctx = new BuildContext(mats);
  const dummyWorld = new THREE.Group();
  const staticH = buildStaticGround(ctx, dummyWorld);
  const style = getStyleById(styleId) ?? STYLES_CATALOG[0];
  buildStyleGeometry(ctx, style, layoutVariant, dummyWorld, staticH.gStairUp);

  return {
    wallsStatic: ctx.wallsStatic,
    wallsStyle: ctx.wallsStyle,
    dispose: () => {
      dummyWorld.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          (o as THREE.Mesh).geometry.dispose();
        }
      });
      mats.dispose();
    },
  };
}

export function triggerStlDownload(result: StlPartResult): void {
  const bytes = new Uint8Array(result.data.buffer, result.data.byteOffset, result.data.byteLength);
  const blob = new Blob([bytes.slice()], { type: 'model/stl' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `house_${result.name}_1to100.stl`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
