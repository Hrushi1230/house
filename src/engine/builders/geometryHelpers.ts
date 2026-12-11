import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GROUND_SLAB_TOP, toWorldX as X, toWorldZ as Z } from '@/data/houseSpec';
import { MaterialRegistry } from '@/engine/materials/materialRegistry';
import type { ColliderBox, SceneLightFixture, WallOpening, WallSegmentRecord } from '@/engine/types';

export class BuildContext {
  public mats: MaterialRegistry;
  public colStatic: ColliderBox[] = [];
  public colStyle: ColliderBox[] = [];
  public wallsStatic: WallSegmentRecord[] = [];
  public wallsStyle: WallSegmentRecord[] = [];
  public lightsStatic: SceneLightFixture[] = [];
  public lightsStyle: SceneLightFixture[] = [];
  public fansStatic: THREE.Group[] = [];
  public fansStyle: THREE.Group[] = [];

  public colTarget: ColliderBox[];
  public curLevel = 0;
  public noReg = false;
  public lampDisc: THREE.MeshStandardMaterial;
  public spotM: THREE.MeshStandardMaterial;

  constructor(mats: MaterialRegistry) {
    this.mats = mats;
    this.colTarget = this.colStatic;
    this.lampDisc = mats.GLOW(0xfff0c0, 1);
    this.spotM = mats.GLOW(0xfff4d6, 1.4);
  }

  public addCol(l: number, x0: number, x1: number, z0: number, z1: number): void {
    this.colTarget.push({ l, x0, x1, z0, z1 });
  }

  public fixArr(): SceneLightFixture[] {
    return this.colTarget === this.colStyle ? this.lightsStyle : this.lightsStatic;
  }

  public resetStyle(): void {
    this.colStyle.length = 0;
    this.wallsStyle.length = 0;
    this.lightsStyle.length = 0;
    this.fansStyle.length = 0;
    this.mats.glowMats.length = this.mats.staticGlowCount;
    this.colTarget = this.colStyle;
  }
}

export function B(
  p: THREE.Object3D,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y0: number,
  y1: number,
  m: THREE.Material,
  sh = true
): THREE.Mesh {
  const w = x1 - x0;
  const d = z1 - z0;
  const h = y1 - y0;
  const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  g.position.set(X((x0 + x1) / 2), y0 + h / 2, Z((z0 + z1) / 2));
  g.castShadow = sh;
  g.receiveShadow = true;
  p.add(g);
  return g;
}

export function RB(
  p: THREE.Object3D,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y0: number,
  y1: number,
  m: THREE.Material,
  r = 0.12
): THREE.Mesh {
  const w = x1 - x0;
  const d = z1 - z0;
  const h = y1 - y0;
  const rad = Math.max(0.01, Math.min(r, w / 2 - 0.005, h / 2 - 0.005, d / 2 - 0.005));
  const g = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, rad), m);
  g.position.set(X((x0 + x1) / 2), y0 + h / 2, Z((z0 + z1) / 2));
  g.castShadow = true;
  g.receiveShadow = true;
  p.add(g);
  return g;
}

export function FR(
  ctx: BuildContext,
  p: THREE.Object3D,
  lv: number,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y0: number,
  y1: number,
  m: THREE.Material,
  r = 0.12
): THREE.Mesh {
  ctx.addCol(lv, x0, x1, z0, z1);
  return RB(p, x0, x1, z0, z1, y0, y1, m, r);
}

export function F(
  ctx: BuildContext,
  p: THREE.Object3D,
  lv: number,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y0: number,
  y1: number,
  m: THREE.Material
): THREE.Mesh {
  ctx.addCol(lv, x0, x1, z0, z1);
  return B(p, x0, x1, z0, z1, y0, y1, m);
}

