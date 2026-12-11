import * as THREE from 'three';
import { GROUND_SLAB_TOP as Y0, toWorldX as X, toWorldZ as Z } from '@/data/houseSpec';
import type { StyleSpec } from '@/data/stylesCatalog';
import {
  archDoor,
  B,
  BuildContext,
  panelAround,
  plant,
  rail,
  roomLight,
} from './geometryHelpers';

export function frontOpsForStyle(S: StyleSpec) {
  const rest = [
    { a: 15.5, b: 17.5, y0: 6.5, y1: 8.8 },
    { a: 22, b: 28, y0: 0, y1: 7.2 },
  ];
  if (S.id === 3) {
    return {
      tower: [{ a: 8.2, b: 12.8, y0: 2.5, y1: 16, skipWin: true }],
      rest: [
        { a: 15.5, b: 17.5, y0: 6.5, y1: 8.8 },
        { a: 22, b: 28, y0: 0, y1: 9.5, skipWin: true },
      ],
    };
  }
  if (S.id === 5) {
    return {
      tower: [{ a: 8.2, b: 12.8, y0: 2.5, y1: 16.5, noMull: true }],
      rest: [
        { a: 15.5, b: 17.5, y0: 6.5, y1: 8.8 },
        { a: 20.6, b: 29.4, y0: 0, y1: 9.2 },
      ],
    };
  }
  if (S.id === 7) {
    return { tower: [{ a: 10.1, b: 10.9, y0: 2.5, y1: 15.5, noMull: true }], rest };
  }
  if (S.id === 9 || S.id === 14) {
    return {
      tower: [{ a: S.id === 9 ? 8.6 : 9.4, b: S.id === 9 ? 12.4 : 11.6, y0: 2.2, y1: 16.2, noMull: true }],
      rest: [
        { a: 15.5, b: 17.5, y0: 6.5, y1: 8.8 },
        { a: 20.4, b: 29.4, y0: 0, y1: 9.2 },
      ],
    };
  }
  if (S.id === 10 || S.id === 13) {
    return {
      tower: [{ a: S.id === 10 ? 9.2 : 8.8, b: S.id === 10 ? 11.8 : 12.2, y0: 2.5, y1: 15.8, noMull: true }],
      rest: [
        { a: 15.5, b: 17.5, y0: 6.5, y1: 8.8 },
        { a: 21.0, b: 29.0, y0: 0, y1: 8.6 },
      ],
    };
  }
  if (S.id === 11) {
    return {
      tower: [{ a: 8.5, b: 12.5, y0: 2.8, y1: 15.2, skipWin: true }],
      rest: [
        { a: 15.5, b: 17.5, y0: 6.5, y1: 8.8 },
        { a: 21.6, b: 28.4, y0: 0, y1: 8.8, skipWin: true },
      ],
    };
  }
  if (S.id === 12) {
    return {
      tower: [{ a: 9.8, b: 11.2, y0: 2.0, y1: 16.5, noMull: true }],
      rest: [
        { a: 15.5, b: 17.5, y0: 6.5, y1: 8.8 },
        { a: 20.6, b: 29.4, y0: 0, y1: 9.2 },
      ],
    };
  }
  if (S.id === 2 || S.id === 4) {
    return { tower: [{ a: 8.2, b: 12.8, y0: 2.5, y1: 16.5, noMull: true }], rest };
  }
  // Styles 1, 6, 8 use crisp narrow slit window on front stair tower
  return { tower: [{ a: 9.9, b: 11.1, y0: 3, y1: 15, noMull: true }], rest };
}

