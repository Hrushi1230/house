import * as THREE from 'three';
import type { SceneLightFixture } from '@/engine/types';

const BASE = { room: 62, down: 130, rect: 6 };

export class LightPool {
  private pool: {
    room: THREE.PointLight[];
    down: THREE.SpotLight[];
    rect: THREE.RectAreaLight[];
  };
  private fxAll: {
    room: SceneLightFixture[];
    down: SceneLightFixture[];
    rect: SceneLightFixture[];
  } = { room: [], down: [], rect: [] };
  private shadowF: SceneLightFixture | null = null;
  public dirty = true;
  public lightScale = 1;

  constructor(scene: THREE.Scene) {
    this.pool = { room: [], down: [], rect: [] };
    for (let i = 0; i < 7; i++) {
      const l = new THREE.PointLight(0xffd9a8, 0, 30, 2);
      scene.add(l);
      this.pool.room.push(l);
    }
    const shadowRoom = this.pool.room[0];
    shadowRoom.castShadow = true;
    shadowRoom.shadow.mapSize.set(512, 512);
    shadowRoom.shadow.camera.near = 0.4;
    shadowRoom.shadow.camera.far = 30;
    shadowRoom.shadow.bias = -0.008;
    shadowRoom.shadow.normalBias = 0.06;

    for (let i = 0; i < 6; i++) {
      const l = new THREE.SpotLight(0xffe2b4, 0, 20, 0.95, 0.85, 1.7);
      scene.add(l);
      scene.add(l.target);
      this.pool.down.push(l);
    }

    for (let i = 0; i < 3; i++) {
      const l = new THREE.RectAreaLight(0xfff2dc, 0, 1, 1);
      l.rotation.set(-Math.PI / 2, 0, 0);
      scene.add(l);
      this.pool.rect.push(l);
    }
  }

  public update(
    cameraPos: THREE.Vector3,
    lightsStatic: SceneLightFixture[],
    lightsStyle: SceneLightFixture[],
    curIL: number,
    extK: number
  ): void {
    if (this.dirty) {
      this.fxAll = { room: [], down: [], rect: [] };
      for (const f of lightsStatic.concat(lightsStyle)) {
        this.fxAll[f.kind].push(f);
      }
      this.dirty = false;
      this.shadowF = null;
    }

    for (const kind of ['room', 'down', 'rect'] as const) {
      const arr = this.fxAll[kind];
      for (const f of arr) {
        const dy = Math.max(0, Math.abs(f.p.y - cameraPos.y) - 4.5) * 2.5;
        f.d = Math.hypot(f.p.x - cameraPos.x, f.p.z - cameraPos.z, dy);
      }
      arr.sort((a, b) => (a.d ?? 0) - (b.d ?? 0));

      let list = arr;
      if (kind === 'room' && arr.length) {
        if (!this.shadowF || (arr[0] !== this.shadowF && (arr[0].d ?? 0) < (this.shadowF.d ?? 0) * 0.78)) {
          this.shadowF = arr[0];
        }
        list = [this.shadowF, ...arr.filter((f) => f !== this.shadowF)];
      }

      const poolArr = this.pool[kind];
      const K = poolArr.length;
      const D = arr.length > K ? (arr[K].d ?? 1) : arr.length ? (arr[arr.length - 1].d ?? 0) * 1.4 + 2 : 1;
      const d0 = arr.length ? (arr[0].d ?? 0) : 0;

      for (let i = 0; i < K; i++) {
        const f = list[i];
        const l = poolArr[i];
        if (!f) {
          l.intensity = 0;
          continue;
        }
        const w = Math.max(0, Math.min(1, ((D - (f.d ?? 0)) / Math.max(0.001, D - d0)) * 2.2));
        l.position.copy(f.p);
        l.intensity = BASE[kind] * f.k * w * curIL * this.lightScale * (f.ext ? extK : 1);
        if (kind === 'down') {
          (l as THREE.SpotLight).target.position.set(f.p.x, f.p.y - 6, f.p.z);
        }
        if (kind === 'rect') {
          const rect = l as THREE.RectAreaLight;
          rect.width = f.w ?? 1;
          rect.height = f.l ?? 1;
        }
      }
    }
  }
}