export function run(
  ctx: BuildContext,
  g: THREE.Object3D,
  axis: 'x' | 'z',
  fixed: number,
  a: number,
  b: number,
  thk: number,
  h: number,
  ops: WallOpening[],
  m: THREE.Material,
  noCol = false
): void {
  const sorted = [...ops].sort((p, q) => p.a - q.a);
  let cur = a;
  if (!ctx.noReg) {
    (ctx.colTarget === ctx.colStyle ? ctx.wallsStyle : ctx.wallsStatic).push({
      lv: ctx.curLevel,
      axis,
      fixed,
      a,
      b,
      thk,
      h,
      ops: sorted.map((o) => ({ ...o })),
    });
  }
  const seg = (t0: number, t1: number, y0: number, y1: number) => {
    if (t1 - t0 < 1e-3 || y1 - y0 < 1e-3) return;
    if (axis === 'x') {
      B(g, t0, t1, fixed - thk / 2, fixed + thk / 2, y0, y1, m);
    } else {
      B(g, fixed - thk / 2, fixed + thk / 2, t0, t1, y0, y1, m);
    }
    if (!noCol && y0 < 5.5 && y1 > 1.2) {
      if (axis === 'x') ctx.addCol(ctx.curLevel, t0, t1, fixed - thk / 2, fixed + thk / 2);
      else ctx.addCol(ctx.curLevel, fixed - thk / 2, fixed + thk / 2, t0, t1);
    }
  };
  const trim = thk <= 0.62 && h > 4;
  const T2 = thk / 2 + 0.06;
  const tb = (t0: number, t1: number, y0: number, y1: number, mm: THREE.Material) => {
    if (t1 - t0 < 0.05) return;
    if (axis === 'x') B(g, t0, t1, fixed - T2, fixed + T2, y0, y1, mm, false);
    else B(g, fixed - T2, fixed + T2, t0, t1, y0, y1, mm, false);
  };
  for (const o of sorted) {
    seg(cur, o.a, 0, h);
    if (trim) tb(cur, o.a, 0, 0.38, ctx.mats.M(0xe9e2d4, { r: 0.5 }));
    seg(o.a, o.b, 0, o.y0 ?? 0);
    seg(o.a, o.b, o.y1, h);
    if (trim && !(o.y0 && o.y0 > 0)) {
      const fm = ctx.mats.M(0x5b4030, { r: 0.5 });
      tb(o.a, o.a + 0.14, 0, o.y1, fm);
      tb(o.b - 0.14, o.b, 0, o.y1, fm);
      tb(o.a, o.b, o.y1 - 0.14, o.y1, fm);
    }
    cur = o.b;
  }
  seg(cur, b, 0, h);
  if (trim) tb(cur, b, 0, 0.38, ctx.mats.M(0xe9e2d4, { r: 0.5 }));
}

export function lining(
  ctx: BuildContext,
  g: THREE.Object3D,
  axis: 'x' | 'z',
  fixed: number,
  a: number,
  b: number,
  thk: number,
  h: number,
  ops: WallOpening[],
  m: THREE.Material
): void {
  const inn = axis === 'x' ? (fixed < 18 ? 1 : -1) : fixed < 15 ? 1 : -1;
  ctx.noReg = true;
  run(ctx, g, axis, fixed + inn * (thk / 2 + 0.035), a, b, 0.07, h, ops, m, true);
  ctx.noReg = false;
}

export function win(
  ctx: BuildContext,
  g: THREE.Object3D,
  axis: 'x' | 'z',
  fixed: number,
  a: number,
  b: number,
  y0: number,
  y1: number,
  col: number,
  o: { t?: number; noMull?: boolean; grill?: boolean } = {}
): void {
  const w = b - a;
  const h = y1 - y0;
  const t = o.t ?? 0.28;
  const fm = ctx.mats.M(col, { r: 0.45, m: 0.3 });
  const grp = new THREE.Group();
  const bx = (ww: number, hh: number, dd: number, x: number, y: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, dd), fm);
    m.position.set(x, y + hh / 2, 0);
    m.castShadow = true;
    grp.add(m);
  };
  bx(w, t, 0.55, 0, 0);
  bx(w, t, 0.55, 0, h - t);
  bx(t, h, 0.55, -w / 2 + t / 2, 0);
  bx(t, h, 0.55, w / 2 - t / 2, 0);
  if (!o.noMull) bx(0.12, h, 0.4, 0, 0);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.2, h - 0.2), ctx.mats.GLASS);
  gl.position.set(0, h / 2, 0);
  grp.add(gl);
  if (o.grill) {
    for (let i = 1; i < 9; i++) {
      bx(0.05, h - 0.3, 0.14, -w / 2 + (i * w) / 9, 0.15);
    }
  }
  if (axis === 'x') {
    grp.position.set(X((a + b) / 2), y0, Z(fixed));
  } else {
    grp.rotation.y = Math.PI / 2;
    grp.position.set(X(fixed), y0, Z((a + b) / 2));
  }
  g.add(grp);
}

export function doorLeaf(
  ctx: BuildContext,
  g: THREE.Object3D,
  axis: 'x' | 'z',
  fixed: number,
  a: number,
  b: number,
  side: number,
  col = 0x7a4a2a,
  open = 1.25
): THREE.Group {
  const w = b - a;
  const grp = new THREE.Group();
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.15, 6.9, 0.16), ctx.mats.M(col, { r: 0.6 }));
  leaf.position.set((w - 0.15) / 2, 3.45, 0);
  leaf.castShadow = true;
  grp.add(leaf);
  const hd = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.12), ctx.mats.M(0xc9a45c, { m: 0.8, r: 0.3 }));
  hd.position.set(w - 0.5, 3.4, 0.12);
  grp.add(hd);
  if (axis === 'x') {
    grp.position.set(X(a), 0, Z(fixed));
    grp.rotation.y = side > 0 ? -open : open;
  } else {
    grp.position.set(X(fixed), 0, Z(a));
    grp.rotation.y = -Math.PI / 2 + (side > 0 ? open : -open);
  }
  g.add(grp);
  return grp;
}

