import * as THREE from 'three';
import {
  ftin,
  FURN,
  ROOMS_CANONICAL,
  ROOMS_V1_VARIANT,
  SOCKET,
  SWITCH,
  toWorldX as X,
  toWorldZ as Z,
  type LayoutVariant,
} from '@/data/houseSpec';
import type { MaterialRegistry } from '@/engine/materials/materialRegistry';
import type { FloatingTagItem, SceneLightFixture, WallSegmentRecord } from '@/engine/types';

const LY = [0, 10.5];

export class LayerOverlay {
  private scene: THREE.Scene;
  private labelsHost: HTMLElement;
  private gLay: THREE.Group | null = null;
  private tagEls: FloatingTagItem[] = [];
  private mats: MaterialRegistry;
  private tv = new THREE.Vector3();

  constructor(scene: THREE.Scene, labelsHost: HTMLElement, mats: MaterialRegistry) {
    this.scene = scene;
    this.labelsHost = labelsHost;
    this.mats = mats;
  }

  public rebuild(opts: {
    original: boolean;
    layoutVariant: LayoutVariant;
    wallsStatic: WallSegmentRecord[];
    wallsStyle: WallSegmentRecord[];
    lightsStatic: SceneLightFixture[];
    lightsStyle: SceneLightFixture[];
    fansStatic: THREE.Group[];
    fansStyle: THREE.Group[];
  }): void {
    if (this.gLay) {
      this.scene.remove(this.gLay);
    }
    this.tagEls.forEach((t) => t.el.remove());
    this.tagEls.length = 0;

    this.gLay = new THREE.Group();
    this.scene.add(this.gLay);

    const mkB = (c: number) => new THREE.MeshBasicMaterial({ color: c, depthTest: false, toneMapped: false });
    const MK = {
      lamp: mkB(0xffb300),
      spot: mkB(0xffd54f),
      fan: mkB(0x1e88e5),
      prof: mkB(0x00acc1),
      sw: mkB(0xe53935),
      so: mkB(0x43a047),
      dim: new THREE.LineBasicMaterial({ color: 0x0d47a1, depthTest: false, toneMapped: false }),
    };

    const grp: Record<string, THREE.Group> = {};
    (['size', 'elec'] as const).forEach((k) =>
      ([0, 1] as const).forEach((lv) => {
        const g = new THREE.Group();
        g.userData = { layer: k, lv };
        g.renderOrder = 50;
        this.gLay!.add(g);
        grp[k + lv] = g;
      })
    );

    const rooms = opts.layoutVariant === 'canonical' ? ROOMS_CANONICAL : ROOMS_V1_VARIANT;
    const addTag = (html: string, x: number, z: number, lv: number, layer: FloatingTagItem['layer'], cls: string) => {
      const el = document.createElement('div');
      el.className = `hf-lb ${cls}`;
      el.innerHTML = html;
      el.style.display = 'none';
      this.labelsHost.appendChild(el);
      this.tagEls.push({ el, lv, layer, pos: new THREE.Vector3(X(x), LY[lv] + 4, Z(z)) });
    };

    for (const r of rooms) {
      if (opts.original && r.lv === 1) continue;
      addTag(
        `<b>${r.name}</b><i class="hf-sz-sub">${r.size}</i>`,
        (r.r[0] + r.r[1]) / 2,
        (r.r[2] + r.r[3]) / 2,
        r.lv,
        'room',
        'hf-rm'
      );
    }

    const pts: [number[], number[]] = [[], []];
    const dim = (lv: 0 | 1, x0: number, z0: number, x1: number, z1: number, txt: string) => {
      const y = LY[lv] + 3.75;
      const a = pts[lv];
      const hx = z0 === z1 ? 0 : 0.35;
      const hz = z0 === z1 ? 0.35 : 0;
      a.push(
        X(x0), y, Z(z0), X(x1), y, Z(z1),
        X(x0) - hx, y, Z(z0) - hz, X(x0) + hx, y, Z(z0) + hz,
        X(x1) - hx, y, Z(z1) - hz, X(x1) + hx, y, Z(z1) + hz
      );
      addTag(txt, (x0 + x1) / 2, (z0 + z1) / 2, lv, 'size', 'hf-dm');
    };

    for (const r of rooms) {
      if (opts.original && r.lv === 1) continue;
      const [x0, x1, z0, z1] = r.r;
      dim(r.lv, x0 + 0.3, z0 + 1.3, x1 - 0.3, z0 + 1.3, ftin(x1 - x0));
      dim(r.lv, x0 + 1.3, z0 + 0.3, x0 + 1.3, z1 - 0.3, ftin(z1 - z0));
    }

    ([0, 1] as const).forEach((lv) => {
      if (opts.original && lv) return;
      dim(lv, 0, -2.4, 30, -2.4, ftin(30));
      dim(lv, 32.4, 0, 32.4, 37, ftin(37));
    });

    for (const w of [...opts.wallsStatic, ...opts.wallsStyle]) {
      if (w.h < 4) continue;
      for (const o of w.ops) {
        if ((o.y0 ?? 0) >= 9) continue;
        const m = (o.a + o.b) / 2;
        addTag(
          `${(o.y0 ?? 0) < 0.5 ? 'D ' : 'W '}${ftin(o.b - o.a)}`,
          w.axis === 'x' ? m : w.fixed,
          w.axis === 'x' ? w.fixed : m,
          w.lv,
          'size',
          'hf-dw'
        );
      }
    }

    ([0, 1] as const).forEach((lv) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pts[lv], 3));
      const ls = new THREE.LineSegments(g, MK.dim);
      ls.renderOrder = 60;
      grp[`size${lv}`].add(ls);
    });

    for (const f of FURN) {
      if (opts.original && f[0] === 1) continue;
      addTag(f[1], (f[2] + f[3]) / 2, (f[4] + f[5]) / 2, f[0], 'furn', 'hf-fn');
    }

    const disc = new THREE.CylinderGeometry(0.55, 0.55, 0.06, 18);
    const dot = new THREE.CylinderGeometry(0.24, 0.24, 0.06, 10);
    const ring = new THREE.TorusGeometry(0.95, 0.1, 6, 20);
    const sq = new THREE.BoxGeometry(0.6, 0.08, 0.6);
    const tri = new THREE.ConeGeometry(0.42, 0.08, 3);
    const put = (geo: THREE.BufferGeometry, mat: THREE.Material, lv: number, x: number, z: number, rx = false) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, LY[lv] + 3.8, z);
      if (rx) m.rotation.x = Math.PI / 2;
      m.renderOrder = 60;
      grp[`elec${lv}`].add(m);
      return m;
    };

    for (const f of [...opts.lightsStatic, ...opts.lightsStyle]) {
      const lv = f.p.y > 10.4 ? 1 : 0;
      if (f.kind === 'down') put(f.k >= 1 ? disc : dot, f.k >= 1 ? MK.lamp : MK.spot, lv, f.p.x, f.p.z);
      if (f.kind === 'rect') {
        put(new THREE.BoxGeometry(Math.max(f.w ?? 0.3, 0.3), 0.06, Math.max(f.l ?? 0.3, 0.3)), MK.prof, lv, f.p.x, f.p.z);
      }
    }
    for (const f of [...opts.fansStatic, ...opts.fansStyle]) {
      const wp = new THREE.Vector3();
      f.getWorldPosition(wp);
      put(ring, MK.fan, wp.y > 10.4 ? 1 : 0, wp.x, wp.z, true);
    }

    const plateM = this.mats.M(0xf6f6f2, { r: 0.4 });
    [
      { arr: SWITCH, mat: MK.sw, geo: sq, isSw: true },
      { arr: SOCKET, mat: MK.so, geo: tri, isSw: false },
    ].forEach(({ arr, mat, geo, isSw }) => {
      for (const [lv, x, z, ax] of arr) {
        if (opts.original && lv) continue;
        put(geo, mat, lv, X(x), Z(z));
        const pl = new THREE.Mesh(
          new THREE.BoxGeometry(ax === 'x' ? 0.5 : 0.07, isSw ? 0.65 : 0.35, ax === 'x' ? 0.07 : 0.5),
          plateM
        );
        pl.position.set(X(x), LY[lv] + (isSw ? 4.2 : 1.3), Z(z));
        this.gLay!.add(pl);
      }
    });
  }

  public updateVisibility(viewLevel: number, layers: { size: boolean; furn: boolean; elec: boolean }): void {
    if (!this.gLay) return;
    this.gLay.children.forEach((g) => {
      const layer = g.userData.layer as 'size' | 'elec' | undefined;
      if (layer) {
        g.visible = layers[layer] && g.userData.lv === viewLevel;
      }
    });
  }

  public hideAll(): void {
    if (this.gLay) {
      this.gLay.children.forEach((g) => {
        if (g.userData.layer) g.visible = false;
      });
    }
    for (const t of this.tagEls) {
      if (t.el.style.display !== 'none') t.el.style.display = 'none';
    }
  }

  public updateLabels(
    viewLevel: number,
    layers: { size: boolean; furn: boolean; elec: boolean },
    camera: THREE.Camera,
    width: number,
    height: number
  ): void {
    for (const t of this.tagEls) {
      const show = t.lv === viewLevel && (t.layer === 'room' || layers[t.layer]);
      if (!show) {
        if (t.el.style.display !== 'none') t.el.style.display = 'none';
        continue;
      }
      this.tv.copy(t.pos).project(camera);
      if (this.tv.z > 1) {
        t.el.style.display = 'none';
        continue;
      }
      t.el.style.display = 'block';
      t.el.style.left = `${(this.tv.x * 0.5 + 0.5) * width}px`;
      t.el.style.top = `${(-this.tv.y * 0.5 + 0.5) * height}px`;
      t.el.classList.toggle('hf-show-sz', layers.size);
    }
  }

  public dispose(): void {
    if (this.gLay) this.scene.remove(this.gLay);
    this.tagEls.forEach((t) => t.el.remove());
    this.tagEls.length = 0;
  }
}
