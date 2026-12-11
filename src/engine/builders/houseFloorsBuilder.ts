import * as THREE from 'three';
import {
  GRADE_Y as GY,
  GROUND_SLAB_TOP as GH,
  type LayoutVariant,
  toWorldX as X,
  toWorldZ as Z,
} from '@/data/houseSpec';
import type { StyleSpec } from '@/data/stylesCatalog';
import { buildUpperFacadeStyle, frontOpsForStyle } from './facadeStyles';
import {
  B,
  bathFix,
  bed2,
  BuildContext,
  ceilLamp,
  coffeeTable,
  curtain,
  dining,
  doorLeaf,
  F,
  falseCeiling,
  fan,
  floorLamp,
  FR,
  frameX,
  lining,
  picLight,
  plant,
  roomLight,
  rug,
  run,
  shrub,
  sofa,
  tvWall,
  wardrobe,
  win,
} from './geometryHelpers';

export interface StaticGroundHandles {
  gPlinth: THREE.Group;
  gIn: THREE.Group;
  gFloor: THREE.Group;
  gFurn: THREE.Group;
  gStair: THREE.Group;
  gStairUp: THREE.Group;
  gBase: THREE.Group;
  gCeil: THREE.Group;
  structStackG: THREE.Group;
}

export interface StyleGroupsHandles {
  styleRoot: THREE.Group;
  gExtG: THREE.Group;
  gSkin: THREE.Group;
  up: THREE.Group;
  shell: THREE.Group;
  wins: THREE.Group;
  roofG: THREE.Group;
  topG: THREE.Group;
  fx: THREE.Group;
  inter: THREE.Group;
  ceilU: THREE.Group;
}

export function buildStaticGround(ctx: BuildContext, world: THREE.Group): StaticGroundHandles {
  const gPlinth = new THREE.Group();
  const gIn = new THREE.Group();
  const gFloor = new THREE.Group();
  const gFurn = new THREE.Group();
  const gStair = new THREE.Group();
  const gStairUp = new THREE.Group();
  const gBase = new THREE.Group();
  const gCeil = new THREE.Group();
  const structStackG = new THREE.Group();

  world.add(gPlinth, gIn, gFloor, gFurn, gStair, gBase, gCeil, gStairUp, structStackG);

  ctx.colTarget = ctx.colStatic;
  ctx.curLevel = 0;

  const IN = ctx.mats.M(0xf1e9db);
  const CON = ctx.mats.M(0xa8a39b, { r: 0.9 });
  const CON2 = ctx.mats.M(0xb4afa6, { r: 0.9 });
  const dr = (a: number, b: number, h = 7) => ({ a, b, y0: 0, y1: h });

  B(gPlinth, -0.3, 30.3, -0.3, 37.3, GY, 0, ctx.mats.M(0xa39d94, { r: 0.95 }));
  run(ctx, gIn, 'z', 7, 0, 37, 0.6, 9.1, [dr(16, 20)], IN);
  run(ctx, gIn, 'z', 19, 0, 37, 0.5, 9.1, [dr(3, 6), dr(9.8, 12.8), dr(23.8, 26.8)], IN);
  run(ctx, gIn, 'x', 9, 19, 30, 0.5, 9.1, [], IN);
  run(ctx, gIn, 'x', 23, 19, 30, 0.5, 9.1, [], IN);
  run(ctx, gIn, 'x', 9, 7, 19, 0.5, 9.1, [dr(8, 11), dr(14, 18)], IN);
  run(ctx, gIn, 'z', 13, 0, 9, 0.5, 9.1, [], IN);

  // Stair room 7 x 14 ft (x 7-14, z 23-37)
  run(ctx, gIn, 'x', 23, 7, 14, 0.5, 9.1, [dr(7.4, 10.4)], IN, true);
  ctx.addCol(0, 7, 7.4, 22.75, 23.25);
  ctx.addCol(0, 10.4, 14, 22.75, 23.25);
  run(ctx, gIn, 'z', 14, 23, 37, 0.5, 9.1, [], IN, true);
  ctx.addCol(9, 13.75, 14.25, 23, 37);
  B(gIn, 10.5, 10.8, 26.5, 33.5, 0, 10.4, ctx.mats.GLASSP);
  ctx.addCol(9, 10.4, 10.9, 26.5, 33.5);
  ctx.addCol(0, 10.9, 14, 26.5, 33.6);
  ctx.addCol(2, 6.7, 7.3, 23, 37);
  ctx.addCol(2, 7, 14, 36.7, 37.3);
  run(ctx, gIn, 'x', 30, 14, 19, 0.5, 9.1, [dr(14.8, 17.3)], IN);

  // Door leaves
  doorLeaf(ctx, gIn, 'z', 7, 16, 20, +1, 0x7a4a2a, 1.3);
  doorLeaf(ctx, gIn, 'x', 9, 8, 11, -1, 0x7a4a2a, 1.3);
  doorLeaf(ctx, gIn, 'z', 19, 3, 6, -1, 0x7a4a2a, 1.3);
  doorLeaf(ctx, gIn, 'z', 19, 9.8, 12.8, +1, 0x7a4a2a, 1.3);
  doorLeaf(ctx, gIn, 'z', 19, 23.8, 26.8, +1, 0x7a4a2a, 1.3);
  doorLeaf(ctx, gIn, 'x', 30, 14.8, 17.3, +1, 0xe9e3d6, 1.3);

  // Ground floors
  const fl = (x0: number, x1: number, z0: number, z1: number, c: number) =>
    B(gFloor, x0, x1, z0, z1, 0, 0.08, ctx.mats.FLM(c), false);
  fl(0.4, 6.6, 0, 37, 0xc4beb0);
  fl(7.3, 18.7, 9.3, 22.7, 0xd8d2c4);
  fl(14.3, 18.7, 22.7, 29.7, 0xd8d2c4);
  fl(19.3, 29.7, 0.4, 8.7, 0xd9cfc0);
  fl(19.3, 29.7, 9.3, 22.7, 0xb88a5a);
  fl(19.3, 29.7, 23.3, 36.7, 0xb88a5a);
  fl(7.3, 12.7, 0.4, 8.7, 0xe3dccd);
  fl(13.3, 18.7, 0.4, 8.7, 0xbfb8a8);
  fl(14.3, 18.7, 30.3, 36.7, 0xc9d6da);
  fl(7.3, 13.7, 23.3, 26.5, 0xa9a396);
  {
    const t = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.09, 4), ctx.mats.tileMat);
    t.position.set(X(3.5), -0.5, Z(39));
    gFloor.add(t);
  }

  // Two-flight U-stairs
  const stM = ctx.mats.M(0xb9b3a5);
  const stM2 = ctx.mats.M(0xcbc5b8);
  const flight = (g: THREE.Group, x0: number, x1: number, zS: number, dir: number, baseY: number, m: THREE.Material) => {
    for (let i = 1; i <= 8; i++) {
      const za = zS + dir * (i - 1) * 0.875;
      const zb = za + dir * 0.875;
      B(g, x0, x1, Math.min(za, zb), Math.max(za, zb), baseY, baseY + i * 0.656, m);
    }
  };
  flight(gStair, 7.4, 10.4, 26.5, +1, 0, stM);
  flight(gStair, 10.9, 13.9, 33.5, -1, 5.25, stM2);
  B(gStair, 7.4, 13.9, 33.5, 36.6, 4.95, 5.25, stM);

  flight(gStairUp, 7.4, 10.4, 26.5, +1, 10.5, stM);
  flight(gStairUp, 10.9, 13.9, 33.5, -1, 15.75, stM2);
  B(gStairUp, 7.4, 13.9, 33.5, 36.6, 15.45, 15.75, stM);
  B(gStairUp, 7.2, 13.8, 23.1, 26.5, 20.7, 21, stM);
  B(gStairUp, 10.5, 10.8, 26.5, 33.5, 10.5, 27, ctx.mats.GLASSP);

  // Slab (4 ft front projection) with stair well
  B(gBase, -0.6, 7, -0.6, 41, 8.7, 9.7, CON);
  B(gBase, -0.6, 7, -0.6, 41, 9.7, GH, CON2);
  B(gBase, 7, 14, -0.6, 26.5, 9.1, GH, CON);
  B(gBase, 14, 30.6, -0.6, 41, 9.1, GH, CON);
  B(gBase, 7, 14, 37, 41, 9.1, GH, CON);

  const ceilM = ctx.mats.M(0xf4f0e8, { r: 0.95 });
  B(gCeil, 0.3, 6.7, 0, 37, 8.62, 8.7, ceilM, false);
  B(gCeil, 7.3, 13.7, 0.3, 26.4, 9.02, 9.1, ceilM, false);
  B(gCeil, 14.3, 29.7, 0.3, 36.7, 9.02, 9.1, ceilM, false);

  // Ground interior furniture
  {
    const g = gFurn;
    const L = 0;
    const gm = ctx.mats.GLOW(0xffd9a0, 1.2);
    const wd = () => ctx.mats.M(0x7a5638);
    rug(ctx, g, 9.6, 15.8, 12.6, 19.2, 0.08, 0);
    tvWall(ctx, g, L, 0.08, gm);
    sofa(ctx, g, L, 16, 18.8, 13.2, 18, 0.08);
    floorLamp(ctx, g, 17.9, 18.7, 0.08);
    coffeeTable(ctx, g, L, 12.8, 16.4, 0.08);
    [
      [14, 1],
      [15.5, 2],
      [17, 3],
    ].forEach(([z, k]) => frameX(ctx, g, 18.74, -1, z, 5.75, 1.15, 1.95, k));
    picLight(ctx, g, 18.74, -1, 13.3, 17.7, 7.05, gm);
    plant(ctx, g, 17.8, 11.5, 0.08, 1.2);
    fan(ctx, g, ctx.fansStatic, 13, 18, 8.55);

    // Thakur room marble mandir plinth
    F(ctx, g, L, 8.2, 11.8, 0.4, 2.6, 0.08, 2.8, ctx.mats.M(0xf2efe8, { r: 0.3 }));
  }

  buildGroundFurnitureAndDecor(ctx, gFurn, gCeil);

  // Structural & Wet-Core Stack Overlay (research visualization)
  buildStructuralStacksOverlay(structStackG);
  structStackG.visible = false;

  ctx.mats.staticGlowCount = ctx.mats.glowMats.length;

  return { gPlinth, gIn, gFloor, gFurn, gStair, gStairUp, gBase, gCeil, structStackG };
}