export function plant(ctx: BuildContext, g: THREE.Object3D, x: number, z: number, y = 0, s = 1): void {
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.38 * s, 1 * s, 14), ctx.mats.M(0xb06a43));
  pot.position.set(X(x), y + 0.5 * s, Z(z));
  pot.castShadow = true;
  g.add(pot);
  for (let i = 0; i < 5; i++) {
    const l = new THREE.Mesh(
      new THREE.SphereGeometry(0.55 * s, 10, 8),
      ctx.mats.M(i % 2 ? 0x4f8a3d : 0x3f7a35, { r: 0.9 })
    );
    l.position.set(X(x) + (i - 2) * 0.26 * s, y + (1.5 + (i % 2) * 0.35) * s, Z(z) + ((i % 3) - 1) * 0.2 * s);
    l.castShadow = true;
    g.add(l);
  }
}

export function shrub(ctx: BuildContext, g: THREE.Object3D, x: number, z: number, s = 1, y = 0): void {
  for (let i = 0; i < 3; i++) {
    const l = new THREE.Mesh(
      new THREE.SphereGeometry(0.8 * s, 10, 8),
      ctx.mats.M([0x3f7a35, 0x4f8a3d, 0x356b30][i], { r: 0.95 })
    );
    l.position.set(X(x) + (i - 1) * 0.7 * s, y + 0.8 * s, Z(z) + (i % 2) * 0.3);
    l.scale.y = 0.85;
    l.castShadow = true;
    g.add(l);
  }
}

export function rail(
  ctx: BuildContext,
  g: THREE.Object3D,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  h: number,
  type: 'glass' | 'steel' | 'solid',
  col?: number,
  lv?: number
): void {
  const alongX = Math.abs(z1 - z0) < 1e-6;
  const a = alongX ? Math.min(x0, x1) : Math.min(z0, z1);
  const b = alongX ? Math.max(x0, x1) : Math.max(z0, z1);
  const f = alongX ? z0 : x0;
  const steel = ctx.mats.M(col ?? 0x3b3b3b, { r: 0.3, m: 0.7 });
  const box = (t0: number, t1: number, y0: number, y1: number, th: number, mat: THREE.Material) =>
    alongX ? B(g, t0, t1, f - th / 2, f + th / 2, y0, y1, mat) : B(g, f - th / 2, f + th / 2, t0, t1, y0, y1, mat);

  if (type === 'glass') {
    box(a, b, 0.1, h, 0.05, ctx.mats.GLASSP);
    box(a, b, h - 0.02, h + 0.12, 0.2, steel);
    for (let t = a + 0.1; t <= b; t += 3.4) box(t - 0.06, t + 0.06, 0, h, 0.16, steel);
  } else if (type === 'solid') {
    box(a, b, 0, h, 0.75, ctx.mats.M(col ?? 0xeeeeee));
  } else {
    box(a, b, h - 0.06, h + 0.1, 0.18, steel);
    box(a, b, 1.2, 1.3, 0.08, steel);
    box(a, b, 2.4, 2.5, 0.08, steel);
    for (let t = a + 0.1; t <= b - 0.05; t += 0.55) box(t - 0.04, t + 0.04, 0, h, 0.08, steel);
  }
  if (lv != null) {
    if (alongX) ctx.addCol(lv, a, b, f - 0.35, f + 0.35);
    else ctx.addCol(lv, f - 0.35, f + 0.35, a, b);
  }
}

export function panelAround(
  g: THREE.Object3D,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y0: number,
  y1: number,
  w: { a: number; b: number; y0: number; y1: number },
  m: THREE.Material
): void {
  B(g, x0, w.a, z0, z1, y0, y1, m);
  B(g, w.b, x1, z0, z1, y0, y1, m);
  B(g, w.a, w.b, z0, z1, y0, w.y0, m);
  B(g, w.a, w.b, z0, z1, w.y1, y1, m);
}