export function buildUpperFacadeStyle(
  ctx: BuildContext,
  S: StyleSpec,
  topG: THREE.Group,
  fx: THREE.Group,
  gSkin: THREE.Group
): void {
  const led = ctx.mats.GLOW(0xffd98a, 1);
  const lamp = ctx.mats.GLOW(0xfff0c0, 1);
  const zf = 40.9;

  const fullRail = (t: 'glass' | 'steel') => {
    rail(ctx, fx, 0.1, zf, 30.3, zf, 3.6, t, S.frame, 1);
    rail(ctx, fx, 0.1, 37.4, 0.1, zf, 3.6, t, S.frame, 1);
    rail(ctx, fx, 30.3, 37.4, 30.3, zf, 3.6, t, S.frame, 1);
    rail(ctx, fx, 0.1, 23, 0.1, 37.4, 3.6, t, S.frame, 1);
  };
  const canopy = (m: THREE.Material, th = 0.5) => {
    B(topG, -0.2, 7, 23, 41.6, 9.15, 9.15 + th, m);
    B(topG, 7, 30.5, 37.4, 41.6, 9.15, 9.15 + th, m);
  };
  const ledStrip = () => B(topG, 0.3, 30.1, 40.7, 40.9, 9.05, 9.15, led);
  const dlights = () => {
    for (let x = 2; x < 30; x += 2.6) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 12), lamp);
      d.position.set(X(x), 9.1, Z(39.5));
      topG.add(d);
      ctx.lightsStyle.push({
        kind: 'down',
        p: new THREE.Vector3(X(x), Y0 + 9.0, Z(39.5)),
        k: 0.55,
        ext: 1,
      });
    }
  };
  const tm = (w: number, h: number) =>
    S.towerSolid ? ctx.mats.M(S.tower ?? S.wall, { r: 0.88 }) : ctx.mats.stoneM(w, h);

  const sitRail = (t: 'glass' | 'steel') => {
    rail(ctx, fx, 0.1, 23, 0.1, zf, 3.6, t, S.frame, 1);
    rail(ctx, fx, 0.1, zf, 14.3, zf, 3.6, t, S.frame, 1);
  };
  const under = (yv: number, x0: number, x1: number, zc = 39.6) => {
    for (let x = x0; x <= x1; x += 2.6) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 12), lamp);
      d.position.set(X(x), yv, Z(zc));
      topG.add(d);
      ctx.lightsStyle.push({
        kind: 'down',
        p: new THREE.Vector3(X(x), Y0 + yv - 0.1, Z(zc)),
        k: 0.55,
        ext: 1,
      });
    }
  };
  const slimCanopy = (m: THREE.Material) => {
    B(topG, -0.2, 7, 23, 41.6, 9.15, 9.5, m);
    B(topG, 7, 14.2, 37.4, 41.6, 9.15, 9.5, m);
  };
  const holey = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    hole: { round?: boolean; cx?: number; cy?: number; r?: number; x0?: number; x1?: number; y0?: number; y1?: number },
    m: THREE.Material,
    z0: number,
    d: number
  ) => {
    const sh = new THREE.Shape();
    sh.moveTo(X(x0), y0);
    sh.lineTo(X(x1), y0);
    sh.lineTo(X(x1), y1);
    sh.lineTo(X(x0), y1);
    sh.lineTo(X(x0), y0);
    if (hole.round && hole.cx !== undefined && hole.cy !== undefined && hole.r !== undefined) {
      const p = new THREE.Path();
      p.absarc(X(hole.cx), hole.cy, hole.r, 0, Math.PI * 2, true);
      sh.holes.push(p);
    } else if (hole.x0 !== undefined && hole.x1 !== undefined && hole.y0 !== undefined && hole.y1 !== undefined) {
      const p = new THREE.Path();
      p.moveTo(X(hole.x0), hole.y0);
      p.lineTo(X(hole.x0), hole.y1);
      p.lineTo(X(hole.x1), hole.y1);
      p.lineTo(X(hole.x1), hole.y0);
      p.lineTo(X(hole.x0), hole.y0);
      sh.holes.push(p);
    }
    const me = new THREE.Mesh(
      new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 48 }),
      m
    );
    me.position.z = Z(z0);
    me.castShadow = true;
    me.receiveShadow = true;
    topG.add(me);
  };
  const returns = (x0: number, x1: number, zA: number, zB: number, y0: number, y1: number, m: THREE.Material) => {
    // Left return includes a 3 ft walk-through portal (z 37.5..40.4, y 0..7.5) linking Balcony to Sit-out
    const portalEnd = Math.min(40.4, zB - 0.8);
    if (portalEnd > zA + 0.5) {
      B(topG, x0, x0 + 0.4, portalEnd, zB, y0, y1, m);
      B(topG, x0, x0 + 0.4, zA, portalEnd, 7.5, y1, m);
      ctx.addCol(1, x0, x0 + 0.4, portalEnd, zB);
    } else {
      B(topG, x0, x0 + 0.4, zA, zB, y0, y1, m);
      ctx.addCol(1, x0, x0 + 0.4, zA, zB);
    }
    B(topG, x1 - 0.4, x1, zA, zB, y0, y1, m);
    ctx.addCol(1, x1 - 0.4, x1, zA, zB);
  };
  const towerPanel = (m: THREE.Material, wa: number, wb: number) =>
    panelAround(topG, 7.15, 14.2, 37.38, 37.62, 0, 18, { a: wa, b: wb, y0: 3, y1: 15 }, m);

  if (S.id === 1) {
    /* 1. Aurum Minimal */
    panelAround(topG, 7.2, 14.2, 37.38, 37.62, 0, 18, { a: 9.9, b: 11.1, y0: 3, y1: 15 }, tm(7, 18));
    B(topG, 9.3, 9.65, 37.6, 37.78, 3, 15, ctx.mats.woodM(S.wood, 0.4, 12));
    B(topG, 11.35, 11.7, 37.6, 37.78, 3, 15, ctx.mats.woodM(S.wood, 0.4, 12));
    B(topG, 9.8, 11.2, 37.55, 37.8, 2.8, 3, ctx.mats.M(S.trim));
    B(topG, 9.8, 11.2, 37.55, 37.8, 15, 15.2, ctx.mats.M(S.trim));
    B(topG, 7.3, 14.1, 37.62, 37.72, 16.6, 16.72, ctx.mats.GLOW(0xffd98a, 1.3), false);
    B(topG, 6.8, 14.4, 36.9, 37.7, 17.2, 18.4, ctx.mats.M(S.trim));
    B(topG, 14.4, 30.5, 36.95, 37.6, 12.3, 13.5, ctx.mats.M(S.trim));
    canopy(ctx.mats.M(S.trim, { r: 0.6 }));
    ledStrip();
    dlights();
    fullRail('glass');
    B(topG, 29.3, 30.5, 37.4, 37.65, 0, 10.2, tm(1.2, 10.2));
    B(topG, 14.4, 30.5, 37.38, 37.45, 9.85, 9.95, ctx.mats.M(S.accent, { r: 0.3, m: 0.8 }), false);
  } else if (S.id === 2) {
    /* 2. Timber Veil */
    const fin = ctx.mats.woodM(S.wood, 0.2, 9.2);
    const finT = ctx.mats.woodM(S.wood, 0.2, 17.7);
    for (let x = 0.2; x < 30.2; x += 0.55) B(topG, x, x + 0.18, 41.05, 41.5, 0, 9.15, fin);
    for (let z = 23.5; z < 41; z += 0.55) {
      B(topG, -0.1, 0.35, z, z + 0.18, 0, 9.15, fin);
      B(topG, 30.0, 30.45, z, z + 0.18, 0, 9.15, fin);
    }
    canopy(ctx.mats.M(S.trim), 0.5);
    ledStrip();
    dlights();
    fullRail('glass');
    B(fx, 7.4, 29.8, 39.4, 40.2, 0, 1.4, ctx.mats.M(0x4a3a2c));
    B(fx, 0.5, 6.5, 39.4, 40.2, 0, 1.4, ctx.mats.M(0x4a3a2c));
    for (let x = 7.9; x < 29.8; x += 1.1) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), ctx.mats.M(0x4f8a3d, { r: 0.9 }));
      s.position.set(X(x), 1.9, Z(39.8));
      s.scale.y = 0.9;
      s.castShadow = true;
      topG.add(s);
    }
    for (let x = 0.9; x < 6.5; x += 1.1) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), ctx.mats.M(0x3f7a35, { r: 0.9 }));
      s.position.set(X(x), 1.9, Z(39.8));
      topG.add(s);
    }
    for (let x = 7.4; x < 14; x += 0.5) B(topG, x, x + 0.16, 37.45, 37.85, 0.4, 17.7, finT);
    B(topG, 6.9, 14.4, 37.3, 37.6, 16.8, 18.2, ctx.mats.M(S.trim));
    B(topG, 14.4, 30.5, 37.3, 37.6, 9.2, 10.4, ctx.mats.M(S.trim));
    B(topG, 14.4, 30.5, 36.95, 37.7, 12.6, 13.5, ctx.mats.M(S.trim));
  } else if (S.id === 3) {
    /* 3. Heritage Arches */
    const ringM = ctx.mats.M(S.accent);
    const cream = ctx.mats.M(S.wall);
    const bandM = ctx.mats.M(S.band ?? S.accent);
    archDoor(ctx, topG, 10.5, 2.3, 2.5, 11.2, cream, ringM, S.frame);
    archDoor(ctx, topG, 25, 3, 0, 6.5, cream, ringM, S.frame);
    panelAround(topG, 7.2, 14.2, 37.38, 37.58, 0, 18, { a: 8.2, b: 12.8, y0: 2.5, y1: 16 }, ctx.mats.brickM(7, 18));
    B(topG, 6.8, 14.6, 36.9, 37.9, 18, 18.5, bandM);
    for (let x = 7; x < 14.4; x += 1) B(topG, x, x + 0.5, 37.1, 37.7, 17.5, 18, bandM, false);
    B(topG, 14.4, 30.7, 36.9, 37.9, 13.5, 13.9, bandM);
    for (let x = 14.5; x < 30.4; x += 1) B(topG, x, x + 0.5, 37.1, 37.7, 13.0, 13.5, bandM, false);
    B(topG, 14.4, 30.5, 37.4, 37.65, 9.75, 10.2, bandM, false);
    canopy(cream, 0.35);
    fullRail('steel');
    B(topG, 29.3, 30.5, 37.4, 37.65, 0, 9.7, ctx.mats.brickM(1.2, 9.7));
    [
      [0.3, 40.8],
      [6.7, 40.8],
    ].forEach(([x, z]) => B(topG, x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, 9.2, ctx.mats.brickM(0.5, 9.2)));
    for (let x = 1; x < 30; x += 4) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 12), lamp);
      d.position.set(X(x), 9.1, Z(39.5));
      topG.add(d);
    }
  } else if (S.id === 4) {
    /* 4. Bangla Terracotta */
    const tile = ctx.mats.M(0xa14b2c, { r: 0.7 });
    const timber = ctx.mats.M(S.wood, { r: 0.7 });
    const terra = ctx.mats.M(S.accent);
    B(topG, 7.3, 13.7, 37.3, 37.4, 0.8, 17.5, ctx.mats.M(0x3a2414), false);
    for (let x = 7.5; x < 13.6; x += 0.5) B(topG, x, x + 0.12, 37.4, 37.58, 0.9, 17.4, terra, false);
    for (let y = 1; y < 17.4; y += 0.5) B(topG, 7.3, 13.7, 37.4, 37.55, y, y + 0.1, terra, false);
    B(topG, 7.1, 7.4, 37.3, 37.65, 0.6, 17.8, terra);
    B(topG, 13.6, 13.9, 37.3, 37.65, 0.6, 17.8, terra);
    B(topG, 7.1, 13.9, 37.3, 37.65, 17.5, 17.9, terra);
    B(topG, 7.1, 13.9, 37.3, 37.65, 0.5, 0.9, terra);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(5.0, 3.2, 4), tile);
    cone.rotation.y = Math.PI / 4;
    cone.scale.set(1, 1, 1.98);
    cone.position.set(X(10.5), 18.1 + 1.6, Z(30.2));
    cone.castShadow = true;
    topG.add(cone);

    const run_ = 4.3;
    const rise = 2.9;
    const th = Math.atan(rise / run_);
    const len = Math.hypot(run_, rise);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.32, len + 0.4), tile);
    roof.castShadow = true;
    roof.receiveShadow = true;
    roof.position.set(X(19), (12.1 + 9.25) / 2 + 0.2, Z((37.4 + 41.8) / 2));
    roof.rotation.x = th;
    topG.add(roof);
    for (let x = 6.8; x < 31; x += 0.9) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, len + 0.4), ctx.mats.M(0x7a3820));
      rib.position.set(X(x), (12.1 + 9.25) / 2 + 0.42, Z((37.4 + 41.8) / 2));
      rib.rotation.x = th;
      topG.add(rib);
    }
    [6.8, 30.9].forEach((xp) => {
      const s = new THREE.Shape();
      s.moveTo(Z(37.4), 12.0);
      s.lineTo(Z(41.8), 9.15);
      s.lineTo(Z(37.4), 9.15);
      const me = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }), tile);
      me.castShadow = true;
      me.rotation.y = -Math.PI / 2;
      me.position.x = X(xp) + 0.15;
      topG.add(me);
    });
    B(topG, 6.8, 30.9, 41.6, 42.0, 8.85, 9.3, timber);
    [7.5, 14, 20.5, 27, 30.5].forEach((x) => B(topG, x - 0.2, x + 0.2, 41.2, 41.6, 0, 9.0, timber));
    fullRail('steel');
    B(topG, 14.4, 30.5, 36.95, 37.7, 13.0, 13.5, terra);
    B(topG, 29.3, 30.5, 37.4, 37.65, 0, 10.2, terra);

    [
      [0.4, 24.5],
      [6.1, 24.5],
      [0.4, 40.5],
      [6.1, 40.5],
    ].forEach(([x, z]) => B(topG, x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 8.6, timber));
    B(topG, 0, 0.5, 23, 41, 8.6, 9.1, timber);
    B(topG, 5.9, 6.4, 23, 41, 8.6, 9.1, timber);
    for (let z = 23.4; z < 41; z += 1) B(topG, 0, 6.4, z, z + 0.3, 9.1, 9.55, timber);
  } else if (S.id === 5) {
    /* 5. Concrete and Black Steel */
    const blk = ctx.mats.M(S.frame, { r: 0.4, m: 0.6 });
    for (let y = 1.2; y < 18; y += 1.2) {
      B(topG, 6.9, 30.5, 37.36, 37.42, y, y + 0.06, ctx.mats.M(S.groove ?? 0x86817a), false);
    }
    B(topG, 7.1, 7.5, 37.3, 37.75, 0, 18.2, blk);
    B(topG, 13.5, 13.9, 37.3, 37.75, 0, 18.2, blk);
    B(topG, 7.1, 13.9, 37.3, 37.75, 17.6, 18.3, blk);
    B(topG, 7.1, 13.9, 37.3, 37.75, 9, 9.25, blk);
    B(topG, 10.2, 10.45, 37.3, 37.75, 2.5, 16.5, blk);
    [0.3, 7.6, 15, 22.4, 30.1].forEach((x) => B(topG, x - 0.2, x + 0.2, 40.8, 41.4, 0, 10.4, blk));
    B(topG, -0.1, 30.5, 40.8, 41.4, 9.9, 10.5, blk);
    B(topG, -0.1, 30.5, 40.8, 41.4, 4.7, 4.9, blk);
    B(topG, -0.1, 0.4, 23, 41.4, 9.9, 10.5, blk);
    B(topG, 30.0, 30.5, 37.4, 41.4, 9.9, 10.5, blk);
    canopy(ctx.mats.M(S.fascia));
    for (let x = 0.2; x < 30.3; x += 0.6) B(topG, x, x + 0.3, 37.5, 41.4, 9.55, 9.9, ctx.mats.woodM(S.wood, 0.3, 4));
    fullRail('glass');
    B(topG, 14.4, 30.5, 36.9, 37.6, 12.6, 13.5, ctx.mats.M(0x2a2a2c));
    [
      [16, 24],
      [30, 24],
      [16, 36.4],
      [30, 36.4],
    ].forEach(([x, z]) => B(topG, x - 0.2, x + 0.2, z - 0.2, z + 0.2, 10.5, 16.2, blk));
    B(topG, 15.8, 30.2, 23.8, 24.2, 15.9, 16.3, blk);
    B(topG, 15.8, 30.2, 36.2, 36.6, 15.9, 16.3, blk);
    for (let x = 16.5; x < 30; x += 0.85) B(topG, x, x + 0.3, 23.8, 36.6, 16.3, 16.55, ctx.mats.woodM(S.wood, 0.3, 16));
    plant(ctx, topG, 17.5, 34, 10.5, 1.1);
    plant(ctx, topG, 28.5, 34, 10.5, 1.1);
  } else if (S.id === 6) {
    /* 6. Veil House */
    const clay = ctx.mats.M(S.tower ?? 0xb4603f, { r: 0.85 });
    const trim = ctx.mats.M(S.trim, { r: 0.6 });
    towerPanel(clay, 10, 11);
    B(topG, 6.8, 14.4, 36.9, 37.9, 17.5, 18.4, trim);
    B(topG, 9.9, 11.1, 37.62, 37.7, 3, 15, ctx.mats.GLOW(0xffd98a, 1.3), false);
    B(topG, 14.2, 30.8, 37.4, 41.8, 9.2, 9.7, trim);
    rail(ctx, fx, 14.5, 40.5, 30.2, 40.5, 3.6, 'glass', S.frame, 1);
    for (let x = 14.4; x <= 30.8; x += 1.0) B(topG, x, x + 0.28, 41.4, 41.85, -1.3, 9.7, clay);
    for (let y = -1.3; y <= 9.4; y += 1.0) B(topG, 14.4, 31.08, 41.4, 41.85, y, y + 0.28, clay);
    for (let x = 14.9; x < 30.8; x += 1.0) {
      for (let y = -0.8; y < 9.2; y += 1.0) {
        if (((Math.floor(x) + Math.floor(y)) & 1) === 0) {
          B(topG, x - 0.06, x + 0.34, 41.5, 41.7, y - 0.06, y + 0.34, clay, false);
        }
      }
    }
    returns(14.2, 31.0, 37.4, 41.85, -1.3, 9.7, clay);
    B(topG, 14.8, 30.4, 41.0, 41.1, 0.05, 0.15, ctx.mats.GLOW(0xffb060, 1.6), false);
    for (let z = 23.6; z < 41; z += 1.0) B(topG, 0, 0.28, z, z + 0.28, 0, 3.6, clay, false);
    sitRail('glass');
    slimCanopy(trim);
    under(9.1, 2, 13);
    roomLight(ctx.lightsStyle, 22.6, Y0 + 6, 39, 0.7);
  } else if (S.id === 7) {
    /* 7. Round Window House */
    const white = ctx.mats.M(S.wall, { r: 0.9 });
    const dark = ctx.mats.M(S.tower ?? 0x4a3626, { r: 0.7 });
    const trim = ctx.mats.M(S.trim, { r: 0.6 });
    for (let x = 7.3; x < 14; x += 0.45) {
      B(topG, x, x + 0.22, 37.4, 37.8, 0.4, 17.4, ctx.mats.woodM(S.wood, 0.2, 17), false);
    }
    B(topG, 7.15, 14.2, 37.38, 37.45, 0, 18, dark, false);
    B(topG, 6.8, 14.4, 36.9, 37.9, 17.5, 18.4, trim);
    B(topG, 10, 11, 37.8, 37.9, 3, 15, ctx.mats.GLOW(0xffd98a, 1.3), false);
    holey(14.4, 30.9, -1.3, 10.9, { round: true, cx: 22.65, cy: 4.9, r: 4.25 }, white, 41.5, 0.4);
    B(topG, 14.2, 31.0, 37.4, 41.9, 9.4, 10.9, white);
    returns(14.2, 31.0, 37.4, 41.9, -1.3, 10.9, white);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.25, 0.07, 8, 96), ctx.mats.GLOW(0xffd49a, 2));
    ring.position.set(X(22.65), 4.9, Z(41.92));
    topG.add(ring);
    rail(ctx, fx, 15.2, 40.2, 30.2, 40.2, 3.6, 'glass', S.frame, 1);
    B(topG, 15, 30.4, 37.8, 41.3, 9.3, 9.4, ctx.mats.GLOW(0xffd9a0, 1.2), false);
    under(9.3, 16.5, 29, 39.2);
    slimCanopy(trim);
    under(9.1, 2, 13);
    sitRail('glass');
    roomLight(ctx.lightsStyle, 22.6, Y0 + 6, 39, 0.7);
  } else if (S.id === 8) {
    /* 8. Brick Box */
    const bm = ctx.mats.texMat(ctx.mats.brickBase, 1, 1, 6, 4);
    const cream = ctx.mats.M(S.tower ?? 0xefe9dc, { r: 0.9 });
    const trim = ctx.mats.M(S.trim, { r: 0.6 });
    towerPanel(cream, 9.9, 11.1);
    B(topG, 6.8, 14.4, 36.9, 37.9, 17.5, 18.4, trim);
    B(topG, 9.9, 11.1, 37.62, 37.7, 3, 15, ctx.mats.GLOW(0xffd98a, 1.3), false);
    holey(14.4, 30.9, -1.3, 10.9, { x0: 16.6, x1: 28.6, y0: 0.45, y1: 8.7 }, bm, 41.5, 0.45);
    B(topG, 14.2, 31.0, 37.4, 41.95, 9.4, 10.9, bm);
    returns(14.2, 31.0, 37.4, 41.95, -1.3, 10.9, bm);
    B(topG, 16.4, 28.8, 41.45, 41.5, 0.35, 0.45, ctx.mats.M(0x3a2a22), false);
    B(topG, 16.4, 28.8, 41.45, 41.5, 8.7, 8.8, trim, false);
    rail(ctx, fx, 16.7, 40.4, 28.5, 40.4, 3.6, 'steel', S.frame, 1);
    B(topG, 16.8, 28.4, 41.0, 41.1, 0.05, 0.15, ctx.mats.GLOW(0xffb060, 1.5), false);
    under(9.3, 17.5, 28, 39.6);
    slimCanopy(trim);
    under(9.1, 2, 13);
    sitRail('steel');
    B(gSkin, 7, 30, 37.36, 37.5, 3.7, 4.2, ctx.mats.M(0x6b4a3a, { r: 0.9 }), false);
  } else if (S.id === 9) {
    /* 9. Kyoto Cantilever Pavilion — Deep floating cedar-soffit eaves, basalt portal & Zen terrace */
    const charcoal = ctx.mats.M(S.trim, { r: 0.45, m: 0.25 });
    const cedar = ctx.mats.woodM(S.wood, 0.35, 10);
    const cedarDark = ctx.mats.woodM(new THREE.Color(S.wood).multiplyScalar(0.55).getHex(), 0.3, 12);
    const brass = ctx.mats.M(S.accent, { r: 0.25, m: 0.85 });
    const stone = tm(7, 18);

    // Stair tower stone cladding + cantilevered charcoal/brass shadowbox portal
    panelAround(topG, 7.1, 14.3, 37.36, 37.65, 0, 18, { a: 8.6, b: 12.4, y0: 2.2, y1: 16.2 }, stone);
    B(topG, 8.3, 8.6, 37.55, 38.25, 2.0, 16.4, charcoal);
    B(topG, 12.4, 12.7, 37.55, 38.25, 2.0, 16.4, charcoal);
    B(topG, 8.3, 12.7, 37.55, 38.25, 16.1, 16.45, charcoal);
    B(topG, 8.3, 12.7, 37.55, 38.25, 1.85, 2.2, charcoal);
    for (let x = 8.75; x <= 10.15; x += 0.42) B(topG, x, x + 0.16, 37.62, 38.05, 2.2, 16.1, cedarDark);
    B(topG, 10.35, 10.48, 37.6, 38.1, 2.2, 16.1, brass, false);
    B(topG, 8.5, 12.5, 38.12, 38.2, 1.8, 1.9, ctx.mats.GLOW(0xffd68a, 1.15), false);

    // Deep knife-edge Kyoto tower eave + warm cedar soffit
    B(topG, 6.2, 15.2, 22.8, 39.1, 17.75, 18.0, cedar);
    B(topG, 5.8, 15.6, 22.4, 39.5, 18.0, 18.42, charcoal);
    B(topG, 5.76, 15.64, 39.42, 39.54, 18.02, 18.14, brass, false);
    B(topG, 6.5, 14.9, 38.45, 38.6, 17.65, 17.75, ctx.mats.GLOW(0xffd68a, 1.05), false);

    // Sweeping horizontal 2nd-floor floating cantilever eave + exposed timber soffit ribs
    B(topG, -0.5, 7.2, 22.8, 42.4, 9.2, 9.65, charcoal);
    B(topG, 7.2, 31.0, 37.3, 42.4, 9.2, 9.65, charcoal);
    B(topG, -0.2, 7.0, 23.0, 42.0, 9.05, 9.2, cedar);
    B(topG, 7.0, 30.7, 37.5, 42.0, 9.05, 9.2, cedar);
    for (let x = 0.2; x <= 30.4; x += 1.6) B(topG, x - 0.12, x + 0.12, 37.5, 42.0, 8.88, 9.06, cedarDark);
    for (let z = 23.8; z < 37.2; z += 1.6) B(topG, 0.0, 6.9, z - 0.12, z + 0.12, 8.88, 9.06, cedarDark);
    B(topG, -0.54, 31.04, 42.36, 42.46, 9.32, 9.44, brass, false);
    B(topG, -0.54, -0.44, 22.8, 42.4, 9.32, 9.44, brass, false);

    // Master portal surround + horizontal micro-blade awning + walkthrough portal
    returns(14.3, 30.8, 37.4, 41.4, 0, 9.2, charcoal);
    B(topG, 20.1, 29.9, 37.5, 38.85, 8.45, 8.68, charcoal);
    B(topG, 20.2, 29.8, 37.5, 38.8, 8.38, 8.45, brass, false);
    B(topG, 29.6, 30.3, 37.5, 41.2, 0, 9.05, cedar);
    B(topG, 14.5, 30.1, 37.38, 37.46, 0.02, 0.14, brass, false);

    // Sit-out Zen planter bench + botanical shrubs
    B(fx, 0.6, 6.4, 39.6, 40.6, 0, 1.1, charcoal);
    B(fx, 0.75, 6.25, 39.72, 40.48, 1.08, 1.18, cedar);
    [1.6, 3.5, 5.4].forEach((px) => plant(ctx, topG, px, 40.1, 1.18, 0.85));
    plant(ctx, topG, 28.9, 39.8, 0, 0.95);
    fullRail('glass');
    under(8.98, 1.8, 29.6, 40.1);
    roomLight(ctx.lightsStyle, 24.5, Y0 + 6.2, 39.2, 0.75);

    // Ground floor cohesion: cedar porch ceiling, slate pier cladding & raised datum plinth
    B(gSkin, -0.5, 7.3, 37.1, 42.0, 9.28, 9.82, charcoal);
    B(gSkin, -0.3, 7.1, 37.3, 41.8, 9.12, 9.28, cedar);
    B(gSkin, -0.54, 7.34, 41.94, 42.04, 9.42, 9.54, brass, false);
    B(gSkin, 0.25, 2.05, 39.35, 41.15, -0.6, 3.1, charcoal);
    B(gSkin, 0.3, 2.0, 39.4, 41.1, 3.1, 9.15, cedar);
    B(gSkin, 7.0, 30.4, 37.36, 37.76, -1.35, 0.55, charcoal);
    [
      [7.0, 8.1],
      [13.0, 15.1],
      [18.1, 21.6],
      [27.6, 30.4],
    ].forEach(([a, b]) => B(gSkin, a, b, 37.36, 37.62, 0.55, 9.2, cedar));
    B(gSkin, 7.0, 30.4, 37.38, 37.68, 8.98, 9.15, brass, false);
  } else if (S.id === 10) {
    /* 10. Parametric Kinetic Wave — Undulating timber/bronze wave ribs across tower, soffit & apron */
    const charcoal = ctx.mats.M(S.trim, { r: 0.45, m: 0.2 });
    const bronze = ctx.mats.M(S.accent, { r: 0.32, m: 0.75 });
    const waveWood = ctx.mats.woodM(S.wood, 0.3, 12);

    // Towering sinusoidal parametric vertical fins flanking the 9.2..11.8 stair window
    panelAround(topG, 7.15, 14.25, 37.36, 37.54, 0, 18, { a: 9.2, b: 11.8, y0: 2.5, y1: 15.8 }, tm(7, 18));
    for (let x = 7.3; x <= 14.05; x += 0.38) {
      if (x > 9.0 && x < 12.0) continue;
      for (let seg = 0; seg < 10; seg++) {
        const y0 = seg * 1.78 + 0.2;
        const y1 = y0 + 1.82;
        const ym = (y0 + y1) * 0.5;
        const bulge = 0.65 + 0.55 * Math.sin(ym * 0.32 + x * 0.55);
        B(topG, x, x + 0.14, 37.45, 37.45 + bulge, y0, y1, waveWood);
      }
    }
    B(topG, 6.7, 14.5, 36.9, 38.4, 17.7, 18.4, charcoal);
    B(topG, 9.1, 11.9, 37.45, 37.9, 2.4, 15.9, ctx.mats.M(S.frame, { r: 0.35, m: 0.6 }));

    // Sculpted parametric soffit wave canopy (y = 8.4..9.6) clear above walk height
    B(topG, -0.3, 7.2, 23.0, 41.8, 9.3, 9.75, charcoal);
    B(topG, 7.2, 30.8, 37.3, 41.8, 9.3, 9.75, charcoal);
    for (let x = 0.2; x <= 30.3; x += 0.72) {
      const waveDrop = 0.65 + 0.45 * Math.sin(x * 0.42);
      const zOut = 41.55 + 0.45 * Math.cos(x * 0.36);
      B(topG, x, x + 0.18, 37.45, zOut, 9.3 - waveDrop, 9.32, x % 1.44 < 0.72 ? waveWood : bronze);
    }

    // Undulating front balcony fascia & sculptural glass-and-wave parapet rail
    for (let x = 0.1; x <= 30.3; x += 0.65) {
      const zw = 40.95 + 0.6 * Math.sin(x * 0.35);
      const yh = 3.25 + 0.55 * Math.cos(x * 0.4);
      B(fx, x, x + 0.14, 40.85, zw, -0.45, yh, x % 1.3 < 0.65 ? waveWood : bronze);
    }
    fullRail('glass');
    // Sit-out kinetic vertical louver fins along left edge
    for (let z = 23.6; z <= 40.5; z += 0.85) {
      const xOut = 0.35 * (1 + Math.sin(z * 0.3));
      B(topG, -0.15 - xOut, 0.25, z, z + 0.16, 0, 9.3, waveWood);
    }
    B(topG, 14.3, 30.6, 37.38, 37.48, 9.45, 9.6, bronze, false);
    dlights();
    roomLight(ctx.lightsStyle, 23.8, Y0 + 6.0, 39.2, 0.75);

    // Ground floor wave apron & sculpted porch fascia
    B(gSkin, -0.3, 7.2, 37.2, 41.8, 9.25, 9.78, charcoal);
    for (let x = 0.2; x <= 7.0; x += 0.65) {
      const zw = 41.4 + 0.45 * Math.sin(x * 0.6);
      B(gSkin, x, x + 0.16, 40.8, zw, 8.75, 9.28, waveWood);
    }
    B(gSkin, 7.0, 30.4, 37.36, 37.7, -1.35, 0.5, charcoal);
    for (let x = 18.2; x <= 21.4; x += 0.48) {
      const bulge = 0.35 + 0.25 * Math.sin(x * 1.1);
      B(gSkin, x, x + 0.16, 37.36, 37.36 + bulge, 0.5, 9.1, waveWood);
    }
    for (let x = 27.8; x <= 30.3; x += 0.48) {
      const bulge = 0.35 + 0.25 * Math.sin(x * 1.1);
      B(gSkin, x, x + 0.16, 37.36, 37.36 + bulge, 0.5, 9.1, waveWood);
    }
  } else if (S.id === 11) {
    /* 11. Courtyard Double Colonnade — Grand double-order columns, arches & sculpted pediment */
    const limestone = ctx.mats.M(S.wall, { r: 0.72 });
    const trim = ctx.mats.M(S.trim, { r: 0.55 });
    const gold = ctx.mats.M(S.accent, { r: 0.28, m: 0.78 });

    // Classical arched openings on stair tower & master suite
    archDoor(ctx, topG, 10.5, 2.0, 2.8, 12.4, limestone, trim, S.frame);
    archDoor(ctx, topG, 25.0, 3.4, 0, 8.8, limestone, trim, S.frame);
    panelAround(topG, 7.1, 14.3, 37.36, 37.62, 0, 18, { a: 8.5, b: 12.5, y0: 2.8, y1: 15.2 }, limestone);

    // Ornate tower cornice & stepped classical parapet
    B(topG, 6.7, 14.6, 36.85, 38.05, 17.6, 18.25, trim);
    B(topG, 6.5, 14.8, 36.75, 38.15, 18.25, 18.65, gold);
    B(topG, 7.2, 14.1, 37.1, 37.8, 18.65, 19.35, limestone);

    // Double-order classical columns along front colonnade edge (clear of balcony walking lane)
    const addColumn = (grp: THREE.Object3D, x: number, z: number, y0: number, y1: number, rCol = 0.38) => {
      B(grp, x - 0.55, x + 0.55, z - 0.55, z + 0.55, y0, y0 + 0.65, trim);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(rCol * 0.88, rCol, y1 - y0 - 1.1, 20), limestone);
      col.position.set(X(x), (y0 + 0.65 + y1 - 0.45) * 0.5, Z(z));
      col.castShadow = true;
      col.receiveShadow = true;
      grp.add(col);
      B(grp, x - 0.6, x + 0.6, z - 0.6, z + 0.6, y1 - 0.45, y1, trim);
      B(grp, x - 0.52, x + 0.52, z - 0.52, z + 0.52, y1 - 0.58, y1 - 0.45, gold);
    };

    // Upper colonnade columns + grand entablature + front triangular pediment crown
    [0.65, 7.4, 14.3, 22.3, 30.1].forEach((cx) => addColumn(topG, cx, 40.95, 0, 9.15, 0.36));
    addColumn(topG, 0.65, 31.8, 0, 9.15, 0.36);
    addColumn(topG, 0.65, 23.6, 0, 9.15, 0.36);

    B(topG, -0.1, 7.2, 23.0, 41.7, 9.15, 10.05, limestone);
    B(topG, 7.2, 30.8, 37.4, 41.7, 9.15, 10.05, limestone);
    B(topG, -0.25, 30.95, 41.55, 41.9, 9.85, 10.22, trim);
    B(topG, -0.2, 30.9, 41.5, 41.82, 9.48, 9.6, gold, false);

    // Classical triangular pediment over the main front salon bay (x: 14.0..30.6)
    const ped = new THREE.Shape();
    ped.moveTo(X(14.0), 10.2);
    ped.lineTo(X(22.3), 12.1);
    ped.lineTo(X(30.6), 10.2);
    ped.lineTo(X(14.0), 10.2);
    const pedMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(ped, { depth: 0.65, bevelEnabled: false }), limestone);
    pedMesh.position.z = Z(41.1);
    pedMesh.castShadow = true;
    topG.add(pedMesh);
    B(topG, 14.4, 30.5, 36.9, 37.8, 12.9, 13.7, trim);

    // Turned stone balusters along the outer edge
    for (let x = 1.2; x < 30.0; x += 0.95) {
      if (Math.abs(x - 7.4) < 0.7 || Math.abs(x - 14.3) < 0.7 || Math.abs(x - 22.3) < 0.7) continue;
      B(fx, x - 0.11, x + 0.11, 40.82, 41.04, 0, 2.9, limestone);
    }
    B(fx, 0.1, 30.4, 40.7, 41.15, 2.9, 3.25, trim);
    rail(ctx, fx, 0.1, 23, 0.1, 40.9, 3.3, 'steel', S.frame, 1);
    rail(ctx, fx, 30.3, 37.4, 30.3, 40.9, 3.3, 'steel', S.frame, 1);
    dlights();
    roomLight(ctx.lightsStyle, 24.5, Y0 + 6.0, 39.2, 0.75);

    // Ground floor colonnade & classical architrave porch
    B(gSkin, -0.1, 7.4, 37.1, 41.7, 9.15, 9.95, limestone);
    B(gSkin, -0.25, 30.8, 41.4, 41.8, 9.55, 9.95, trim);
    addColumn(gSkin, 1.15, 40.25, -0.7, 9.15, 0.42);
    [7.4, 14.3, 22.3, 30.1].forEach((cx) => addColumn(gSkin, cx, 40.95, -1.2, 9.15, 0.36));
    B(gSkin, 7.0, 30.4, 37.36, 37.75, -1.35, 0.65, trim);
    [7.5, 14.4, 22.4, 29.5].forEach((x) => B(gSkin, x - 0.4, x + 0.4, 37.38, 37.65, 0.65, 9.15, limestone));
  } else if (S.id === 12) {
    /* 12. Monolith Sky Frame — Oxidized copper exoskeleton, rising tower blade & floating bridge bar */
    const basalt = ctx.mats.M(S.trim, { r: 0.62, m: 0.12 });
    const copper = ctx.mats.M(S.accent, { r: 0.38, m: 0.55 });
    const steel = ctx.mats.M(S.frame, { r: 0.35, m: 0.75 });
    const amberGlow = ctx.mats.GLOW(0xffaa55, 1.35);

    // Monolith tower with canyon slit lighting + tall vertical architectural copper fin rising above parapet
    panelAround(topG, 7.05, 14.3, 37.36, 37.65, 0, 18, { a: 9.8, b: 11.2, y0: 2.0, y1: 16.5 }, basalt);
    B(topG, 9.68, 9.82, 37.55, 37.72, 2.0, 16.5, amberGlow, false);
    B(topG, 11.18, 11.32, 37.55, 37.72, 2.0, 16.5, amberGlow, false);
    B(topG, 12.85, 13.22, 37.4, 39.1, -0.5, 19.6, copper);
    B(topG, 13.0, 13.12, 39.06, 39.15, 1.0, 19.4, amberGlow, false);
    B(topG, 6.7, 14.5, 36.85, 37.9, 17.6, 18.4, steel);

    // Cantilevered right-wing Sky-Frame box (open walkthrough at x=14.2 via returns)
    B(topG, 14.2, 30.8, 37.35, 41.95, 9.2, 10.45, basalt);
    B(topG, 14.4, 30.5, 37.5, 41.75, 9.02, 9.2, copper);
    returns(14.2, 30.8, 37.35, 41.95, -0.35, 9.2, basalt);
    B(topG, 14.5, 30.4, 37.5, 41.7, -0.4, -0.1, copper);
    B(topG, 30.05, 30.4, 37.5, 41.7, 0.0, 9.02, copper);
    B(topG, 14.5, 30.5, 41.55, 41.68, 9.0, 9.1, amberGlow, false);

    // Unified horizon concrete tie beam linking sit-out & balcony bar
    B(topG, -0.4, 14.2, 40.9, 41.95, 9.2, 10.1, basalt);
    B(topG, -0.4, 0.35, 22.8, 41.95, 9.2, 10.1, basalt);
    B(topG, -0.3, 0.25, 40.9, 41.8, -0.3, 9.2, steel);
    for (let z = 24.5; z < 40.5; z += 1.4) B(topG, 0.2, 7.0, z, z + 0.18, 9.3, 9.75, steel);

    fullRail('steel');
    dlights();
    roomLight(ctx.lightsStyle, 24.0, Y0 + 6.0, 39.2, 0.75);

    // Ground floor monolithic cantilevered porch hood + asymmetric basalt cladding
    B(gSkin, -0.45, 7.4, 37.1, 41.9, 8.9, 9.95, basalt);
    B(gSkin, -0.25, 7.2, 37.3, 41.7, 8.76, 8.9, copper);
    B(gSkin, 0.2, 2.1, 39.3, 41.2, -0.7, 8.8, steel);
    B(gSkin, 7.0, 30.5, 37.36, 37.75, -1.35, 0.45, basalt);
    B(gSkin, 7.0, 30.5, 37.55, 37.76, -0.45, -0.35, amberGlow, false);
    B(gSkin, 27.6, 30.6, 37.38, 37.9, 0.45, 9.3, basalt);
    B(gSkin, 18.2, 21.5, 37.38, 37.65, 0.45, 9.2, copper);
  } else if (S.id === 13) {
    /* 13. Tropical Breeze-Block Atrium — Perforated geometric jali screens, teak pergola & hanging gardens */
    const cream = ctx.mats.M(S.wall, { r: 0.85 });
    const leafGreen = ctx.mats.M(S.accent, { r: 0.6 });
    const teak = ctx.mats.woodM(S.wood, 0.3, 10);
    const terra = ctx.mats.M(S.trim, { r: 0.72 });

    // True perforated breeze-block jali screen function (horizontal + vertical lattice)
    const addJali = (grp: THREE.Object3D, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, pitch = 1.05) => {
      for (let x = x0; x <= x1 + 0.01; x += pitch) B(grp, x - 0.08, x + 0.08, z0, z1, y0, y1, cream);
      for (let y = y0; y <= y1 + 0.01; y += pitch) B(grp, x0, x1, z0, z1, y - 0.08, y + 0.08, cream);
      for (let x = x0 + pitch * 0.5; x < x1; x += pitch) {
        for (let y = y0 + pitch * 0.5; y < y1; y += pitch) {
          B(grp, x - 0.14, x + 0.14, z0 + 0.04, z1 - 0.04, y - 0.14, y + 0.14, terra, false);
        }
      }
    };

    // Tower jali double-skin flanking 8.8..12.2 window
    panelAround(topG, 7.1, 14.3, 37.36, 37.55, 0, 18, { a: 8.8, b: 12.2, y0: 2.5, y1: 15.8 }, cream);
    addJali(topG, 7.25, 8.65, 37.56, 37.9, 1.0, 17.5, 0.95);
    addJali(topG, 12.35, 14.05, 37.56, 37.9, 1.0, 17.5, 0.95);
    B(topG, 8.65, 12.35, 37.55, 37.95, 2.35, 2.55, teak);
    B(topG, 8.65, 12.35, 37.55, 37.95, 15.8, 16.05, teak);
    B(topG, 6.8, 14.5, 36.85, 38.2, 17.65, 18.35, teak);

    // Sit-out breeze-block privacy wall on west side + dense teak pergola roof
    for (let z = 23.8; z <= 39.8; z += 1.1) B(topG, 0.02, 0.44, z - 0.08, z + 0.08, 0.2, 9.0, cream);
    for (let y = 0.4; y <= 8.9; y += 1.1) B(topG, 0.02, 0.44, 23.8, 39.8, y - 0.08, y + 0.08, cream);
    for (let z = 24.35; z < 39.5; z += 1.1) {
      for (let y = 0.95; y < 8.5; y += 1.1) {
        B(topG, 0.06, 0.4, z - 0.14, z + 0.14, y - 0.14, y + 0.14, terra, false);
      }
    }
    B(topG, -0.35, 7.3, 22.8, 41.8, 9.15, 9.65, cream);
    B(topG, 7.3, 30.8, 37.3, 41.8, 9.15, 9.65, cream);
    for (let x = 0.0; x <= 30.4; x += 0.85) B(topG, x - 0.09, x + 0.09, 37.45, 41.9, 8.92, 9.16, teak);
    for (let z = 23.2; z < 37.2; z += 0.85) B(topG, 0.0, 6.9, z - 0.09, z + 0.09, 8.92, 9.16, teak);

    // Right flank shade shutters (clear of walk lane)
    addJali(topG, 18.4, 20.8, 37.52, 37.84, 0.2, 8.8, 0.95);
    addJali(topG, 29.1, 30.4, 37.52, 37.84, 0.2, 8.8, 0.95);

    // Cantilevered perimeter hanging garden planter trough + alternating dense green foliage
    B(fx, 0.2, 30.5, 40.95, 41.85, -0.45, 0.72, cream);
    B(fx, 0.35, 30.35, 41.06, 41.74, 0.68, 0.76, ctx.mats.M(0x4a3525), false);
    for (let x = 0.9; x <= 29.8; x += 1.05) {
      const mLeaf = x % 2.1 < 1.05 ? leafGreen : ctx.mats.M(0x4d8242, { r: 0.85 });
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.55 + (x % 3) * 0.06, 10, 8), mLeaf);
      s.position.set(X(x), 1.08, Z(41.4));
      s.scale.set(1.05, 0.78, 0.95);
      s.castShadow = true;
      fx.add(s);
    }
    fullRail('glass');
    under(8.92, 1.5, 29.5, 40.0);
    roomLight(ctx.lightsStyle, 24.0, Y0 + 6.0, 39.2, 0.75);

    // Ground floor coastal planter wall, teak porch ceiling & breeze-block pier
    B(gSkin, -0.3, 7.2, 37.2, 41.7, 9.15, 9.7, cream);
    for (let x = 0.0; x <= 7.0; x += 0.85) B(gSkin, x - 0.1, x + 0.1, 37.4, 41.5, 8.95, 9.15, teak);
    B(gSkin, 18.2, 30.4, 37.4, 38.45, -1.3, 0.45, cream);
    for (let x = 18.8; x <= 29.9; x += 1.0) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), leafGreen);
      s.position.set(X(x), 0.75, Z(37.95));
      s.scale.y = 0.75;
      s.castShadow = true;
      gSkin.add(s);
    }
    B(gSkin, 18.2, 21.5, 37.38, 37.65, 0.45, 9.0, terra);
    B(gSkin, 7.0, 18.2, 37.36, 37.65, -1.35, 0.45, terra);
  } else if (S.id === 14) {
    /* 14. Ribbed Slate & Gold Pavilion — Fluted charcoal slate panels, gold reveals & double-rim canopy */
    const slate = tm(7, 18);
    const slateDark = ctx.mats.M(S.trim, { r: 0.55, m: 0.25 });
    const groundRib = ctx.mats.M(S.g, { r: 0.62, m: 0.16 });
    const gold = ctx.mats.M(S.accent, { r: 0.22, m: 0.88 });
    const warmGlow = ctx.mats.GLOW(0xffe19c, 1.25);

    // Fluted charcoal slate vertical flutes on tower flanks + brushed gold reveal
    panelAround(topG, 7.1, 14.3, 37.36, 37.55, 0, 18, { a: 9.4, b: 11.6, y0: 2.4, y1: 16.2 }, slate);
    for (let x = 7.22; x <= 14.15; x += 0.42) {
      if (x > 9.15 && x < 11.85) continue;
      B(topG, x, x + 0.2, 37.52, 37.76, 0.2, 17.7, slateDark);
    }
    B(topG, 9.22, 9.38, 37.52, 37.82, 2.3, 16.3, gold);
    B(topG, 11.62, 11.78, 37.52, 37.82, 2.3, 16.3, gold);
    B(topG, 9.22, 11.78, 37.52, 37.82, 16.2, 16.4, gold);
    B(topG, 9.22, 11.78, 37.52, 37.82, 2.2, 2.4, gold);
    B(topG, 9.42, 9.52, 37.76, 37.84, 2.5, 16.1, warmGlow, false);
    B(topG, 11.48, 11.58, 37.76, 37.84, 2.5, 16.1, warmGlow, false);
    B(topG, 6.7, 14.6, 36.85, 38.05, 17.65, 18.55, slateDark);
    B(topG, 6.66, 14.64, 37.98, 38.1, 17.85, 18.02, gold, false);

    // Fluted slate feature bay between tower & panoramic glass + vertical gold accent fins
    for (let x = 14.45; x <= 20.1; x += 0.44) {
      if (x > 15.2 && x < 17.7) {
        B(topG, x, x + 0.2, 37.48, 37.7, 0.1, 6.3, slateDark);
      } else {
        B(topG, x, x + 0.2, 37.48, 37.72, 0.1, 9.2, slateDark);
      }
    }
    [14.32, 18.1, 20.22, 29.55, 30.42].forEach((xg) => B(topG, xg, xg + 0.14, 37.45, 37.82, 0.1, 9.25, gold));

    // Double-rim sculpted charcoal canopy with champagne gold inlay band
    B(topG, -0.4, 7.2, 22.8, 41.9, 9.2, 9.85, slateDark);
    B(topG, 7.2, 30.9, 37.3, 41.9, 9.2, 9.85, slateDark);
    B(topG, -0.44, 30.94, 41.84, 41.96, 9.42, 9.58, gold, false);
    B(topG, -0.44, -0.34, 22.8, 41.9, 9.42, 9.58, gold, false);
    B(topG, 30.1, 30.6, 37.4, 41.4, 0, 9.2, slateDark);
    B(topG, -0.1, 0.4, 23.0, 41.4, 0, 9.2, slateDark);

    fullRail('glass');
    B(fx, 0.1, 30.3, 40.82, 40.98, 3.55, 3.68, gold);
    dlights();
    roomLight(ctx.lightsStyle, 24.5, Y0 + 6.0, 39.2, 0.75);

    // Ground floor fluted charcoal slate piers, gold datum band & luxury porch portal
    B(gSkin, -0.35, 7.2, 37.2, 41.7, 9.12, 9.82, slateDark);
    B(gSkin, -0.38, 7.24, 41.64, 41.74, 9.35, 9.48, gold, false);
    B(gSkin, 0.25, 2.05, 39.35, 41.15, -0.6, 9.12, slateDark);
    B(gSkin, 0.2, 2.1, 39.3, 41.2, 0.4, 0.58, gold, false);
    B(gSkin, 7.0, 30.4, 37.36, 37.74, -1.35, 0.45, slateDark);
    B(gSkin, 7.0, 30.4, 37.38, 37.76, 0.42, 0.56, gold, false);
    [
      [7.0, 8.1],
      [13.0, 15.1],
      [18.2, 21.5],
      [27.7, 30.4],
    ].forEach(([a, b]) => {
      for (let x = a; x <= b - 0.15; x += 0.4) {
        B(gSkin, x, x + 0.18, 37.4, 37.65, 0.56, 9.1, groundRib);
      }
    });
  }
}