function buildGroundFurnitureAndDecor(ctx: BuildContext, g: THREE.Group, gCeil: THREE.Group): void {
  const L = 0;
  const gm = ctx.mats.GLOW(0xffd9a0, 1.2);
  const wd = () => ctx.mats.M(0x7a5638);
  // Clear previous Thakur dummy if any and place properly
  B(g, 8.4, 11.6, 0.5, 2.4, 2.8, 2.95, ctx.mats.M(0xc9a45c, { m: 0.8, r: 0.3 }));
  B(g, 8.6, 11.4, 0.4, 0.7, 2.95, 6.2, wd());
  B(g, 9.6, 10.4, 0.75, 1.5, 2.95, 4.2, ctx.mats.M(0xd4a017, { m: 0.8, r: 0.3 }));
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), ctx.mats.M(0xd4a017, { m: 0.8, r: 0.3 }));
  h.position.set(X(10), 4.5, Z(1.1));
  g.add(h);
  [8.9, 11.1].forEach((x) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), ctx.mats.GLOW(0xffa733, 2));
    f.position.set(X(x), 3.4, Z(2));
    g.add(f);
    B(g, x - 0.08, x + 0.08, 1.9, 2.1, 2.95, 3.25, ctx.mats.M(0xc9a45c, { m: 0.8 }));
  });
  B(g, 8.9, 11.1, 3.2, 5.0, 0.08, 0.13, ctx.mats.M(0xb8453a));

  // Kitchen
  F(ctx, g, L, 19.8, 29.7, 0.4, 2.4, 0.08, 3, ctx.mats.M(0xe9e5dc));
  B(g, 19.8, 29.7, 0.3, 2.5, 3, 3.18, ctx.mats.M(0x2a2a2a, { r: 0.3 }));
  F(ctx, g, L, 28, 29.7, 2.4, 8.7, 0.08, 3, ctx.mats.M(0xe9e5dc));
  B(g, 27.9, 29.8, 2.4, 8.7, 3, 3.18, ctx.mats.M(0x2a2a2a, { r: 0.3 }));
  B(g, 25.8, 27.4, 0.6, 2.2, 3.18, 3.3, ctx.mats.M(0xcfd3d6, { m: 0.9, r: 0.2 }));
  B(g, 22.9, 25, 0.6, 2.2, 3.18, 3.28, ctx.mats.M(0x111111));
  [23.5, 24.4].forEach((x) => {
    const b = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 14), ctx.mats.GLOW(0x6fc1ff, 1.5));
    b.rotation.x = Math.PI / 2;
    b.position.set(X(x), 3.32, Z(1.4));
    g.add(b);
  });
  B(g, 22.6, 25.3, 0.4, 2.4, 6.2, 7.2, ctx.mats.M(0xbfc4c8, { m: 0.8, r: 0.3 }));
  B(g, 23.4, 24.5, 0.4, 1.2, 7.2, 9.1, ctx.mats.M(0xbfc4c8, { m: 0.8 }));
  B(g, 20, 22.6, 0.4, 1.4, 5, 7.3, ctx.mats.M(0xe9e5dc));
  B(g, 25.4, 29.7, 0.4, 1.4, 5, 7.3, ctx.mats.M(0xe9e5dc));
  B(g, 28.5, 29.7, 2.4, 8, 5, 7.3, ctx.mats.M(0xe9e5dc));
  F(ctx, g, L, 19.4, 21.7, 6.6, 8.6, 0.08, 6.2, ctx.mats.M(0xd4d7da, { m: 0.6, r: 0.3 }));
  plant(ctx, g, 22, 8, 0.08, 0.8);
  fan(ctx, g, ctx.fansStatic, 24.5, 4.5, 8.55);

  // Room B and Room A
  bed2(ctx, g, L, 18.2, 0.08, 0x7a8a9a, 9.02, gm, false);
  wardrobe(ctx, g, L, 23.4, 28.6, 9.4, 11.4);
  B(g, 19.6, 20.4, 20.3, 22.3, 0.08, 2, wd());
  bed2(ctx, g, L, 30, 0.08, 0x9a7a6a, 9.02, gm, false);
  wardrobe(ctx, g, L, 23.4, 28.6, 23.4, 25.4);
  fan(ctx, g, ctx.fansStatic, 24.5, 16, 8.55);
  fan(ctx, g, ctx.fansStatic, 24.5, 30, 8.55);
  plant(ctx, g, 20.2, 35.8, 0.08, 1);

  // Bath
  bathFix(ctx, g, L, 18.1, 30.4, 16.5, 35.2, 14.2, 15.8, 31.3, 33.3);
  B(g, 15.8, 15.85, 31.3, 33.3, 0.08, 7, ctx.mats.GLASSP);

  // Patika
  F(ctx, g, L, 0.4, 1.8, 26, 32, 0.08, 1.5, wd());
  B(g, 0.4, 1.8, 26, 32, 1.5, 1.7, ctx.mats.M(0xc0392b));
  F(ctx, g, L, 5.7, 6.7, 8, 12, 0.08, 3.2, wd());
  plant(ctx, g, 5.8, 3, 0.08, 1.2);
  plant(ctx, g, 5.6, 30.5, 0.08, 1.1);
  plant(ctx, g, 1.2, 4, 0.08, 1.0);
  B(g, 5.6, 6.6, 36.8, 37, 7.7, 9, ctx.mats.M(0xb4501f));

  // Ceiling lamps & room lights
  [
    [13, 14],
    [13, 21],
    [24.5, 4.5],
    [24.5, 16],
    [24.5, 30],
    [10, 4.5],
    [16, 4.5],
    [16.5, 33.5],
    [3.5, 12],
    [3.5, 28],
    [10.5, 25],
  ].forEach(([x, z]) => ceilLamp(ctx, g, x, z, 9.0));

  roomLight(ctx.lightsStatic, 13, 7.6, 17);
  roomLight(ctx.lightsStatic, 24.5, 7.6, 4.5, 0.8);
  roomLight(ctx.lightsStatic, 24.5, 7.6, 16, 0.8);
  roomLight(ctx.lightsStatic, 24.5, 7.6, 30, 0.8);
  roomLight(ctx.lightsStatic, 10, 7.4, 4.5, 0.7);
  roomLight(ctx.lightsStatic, 16, 7.4, 6, 0.6);
  roomLight(ctx.lightsStatic, 3.5, 7.4, 14, 0.8);
  roomLight(ctx.lightsStatic, 3.5, 7.4, 31, 0.8);
  roomLight(ctx.lightsStatic, 16.5, 7.4, 33.5, 0.7);
  roomLight(ctx.lightsStatic, 10.5, 7.4, 25, 0.7);

  // Ground false ceiling & decor
  const cm = ctx.mats.GLOW(0xffd9a0, 0.9);
  falseCeiling(ctx, gCeil, 7.4, 18.6, 9.4, 22.6, cm);
  falseCeiling(ctx, gCeil, 19.4, 29.6, 9.4, 22.6, cm);
  falseCeiling(ctx, gCeil, 19.4, 29.6, 23.4, 36.6, cm);
  for (let x = 21; x < 29; x += 2.4) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12), ctx.spotM);
    d.position.set(X(x), 8.95, Z(4.5));
    gCeil.add(d);
  }
  curtain(ctx, g, 29.55, -1, 13.4, 19.6, 2.8, 8.3, 0xe6dcc9);
  curtain(ctx, g, 29.55, -1, 28, 34, 2.8, 8.3, 0xe6dcc9);
  B(g, 15.3, 17.7, 36.55, 36.62, 4.2, 6.4, ctx.mats.M(0xcfe3ec, { m: 0.9, r: 0.05 }), false);
  B(g, 14.4, 14.5, 36.4, 36.6, 4, 5.4, ctx.mats.M(0xcccccc, { m: 0.9 }), false);
  [
    [11, 16],
    [15, 16],
  ].forEach(([x, z]) => {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), ctx.mats.GLOW(0xffe3b0, 1.2));
    l.position.set(X(x), 7.3, Z(z));
    g.add(l);
    B(g, x - 0.02, x + 0.02, z - 0.02, z + 0.02, 7.3, 9.02, ctx.mats.M(0x222222), false);
  });
}