export function archDoor(
  ctx: BuildContext,
  g: THREE.Object3D,
  cx: number,
  R: number,
  y0: number,
  hs: number,
  wallM: THREE.Material,
  ringM: THREE.Material,
  frameCol: number
): void {
  const grp = new THREE.Group();
  grp.position.set(X(cx), y0, Z(37));
  const sp = (left: boolean) => {
    const s = new THREE.Shape();
    if (left) {
      s.moveTo(-R, hs);
      s.lineTo(-R, hs + R);
      s.lineTo(0, hs + R);
      s.absarc(0, hs, R, Math.PI / 2, Math.PI, false);
    } else {
      s.moveTo(R, hs);
      s.absarc(0, hs, R, 0, Math.PI / 2, false);
      s.lineTo(R, hs + R);
      s.lineTo(R, hs);
    }
    const me = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.75, bevelEnabled: false }), wallM);
    me.position.z = -0.375;
    me.castShadow = true;
    grp.add(me);
  };
  sp(true);
  sp(false);
  const gs = new THREE.Shape();
  gs.moveTo(-R, 0);
  gs.lineTo(-R, hs);
  gs.absarc(0, hs, R, Math.PI, 0, true);
  gs.lineTo(R, 0);
  gs.lineTo(-R, 0);
  grp.add(new THREE.Mesh(new THREE.ShapeGeometry(gs), ctx.mats.GLASS));

  const Ro = R + 0.5;
  const ring = new THREE.Shape();
  ring.moveTo(-Ro, 0);
  ring.lineTo(-Ro, hs);
  ring.absarc(0, hs, Ro, Math.PI, 0, true);
  ring.lineTo(Ro, 0);
  ring.lineTo(R, 0);
  ring.lineTo(R, hs);
  ring.absarc(0, hs, R, 0, Math.PI, false);
  ring.lineTo(-R, 0);
  ring.lineTo(-Ro, 0);
  const rm = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.35, bevelEnabled: false }), ringM);
  rm.position.z = 0.3;
  rm.castShadow = true;
  grp.add(rm);

  const fm = ctx.mats.M(frameCol, { r: 0.4, m: 0.3 });
  const mull = new THREE.Mesh(new THREE.BoxGeometry(0.14, hs, 0.2), fm);
  mull.position.set(0, hs / 2, 0.05);
  grp.add(mull);
  const tr = new THREE.Mesh(new THREE.BoxGeometry(2 * R, 0.14, 0.2), fm);
  tr.position.set(0, hs, 0.05);
  grp.add(tr);
  g.add(grp);
}

export function roomLight(arr: SceneLightFixture[], x: number, y: number, z: number, k = 1): void {
  arr.push({ kind: 'room', p: new THREE.Vector3(X(x), y, Z(z)), k });
}

export function fan(ctx: BuildContext, g: THREE.Object3D, arr: THREE.Group[], x: number, z: number, y: number): void {
  const grp = new THREE.Group();
  grp.position.set(X(x), y, Z(z));
  grp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.25, 12), ctx.mats.M(0xf1ede4)));
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 6), ctx.mats.M(0xf1ede4));
  rod.position.y = 0.4;
  grp.add(rod);
  for (let i = 0; i < 3; i++) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.05, 0.45), ctx.mats.M(0xf4f1ea));
    const a = (i * Math.PI * 2) / 3;
    bl.position.set(Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15);
    bl.rotation.y = -a;
    grp.add(bl);
  }
  g.add(grp);
  arr.push(grp);
}

export function ceilLamp(ctx: BuildContext, g: THREE.Object3D, x: number, z: number, y: number): void {
  const d = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 16), ctx.lampDisc);
  d.position.set(X(x), y, Z(z));
  g.add(d);
  ctx.fixArr().push({
    kind: 'down',
    p: new THREE.Vector3(X(x), y + (ctx.curLevel === 1 ? GROUND_SLAB_TOP : 0) - 0.15, Z(z)),
    k: 1,
  });
}

export function bed2(
  ctx: BuildContext,
  g: THREE.Object3D,
  lv: number,
  zc: number,
  y: number,
  tone: number,
  H: number,
  gm: THREE.Material,
  tall: boolean
): void {
  const wal = ctx.mats.M(0x5a3f2c, { r: 0.5 });
  const fab = ctx.mats.M(0xcbbfae, { r: 0.95 });
  const white = ctx.mats.M(0xfbfaf6, { r: 0.9 });
  const acc = ctx.mats.M(0xb5673f, { r: 0.9 });
  const hw = tall ? 3.4 : 3.9;
  B(g, 20.8, 27.2, zc - 3.3, zc + 3.3, y, y + 0.05, ctx.mats.rugMat(2), false);
  ctx.addCol(lv, 23.2, 29.6, zc - 2.7, zc + 2.7);
  B(g, 23.7, 29.4, zc - 2.3, zc + 2.3, y, y + 0.3, ctx.mats.M(0x1e1a17), false);
  B(g, 23.4, 29.4, zc - 2.55, zc + 2.55, y + 0.24, y + 0.3, gm, false);
  RB(g, 23.2, 29.5, zc - 2.7, zc + 2.7, y + 0.3, y + 0.95, wal, 0.06);
  RB(g, 23.5, 29.1, zc - 2.5, zc + 2.5, y + 0.95, y + 1.7, white, 0.22);
  RB(g, 23.45, 27.3, zc - 2.56, zc + 2.56, y + 1.45, y + 1.92, ctx.mats.M(tone, { r: 0.95 }), 0.18);
  RB(g, 23.45, 24.5, zc - 2.6, zc + 2.6, y + 1.88, y + 2.02, acc, 0.06);

  [-1, 1].forEach((sd) => {
    const c = zc + sd * 1.25;
    const sz = zc + sd * 3.42;
    RB(g, 28.25, 29.05, c - 1.05, c + 1.05, y + 1.7, y + 2.75, white, 0.28);
    RB(g, 27.75, 28.35, c - 0.8, c + 0.8, y + 1.75, y + 2.5, ctx.mats.M(tone, { r: 0.95 }), 0.24);
    FR(ctx, g, lv, 28.55, 29.45, sz - 0.47, sz + 0.47, y + 0.85, y + 1.45, wal, 0.05);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), gm);
    p.position.set(X(28.9), y + 3.9, Z(sz));
    g.add(p);
    B(g, 28.89, 28.91, sz - 0.01, sz + 0.01, y + 4.1, H, ctx.mats.M(0x222222), false);
  });

  RB(g, 27.45, 27.8, zc - 0.7, zc + 0.7, y + 1.8, y + 2.3, acc, 0.16);
  const hh = tall ? 4.7 : 3.25;
  const n = Math.round((hw * 2) / 0.65);
  const w = (hw * 2) / n;
  for (let i = 0; i < n; i++) {
    RB(g, 29.12, 29.5, zc - hw + i * w + 0.02, zc - hw + (i + 1) * w - 0.02, y + 0.3, y + hh, fab, 0.12);
  }
  if (tall) {
    B(g, 29.47, 29.55, zc - hw, zc + hw, y + hh - 0.1, H - 0.12, ctx.mats.woodM(0xb08a5e, hw * 2, H - hh), false);
    [-1, 1].forEach((sd) => B(g, 29.42, 29.5, zc + sd * 3.45 - 0.1, zc + sd * 3.45 + 0.1, y + 0.2, H - 0.12, gm, false));
  }
  ctx.fixArr().push({ kind: 'room', p: new THREE.Vector3(X(26.6), (lv ? GROUND_SLAB_TOP : 0) + 4.6, Z(zc)), k: 0.25 });
}

