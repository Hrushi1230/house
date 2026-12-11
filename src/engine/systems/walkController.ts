import * as THREE from 'three';
import { EYE_HEIGHT as EYE, GRADE_Y as GY, toWorldX as X, toWorldZ as Z } from '@/data/houseSpec';
import type { ColliderBox } from '@/engine/types';

export function collidePoint(
  x: number,
  z: number,
  lv: number,
  colStatic: ColliderBox[],
  colStyle: ColliderBox[]
): [number, number] {
  const r = 0.75;
  for (let pass = 0; pass < 2; pass++) {
    for (const arr of [colStatic, colStyle]) {
      for (const c of arr) {
        if (c.l !== lv && c.l !== 9) continue;
        const cx = Math.max(c.x0, Math.min(x, c.x1));
        const cz = Math.max(c.z0, Math.min(z, c.z1));
        const dx = x - cx;
        const dz = z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          if (d2 > 1e-8) {
            const d = Math.sqrt(d2);
            x = cx + (dx / d) * r;
            z = cz + (dz / d) * r;
          } else {
            const pl = x - c.x0;
            const pr = c.x1 - x;
            const pt = z - c.z0;
            const pb = c.z1 - z;
            const m = Math.min(pl, pr, pt, pb);
            if (m === pl) x = c.x0 - r;
            else if (m === pr) x = c.x1 + r;
            else if (m === pt) z = c.z0 - r;
            else z = c.z1 + r;
          }
        }
      }
    }
  }
  return [x, z];
}

export function stairY(x: number, z: number, fy: number): number | null {
  if (x < 7.2 || x > 14 || z < 23 || z > 37) return null;
  const c: number[] = [];
  if (z <= 26.5) c.push(0, 10.5, 21);
  else if (z <= 33.5) {
    const t = (z - 26.5) / 7;
    if (x < 10.65) c.push(5.25 * t, 10.5 + 5.25 * t);
    else c.push(5.25 + 5.25 * (1 - t), 15.75 + 5.25 * (1 - t));
  } else c.push(5.25, 15.75);

  let best = c[0];
  for (const v of c) {
    if (Math.abs(v - fy) < Math.abs(best - fy)) best = v;
  }
  return best;
}

export function floorY(x: number, z: number, fy: number): number {
  const s = stairY(x, z, fy);
  if (s !== null) return s;
  if (fy > 15.7) return 21;
  if (fy > 5.2) return 10.5;
  return x > -1 && x < 31 && z > -1 && z < 42.5 ? 0 : GY;
}

export class WalkController {
  public x = 4.5;
  public z = 52;
  public y = GY + EYE;
  public yaw = 0;
  public pitch = 0;
  public started = false;
  public keys: Record<string, boolean> = {};
  public touchMove = { forward: 0, strafe: 0 };
  public touchLook = { yawDelta: 0, pitchDelta: 0 };

  public resetDefault(): void {
    this.x = 4.5;
    this.z = 52;
    this.y = GY + EYE;
    this.yaw = 0;
    this.pitch = 0;
    this.started = true;
  }

  public teleport(x: number, z: number, lv: 0 | 1 | 2): void {
    this.x = x;
    this.z = z;
    this.y = (lv === 2 ? 21 : lv ? 10.5 : x > -1 && x < 31 && z < 42 ? 0 : GY) + EYE;
    this.yaw = lv || z > 41 ? 0 : z < 30 ? Math.PI / 2 : 0;
    this.pitch = 0;
    this.started = true;
  }

  public step(
    dt: number,
    camera: THREE.PerspectiveCamera,
    colStatic: ColliderBox[],
    colStyle: ColliderBox[]
  ): void {
    if (this.keys.ArrowLeft || this.keys.KeyQ) this.yaw += 1.7 * dt;
    if (this.keys.ArrowRight || this.keys.KeyE) this.yaw -= 1.7 * dt;
    if (this.touchLook.yawDelta || this.touchLook.pitchDelta) {
      this.yaw -= this.touchLook.yawDelta;
      this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch - this.touchLook.pitchDelta));
      this.touchLook.yawDelta = 0;
      this.touchLook.pitchDelta = 0;
    }

    const sp = this.keys.ShiftLeft || this.keys.ShiftRight ? 11 : 5.2;
    const f =
      (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) -
      (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) +
      this.touchMove.forward;
    const s = (this.keys.KeyD ? 1 : 0) - (this.keys.KeyA ? 1 : 0) + this.touchMove.strafe;

    const fxv = -Math.sin(this.yaw);
    const fzv = -Math.cos(this.yaw);
    const rxv = Math.cos(this.yaw);
    const rzv = -Math.sin(this.yaw);

    let nx = this.x + (fxv * f + rxv * s) * sp * dt;
    let nz = this.z + (fzv * f + rzv * s) * sp * dt;
    const fy = this.y - EYE;
    const lv = fy > 15.7 ? 2 : fy > 5.2 ? 1 : 0;

    [nx, nz] = collidePoint(nx, nz, lv, colStatic, colStyle);
    this.x = Math.max(-60, Math.min(90, nx));
    this.z = Math.max(-60, Math.min(100, nz));

    const ty = floorY(this.x, this.z, fy) + EYE;
    this.y += (ty - this.y) * Math.min(1, dt * 12);

    const bob = f || s ? Math.sin(performance.now() / 170) * 0.045 * (sp > 8 ? 1.5 : 1) : 0;
    camera.position.set(X(this.x), this.y + bob, Z(this.z));
    camera.rotation.set(this.pitch, this.yaw, 0);
  }
}
