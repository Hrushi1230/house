import * as THREE from 'three';

export interface ColliderBox {
  l: number; // floor level 0, 1, 2, or 9 (all levels)
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface WallOpening {
  a: number;
  b: number;
  y0?: number;
  y1: number;
  noMull?: boolean;
  skipWin?: boolean;
}

export interface WallSegmentRecord {
  lv: number;
  axis: 'x' | 'z';
  fixed: number;
  a: number;
  b: number;
  thk: number;
  h: number;
  ops: WallOpening[];
}

export interface SceneLightFixture {
  kind: 'room' | 'down' | 'rect';
  p: THREE.Vector3;
  k: number;
  w?: number;
  l?: number;
  ext?: number;
  d?: number;
}

export interface FloatingTagItem {
  el: HTMLDivElement;
  lv: number;
  layer: 'room' | 'size' | 'furn' | 'elec';
  pos: THREE.Vector3;
}