export function wardrobe(
  ctx: BuildContext,
  g: THREE.Object3D,
  lv: number,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  h = 7.2,
  col = 0x7a5638
): void {
  F(ctx, g, lv, x0, x1, z0, z1, 0.08, h, ctx.mats.M(col, { r: 0.6 }));
  const w = x1 - x0;
  const d = z1 - z0;
  const panels = Math.round(Math.max(w, d) / 2.5);
  for (let i = 1; i < panels; i++) {
    if (w > d) {
      B(g, x0 + (i * w) / panels - 0.03, x0 + (i * w) / panels + 0.03, z0 - 0.02, z1 + 0.02, 0.3, h - 0.3, ctx.mats.M(0x4a3422), false);
    }
  }
}

export function bathFix(
  ctx: BuildContext,
  g: THREE.Object3D,
  lv: number,
  wx: number,
  wz: number,
  bx: number,
  bz: number,
  sx0: number,
  sx1: number,
  sz0: number,
  sz1: number
): void {
  const wc = ctx.mats.M(0xffffff, { r: 0.3 });
  const wd = ctx.mats.M(0x7a5638);
  F(ctx, g, lv, wx - 0.7, wx + 0.7, wz, wz + 1.9, 0.08, 1.4, wc);
  B(g, wx - 0.75, wx + 0.75, wz - 0.1, wz + 0.5, 1.4, 3.2, wc);
  F(ctx, g, lv, bx - 1.2, bx + 1.2, bz, bz + 1.6, 2.4, 2.6, wc);
  B(g, bx - 1.2, bx + 1.2, bz, bz + 1.6, 0.08, 2.4, wd);
  B(g, bx - 0.9, bx + 0.9, bz - 0.05, bz, 3.4, 5.4, ctx.mats.GLASSP);
  B(g, sx0, sx1, sz0, sz1, 0.08, 0.25, ctx.mats.M(0x9db9c4));
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), ctx.mats.M(0xcccccc, { m: 0.9 }));
  sh.position.set(X((sx0 + sx1) / 2), 6.3, Z(sz0 + 0.3));
  g.add(sh);
}

export function frameX(
  ctx: BuildContext,
  g: THREE.Object3D,
  x: number,
  dir: number,
  zc: number,
  yc: number,
  w: number,
  h: number,
  kind: number,
  fcol = 0x1c1c1c
): void {
  const bx = (d0: number, d1: number, z0: number, z1: number, y0: number, y1: number, m: THREE.Material) =>
    B(g, Math.min(x + dir * d0, x + dir * d1), Math.max(x + dir * d0, x + dir * d1), z0, z1, y0, y1, m, false);
  bx(0, 0.09, zc - w / 2, zc + w / 2, yc - h / 2, yc + h / 2, ctx.mats.M(fcol, { r: 0.4 }));
  bx(0.09, 0.105, zc - w / 2 + 0.07, zc + w / 2 - 0.07, yc - h / 2 + 0.07, yc + h / 2 - 0.07, ctx.mats.M(0xf7f4ee, { r: 0.6 }));
  bx(0.105, 0.115, zc - w / 2 + 0.25, zc + w / 2 - 0.25, yc - h / 2 + 0.25, yc + h / 2 - 0.25, ctx.mats.picMat(kind));
}

