import * as THREE from 'three';
import { EYE_HEIGHT as EYE, toWorldX as X, toWorldZ as Z } from '@/data/houseSpec';
import { TOUR_WAYPOINTS as WP } from '@/data/tourWaypoints';
import type { ColliderBox } from '@/engine/types';

function cr(p0: number, p1: number, p2: number, p3: number, s: number): number {
  const s2 = s * s;
  const s3 = s2 * s;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * s +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * s2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * s3)
  );
}

export class TourController {
  public tourSeg: number[] = [];
  public tourTotal = 0;
  public tourTime = 0;
  public scrollTarget = 0;
  public paused = false;
  public dolly = false;
  public curCap = '';

  constructor() {
    let c = 0;
    WP.forEach((w) => {
      c += (w.t ?? 2) * 0.66;
      this.tourSeg.push(c);
    });
    this.tourTotal = c;
  }

  public sampleTour(t: number): { p: THREE.Vector3; l: THREE.Vector3; seg: number } {
    let i = 1;
    while (i < WP.length - 1 && this.tourSeg[i] < t) i++;
    const t0 = this.tourSeg[i - 1];
    const t1 = this.tourSeg[i];
    const s = Math.max(0, Math.min(1, (t - t0) / Math.max(0.001, t1 - t0)));
    const ease = s * s * (3 - 2 * s) * 0.35 + s * 0.65;
    const idx = [Math.max(0, i - 2), i - 1, i, Math.min(WP.length - 1, i + 1)];
    const out = { p: new THREE.Vector3(), l: new THREE.Vector3(), seg: i };

    (['p', 'l'] as const).forEach((k) => {
      for (let a = 0; a < 3; a++) {
        const v = cr(WP[idx[0]][k][a], WP[idx[1]][k][a], WP[idx[2]][k][a], WP[idx[3]][k][a], ease);
        if (k === 'p') {
          if (a === 0) out.p.x = X(v);
          else if (a === 1) out.p.z = Z(v);
          else out.p.y = v;
        } else {
          if (a === 0) out.l.x = X(v);
          else if (a === 1) out.l.z = Z(v);
          else out.l.y = v;
        }
      }
    });
    return out;
  }

  public step(
    dt: number,
    mode: 'tour' | 'scroll',
    camera: THREE.PerspectiveCamera,
    onDollyChange: (doll: boolean) => void,
    onChapterChange: (cap: string) => void
  ): { progress: number; ended: boolean; showTitle: boolean; titleOpacity: number } {
    if (mode === 'scroll') {
      this.tourTime += (this.scrollTarget - this.tourTime) * Math.min(1, dt * 4.5);
    } else if (!this.paused) {
      this.tourTime = Math.min(this.tourTotal, this.tourTime + dt);
    }

    const s = this.sampleTour(this.tourTime);
    const dl = !!WP[s.seg].doll;
    if (dl !== this.dolly) {
      this.dolly = dl;
      onDollyChange(dl);
    }

    const bobp = this.tourTime * 6.2;
    s.p.y += Math.sin(bobp) * 0.03;
    s.p.x += Math.cos(bobp * 0.5) * 0.02;
    camera.position.copy(s.p);
    camera.lookAt(s.l);

    let cap = '';
    for (let k = s.seg; k >= 0; k--) {
      if (WP[k].cap) {
        cap = WP[k].cap as string;
        break;
      }
    }
    if (cap !== this.curCap) {
      this.curCap = cap;
      onChapterChange(cap);
    }

    const ended = mode === 'tour' && this.tourTime >= this.tourTotal;
    if (ended) this.paused = true;

    return {
      progress: this.tourTotal > 0 ? this.tourTime / this.tourTotal : 0,
      ended,
      showTitle: this.tourTime < 4.2,
      titleOpacity: Math.min(1, Math.max(0, (4.2 - this.tourTime) / 1.5)),
    };
  }

  public jumpToNextChapter(): void {
    for (let k = 0; k < WP.length; k++) {
      if (WP[k].cap && this.tourSeg[k] - (WP[k].t ?? 2) * 0.66 > this.tourTime + 0.3) {
        this.tourTime = this.tourSeg[k] - (WP[k].t ?? 2) * 0.66;
        this.scrollTarget = this.tourTime;
        break;
      }
    }
  }

  public jumpToChapter(cap: string): void {
    const k = WP.findIndex((w) => w.cap === cap);
    if (k >= 0) {
      const target = Math.min(this.tourTotal, this.tourSeg[k] + 0.05);
      this.scrollTarget = target;
      this.tourTime = target;
    }
  }

  public validateTourPath(colStatic: ColliderBox[], colStyle: ColliderBox[]): Array<[number, number, number, string | number]> {
    const bad: Array<[number, number, number, string | number]> = [];
    const lvOf = (y: number) => {
      const f = y - EYE;
      return f > 15.7 ? 2 : f > 5.2 ? 1 : 0;
    };
    for (let t = 0; t < this.tourTotal; t += 0.1) {
      const s = this.sampleTour(t);
      const x = s.p.x + 15;
      const z = s.p.z + 18.5;
      const y = s.p.y;
      if (WP[s.seg].doll) continue;
      if (z > 42 || x < -1 || x > 31 || z < -1) continue;
      const inStair = x > 7.2 && x < 14 && z > 26.5 && z < 33.5;
      if (inStair && x > 10.2 && x < 11.1) bad.push([+t.toFixed(1), +x.toFixed(1), +z.toFixed(1), 'centre wall']);
      // Roof parapet/obstacles are max ~3.5 ft high (y <= 24.5); aerial flyout above y >= 25.5 clears them
      const lv = lvOf(y);
      if (lv === 2 && y >= 25.5) continue;
      for (const arr of [colStatic, colStyle]) {
        for (const c of arr) {
          if (c.l !== lv && c.l !== 9) continue;
          if (x > c.x0 - 0.25 && x < c.x1 + 0.25 && z > c.z0 - 0.25 && z < c.z1 + 0.25) {
            bad.push([+t.toFixed(1), +x.toFixed(1), +z.toFixed(1), lv]);
          }
        }
      }
    }
    return bad;
  }
}