function buildStructuralStacksOverlay(g: THREE.Group): void {
  const wetMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const stairMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });

  // Primary wet core: Bath + Latrine -> Bath 1
  B(g, 14, 19, 30, 37, 0, 20.6, wetMat, false);
  // Secondary wet core: Kitchen -> Bath 2
  B(g, 19, 26, 0, 9, 0, 20.6, wetMat, false);
  // Stair shear core
  B(g, 7, 14, 23, 37, 0, 28.5, stairMat, false);
  // 4 ft Front cantilever slab + 3 drop beams
  B(g, -0.6, 30.6, 37, 41, 9.0, 10.6, beamMat, false);
  [
    [7, 8.6],
    [17.7, 19],
    [29.3, 30.6],
  ].forEach(([a, b]) => B(g, a, b, 37.3, 41, 8.0, 9.1, beamMat, false));
}

export function buildStyleGeometry(
  ctx: BuildContext,
  S: StyleSpec,
  layoutVariant: LayoutVariant,
  world: THREE.Group,
  gStairUp: THREE.Group
): StyleGroupsHandles {
  ctx.resetStyle();
  const styleRoot = new THREE.Group();
  world.add(styleRoot);

  const gExtG = new THREE.Group();
  const gSkin = new THREE.Group();
  const up = new THREE.Group();
  up.position.y = GH;
  styleRoot.add(gExtG, gSkin, up);

  const shell = new THREE.Group();
  const wins = new THREE.Group();
  const roofG = new THREE.Group();
  const topG = new THREE.Group();
  const fx = new THREE.Group();
  const inter = new THREE.Group();
  const ceilU = new THREE.Group();
  up.add(shell, wins, roofG, topG, fx, inter, ceilU);

  const lamp = ctx.mats.GLOW(0xfff0c0, 1);
  const IN = ctx.mats.M(0xf1e9db);
  const CON = ctx.mats.M(0xa8a39b, { r: 0.9 });

  /* ---- ground exterior (painted per style) ---- */
  ctx.curLevel = 0;
  const wg = ctx.mats.M(S.g, { r: 0.95 });
  const porchW = ctx.mats.M(0xece6dc);
  const gw = (
    axis: 'x' | 'z',
    fixed: number,
    a: number,
    b: number,
    h: number,
    ops: Array<{ a: number; b: number; y0?: number; y1: number }>,
    m = wg
  ) => {
    run(ctx, gExtG, axis, fixed, a, b, 0.75, h, ops, m);
    lining(ctx, gExtG, axis, fixed, a, b, 0.75, h - 0.06, ops, IN);
  };

  gw('x', 0, 0, 30, 9.1, [
    { a: 14, b: 18, y0: 0, y1: 7 },
    { a: 9, b: 11, y0: 4.5, y1: 7.5 },
    { a: 22, b: 26, y0: 3.5, y1: 7.5 },
  ]);
  gw('z', 30, 0, 37, 9.1, [
    { a: 3, b: 7, y0: 3.5, y1: 7.5 },
    { a: 14, b: 19, y0: 3.5, y1: 7.5 },
    { a: 28.5, b: 33.5, y0: 3.5, y1: 7.5 },
  ]);
  gw('x', 37, 7, 30, 9.1, [
    { a: 9.8, b: 11.7, y0: 6.3, y1: 8 },
    { a: 15.5, b: 17, y0: 4.8, y1: 6 },
    { a: 21.7, b: 25.7, y0: 2.7, y1: 6.1 },
  ]);
  gw('z', 0, 0, 37, 8.7, [
    { a: 8, b: 10.5, y0: 5.2, y1: 7.6 },
    { a: 24, b: 26.5, y0: 5.2, y1: 7.6 },
  ]);
  gw('x', 37, 0, 7, 8.7, [{ a: 4.2, b: 6.9, y0: 0, y1: 7.5 }], porchW);

  const gwin = (axis: 'x' | 'z', fixed: number, a: number, b: number, y0: number, y1: number) =>
    win(ctx, gSkin, axis, fixed, a, b, y0, y1, S.gframe, { grill: true, t: 0.3 });
  gwin('z', 30, 3, 7, 3.5, 7.5);
  gwin('z', 30, 14, 19, 3.5, 7.5);
  gwin('z', 30, 28.5, 33.5, 3.5, 7.5);
  gwin('x', 37, 9.8, 11.7, 6.3, 8);
  gwin('x', 37, 15.5, 17, 4.8, 6);
  gwin('x', 37, 21.7, 25.7, 2.7, 6.1);
  gwin('x', 0, 9, 11, 4.5, 7.5);
  gwin('x', 0, 22, 26, 3.5, 7.5);
  gwin('z', 0, 8, 10.5, 5.2, 7.6);
  gwin('z', 0, 24, 26.5, 5.2, 7.6);

  doorLeaf(ctx, gSkin, 'x', 0, 14, 16, -1, 0x6b3f22, 1.2);
  doorLeaf(ctx, gSkin, 'x', 0, 18, 16, -1, 0x6b3f22, 1.2);

  if (S.groove) {
    for (let y = 1.2; y < 8.9; y += 0.75) {
      B(gSkin, 7, 30, 37.36, 37.42, y, y + 0.07, ctx.mats.M(S.groove), false);
    }
  }
  if (S.original && S.groove) {
    for (let y = 0.75; y < 8.9; y += 0.75) {
      B(gSkin, 7, 30, 37.36, 37.42, y, y + 0.07, ctx.mats.M(S.groove), false);
    }
  }
  if (S.wainscot) {
    B(gSkin, 7, 30, 37.36, 37.6, 0, 4, ctx.mats.brickM(23, 4));
    B(gSkin, 6.9, 30.1, 37.36, 37.7, 3.9, 4.15, ctx.mats.M(S.band ?? S.accent));
  }
  if (S.band && !S.wainscot) {
    B(gSkin, 7, 30, 37.36, 37.5, 3.7, 4.3, ctx.mats.M(S.band));
  }
  B(gSkin, 7, 8.1, 37.3, 37.6, 0, 9.1, ctx.mats.M(S.original ? 0xa89079 : S.g, { r: 0.9 }), false);
  B(gSkin, 28.9, 30.1, 37.3, 37.6, 0, 9.1, ctx.mats.M(S.original ? 0xa89079 : S.g, { r: 0.9 }), false);
  B(gSkin, 21.1, 26.8, 37.36, 38.1, 7, 7.5, ctx.mats.M(S.chajja));
  if (S.original) {
    for (let x = 21.2; x < 26.7; x += 0.45) {
      B(gSkin, x, x + 0.22, 38.0, 38.15, 7.5, 7.75, ctx.mats.M(S.chajja), false);
    }
  }

  // Slab fascia, soffit, drop beams
  B(gSkin, -0.7, 30.7, 41, 41.18, 8.8, GH + 0.05, ctx.mats.M(S.fascia, { r: 0.7 }));
  B(gSkin, 30.58, 30.78, -0.7, 41.18, 8.8, GH + 0.05, ctx.mats.M(S.fascia, { r: 0.7 }));
  B(gSkin, -0.78, -0.58, -0.7, 41.18, 8.7, GH + 0.05, ctx.mats.M(S.fascia, { r: 0.7 }));
  B(gSkin, 7, 30.6, 37.4, 41, 9.0, 9.1, ctx.mats.M(S.soffit, { r: 0.8 }), false);
  [
    [17.7, 19],
    [29.3, 30.6],
    [7, 8.6],
  ].forEach(([a, b]) => B(gSkin, a, b, 37.4, 41, 8.1, 9.0, ctx.mats.M(S.original ? 0xa8a39b : S.fascia)));

  for (let x = 9; x < 30; x += 3.4) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 14), lamp);
    d.position.set(X(x), 8.95, Z(39.2));
    gSkin.add(d);
    if (!S.original) {
      ctx.lightsStyle.push({ kind: 'down', p: new THREE.Vector3(X(x), 8.85, Z(39.2)), k: 0.55, ext: 1 });
    }
  }

  // Plinth + porch + column + gate
  B(gSkin, 6.2, 30.8, 37.4, 40, GY, 0, ctx.mats.M(S.plinth, { r: 0.9 }));
  B(gSkin, 0, 7, 41, 42.6, GY, -0.5, ctx.mats.M(S.plinth, { r: 0.9 }));
  F(ctx, gSkin, 0, 0.4, 1.9, 39.5, 41, -0.5, 9.7, ctx.mats.M(S.col, { r: 0.9 }));
  if (S.wainscot) B(gSkin, 0.35, 1.95, 39.45, 41.05, -0.5, 4, ctx.mats.brickM(1.6, 4));
  if (S.original) {
    [0.7, 1.2, 1.7].forEach((x) => {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3, 6), ctx.mats.M(0x555555, { m: 0.6 }));
      r.position.set(X(x), 11.2, Z(40.2));
      gSkin.add(r);
    });
  }
  {
    const gm = ctx.mats.M(S.gate, { r: 0.35, m: 0.6 });
    B(gSkin, 4.2, 5.1, 37.05, 37.2, 0, 7.5, ctx.mats.M(0x2a1d12), false);
    for (let x = 4.3; x < 5.1; x += 0.2) B(gSkin, x, x + 0.07, 37.2, 37.3, 0, 7.5, gm, false);
    for (let y = 0.5; y < 7.5; y += 0.8) B(gSkin, 4.2, 5.1, 37.2, 37.3, y, y + 0.07, gm, false);
    B(gSkin, 4.2, 6.9, 37.1, 37.2, 7.7, 9.2, ctx.mats.M(0xb4501f), false);
  }
  if (!S.original) {
    shrub(ctx, gSkin, 12, 42.6, 1.1, GY);
    shrub(ctx, gSkin, 21, 42.8, 1.2, GY);
    shrub(ctx, gSkin, 28.5, 42.6, 1.0, GY);
    plant(ctx, gSkin, 2, 43.7, GY, 1.2);
    const wl = ctx.mats.GLOW(0xffd9a0, 1.3);
    const pipeM = ctx.mats.M(0xf2f2ee, { r: 0.5 });
    [
      [3.2, 37.4],
      [13.4, 37.4],
    ].forEach(([x, z]) => {
      B(gSkin, x - 0.22, x + 0.22, z, z + 0.3, 6.2, 7.5, ctx.mats.M(0x222222, { r: 0.4, m: 0.5 }));
      B(gSkin, x - 0.14, x + 0.14, z + 0.3, z + 0.34, 6.4, 7.3, wl, false);
    });
    B(gSkin, 7.3, 30.5, 39.95, 40.05, -0.4, -0.3, wl, false);
    [10.5, 18, 25.5].forEach((x) => {
      const u = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.25, 12), wl);
      u.position.set(X(x), GY + 0.15, Z(43.4));
      gSkin.add(u);
    });
    B(gSkin, 7.2, 8.2, 37.4, 37.75, 4.6, 6.1, ctx.mats.M(0x7a7f86, { r: 0.5 }));
    B(gSkin, 7.35, 8.05, 37.75, 37.8, 5.0, 5.6, ctx.mats.M(0xbfd3e0, { m: 0.8, r: 0.1 }));
    B(gSkin, 30.4, 30.7, 36.4, 36.7, -0.5, 24, pipeM);
    roomLight(ctx.lightsStyle, 5, 6.5, 40, 0.6);
    roomLight(ctx.lightsStyle, 10.5, 3, 43, 0.5);
    ctx.lightsStyle.slice(-2).forEach((f) => {
      f.ext = 1;
    });
  } else {
    shrub(ctx, gSkin, 3, 44, 1.2, GY);
  }

  /* ---- upper floor ---- */
  ctx.curLevel = 1;
  gStairUp.visible = !S.original;

  if (S.original) {
    B(roofG, 7, 14, 26.5, 37, -1.4, 0, CON);
    B(roofG, 7, 14.1, 28, 36, 0, 7.2, ctx.mats.M(0xb59a82, { r: 0.95 }));
    const sh = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.18, 9.6), ctx.mats.M(0x8a8d90, { m: 0.5, r: 0.5 }));
    sh.position.set(X(10.6), 7.4, Z(32));
    sh.rotation.x = 0.04;
    sh.castShadow = true;
    roofG.add(sh);
    win(ctx, roofG, 'x', 36, 9.5, 11.7, 2.2, 6.2, 0x333333, { grill: true });
    return { styleRoot, gExtG, gSkin, up, shell, wins, roofG, topG, fx, inter, ceilU };
  }

  const wall = ctx.mats.M(S.wall, { r: 0.92 });
  const inW = ctx.mats.M(0xf4f1ea);
  const HT = 13.5;
  const HTT = 18;
  const ext = (
    axis: 'x' | 'z',
    fixed: number,
    a: number,
    b: number,
    ops: Array<{ a: number; b: number; y0?: number; y1: number; noMull?: boolean; skipWin?: boolean }>,
    mat = wall,
    h = HT
  ) => {
    run(ctx, shell, axis, fixed, a, b, 0.75, h, ops, mat);
    lining(ctx, shell, axis, fixed, a, b, 0.75, h === HT ? 9.9 : 17.6, ops, inW);
    for (const o of ops) {
      if (!o.skipWin) {
        win(ctx, wins, axis, fixed, o.a, o.b, o.y0 ?? 0, Math.min(o.y1, 17.6), S.frame, { noMull: o.noMull });
      }
    }
  };

  const fo = frontOpsForStyle(S);
  ext('x', 37, 7, 14, fo.tower, wall, HTT);
  ext('x', 37, 14, 30, fo.rest);

  // Balcony sliding glass door 6 x 7 ft
  {
    const al = ctx.mats.M(0x2b2b2d, { r: 0.35, m: 0.7 });
    const x0 = 22;
    const x1 = 28;
    const hw = (x1 - x0) / 2 + 0.1;
    [
      [x0, x0 + hw, 36.7],
      [x0 + hw - 0.2, x1, 37.12],
    ].forEach(([a0, a1, zz], k) => {
      B(wins, a0, a1, zz - 0.03, zz + 0.03, 0.05, 7.1, ctx.mats.GLASS, false);
      B(wins, a0, a1, zz - 0.06, zz + 0.06, 0.05, 0.3, al, false);
      B(wins, a0, a1, zz - 0.06, zz + 0.06, 6.8, 7.1, al, false);
      B(wins, a0, a0 + 0.18, zz - 0.06, zz + 0.06, 0.05, 7.1, al, false);
      B(wins, a1 - 0.18, a1, zz - 0.06, zz + 0.06, 0.05, 7.1, al, false);
      const hx = k ? a0 + 0.3 : a1 - 0.3;
      B(wins, hx - 0.04, hx + 0.04, zz - 0.13, zz + 0.13, 3.1, 4.3, ctx.mats.M(0xcfcfcf, { m: 0.9, r: 0.25 }), false);
    });
    B(wins, x0 - 0.2, x1 + 0.2, 36.5, 37.45, 0, 0.08, ctx.mats.M(0x8a8a86, { r: 0.5 }), false);
    B(wins, x0 - 0.25, x1 + 0.25, 36.95, 37.2, 7.1, 7.25, al, false);
    B(wins, x0, x1, 37.46, 37.55, 7.35, 7.42, ctx.mats.M(0x1a1a1a), false);
  }

  ext('z', 30, 0, 37, [
    { a: 3, b: 5.5, y0: 6.5, y1: 8.8 },
    { a: 10, b: 13.5, y0: 3, y1: 7 },
    { a: 33.5, b: 36, y0: 3, y1: 7 },
  ]);
  ext('x', 0, 0, 30, [
    { a: 2, b: 5, y0: 3, y1: 7 },
    { a: 8.5, b: 12.5, y0: 2.5, y1: 7.5 },
    { a: 13.5, b: 17.5, y0: 2.5, y1: 7.5 },
    { a: 20, b: 23.5, y0: 6.5, y1: 8.8 },
  ]);

  if (layoutVariant === 'enclosed_v1') {
    ext('z', 0, 0, 37, [
      { a: 6, b: 12, y0: 3, y1: 7 },
      { a: 15, b: 19, y0: 3, y1: 7 },
      { a: 27, b: 32, y0: 3, y1: 7 },
    ]);
    ext('x', 37, 0, 7, [{ a: 1.5, b: 5.5, y0: 0, y1: 7.2 }]);
  } else {
    ext('z', 0, 0, 23, [
      { a: 6, b: 12, y0: 3, y1: 7 },
      { a: 15, b: 19, y0: 3, y1: 7 },
    ]);
    ext('x', 23, 0, 7, [{ a: 2, b: 5, y0: 3, y1: 7 }]);
  }

  // Stair tower walls rising 18 ft above 2nd floor
  ext('z', 7, 23, 37, [{ a: 23.3, b: 26.3, y0: 0, y1: 7, skipWin: true }, { a: 31, b: 35, y0: 11, y1: 15.5 }], wall, HTT);
  run(ctx, shell, 'z', 14, 23, 37, 0.5, HTT, [], wall, true);
  run(
    ctx,
    shell,
    'x',
    23,
    7,
    14,
    0.5,
    HTT,
    [
      { a: 7.4, b: 10.4, y0: 0, y1: 7 },
      { a: 10.9, b: 13.9, y0: 10.5, y1: 17.5 },
    ],
    wall,
    true
  );
  ctx.addCol(1, 7, 7.4, 22.75, 23.25);
  ctx.addCol(1, 10.4, 14, 22.75, 23.25);
  ctx.addCol(2, 7, 10.9, 22.75, 23.25);
  ctx.addCol(2, 13.9, 14, 22.75, 23.25);

  const dd = (a: number, b: number) => ({ a, b, y0: 0, y1: 7 });
  run(ctx, shell, 'z', 7, 0, 23, 0.4, 10, [dd(8, 11)], inW);
  run(ctx, shell, 'z', 19, 0, 37, 0.4, 10, [dd(9.8, 12.8), dd(23.8, 26.8), dd(33, 36)], inW);
  run(ctx, shell, 'x', 23, 19, 30, 0.4, 10, [], inW);
  run(ctx, shell, 'x', 9, 19, 30, 0.4, 10, [dd(23.2, 25.7), dd(27, 29)], inW);
  run(ctx, shell, 'z', 26, 0, 9, 0.4, 10, [], inW);
  run(ctx, shell, 'x', 30, 14, 19, 0.4, 10, [], inW);
  [
    ['z', 7, 8, 11, -1],
    ['z', 7, 23.3, 26.3, -1],
    ['z', 19, 9.8, 12.8, +1],
    ['z', 19, 23.8, 26.8, +1],
    ['z', 19, 33, 36, -1],
    ['x', 9, 23.2, 25.7, -1],
    ['x', 9, 27, 29, -1],
  ].forEach(([a, f, s, e, sd]) =>
    doorLeaf(ctx, inter, a as 'x' | 'z', f as number, s as number, e as number, sd as number, 0xe9e3d6, 1.2)
  );

  // Roof slabs, tower roof and roof terrace
  const roofM = ctx.mats.M(0xc9c4b8);
  B(roofG, -0.4, 30.4, -0.4, 23, 10, 10.5, roofM);
  B(roofG, 14, 30.4, 23, 37.4, 10, 10.5, roofM);
  B(roofG, 6.6, 14.4, 22.6, 37.4, 17.6, 18.1, roofM);
  if (layoutVariant === 'enclosed_v1') {
    B(roofG, -0.4, 7.4, 22.6, 37.4, 10, 10.5, roofM);
  }

  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 3, 20), ctx.mats.M(0x2b2b2b));
  tank.position.set(X(26), 12, Z(5));
  tank.castShadow = true;
  roofG.add(tank);
  ctx.addCol(2, 24.4, 27.6, 3.4, 6.6);

  for (let k = 0; k < 3; k++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 2.6), ctx.mats.M(0x1d2a44, { r: 0.3, m: 0.5 }));
    p.position.set(X(17.8 + k * 4.4), 11.4, Z(11));
    p.rotation.x = -0.5;
    roofG.add(p);
  }
  ctx.addCol(2, 15.6, 29.8, 9.6, 12.6);

  F(ctx, roofG, 2, 8.4, 12.2, 15.4, 17.2, 10.5, 11.7, ctx.mats.M(0xc8a36a));
  B(roofG, 8.4, 12.2, 15.2, 15.5, 11.7, 13, ctx.mats.M(0xc8a36a));
  F(ctx, roofG, 2, 8.4, 12.2, 19, 20.8, 10.5, 11.7, ctx.mats.M(0xc8a36a));
  F(ctx, roofG, 2, 9.6, 11, 17.7, 18.7, 10.5, 11.5, ctx.mats.M(0xd9cfc0));
  plant(ctx, roofG, 3, 17, 10.5, 1.2);
  plant(ctx, roofG, 15, 18, 10.5, 1.1);
  plant(ctx, roofG, 6, 3, 10.5, 1.0);
  B(roofG, 7.4, 10.4, 26.35, 26.55, 10.5, 13.5, ctx.mats.GLASSP);
  B(roofG, 7.4, 10.4, 26.3, 26.6, 13.4, 13.6, ctx.mats.M(0x2b2b2b));
  ctx.addCol(2, 7.4, 10.4, 26.1, 26.9);
  ctx.addCol(2, -1, 31, -1, 0.4);
  ctx.addCol(2, -1, 0.4, -1, 23.4);
  ctx.addCol(2, 29.6, 31, -1, 37.4);
  ctx.addCol(2, -1, 7.4, 22.6, 23.4);
  ctx.addCol(2, 14, 31, 36.6, 37.4);
  ctx.addCol(2, 6.6, 7.4, 22.6, 37.4);

  // Ceilings and floors
  const ceilM = ctx.mats.M(0xf4f0e8, { r: 0.95 });
  B(ceilU, 0.3, 6.7, 0.3, 22.7, 9.9, 9.98, ceilM, false);
  B(ceilU, 7.3, 29.7, 0.3, 22.7, 9.9, 9.98, ceilM, false);
  B(ceilU, 14.3, 29.7, 22.7, 36.7, 9.9, 9.98, ceilM, false);

  const f2 = (x0: number, x1: number, z0: number, z1: number, c: number) =>
    B(inter, x0, x1, z0, z1, 0, 0.06, ctx.mats.FLM(c), false);
  f2(19.2, 29.7, 9.2, 22.8, 0xb88a5a);
  f2(19.2, 29.7, 23.2, 36.7, 0xb88a5a);
  f2(19.2, 25.8, 0.2, 8.8, 0xc9d6da);
  f2(26.2, 29.7, 0.2, 8.8, 0xb88a5a);
  f2(7.4, 18.8, 0.3, 22.8, 0xdcd7cc);
  f2(14.4, 18.8, 22.8, 29.8, 0xdcd7cc);
  f2(14.4, 18.8, 30.2, 36.7, 0xc9d6da);
  f2(0.4, 6.6, 0.2, 22.8, 0xcfc9bd);
  f2(7.2, 13.8, 23.1, 26.5, 0xa9a396);
  B(inter, 0, 7, 23, 41, 0, 0.06, ctx.mats.M(0xcdc7bb, { r: 0.8 }), false);
  B(inter, 7, 30.4, 37.4, 41, 0, 0.06, ctx.mats.M(0xcfc9bd, { r: 0.6 }), false);

  // Upper interior furniture & profile lights
  const L = 1;
  const gmU = ctx.mats.GLOW(0xffd9a0, 1.3);
  const wd = () => ctx.mats.M(0x7a5638);
  rug(ctx, inter, 9.6, 15.8, 15.8, 22.7, 0.06, 1);
  sofa(ctx, inter, L, 16, 18.8, 18, 22.8, 0.06);
  floorLamp(ctx, inter, 17.9, 17.35, 0.06);
  coffeeTable(ctx, inter, L, 12.3, 19, 0.06);
  F(ctx, inter, L, 7.3, 8.2, 13, 18.4, 0.06, 2.4, wd());
  B(inter, 7.3, 8.3, 13, 18.4, 2.4, 2.5, ctx.mats.M(0xd9cfc0));
  plant(ctx, inter, 8.1, 19.6, 0, 0.9);
  dining(ctx, inter, L, 0.06, gmU);

  plant(ctx, inter, 18, 12, 0, 1.2);
  fan(ctx, inter, ctx.fansStyle, 13, 18, 8.5);
  fan(ctx, inter, ctx.fansStyle, 13, 6, 8.5);
  bed2(ctx, inter, L, 17.5, 0.06, 0x7a8a9a, 9.9, gmU, true);
  wardrobe(ctx, inter, L, 20.5, 25.7, 21.2, 22.7);
  B(inter, 19.6, 20.4, 20.8, 22.8, 0.06, 2, wd());
  bed2(ctx, inter, L, 30, 0.06, 0x9a7a6a, 9.9, gmU, true);
  wardrobe(ctx, inter, L, 23.4, 28.6, 23.4, 25.4);
  fan(ctx, inter, ctx.fansStyle, 24.5, 16, 8.5);
  fan(ctx, inter, ctx.fansStyle, 24.5, 30, 8.5);
  wardrobe(ctx, inter, L, 26.4, 29.8, 0.4, 8.6, 7.2, 0x8a6a4a);

  bathFix(ctx, inter, L, 24.4, 0.5, 21.4, 0.5, 19.7, 21.9, 5.8, 8.6);
  bathFix(ctx, inter, L, 18.1, 30.4, 16.5, 35.2, 14.2, 15.8, 31.3, 33.3);
  B(inter, 15.8, 15.85, 31.3, 33.3, 0.06, 7, ctx.mats.GLASSP);
  B(inter, 19.7, 21.9, 5.75, 5.8, 0.06, 7, ctx.mats.GLASSP);
  B(inter, 21.9, 21.95, 5.8, 8.6, 0.06, 7, ctx.mats.GLASSP);

  [
    [2.6, 1.8],
    [2.6, 4.4],
    [2.6, 7.2],
    [2.6, 12.5],
    [2.6, 15.5],
    [2.6, 19.5],
    [3.4, 21.5],
  ].forEach(([x, z], k) =>
    F(ctx, inter, L, x - 0.7, x + 0.7, z - 0.7, z + 0.7, 0.06, 0.9 + (k % 3) * 0.5, ctx.mats.M([0xb08a5e, 0xa07848, 0xc19a6b][k % 3]))
  );
  F(ctx, inter, L, 0.4, 1.8, 1, 21, 0.06, 6.8, ctx.mats.M(0x8e939a, { m: 0.6, r: 0.5 }));
  for (let y = 1.5; y < 6.8; y += 1.5) B(inter, 0.4, 1.8, 1, 21, y, y + 0.08, ctx.mats.M(0x6e747a, { m: 0.6 }));
  F(ctx, inter, L, 5.6, 6.7, 14, 17.6, 0.06, 1.6, ctx.mats.M(0x6a4a30));
  B(inter, 5.6, 6.7, 14, 17.6, 1.6, 1.8, ctx.mats.M(0x8a6a4a));
  plant(ctx, inter, 5.8, 21, 0, 0.9);

  [
    [1.7, 27.4],
    [1.7, 34],
  ].forEach(([x, z]) => {
    F(ctx, inter, L, x - 0.9, x + 0.9, z - 0.9, z + 0.9, 0.06, 1.2, ctx.mats.M(0xc8a36a));
    B(inter, x - 0.9, x - 0.7, z - 0.9, z + 0.9, 1.2, 3, ctx.mats.M(0xc8a36a));
  });
  F(ctx, inter, L, 1.1, 2.3, 30.2, 31.4, 0.06, 1.4, ctx.mats.M(0xd9cfc0));
  plant(ctx, inter, 5.8, 38, 0, 1.2);
  plant(ctx, inter, 5.2, 29, 0, 1.0);
  [
    [27.4, 39.2],
    [29.1, 39.2],
  ].forEach(([x, z]) => {
    F(ctx, inter, L, x - 0.7, x + 0.7, z - 0.8, z + 0.8, 0.06, 1.2, ctx.mats.M(0xc8a36a));
    B(inter, x - 0.7, x + 0.7, z + 0.6, z + 0.8, 1.2, 2.8, ctx.mats.M(0xc8a36a));
  });
  plant(ctx, inter, 21, 40, 0, 1.0);
  plant(ctx, inter, 14, 39.7, 0, 1.0);

  [
    [24.5, 17.5],
    [24.5, 30],
    [13, 21],
    [13, 5],
    [23, 4.5],
    [16.5, 33.5],
    [3.5, 11],
    [28, 5],
    [10.5, 25],
  ].forEach(([x, z]) => ceilLamp(ctx, ceilU, x, z, 9.85));

  [
    [13, 7.6, 15],
    [13, 7.6, 5],
    [24.5, 7.6, 17.5],
    [24.5, 7.6, 30],
    [22, 7.6, 4.5],
    [16.5, 7.6, 33.5],
    [3.5, 7.6, 11],
    [10.5, 7.6, 25],
  ].forEach(([x, y, z]) => roomLight(ctx.lightsStyle, x, GH + y, z, 0.8));
  roomLight(ctx.lightsStyle, 10.5, GH + 14, 30, 0.7);

  {
    const pm = ctx.mats.GLOW(0xfff1d0, 1.3);
    const pLine = (x0: number, x1: number, z0: number, z1: number) => {
      const pf = ctx.mats.M(0x1a1a1a, { r: 0.4 });
      B(ceilU, x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1, 9.78, 9.9, pf, false);
      B(ceilU, x0, x1, z0, z1, 9.74, 9.78, pm, false);
      ctx.lightsStyle.push({
        kind: 'rect',
        p: new THREE.Vector3(X((x0 + x1) / 2), GH + 9.7, Z((z0 + z1) / 2)),
        w: Math.max(x1 - x0, 0.25),
        l: Math.max(z1 - z0, 0.25),
        k: 1,
      });
    };
    const pLoop = (x0: number, x1: number, z0: number, z1: number) => {
      pLine(x0, x1, z0 - 0.1, z0 + 0.1);
      pLine(x0, x1, z1 - 0.1, z1 + 0.1);
      pLine(x0 - 0.1, x0 + 0.1, z0, z1);
      pLine(x1 - 0.1, x1 + 0.1, z0, z1);
    };
    pLoop(8.7, 17.3, 1.7, 21.3);
    [17.5, 30].forEach((zc) => {
      pLine(20.3, 29.5, zc - 3.55, zc - 3.35);
      pLine(20.3, 29.5, zc + 3.35, zc + 3.55);
    });
    pLine(3.4, 3.6, 1.5, 21.5);
    pLine(20, 25.4, 4.4, 4.6);

    [
      [18.7, 2],
      [20.4, 1],
      [22.1, 3],
    ].forEach(([z, k]) => frameX(ctx, inter, 18.79, -1, z, 5.75, 1.35, 1.95, k));
    picLight(ctx, inter, 18.79, -1, 18.2, 22.6, 7.05, gmU);
    frameX(ctx, inter, 7.21, 1, 15.7, 5.5, 3.8, 2.5, 0, 0x5a3f2c);
    frameX(ctx, inter, 7.21, 1, 4.7, 5.4, 3.4, 2.3, 4);

    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.6, 16), gmU);
    sh.position.set(X(7.75), 3.5, Z(13.6));
    inter.add(sh);
    B(inter, 7.72, 7.78, 13.57, 13.63, 2.5, 3.2, ctx.mats.M(0x8a6a3a, { m: 0.8, r: 0.3 }), false);
    curtain(ctx, inter, 29.55, -1, 9.4, 14, 2.8, 8.3, 0xe6dcc9);
    curtain(ctx, inter, 29.55, -1, 33.6, 36.6, 2.8, 8.3, 0xe6dcc9);
    B(inter, 15.3, 17.7, 36.55, 36.62, 4.2, 6.4, ctx.mats.M(0xcfe3ec, { m: 0.9, r: 0.05 }), false);
    B(inter, 20.4, 22.6, 0.35, 0.42, 4.2, 6.4, ctx.mats.M(0xcfe3ec, { m: 0.9, r: 0.05 }), false);
  }

  /* ---- Upper facade style ---- */
  buildUpperFacadeStyle(ctx, S, topG, fx, gSkin);

  return { styleRoot, gExtG, gSkin, up, shell, wins, roofG, topG, fx, inter, ceilU };
}