export function picLight(
  ctx: BuildContext,
  g: THREE.Object3D,
  x: number,
  dir: number,
  z0: number,
  z1: number,
  y: number,
  gm: THREE.Material
): void {
  B(g, Math.min(x, x + dir * 0.45), Math.max(x, x + dir * 0.45), z0, z1, y, y + 0.05, ctx.mats.M(0x8a6a3a, { m: 0.8, r: 0.3 }), false);
  B(g, Math.min(x + dir * 0.3, x + dir * 0.45), Math.max(x + dir * 0.3, x + dir * 0.45), z0 + 0.1, z1 - 0.1, y - 0.03, y, gm, false);
}

export function rug(ctx: BuildContext, g: THREE.Object3D, x0: number, x1: number, z0: number, z1: number, y: number, kind: number): void {
  B(g, x0, x1, z0, z1, y, y + 0.05, ctx.mats.rugMat(kind), false);
}

export function sofa(ctx: BuildContext, g: THREE.Object3D, lv: number, x0: number, x1: number, z0: number, z1: number, y: number): void {
  const fab = ctx.mats.M(0xd6ccbd, { r: 0.95 });
  const fab2 = ctx.mats.M(0xcabfae, { r: 0.95 });
  const leg = ctx.mats.M(0x2a211b, { r: 0.5 });
  ctx.addCol(lv, x0, x1, z0, z1);
  [
    [x0 + 0.2, z0 + 0.2],
    [x0 + 0.2, z1 - 0.2],
    [x1 - 0.2, z0 + 0.2],
    [x1 - 0.2, z1 - 0.2],
  ].forEach(([x, z]) => B(g, x - 0.08, x + 0.08, z - 0.08, z + 0.08, y, y + 0.4, leg, false));
  RB(g, x0 + 0.05, x1, z0, z1, y + 0.38, y + 0.95, fab2, 0.1);
  RB(g, x1 - 0.7, x1, z0, z1, y + 0.5, y + 2.75, fab2, 0.22);
  RB(g, x0 + 0.05, x1, z0, z0 + 0.55, y + 0.5, y + 2.05, fab2, 0.24);
  RB(g, x0 + 0.05, x1, z1 - 0.55, z1, y + 0.5, y + 2.05, fab2, 0.24);
  const n = 3;
  const zs = z0 + 0.58;
  const w = (z1 - z0 - 1.16) / n;
  for (let i = 0; i < n; i++) {
    RB(g, x0, x1 - 0.65, zs + i * w + 0.02, zs + (i + 1) * w - 0.02, y + 0.95, y + 1.55, fab, 0.2);
    const bk = RB(g, x1 - 1.2, x1 - 0.6, zs + i * w + 0.04, zs + (i + 1) * w - 0.04, y + 1.5, y + 2.95, fab, 0.26);
    bk.rotation.z = -0.12;
  }
  const pil = (x: number, z: number, c: number, ry: number) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.95, 0.95, 3, 0.14), ctx.mats.M(c, { r: 0.95 }));
    m.position.set(X(x), y + 2.05, Z(z));
    m.rotation.set(0, ry, -0.35);
    m.castShadow = true;
    g.add(m);
  };
  pil(x1 - 1.35, z0 + 1.0, 0xb5673f, 0.25);
  pil(x1 - 1.35, z1 - 1.0, 0x3f5a4a, -0.25);
  pil(x1 - 1.5, z1 - 1.6, 0xe9dfcf, -0.1);
  RB(g, x0 - 0.02, x0 + 1.5, z0 - 0.03, z0 + 0.58, y + 1.9, y + 2.1, ctx.mats.M(0x8a6f58, { r: 1 }), 0.08);
}

export function coffeeTable(ctx: BuildContext, g: THREE.Object3D, lv: number, cx: number, cz: number, y: number): void {
  ctx.addCol(lv, cx - 0.9, cx + 0.9, cz - 1.5, cz + 1.5);
  const brass = ctx.mats.M(0x8a6a3a, { m: 0.8, r: 0.3 });
  const cyl = (r: number, h: number, m: THREE.Material, x: number, yy: number, z: number) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), m);
    c.position.set(X(x), yy + h / 2, Z(z));
    c.castShadow = true;
    c.receiveShadow = true;
    g.add(c);
    return c;
  };
  cyl(1.05, 0.1, ctx.mats.M(0xece7de, { r: 0.18 }), cx, y + 1.25, cz - 0.35);
  cyl(1.07, 0.04, brass, cx, y + 1.22, cz - 0.35);
  [0, 2.1, 4.2].forEach((a) => cyl(0.045, 1.22, brass, cx + Math.cos(a) * 0.75, y, cz - 0.35 + Math.sin(a) * 0.75));
  cyl(0.62, 0.08, ctx.mats.M(0x5a3f2c, { r: 0.4 }), cx + 0.25, y + 0.9, cz + 0.95);
  [0, 2.1, 4.2].forEach((a) => cyl(0.04, 0.9, brass, cx + 0.25 + Math.cos(a) * 0.42, y, cz + 0.95 + Math.sin(a) * 0.42));
  B(g, cx - 0.5, cx + 0.1, cz - 0.8, cz - 0.3, y + 1.35, y + 1.45, ctx.mats.M(0x2d3a4f), false);
  B(g, cx - 0.45, cx + 0.05, cz - 0.75, cz - 0.35, y + 1.45, y + 1.53, ctx.mats.M(0xd8cdb8), false);
  cyl(0.16, 0.5, ctx.mats.M(0xb5673f, { r: 0.5 }), cx + 0.35, y + 1.35, cz + 0.1);
}

