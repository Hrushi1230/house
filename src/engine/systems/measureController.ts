import * as THREE from 'three';
import { ftin } from '@/data/houseSpec';
import type { MeasurementResult } from '@/stores/useHouseStore';

/**
 * Interactive 3D point-to-point laser tape measure anchored on mesh surfaces.
 */
export class MeasureController {
  public group: THREE.Group;
  private pointA: THREE.Vector3 | null = null;
  private markerA: THREE.Mesh;
  private markerB: THREE.Mesh;
  private lineMesh: THREE.Line;
  private lineGeo: THREE.BufferGeometry;
  private raycaster = new THREE.Raycaster();

  constructor(scene: THREE.Scene) {
    this.group = new THREE.Group();
    scene.add(this.group);

    const sphereGeo = new THREE.SphereGeometry(0.24, 16, 12);
    const matA = new THREE.MeshBasicMaterial({ color: 0xf6c453, depthTest: false });
    const matB = new THREE.MeshBasicMaterial({ color: 0x34d399, depthTest: false });

    this.markerA = new THREE.Mesh(sphereGeo, matA);
    this.markerB = new THREE.Mesh(sphereGeo.clone(), matB);
    this.markerA.renderOrder = 999;
    this.markerB.renderOrder = 999;
    this.markerA.visible = false;
    this.markerB.visible = false;
    this.group.add(this.markerA, this.markerB);

    this.lineGeo = new THREE.BufferGeometry();
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xf6c453,
      depthTest: false,
      transparent: true,
      opacity: 0.95,
    });
    this.lineMesh = new THREE.Line(this.lineGeo, lineMat);
    this.lineMesh.renderOrder = 998;
    this.lineMesh.visible = false;
    this.group.add(this.lineMesh);
  }

  public clear(): void {
    this.pointA = null;
    this.markerA.visible = false;
    this.markerB.visible = false;
    this.lineMesh.visible = false;
  }

  public pickAt(
    ndcX: number,
    ndcY: number,
    camera: THREE.Camera,
    targetGroup: THREE.Object3D
  ): MeasurementResult | null {
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    const hits = this.raycaster.intersectObject(targetGroup, true).filter((h) => h.object.visible);
    if (hits.length === 0) return null;

    const pt = hits[0].point.clone();

    if (!this.pointA || this.markerB.visible) {
      this.pointA = pt;
      this.markerA.position.copy(pt);
      this.markerA.visible = true;
      this.markerB.visible = false;
      this.lineMesh.visible = false;
      return null;
    }

    const pA = this.pointA;
    this.markerB.position.copy(pt);
    this.markerB.visible = true;
    this.lineGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([pA.x, pA.y, pA.z, pt.x, pt.y, pt.z], 3)
    );
    this.lineMesh.visible = true;

    const feet = Number(pA.distanceTo(pt).toFixed(2));
    return {
      feet,
      ftIn: ftin(feet),
      mm: Math.round(feet * 304.8),
      from: [Number(pA.x.toFixed(2)), Number(pA.y.toFixed(2)), Number(pA.z.toFixed(2))],
      to: [Number(pt.x.toFixed(2)), Number(pt.y.toFixed(2)), Number(pt.z.toFixed(2))],
    };
  }

  public dispose(): void {
    this.markerA.geometry.dispose();
    (this.markerA.material as THREE.Material).dispose();
    this.markerB.geometry.dispose();
    (this.markerB.material as THREE.Material).dispose();
    this.lineGeo.dispose();
    (this.lineMesh.material as THREE.Material).dispose();
    this.group.parent?.remove(this.group);
  }
}
