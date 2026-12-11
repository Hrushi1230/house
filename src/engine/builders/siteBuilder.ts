import * as THREE from 'three';
import { GRADE_Y, UPPER_SLAB_TOP, toWorldX as X, toWorldZ as Z } from '@/data/houseSpec';
import { computeSunMetrics } from '@/data/researchMetrics';
import type { StyleSpec } from '@/data/stylesCatalog';
import { MaterialRegistry } from '@/engine/materials/materialRegistry';

export interface SiteHandles {
  siteGroup: THREE.Group;
  windTrees: THREE.Group[];
  grassUniform: { value: number };
  dust: THREE.Points;
  sunArcGroup: THREE.Group;
  sunOrb: THREE.Mesh;
  roofPropsGroup: THREE.Group;
  drivewayPropsGroup: THREE.Group;
  compoundGroup: THREE.Group;
  updateSunArc: (hour: number, season: -1 | 0 | 1, visible: boolean) => void;
  updateCompoundWall: (style: StyleSpec, visible: boolean) => void;
}

export function buildSite(scene: THREE.Scene, mats: MaterialRegistry): SiteHandles {
  const siteGroup = new THREE.Group();
  scene.add(siteGroup);

  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(700, 700),
    new THREE.MeshStandardMaterial({ map: mats.grassTex, roughness: 1 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = GRADE_Y - 0.02;
  grass.receiveShadow = true;
  siteGroup.add(grass);

  const road = new THREE.Mesh(new THREE.PlaneGeometry(700, 22), mats.M(0x62625e, { r: 1 }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, GRADE_Y - 0.01, 62);
  road.receiveShadow = true;
  siteGroup.add(road);

  const pavePath = new THREE.Mesh(new THREE.PlaneGeometry(7, 26), mats.M(0xb9b3a5, { r: 0.9 }));
  pavePath.rotation.x = -Math.PI / 2;
  pavePath.position.set(X(4.5), GRADE_Y + 0.02, Z(54));
  pavePath.receiveShadow = true;
  siteGroup.add(pavePath);

  const windTrees: THREE.Group[] = [];
  const tree = (x: number, z: number, s = 1) => {
    const gp = new THREE.Group();
    gp.position.set(x, GRADE_Y, z);
    gp.userData.ph = Math.random() * 6;
    siteGroup.add(gp);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 1 * s, 9 * s, 10), mats.M(0x5e4430));
    trunk.position.y = 4.5 * s;
    trunk.castShadow = true;
    gp.add(trunk);

    let q = Math.floor(Math.abs(x * 13 + z * 7)) + 5;
    const r = () => (q = (q * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 16; i++) {
      const rad = (2.6 + r() * 2) * s;
      const leaf = new THREE.Mesh(
        new THREE.IcosahedronGeometry(rad, 2),
        mats.M([0x3f7a3a, 0x4a8a41, 0x376f33, 0x558f45, 0x2f6a32][i % 5], { r: 1 })
      );
      const a = r() * 6.28;
      const d = r() * 3.4 * s;
      leaf.position.set(Math.cos(a) * d, (9 + r() * 6.5) * s, Math.sin(a) * d);
      leaf.scale.y = 0.85 + r() * 0.25;
      leaf.castShadow = true;
      gp.add(leaf);
    }
    for (let i = 0; i < 3; i++) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.3 * s, 4 * s, 6), mats.M(0x5e4430));
      br.position.set((i - 1) * 1.1 * s, 9.5 * s, 0);
      br.rotation.z = (i - 1) * 0.5;
      gp.add(br);
    }
    windTrees.push(gp);
  };

  tree(-34, -34, 1.5);
  tree(34, -44, 1.7);
  tree(-52, 6, 1.4);
  tree(-30, 56, 1.1);
  tree(-24, 34, 0.9);
  tree(48, 50, 1.2);
  tree(-60, -10, 1.6);

  const grassUniform = { value: 0 };
  {
    const N = 9000;
    const bg = new THREE.PlaneGeometry(0.12, 1.2, 1, 3);
    bg.translate(0, 0.6, 0);
    const gm = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 1 });
    gm.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = grassUniform;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nfloat sw = sin(uTime * 1.7 + instanceMatrix[3].x * .35 + instanceMatrix[3].z * .27) * .22; transformed.x += sw * position.y * position.y; transformed.z += sw * .4 * position.y * position.y;'
        );
    };
    const im = new THREE.InstancedMesh(bg, gm, N);
    const m4 = new THREE.Matrix4();
    const q4 = new THREE.Quaternion();
    const e4 = new THREE.Euler();
    const col = new THREE.Color();
    let n = 0;
    let tries = 0;
    while (n < N && tries < N * 8) {
      tries++;
      const zn = Math.random();
      let x = 0;
      let z = 0;
      if (zn < 0.5) {
        x = -48 + Math.random() * 100;
        z = 25 + Math.random() * 19;
      } else if (zn < 0.75) {
        x = -48 + Math.random() * 33;
        z = -30 + Math.random() * 56;
      } else {
        x = -34 + Math.random() * 64;
        z = -48 + Math.random() * 22;
      }
      if (Math.abs(x - X(4.5)) < 5 && z > 20) continue;
      if (x > -16.5 && x < 16.5 && z > -20 && z < 24.5) continue;
      if (x > 21 && x < 39 && z > -23 && z < 16) continue;
      e4.set(0, Math.random() * 6.28, 0);
      q4.setFromEuler(e4);
      const hs = 0.55 + Math.random() * 1.1;
      m4.compose(new THREE.Vector3(x, GRADE_Y, z), q4, new THREE.Vector3(1, hs, 1));
      im.setMatrixAt(n, m4);
      col.setHSL(0.22 + Math.random() * 0.08, 0.4 + Math.random() * 0.25, 0.22 + Math.random() * 0.2);
      im.setColorAt(n, col);
      n++;
    }
    im.count = n;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    siteGroup.add(im);
  }

  const dust = (() => {
    const N = 320;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = -13 + Math.random() * 26;
      pos[i * 3 + 1] = (Math.random() < 0.5 ? 1.5 : 12) + Math.random() * 7;
      pos[i * 3 + 2] = -17 + Math.random() * 34;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pt = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        color: 0xffe2b0,
        size: 0.09,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    siteGroup.add(pt);
    return pt;
  })();

  // Adjacent neighbor massing
  {
    const nb = new THREE.Mesh(new THREE.BoxGeometry(14, 14, 36), mats.M(0x9d9a94));
    nb.position.set(X(30) + 15, GRADE_Y + 7, Z(15));
    nb.castShadow = true;
    nb.receiveShadow = true;
    siteGroup.add(nb);
    const nr = new THREE.Mesh(new THREE.BoxGeometry(16, 0.5, 38), mats.M(0x6b6e70, { m: 0.5, r: 0.5 }));
    nr.position.set(X(30) + 15, GRADE_Y + 14.3, Z(15));
    nr.rotation.z = 0.08;
    siteGroup.add(nr);
  }

  // 3D Solar Arc Visualizer for 21 N Research Showcase
  const sunArcGroup = new THREE.Group();
  scene.add(sunArcGroup);
  const arcLineGeo = new THREE.BufferGeometry();
  const arcMat = new THREE.LineBasicMaterial({ color: 0xf6c453, transparent: true, opacity: 0.55 });
  const arcLine = new THREE.Line(arcLineGeo, arcMat);
  sunArcGroup.add(arcLine);

  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xffcf70 })
  );
  sunArcGroup.add(sunOrb);

  const sunRayLineGeo = new THREE.BufferGeometry();
  const sunRayMat = new THREE.LineBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.35 });
  const sunRayLine = new THREE.Line(sunRayLineGeo, sunRayMat);
  sunArcGroup.add(sunRayLine);

  let lastArcSeason: number | null = null;
  const ARC_RADIUS = 58;
  const ARC_CENTER = new THREE.Vector3(0, 8, 2);

  const updateSunArc = (hour: number, season: -1 | 0 | 1, visible: boolean) => {
    sunArcGroup.visible = visible;
    if (!visible) return;

    if (lastArcSeason !== season) {
      lastArcSeason = season;
      const pts: number[] = [];
      for (let h = 5.5; h <= 19.0; h += 0.25) {
        const m = computeSunMetrics(h, season);
        if (m.elevDeg > -2) {
          pts.push(
            ARC_CENTER.x + m.dir[0] * ARC_RADIUS,
            Math.max(GRADE_Y + 1, ARC_CENTER.y + m.dir[1] * ARC_RADIUS),
            ARC_CENTER.z + m.dir[2] * ARC_RADIUS
          );
        }
      }
      arcLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    }

    const cur = computeSunMetrics(hour, season);
    const showOrb = cur.elevDeg > -4;
    sunOrb.visible = showOrb;
    sunRayLine.visible = showOrb && cur.elevDeg > 0;
    if (showOrb) {
      const px = ARC_CENTER.x + cur.dir[0] * ARC_RADIUS;
      const py = Math.max(GRADE_Y + 0.5, ARC_CENTER.y + cur.dir[1] * ARC_RADIUS);
      const pz = ARC_CENTER.z + cur.dir[2] * ARC_RADIUS;
      sunOrb.position.set(px, py, pz);
      const col = cur.elevDeg < 14 ? 0xff944d : 0xffdf80;
      (sunOrb.material as THREE.MeshBasicMaterial).color.setHex(col);
      sunRayLineGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([px, py, pz, 0, 12, 18.5], 3)
      );
    }
  };

  // Optional Architectural Scale & Service Props (Roof Tank + Solar PV Array + Driveway Sedan)
  const roofPropsGroup = new THREE.Group();
  roofPropsGroup.visible = false;
  scene.add(roofPropsGroup);

  // 1000L Overhead Tank over Bath 2 / Kitchen shaft (matching Sheet 5 Roof Plan x=26, z=5)
  const plinthM = mats.M(0x7c7a74, { r: 0.85 });
  const tankStand = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 4.2), plinthM);
  tankStand.position.set(X(26), UPPER_SLAB_TOP + 1.1, Z(5));
  tankStand.castShadow = true;
  tankStand.receiveShadow = true;
  roofPropsGroup.add(tankStand);

  const tankDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.85, 4.2, 24),
    mats.M(0x1f242b, { r: 0.4, m: 0.15 })
  );
  tankDrum.position.set(X(26), UPPER_SLAB_TOP + 4.3, Z(5));
  tankDrum.castShadow = true;
  roofPropsGroup.add(tankDrum);

  const tankLid = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.35, 0.3, 20), mats.M(0x3a4048));
  tankLid.position.set(X(26), UPPER_SLAB_TOP + 6.5, Z(5));
  roofPropsGroup.add(tankLid);

  // 3 kW Tilted South Solar PV Array (matching Sheet 5 x=15.6..29.8, z=9.6..12.6)
  const pvFrameMat = mats.M(0x34383d, { m: 0.7, r: 0.35 });
  const pvCellMat = mats.M(0x16243d, { m: 0.25, r: 0.18 });
  for (let i = 0; i < 4; i++) {
    const px = X(17.4 + i * 3.5);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.2, 2.8), pvFrameMat);
    leg.position.set(px, UPPER_SLAB_TOP + 0.6, Z(11.1));
    roofPropsGroup.add(leg);

    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 3.4), pvCellMat);
    panel.position.set(px, UPPER_SLAB_TOP + 1.35, Z(11.1));
    panel.rotation.z = -0.32; // Tilted toward 21N south sky
    panel.castShadow = true;
    roofPropsGroup.add(panel);
  }

  // Driveway Compact Sedan Scale Model (parked cleanly along approach paver x=4.5, z=48)
  const drivewayPropsGroup = new THREE.Group();
  drivewayPropsGroup.visible = false;
  scene.add(drivewayPropsGroup);

  const car = new THREE.Group();
  car.position.set(X(3.8), GRADE_Y, Z(55.5));
  drivewayPropsGroup.add(car);

  const bodyMat = mats.M(0x2f353d, { r: 0.28, m: 0.65 });
  const glassMat = mats.M(0x1a2634, { r: 0.1, m: 0.4 });
  const tireMat = mats.M(0x141416, { r: 0.85 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.8, 13.6), bodyMat);
  chassis.position.y = 1.65;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  car.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.55, 7.2), glassMat);
  cabin.position.set(0, 3.15, -0.4);
  cabin.castShadow = true;
  car.add(cabin);

  const roofTop = new THREE.Mesh(new THREE.BoxGeometry(4.75, 0.2, 6.2), bodyMat);
  roofTop.position.set(0, 3.98, -0.5);
  car.add(roofTop);

  [
    [-2.75, 4.1],
    [2.75, 4.1],
    [-2.75, -4.1],
    [2.75, -4.1],
  ].forEach(([wx, wz]) => {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.65, 18), tireMat);
    wh.rotation.z = Math.PI / 2;
    wh.position.set(wx, 1.05, wz);
    wh.castShadow = true;
    car.add(wh);
  });

  // Subsurface Utility Hatches (RWH Recharge Pit @ [2, 43.2] + Sump @ [3.5, 19])
  const coverMat = mats.M(0x4b515a, { m: 0.45, r: 0.55 });
  const rwhCover = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.16, 20), coverMat);
  rwhCover.position.set(X(2.0), GRADE_Y + 0.08, Z(43.2));
  drivewayPropsGroup.add(rwhCover);

  const sumpCover = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 2.8), coverMat);
  sumpCover.position.set(X(3.5), 0.08, Z(19.0));
  drivewayPropsGroup.add(sumpCover);

  // Style-Matched Front Compound Boundary Wall & Entry Gate
  const compoundGroup = new THREE.Group();
  scene.add(compoundGroup);

  const addBox = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y0: number,
    y1: number,
    mat: THREE.Material,
    sh = true
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
    m.position.set(X((x0 + x1) * 0.5), (y0 + y1) * 0.5, Z((z0 + z1) * 0.5));
    m.castShadow = sh;
    m.receiveShadow = true;
    compoundGroup.add(m);
  };

  let lastCompoundSig = '';
  const updateCompoundWall = (style: StyleSpec, visible: boolean) => {
    compoundGroup.visible = visible;
    if (!visible) return;
    const sig = `${style.id}-${style.g}-${style.plinth}-${style.trim}-${style.wood}-${style.accent}-${style.gate}`;
    if (sig === lastCompoundSig) return;
    lastCompoundSig = sig;

    while (compoundGroup.children.length > 0) {
      const ch = compoundGroup.children.pop();
      if (ch && (ch as THREE.Mesh).isMesh) {
        (ch as THREE.Mesh).geometry.dispose();
      }
    }

    const baseY = GRADE_Y;
    const plinthM2 = mats.M(style.plinth, { r: 0.88 });
    const wallM = mats.M(style.g, { r: 0.85 });
    const trimM = mats.M(style.trim, { r: 0.5 });
    const woodM = mats.woodM(style.wood, 0.3, 6);
    const accentM = mats.M(style.accent, { r: 0.3, m: 0.78 });
    const gateM = mats.M(style.gate, { r: 0.45, m: 0.65 });
    const glowM = mats.GLOW(style.accent || 0xffd68a, 1.25);

    if (style.original) {
      // Plain low legacy compound curb + simple pillars for clean Split Compare contrast
      addBox(10.0, 31.8, 47.7, 48.3, baseY, baseY + 2.6, plinthM2);
      addBox(-1.4, 0.0, 47.4, 48.6, baseY, baseY + 3.8, wallM);
      addBox(8.8, 10.2, 47.4, 48.6, baseY, baseY + 3.8, wallM);
      return;
    }

    // Perimeter low plot side returns (-2.2 & +31.8) + base plinth front
    addBox(-2.2, -1.7, 0.0, 48.4, baseY, baseY + 2.8, wallM);
    addBox(-2.25, -1.65, 0.0, 48.45, baseY + 2.8, baseY + 3.05, trimM);
    addBox(31.4, 32.0, 0.0, 48.4, baseY, baseY + 2.8, wallM);
    addBox(31.35, 32.05, 0.0, 48.45, baseY + 2.8, baseY + 3.05, trimM);

    // Monumental Left & Right Gate Piers flanking the 8'-10" clear approach driveway (x=0.0..8.8)
    addBox(-1.6, 0.0, 47.3, 48.8, baseY, baseY + 5.6, wallM);
    addBox(-1.65, 0.05, 47.25, 48.85, baseY, baseY + 1.0, plinthM2);
    addBox(-1.72, 0.12, 47.18, 48.92, baseY + 5.55, baseY + 5.95, trimM);
    addBox(-0.04, 0.04, 47.95, 48.12, baseY + 1.4, baseY + 5.2, glowM, false);

    addBox(8.8, 10.5, 47.3, 48.8, baseY, baseY + 6.0, wallM);
    addBox(8.75, 10.55, 47.25, 48.85, baseY, baseY + 1.0, plinthM2);
    addBox(8.68, 10.62, 47.18, 48.92, baseY + 5.95, baseY + 6.38, trimM);
    addBox(8.76, 8.84, 47.95, 48.12, baseY + 1.4, baseY + 5.5, glowM, false);
    // Brass house plaque on main gate pillar
    addBox(9.1, 10.2, 48.8, 48.9, baseY + 3.8, baseY + 4.5, accentM, false);

    // Open slid-back designer entry gate panel tucked neatly inside front wall (x=9.1..16.2)
    addBox(9.1, 16.3, 47.0, 47.32, baseY + 0.35, baseY + 0.65, gateM);
    addBox(9.1, 16.3, 47.0, 47.32, baseY + 4.9, baseY + 5.2, gateM);
    addBox(9.1, 9.35, 47.0, 47.32, baseY + 0.35, baseY + 5.2, gateM);
    addBox(16.05, 16.3, 47.0, 47.32, baseY + 0.35, baseY + 5.2, gateM);
    const gateLeafMat = style.id === 9 || style.id === 10 || style.id === 2 ? woodM : style.id === 11 || style.id === 14 ? accentM : gateM;
    for (let gx = 9.65; gx < 15.95; gx += 0.45) {
      addBox(gx, gx + 0.16, 47.08, 47.26, baseY + 0.65, baseY + 4.9, gateLeafMat);
    }

    // Front right designer compound wall (x=10.5..31.8) + style-matched coping & feature fins
    addBox(10.5, 31.8, 47.65, 48.35, baseY, baseY + 0.9, plinthM2);
    addBox(10.5, 31.8, 47.7, 48.3, baseY + 0.9, baseY + 3.2, wallM);
    [15.8, 21.1, 26.4, 31.5].forEach((px) => {
      addBox(px - 0.35, px + 0.35, 47.55, 48.45, baseY, baseY + 4.5, wallM);
      addBox(px - 0.42, px + 0.42, 47.48, 48.52, baseY + 4.5, baseY + 4.82, trimM);
    });
    // Style-specific upper feature screen / handrail crest along compound bays
    const isJali = style.id === 6 || style.id === 13;
    const isTimberFin = style.id === 2 || style.id === 9 || style.id === 10;
    addBox(10.5, 31.8, 47.65, 48.35, baseY + 4.18, baseY + 4.35, isTimberFin ? accentM : trimM);
    for (let fx = 10.9; fx < 31.3; fx += isJali ? 0.85 : 0.62) {
      if (Math.abs(fx - 15.8) < 0.5 || Math.abs(fx - 21.1) < 0.5 || Math.abs(fx - 26.4) < 0.5) continue;
      addBox(
        fx,
        fx + (isJali ? 0.36 : 0.12),
        47.82,
        48.18,
        baseY + 3.2,
        baseY + 4.18,
        isTimberFin ? woodM : trimM
      );
    }
    if (style.id === 9 || style.id === 12 || style.id === 14) {
      addBox(10.6, 31.4, 48.3, 48.38, baseY + 0.88, baseY + 0.98, glowM, false);
    }
  };

  return {
    siteGroup,
    windTrees,
    grassUniform,
    dust,
    sunArcGroup,
    sunOrb,
    roofPropsGroup,
    drivewayPropsGroup,
    compoundGroup,
    updateSunArc,
    updateCompoundWall,
  };
}