export function floorLamp(ctx: BuildContext, g: THREE.Object3D, x: number, z: number, y: number): void {
  const dkm = ctx.mats.M(0x1c1c1c, { r: 0.4, m: 0.5 });
  const c = (r0: number, r1: number, h: number, m: THREE.Material, yy: number) => {
    const me = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 20), m);
    me.position.set(X(x), yy + h / 2, Z(z));
    g.add(me);
  };
  c(0.45, 0.45, 0.06, dkm, y);
  c(0.035, 0.035, 4.9, dkm, y);
  c(0.38, 0.55, 0.8, ctx.mats.GLOW(0xffe6c0, 0.35), y + 4.6);
  ctx.fixArr().push({
    kind: 'room',
    p: new THREE.Vector3(X(x - 0.9), (ctx.curLevel ? GROUND_SLAB_TOP : 0) + 4.4, Z(z)),
    k: 0.18,
  });
}

export function tvWall(ctx: BuildContext, g: THREE.Object3D, lv: number, y: number, gm: THREE.Material): void {
  const wood = ctx.mats.woodM(0xa9805a, 0.2, 8.6);
  B(g, 7.3, 7.36, 10.4, 16.6, y, 8.8, ctx.mats.M(0x3a2c20, { r: 0.8 }), false);
  for (let z = 10.42; z < 16.5; z += 0.24) B(g, 7.36, 7.46, z, z + 0.15, y, 8.8, wood, false);
  B(g, 7.47, 7.5, 11.08, 15.92, 2.08, 6.52, gm, false);
  B(g, 7.46, 7.54, 11.2, 15.8, 2.2, 6.4, ctx.mats.M(0x26221f, { r: 0.22 }), false);
  B(g, 7.54, 7.62, 11.8, 15.2, 2.9, 5.7, ctx.mats.M(0x0b0b0d, { r: 0.12 }), false);
  B(g, 7.62, 7.63, 11.86, 15.14, 2.96, 5.64, ctx.mats.M(0x1b2a3a, { r: 0.05, m: 0.3 }), false);
  ctx.addCol(lv, 7.3, 8.3, 11, 16);
  RB(g, 7.3, 8.35, 11, 16, y + 0.95, y + 1.9, ctx.mats.M(0x4a3526, { r: 0.45 }), 0.05);
  B(g, 7.36, 8.25, 11.1, 15.9, y + 0.88, y + 0.95, gm, false);
  B(g, 7.6, 8.1, 11.4, 12.3, y + 1.9, y + 2.05, ctx.mats.M(0xd8cdb8), false);
  B(g, 7.65, 8.05, 11.45, 12.2, y + 2.05, y + 2.15, ctx.mats.M(0x2d3a4f), false);
  const v = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.85, 16), ctx.mats.M(0xb5673f, { r: 0.5 }));
  v.position.set(X(7.85), y + 2.32, Z(15.4));
  g.add(v);
}

export function chair(ctx: BuildContext, g: THREE.Object3D, x: number, z: number, y: number, face: number): void {
  const fab = ctx.mats.M(0x8a7c6a, { r: 0.95 });
  const leg = ctx.mats.M(0x2a211b, { r: 0.5 });
  const zb = face > 0 ? z - 0.75 : z + 0.6;
  RB(g, x - 0.72, x + 0.72, z - 0.72, z + 0.72, y + 1.3, y + 1.58, fab, 0.1);
  RB(g, x - 0.72, x + 0.72, zb, zb + 0.15, y + 1.5, y + 3.05, fab, 0.07);
  [
    [-0.6, -0.6],
    [0.6, -0.6],
    [-0.6, 0.6],
    [0.6, 0.6],
  ].forEach(([a, b]) => B(g, x + a - 0.05, x + a + 0.05, z + b - 0.05, z + b + 0.05, y, y + 1.3, leg, false));
}

export function dining(ctx: BuildContext, g: THREE.Object3D, lv: number, y: number, gm: THREE.Material): void {
  ctx.addCol(lv, 10, 16, 3, 6.4);
  RB(g, 10, 16, 3, 6.4, y + 2.42, y + 2.6, ctx.mats.woodM(0x7a5638, 6, 3.4), 0.05);
  [11, 15].forEach((x) => {
    B(g, x - 0.12, x + 0.12, 3.6, 5.8, y + 0.1, y + 2.42, ctx.mats.M(0x1e1a17, { r: 0.5 }), true);
    B(g, x - 0.5, x + 0.5, 3.5, 5.9, y, y + 0.1, ctx.mats.M(0x1e1a17, { r: 0.5 }), false);
  });
  [11.2, 13, 14.8].forEach((x) => {
    chair(ctx, g, x, 2.25, y, 1);
    chair(ctx, g, x, 7.15, y, -1);
  });
  B(g, 10.8, 15.2, 4.6, 4.8, y + 6.5, y + 6.64, ctx.mats.M(0x1a1a1a, { r: 0.4, m: 0.5 }), false);
  B(g, 10.9, 15.1, 4.63, 4.77, y + 6.46, y + 6.5, gm, false);
  [11.4, 14.6].forEach((x) => B(g, x - 0.01, x + 0.01, 4.69, 4.71, y + 6.64, 9.9, ctx.mats.M(0x222222), false));
  ctx.lightsStyle.push({ kind: 'rect', p: new THREE.Vector3(X(13), GROUND_SLAB_TOP + 6.4, Z(4.7)), w: 4.2, l: 0.25, k: 0.8 });
  const v = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.7, 16), ctx.mats.M(0x3f5a4a, { r: 0.4 }));
  v.position.set(X(13), y + 2.95, Z(4.7));
  g.add(v);
}

export function curtain(ctx: BuildContext, g: THREE.Object3D, x: number, dir: number, z0: number, z1: number, y0: number, y1: number, col: number): void {
  const n = Math.max(4, Math.round((z1 - z0) / 0.6));
  const w = (z1 - z0) / n;
  for (let i = 0; i < n; i++) {
    const d = 0.12 + (i % 2) * 0.1;
    B(g, Math.min(x, x + dir * d), Math.max(x, x + dir * d), z0 + i * w, z0 + (i + 1) * w, y0, y1, ctx.mats.M(col, { r: 1 }), false);
  }
  B(g, Math.min(x, x + dir * 0.05), Math.max(x, x + dir * 0.05), z0 - 0.1, z1 + 0.1, y1, y1 + 0.12, ctx.mats.M(0x2b2723, { m: 0.6 }), false);
}

export function cove(g: THREE.Object3D, x0: number, x1: number, z0: number, z1: number, y: number, m: THREE.Material): void {
  B(g, x0, x1, z0, z0 + 0.15, y, y + 0.1, m, false);
  B(g, x0, x1, z1 - 0.15, z1, y, y + 0.1, m, false);
  B(g, x0, x0 + 0.15, z0, z1, y, y + 0.1, m, false);
  B(g, x1 - 0.15, x1, z0, z1, y, y + 0.1, m, false);
}

export function falseCeiling(ctx: BuildContext, g: THREE.Object3D, x0: number, x1: number, z0: number, z1: number, cm: THREE.Material): void {
  const W = 1.3;
  const mt = ctx.mats.M(0xf4f0e8, { r: 0.95 });
  B(g, x0, x1, z0, z0 + W, 8.4, 8.52, mt, false);
  B(g, x0, x1, z1 - W, z1, 8.4, 8.52, mt, false);
  B(g, x0, x0 + W, z0 + W, z1 - W, 8.4, 8.52, mt, false);
  B(g, x1 - W, x1, z0 + W, z1 - W, 8.4, 8.52, mt, false);
  B(g, x0 + W, x1 - W, z0 + W - 0.08, z0 + W, 8.52, 9.02, mt, false);
  B(g, x0 + W, x1 - W, z1 - W, z1 - W + 0.08, 8.52, 9.02, mt, false);
  B(g, x0 + W - 0.08, x0 + W, z0 + W, z1 - W, 8.52, 9.02, mt, false);
  B(g, x1 - W, x1 - W + 0.08, z0 + W, z1 - W, 8.52, 9.02, mt, false);
  cove(g, x0 + W + 0.1, x1 - W - 0.1, z0 + W + 0.1, z1 - W - 0.1, 8.86, cm);

  const sp = (x: number, z: number) => {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12), ctx.spotM);
    d.position.set(X(x), 8.37, Z(z));
    g.add(d);
    ctx.lightsStatic.push({ kind: 'down', p: new THREE.Vector3(X(x), 8.3, Z(z)), k: 0.5 });
  };
  for (let x = x0 + 1; x < x1 - 0.5; x += 2.2) {
    sp(x, z0 + W / 2);
    sp(x, z1 - W / 2);
  }
  for (let z = z0 + 2.2; z < z1 - 1; z += 2.2) {
    sp(x0 + W / 2, z);
    sp(x1 - W / 2, z);
  }
}
