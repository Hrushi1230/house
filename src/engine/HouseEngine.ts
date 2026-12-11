import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import {
  EYE_HEIGHT as EYE,
  GRADE_Y as GY,
  GROUND_SLAB_TOP as GH,
  type LayoutVariant,
} from '@/data/houseSpec';
import { computeSunMetrics } from '@/data/researchMetrics';
import type { StyleSpec } from '@/data/stylesCatalog';
import type { CameraPreset, ExploreMode, MeasurementResult } from '@/stores/useHouseStore';
import { BuildContext } from './builders/geometryHelpers';
import {
  buildStaticGround,
  buildStyleGeometry,
  type StaticGroundHandles,
  type StyleGroupsHandles,
} from './builders/houseFloorsBuilder';
import { buildSite, type SiteHandles } from './builders/siteBuilder';
import { MaterialRegistry } from './materials/materialRegistry';
import { LayerOverlay } from './systems/layerOverlay';
import { LightPool } from './systems/lightPool';
import { MeasureController } from './systems/measureController';
import { GradeShader, SolarSystem } from './systems/solarSystem';
import { TourController } from './systems/tourController';
import { WalkController } from './systems/walkController';

const CAMERA_PRESETS: Record<CameraPreset, { p: [number, number, number]; t: [number, number, number] }> = {
  front: { p: [-1, 15, 70], t: [0, 11, 4] },
  corner: { p: [52, 30, 74], t: [0, 10, 4] },
  low: { p: [18, 5, 66], t: [-2, 12, 8] },
  right: { p: [98, 22, 12], t: [0, 10, 4] },
  left: { p: [-90, 24, 28], t: [0, 10, 4] },
  back: { p: [-50, 30, -84], t: [0, 10, 0] },
  top: { p: [0, 92, 26], t: [0, 6, 4] },
};

export interface HouseEngineCallbacks {
  onChapterChange?: (cap: string) => void;
  onTourProgress?: (progress: number, ended: boolean) => void;
  onSunTimelapseTick?: (hour: number) => void;
  onPathTraceProgress?: (status: { active: boolean; samples: number; maxSamples: number; compiling: boolean; message: string }) => void;
  onMeasurement?: (m: MeasurementResult | null) => void;
}

export class HouseEngine {
  private container: HTMLElement;
  private labelsHost: HTMLElement;
  private callbacks: HouseEngineCallbacks;

  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public controls: OrbitControls;
  private composer: EffectComposer;
  private gtao: GTAOPass;
  private bloom: UnrealBloomPass;
  private grade: ShaderPass;
  private pmrem: THREE.PMREMGenerator;
  private roomEnv: THREE.Texture;

  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private world: THREE.Group;

  private mats: MaterialRegistry;
  private ctx: BuildContext;
  private site: SiteHandles;
  private staticGround: StaticGroundHandles;
  private primaryHandles: StyleGroupsHandles | null = null;
  private compareHandles: StyleGroupsHandles | null = null;
  private compareCtx: BuildContext | null = null;

  private solar: SolarSystem;
  private lightPool: LightPool;
  public walk: WalkController;
  public tour: TourController;
  private layersOverlay: LayerOverlay;
  private measure: MeasureController;

  private rafId: number | null = null;
  private disposed = false;
  private lastTime = performance.now();
  private fpsAcc = 0;
  private fpsN = 0;
  private expK = 1;

  // Dynamic runtime state synced from Zustand
  public mode: ExploreMode = 'orbit';
  public fxOn = true;
  public explodeFactor = 0;
  public measureMode = false;
  public sitePropsVisible = false;
  public compoundWallVisible = true;
  public currentStyle: StyleSpec;
  public compareStyle: StyleSpec | null = null;
  public compareMode = false;
  public compareSplit = 0.5;
  public layoutVariant: LayoutVariant = 'canonical';
  public sunHour = 16;
  public season: -1 | 0 | 1 = 0;
  public sunTimelapse = false;
  public showSunArc = true;
  public layersState = { size: false, furn: false, elec: false };
  private dragging = false;
  private pointerLocked = false;
  private downPos = { x: 0, y: 0 };
  private wheelListener: (e: WheelEvent) => void;
  private keydownListener: (e: KeyboardEvent) => void;
  private keyupListener: (e: KeyboardEvent) => void;
  private pointerDownListener: (e: PointerEvent) => void;
  private canvasPointerUpListener: (e: PointerEvent) => void;
  private pointerUpListener: () => void;
  private pointerMoveListener: (e: PointerEvent) => void;
  private pointerLockChangeListener: () => void;
  private resizeObserver: ResizeObserver;

  private photoSession: {
    pt: {
      samples: number;
      isCompiling?: boolean;
      renderSample: () => void;
      dispose: () => void;
    };
    hidden: THREE.Object3D[];
    saved: { env: THREE.Texture | null; bg: THREE.Texture | THREE.Color | null; tm: THREE.ToneMapping };
    env: THREE.Texture;
    glowSaved: number[];
    max: number;
  } | null = null;

  private videoSession: {
    recorder: MediaRecorder;
    stream: MediaStream;
    chunks: BlobPart[];
    elapsed: number;
    duration: number;
    savedCam: { pos: THREE.Vector3; tgt: THREE.Vector3; mode: ExploreMode; ctrlEnabled: boolean };
    onProgress?: (p: number) => void;
    onDone?: () => void;
  } | null = null;

  constructor(
    container: HTMLElement,
    labelsHost: HTMLElement,
    initialStyle: StyleSpec,
    callbacks: HouseEngineCallbacks = {}
  ) {
    this.container = container;
    this.labelsHost = labelsHost;
    this.callbacks = callbacks;
    this.currentStyle = initialStyle;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xdbe8f4, 420, 1100);
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.roomEnv = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    RectAreaLightUniformsLib.init();

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.15, 1500);
    this.camera.rotation.order = 'XYZ';
    this.camera.position.set(52, 30, 74);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2.01;
    this.controls.target.set(0, 10, 4);
    this.controls.update();

    this.composer = new EffectComposer(
      this.renderer,
      new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 })
    );
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.gtao = new GTAOPass(this.scene, this.camera, w, h);
    this.gtao.output = GTAOPass.OUTPUT.Default;
    this.gtao.updateGtaoMaterial({
      radius: 3.2,
      distanceExponent: 1.3,
      thickness: 2,
      scale: 1.3,
      samples: 10,
      distanceFallOff: 1,
      screenSpaceRadius: false,
    });
    this.gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1, rings: 2, samples: 12 });
    this.composer.addPass(this.gtao);
    // Keep bloom crisp and strictly reserved for night interior/exterior light fixtures
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.0, 0.2, 1.9);
    this.bloom.enabled = false;
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);

    this.hemi = new THREE.HemisphereLight(0xdfeeff, 0x7a8a60, 0.5);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
    this.sun.position.set(60, 85, 90);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    const sc = this.sun.shadow.camera;
    sc.left = -38;
    sc.right = 38;
    sc.top = 38;
    sc.bottom = -38;
    sc.near = 10;
    sc.far = 320;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun);

    this.world = new THREE.Group();
    this.scene.add(this.world);

    this.mats = new MaterialRegistry(this.roomEnv);
    this.ctx = new BuildContext(this.mats);
    this.site = buildSite(this.scene, this.mats);
    this.staticGround = buildStaticGround(this.ctx, this.world);
    this.solar = new SolarSystem(this.scene, this.pmrem);
    this.lightPool = new LightPool(this.scene);
    this.walk = new WalkController();
    this.tour = new TourController();
    this.layersOverlay = new LayerOverlay(this.scene, this.labelsHost, this.mats);
    this.measure = new MeasureController(this.scene);

    this.rebuildPrimaryStyle(initialStyle, this.layoutVariant, false);
    this.applySolar(true);
    this.applyModeVisibility();

    // Event bindings
    this.wheelListener = (e: WheelEvent) => {
      if (this.mode !== 'scroll') return;
      if ((e.target as HTMLElement)?.closest('[data-ui-scroll-guard]')) return;
      e.preventDefault();
      this.tour.scrollTarget = Math.max(0, Math.min(this.tour.tourTotal, this.tour.scrollTarget + e.deltaY * 0.011));
    };
    window.addEventListener('wheel', this.wheelListener, { passive: false });

    this.keydownListener = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'SELECT') return;
      this.walk.keys[e.code] = true;
      if (this.mode === 'scroll') {
        const deltaMap: Record<string, number> = {
          ArrowDown: 1.5,
          ArrowUp: -1.5,
          PageDown: 7,
          PageUp: -7,
          ArrowRight: 1.5,
          ArrowLeft: -1.5,
        };
        if (deltaMap[e.code]) {
          this.tour.scrollTarget = Math.max(0, Math.min(this.tour.tourTotal, this.tour.scrollTarget + deltaMap[e.code]));
          e.preventDefault();
        }
        if (e.code === 'Home') this.tour.scrollTarget = 0;
        if (e.code === 'End') this.tour.scrollTarget = this.tour.tourTotal;
      }
      if (this.mode === 'tour') {
        if (e.code === 'Space') {
          this.toggleTourPause();
          e.preventDefault();
        }
        if (e.code === 'KeyN') this.tour.jumpToNextChapter();
      }
    };
    window.addEventListener('keydown', this.keydownListener);

    this.keyupListener = (e: KeyboardEvent) => {
      this.walk.keys[e.code] = false;
    };
    window.addEventListener('keyup', this.keyupListener);

    this.pointerDownListener = (e: PointerEvent) => {
      this.dragging = true;
      this.downPos = { x: e.clientX, y: e.clientY };
      if (this.mode === 'walk' && this.renderer.domElement.requestPointerLock && e.pointerType === 'mouse') {
        try {
          const pr = this.renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
          if (pr && pr.catch) pr.catch(() => {});
        } catch {
          // ignore
        }
      }
    };
    this.renderer.domElement.addEventListener('pointerdown', this.pointerDownListener);

    this.canvasPointerUpListener = (e: PointerEvent) => {
      if (!this.measureMode || e.button !== 0 || this.photoSession) return;
      const distMoved = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y);
      if (distMoved > 5) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const res = this.measure.pickAt(ndcX, ndcY, this.camera, this.world);
      this.callbacks.onMeasurement?.(res);
    };
    this.renderer.domElement.addEventListener('pointerup', this.canvasPointerUpListener);

    this.pointerUpListener = () => {
      this.dragging = false;
    };
    window.addEventListener('pointerup', this.pointerUpListener);

    this.pointerLockChangeListener = () => {
      this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    };
    document.addEventListener('pointerlockchange', this.pointerLockChangeListener);

    this.pointerMoveListener = (e: PointerEvent) => {
      if (this.mode !== 'walk') return;
      if (this.dragging || this.pointerLocked) {
        this.walk.yaw -= (e.movementX || 0) * 0.0032;
        this.walk.pitch = Math.max(-1.3, Math.min(1.3, this.walk.pitch - (e.movementY || 0) * 0.0032));
      }
    };
    window.addEventListener('pointermove', this.pointerMoveListener);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.startLoop();
  }

  private disposeGroupHierarchy(root: THREE.Object3D): void {
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        (o as THREE.Mesh).geometry.dispose();
      }
    });
  }

  public rebuildPrimaryStyle(style: StyleSpec, layoutVariant: LayoutVariant, animateReveal = true): void {
    this.currentStyle = style;
    this.layoutVariant = layoutVariant;
    if (this.primaryHandles) {
      this.world.remove(this.primaryHandles.styleRoot);
      this.disposeGroupHierarchy(this.primaryHandles.styleRoot);
    }

    this.primaryHandles = buildStyleGeometry(
      this.ctx,
      style,
      layoutVariant,
      this.world,
      this.staticGround.gStairUp
    );
    this.lightPool.dirty = true;

    this.layersOverlay.rebuild({
      original: !!style.original,
      layoutVariant,
      wallsStatic: this.ctx.wallsStatic,
      wallsStyle: this.ctx.wallsStyle,
      lightsStatic: this.ctx.lightsStatic,
      lightsStyle: this.ctx.lightsStyle,
      fansStatic: this.ctx.fansStatic,
      fansStyle: this.ctx.fansStyle,
    });

    if (animateReveal && this.primaryHandles && !style.original) {
      const topG = this.primaryHandles.topG;
      const basePosY = topG.position.y;
      topG.position.y = basePosY - 1.4;
      gsap.to(topG.position, {
        y: basePosY,
        duration: 0.65,
        ease: 'power3.out',
      });
    }

    this.applyExplodeImmediate(this.explodeFactor);
    this.applyModeVisibility();
    this.applySolar(false);
  }

  public setCompareStyle(compareMode: boolean, style: StyleSpec | null): void {
    this.compareMode = compareMode;
    this.compareStyle = style;
    if (this.compareHandles) {
      this.world.remove(this.compareHandles.styleRoot);
      this.disposeGroupHierarchy(this.compareHandles.styleRoot);
      this.compareHandles = null;
      this.compareCtx = null;
    }

    if (compareMode && style) {
      this.compareCtx = new BuildContext(this.mats);
      const dummyStair = new THREE.Group();
      this.compareHandles = buildStyleGeometry(this.compareCtx, style, this.layoutVariant, this.world, dummyStair);
      this.compareHandles.styleRoot.visible = false;
      this.applyExplodeImmediate(this.explodeFactor);
      this.applyModeVisibility();
    }
  }

  public setExplodeFactor(factor: number): void {
    gsap.to(this, {
      explodeFactor: factor,
      duration: 0.45,
      ease: 'power2.out',
      onUpdate: () => this.applyExplodeImmediate(this.explodeFactor),
    });
  }

  private applyExplodeImmediate(f: number): void {
    const sg = this.staticGround;
    const gY = f * 1.4;
    [sg.gIn, sg.gFloor, sg.gFurn, sg.gStair, sg.gCeil].forEach((g) => {
      g.position.y = gY;
    });
    sg.gBase.position.y = f * 5.6;
    sg.gStairUp.position.y = f * 9.8;

    [this.primaryHandles, this.compareHandles].forEach((h) => {
      if (!h) return;
      h.gExtG.position.y = gY;
      h.gSkin.position.y = gY;
      h.up.position.y = GH + f * 9.8;
      h.topG.position.y = f * 2.2;
      h.topG.position.z = f * 2.8;
      h.fx.position.y = f * 2.2;
      h.fx.position.z = f * 2.8;
      h.roofG.position.y = f * 7.5;
    });
    this.syncPropsVisibility();
  }

  public setMode(mode: ExploreMode): void {
    this.mode = mode;
    this.controls.enabled = mode === 'orbit' || mode === 'plan1' || mode === 'plan2';
    this.camera.fov = mode === 'tour' ? 54 : mode === 'walk' ? 70 : mode === 'scroll' ? 58 : 40;
    this.camera.updateProjectionMatrix();

    if (mode === 'tour') {
      this.tour.tourTime = 0;
      this.tour.paused = false;
      this.tour.curCap = '';
    }
    if (mode === 'walk') {
      if (!this.walk.started) this.walk.resetDefault();
      this.camera.rotation.order = 'YXZ';
    }
    if (mode === 'orbit') {
      this.camera.rotation.order = 'XYZ';
      this.animateCameraTo([52, 30, 74], [0, 10, 4]);
    }
    if (mode === 'plan1' || mode === 'plan2') {
      this.camera.rotation.order = 'XYZ';
      this.animateCameraTo([0, 92, 26], [0, 6, 4]);
    }
    if (mode !== 'scroll' && mode !== 'tour' && this.tour.dolly) {
      this.tour.dolly = false;
    }
    this.applyModeVisibility();
  }

  public animateCameraPreset(preset: CameraPreset): void {
    const cfg = CAMERA_PRESETS[preset];
    const f = Math.max(1, 1.45 / this.camera.aspect);
    const p: [number, number, number] = [
      cfg.t[0] + (cfg.p[0] - cfg.t[0]) * f,
      cfg.t[1] + (cfg.p[1] - cfg.t[1]) * f,
      cfg.t[2] + (cfg.p[2] - cfg.t[2]) * f,
    ];
    this.animateCameraTo(p, cfg.t);
  }

  private animateCameraTo(pos: [number, number, number], target: [number, number, number]): void {
    gsap.killTweensOf(this.camera.position);
    gsap.killTweensOf(this.controls.target);
    gsap.to(this.camera.position, {
      x: pos[0],
      y: pos[1],
      z: pos[2],
      duration: 0.9,
      ease: 'power3.inOut',
    });
    gsap.to(this.controls.target, {
      x: target[0],
      y: target[1],
      z: target[2],
      duration: 0.9,
      ease: 'power3.inOut',
      onUpdate: () => this.controls.update(),
    });
  }

  public applyModeVisibility(): void {
    const p2 = this.mode === 'plan2' || this.tour.dolly;
    const p1 = this.mode === 'plan1';
    const ext = !p1 && !p2;

    const sg = this.staticGround;
    sg.gBase.visible = !p1;
    sg.gStairUp.visible = !p1 && !this.currentStyle.original;
    sg.gCeil.visible = ext;
    sg.gIn.scale.y = p1 ? 0.34 : 1;

    [this.primaryHandles, this.compareHandles].forEach((h, idx) => {
      if (!h) return;
      const st = idx === 0 ? this.currentStyle : this.compareStyle;
      h.up.visible = !p1;
      h.shell.scale.y = p2 ? 0.34 : 1;
      h.wins.visible = ext;
      h.roofG.visible = !!(ext || st?.original);
      h.topG.visible = ext;
      h.ceilU.visible = ext;
      h.gSkin.visible = !p1;
      h.gExtG.scale.y = p1 ? 0.34 : 1;
    });

    const vl = this.viewLevel();
    this.layersOverlay.updateVisibility(vl, this.layersState);
    this.syncPropsVisibility();
  }

  private syncPropsVisibility(): void {
    const assembled = this.explodeFactor < 0.05 && !this.photoSession;
    this.site.drivewayPropsGroup.visible = this.sitePropsVisible && assembled;
    this.site.roofPropsGroup.visible =
      this.sitePropsVisible &&
      assembled &&
      !this.currentStyle.original &&
      this.mode !== 'plan1' &&
      this.mode !== 'plan2' &&
      !this.tour.dolly;
    this.site.updateCompoundWall(
      this.currentStyle,
      this.compoundWallVisible &&
        assembled &&
        this.mode !== 'plan1' &&
        this.mode !== 'plan2' &&
        !this.tour.dolly
    );
  }

  public setCompoundWallVisible(on: boolean): void {
    this.compoundWallVisible = on;
    this.syncPropsVisibility();
  }

  public setSitePropsVisible(on: boolean): void {
    this.sitePropsVisible = on;
    this.syncPropsVisibility();
  }

  public setMeasureMode(on: boolean): void {
    this.measureMode = on;
    this.renderer.domElement.style.cursor = on ? 'crosshair' : 'default';
    if (!on) this.measure.clear();
  }

  public clearMeasurements(): void {
    this.measure.clear();
  }

  public downloadSnapshot(): void {
    if (this.photoSession) {
      this.savePhotoRender();
      return;
    }
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const targetW = Math.min(2560, Math.round(w * 2));
    const targetH = Math.round((targetW * h) / w);

    this.renderer.setSize(targetW, targetH, false);
    this.composer.setSize(targetW, targetH);
    this.lightPool.update(this.camera.position, this.ctx.lightsStatic, this.ctx.lightsStyle, this.solar.curIL, this.solar.extK);
    if (this.fxOn) this.composer.render();
    else this.renderer.render(this.scene, this.camera);

    const a = document.createElement('a');
    a.href = this.renderer.domElement.toDataURL('image/png');
    a.download = `house_${this.currentStyle.slug}_hires.png`;
    a.click();

    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
  }

  public generateFourHourContactSheet(): { dataUrl: string; styleName: string } {
    const prev = {
      sunHour: this.sunHour,
      season: this.season,
      pos: this.camera.position.clone(),
      quat: this.camera.quaternion.clone(),
      fov: this.camera.fov,
      w: Math.max(1, this.container.clientWidth),
      h: Math.max(1, this.container.clientHeight),
      exp: this.renderer.toneMappingExposure,
    };

    const panelW = 940;
    const panelH = 540;
    this.camera.clearViewOffset();
    this.camera.aspect = panelW / panelH;
    this.camera.fov = 40;
    this.camera.position.set(54, 29, 76);
    this.camera.lookAt(0, 10, 4);
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(panelW, panelH, false);
    this.composer.setSize(panelW, panelH);

    const slots = [
      { hr: 9.0, title: '09:00 AM · Morning East Sun' },
      { hr: 12.5, title: '12:30 PM · Zenith Overhead' },
      { hr: 16.0, title: '04:00 PM · 21°N West Glare Peak' },
      { hr: 18.25, title: '06:15 PM · Blue-Hour Dusk Lighting' },
    ];

    const board = document.createElement('canvas');
    board.width = 1960;
    board.height = 1230;
    const g = board.getContext('2d');
    if (g) {
      g.fillStyle = '#0b0d10';
      g.fillRect(0, 0, board.width, board.height);
      g.fillStyle = '#f5f2eb';
      g.font = 'bold 30px Georgia, serif';
      g.fillText(`${this.currentStyle.name} — 21°N Solar & Dusk Study`, 32, 46);
      g.fillStyle = '#c9a45c';
      g.font = '18px monospace';
      g.fillText(
        `30×37 ft West-Facing · Season: ${prev.season === 1 ? 'Summer Solstice' : prev.season === -1 ? 'Winter Solstice' : 'Equinox'} · Generated Studio Board`,
        32,
        74
      );
    }

    slots.forEach((slot, idx) => {
      this.sunHour = slot.hr;
      this.applySolar(true);
      this.lightPool.update(
        this.camera.position,
        this.ctx.lightsStatic,
        this.ctx.lightsStyle,
        this.solar.curIL,
        this.solar.extK
      );
      this.renderer.toneMappingExposure = this.solar.curT.exp;
      if (this.fxOn) this.composer.render();
      else this.renderer.render(this.scene, this.camera);

      if (g) {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const dx = 28 + col * (panelW + 24);
        const dy = 96 + row * (panelH + 24);
        g.drawImage(this.renderer.domElement, dx, dy, panelW, panelH);

        // Dark top label pill on quadrant
        g.fillStyle = 'rgba(11, 13, 16, 0.82)';
        g.fillRect(dx + 14, dy + 14, 410, 42);
        g.strokeStyle = 'rgba(201, 164, 92, 0.55)';
        g.lineWidth = 1.5;
        g.strokeRect(dx + 14, dy + 14, 410, 42);
        g.fillStyle = '#ffffff';
        g.font = 'bold 17px sans-serif';
        g.fillText(slot.title, dx + 26, dy + 40);
      }
    });

    // Restore live engine state
    this.sunHour = prev.sunHour;
    this.season = prev.season;
    this.camera.aspect = prev.w / prev.h;
    this.camera.fov = prev.fov;
    this.camera.position.copy(prev.pos);
    this.camera.quaternion.copy(prev.quat);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(prev.w, prev.h, false);
    this.composer.setSize(prev.w, prev.h);
    this.renderer.toneMappingExposure = prev.exp;
    this.applySolar(true);

    return { dataUrl: board.toDataURL('image/png'), styleName: this.currentStyle.name };
  }

  public startTurntableVideo(
    durationSec = 10,
    onProgress?: (p: number) => void,
    onDone?: () => void,
    onError?: (msg: string) => void
  ): boolean {
    if (this.videoSession || this.photoSession) return false;
    if (typeof MediaRecorder === 'undefined' || typeof this.renderer.domElement.captureStream !== 'function') {
      onError?.('Video recording (MediaRecorder) is not supported in this browser.');
      return false;
    }

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const stream = this.renderer.domElement.captureStream(30);
    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
    const savedCam = {
      pos: this.camera.position.clone(),
      tgt: this.controls.target.clone(),
      mode: this.mode,
      ctrlEnabled: this.controls.enabled,
    };

    this.mode = 'orbit';
    this.controls.enabled = false;
    this.applyModeVisibility();

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `house_${this.currentStyle.slug}_360_tour.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);

      this.camera.position.copy(savedCam.pos);
      this.controls.target.copy(savedCam.tgt);
      this.mode = savedCam.mode;
      this.controls.enabled = savedCam.ctrlEnabled;
      this.controls.update();
      const cb = onDone;
      this.videoSession = null;
      cb?.();
    };

    recorder.start(250);
    this.videoSession = {
      recorder,
      stream,
      chunks,
      elapsed: 0,
      duration: durationSec,
      savedCam,
      onProgress,
      onDone,
    };
    return true;
  }

  public stopTurntableVideo(): void {
    if (this.videoSession && this.videoSession.recorder.state !== 'inactive') {
      this.videoSession.recorder.stop();
    }
  }

  public viewLevel(): number {
    return this.mode === 'plan1' ? 0 : this.mode === 'plan2' || this.tour.dolly ? 1 : -1;
  }

  public setStructuralStacksVisible(show: boolean): void {
    this.staticGround.structStackG.visible = show;
  }

  public applySolar(regenEnv = true): void {
    this.solar.applyTime(this.sunHour, this.season, {
      scene: this.scene,
      sun: this.sun,
      hemi: this.hemi,
      mats: this.mats,
      bloom: this.bloom,
      grade: this.grade,
      dust: this.site.dust,
      regenEnv,
    });
    this.site.updateSunArc(this.sunHour, this.season, this.showSunArc && !this.photoSession);
  }

  public toggleTourPause(): void {
    if (this.tour.tourTime >= this.tour.tourTotal) {
      this.tour.tourTime = 0;
      this.tour.paused = false;
    } else {
      this.tour.paused = !this.tour.paused;
    }
  }

  public handleResize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }

  public captureView(pos: [number, number, number], tgt: [number, number, number], fov: number, doll = false): string {
    const sv = {
      p: this.camera.position.clone(),
      q: this.camera.quaternion.clone(),
      fov: this.camera.fov,
      dolly: this.tour.dolly,
    };
    this.camera.clearViewOffset();
    this.camera.fov = fov;
    this.camera.position.set(...pos);
    this.camera.lookAt(...tgt);
    this.camera.updateProjectionMatrix();
    this.tour.dolly = doll;
    this.applyModeVisibility();
    this.layersOverlay.hideAll();
    this.lightPool.update(this.camera.position, this.ctx.lightsStatic, this.ctx.lightsStyle, this.solar.curIL, this.solar.extK);
    this.composer.render();
    const url = this.renderer.domElement.toDataURL('image/jpeg', 0.92);

    this.camera.position.copy(sv.p);
    this.camera.quaternion.copy(sv.q);
    this.camera.fov = sv.fov;
    this.camera.updateProjectionMatrix();
    this.tour.dolly = sv.dolly;
    this.applyModeVisibility();
    return url;
  }

  public setLayers(layers: { size: boolean; furn: boolean; elec: boolean }): void {
    this.layersState = layers;
    this.layersOverlay.updateVisibility(this.viewLevel(), layers);
  }

  public setTouchMove(forward: number, strafe: number): void {
    this.walk.touchMove.forward = forward;
    this.walk.touchMove.strafe = strafe;
  }

  public addTouchLook(yawDelta: number, pitchDelta: number): void {
    this.walk.touchLook.yawDelta += yawDelta;
    this.walk.touchLook.pitchDelta += pitchDelta;
  }

  public async startPhotoRender(): Promise<void> {
    if (this.photoSession) return;
    this.callbacks.onPathTraceProgress?.({
      active: true,
      samples: 0,
      maxSamples: 400,
      compiling: true,
      message: 'Building BVH acceleration structure (0%)...',
    });

    let env: THREE.Texture | null = null;
    let pt: {
      samples: number;
      renderSample: () => void;
      dispose: () => void;
    } | null = null;
    const hidden: THREE.Object3D[] = [];
    const saved = { env: this.scene.environment, bg: this.scene.background, tm: this.renderer.toneMapping };
    const glowSaved = this.mats.glowMats.map((m) => m.emissiveIntensity);

    try {
      const { WebGLPathTracer, GradientEquirectTexture } = await import('three-gpu-pathtracer');
      if (this.disposed) return;

      this.scene.traverse((o) => {
        if (
          o.visible &&
          ((o as THREE.InstancedMesh).isInstancedMesh ||
            (o as THREE.Points).isPoints ||
            (o as THREE.LineSegments).isLineSegments ||
            o === this.solar.sky ||
            o === this.site.sunArcGroup)
        ) {
          o.visible = false;
          hidden.push(o);
        }
      });
      this.layersOverlay.hideAll();

      const sp = computeSunMetrics(this.sunHour, this.season);
      const night = sp.elevDeg < 0;
      const gradEnv = new GradientEquirectTexture();
      gradEnv.topColor.set(night ? 0x0b1428 : 0x5f9be0);
      gradEnv.bottomColor.set(night ? 0x1c2540 : sp.elevDeg < 14 ? 0xf2c79a : 0xdfeaf2);
      gradEnv.update();
      env = gradEnv;

      this.scene.environment = gradEnv;
      this.scene.background = gradEnv;
      this.scene.environmentIntensity = night ? 0.25 : 0.3;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.mats.glowMats.forEach((m) => {
        m.emissiveIntensity = Math.max(m.emissiveIntensity, night ? 6 : 2);
      });

      const tracer = new WebGLPathTracer(this.renderer);
      tracer.bounces = 5;
      tracer.filterGlossyFactor = 0.5;
      tracer.renderScale = Math.min(1, 900 / Math.max(1, this.container.clientHeight));
      tracer.tiles.set(2, 2);
      tracer.textureSize.set(256, 256);
      tracer.renderDelay = 0;
      tracer.fadeDuration = 0;
      tracer.minSamples = 1;
      tracer.dynamicLowRes = false;
      pt = tracer;

      this.camera.clearViewOffset();
      this.camera.updateProjectionMatrix();
      this.scene.updateMatrixWorld(true);

      await tracer.setSceneAsync(this.scene, this.camera, {
        onProgress: (p: number) => {
          if (this.disposed) return;
          this.callbacks.onPathTraceProgress?.({
            active: true,
            samples: 0,
            maxSamples: 400,
            compiling: true,
            message: `Preparing light simulation (${Math.round(p * 100)}%)...`,
          });
        },
      });

      if (this.disposed) {
        tracer.dispose();
        gradEnv.dispose();
        return;
      }

      this.photoSession = { pt: tracer, hidden, saved, env: gradEnv, glowSaved, max: 400 };
    } catch (err) {
      hidden.forEach((o) => {
        o.visible = true;
      });
      this.scene.environment = saved.env;
      this.scene.background = saved.bg;
      this.renderer.toneMapping = saved.tm;
      this.mats.glowMats.forEach((m, i) => {
        if (glowSaved[i] !== undefined) m.emissiveIntensity = glowSaved[i];
      });
      try {
        pt?.dispose();
      } catch {
        // ignore
      }
      env?.dispose();
      this.applySolar(false);
      this.applyModeVisibility();
      this.callbacks.onPathTraceProgress?.({
        active: false,
        samples: 0,
        maxSamples: 400,
        compiling: false,
        message: `Path tracer unavailable on this device: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  }

  public stopPhotoRender(): void {
    if (!this.photoSession) return;
    const ph = this.photoSession;
    this.photoSession = null;
    ph.hidden.forEach((o) => {
      o.visible = true;
    });
    this.scene.environment = ph.saved.env;
    this.scene.background = ph.saved.bg;
    this.renderer.toneMapping = ph.saved.tm;
    this.mats.glowMats.forEach((m, i) => {
      if (ph.glowSaved[i] !== undefined) m.emissiveIntensity = ph.glowSaved[i];
    });
    try {
      ph.pt.dispose();
    } catch {
      // ignore
    }
    ph.env.dispose();
    this.applySolar(false);
    this.applyModeVisibility();
    this.callbacks.onPathTraceProgress?.({
      active: false,
      samples: 0,
      maxSamples: 400,
      compiling: false,
      message: '',
    });
  }

  public savePhotoRender(): void {
    if (!this.photoSession) return;
    this.photoSession.pt.renderSample();
    const a = document.createElement('a');
    a.href = this.renderer.domElement.toDataURL('image/png');
    a.download = `house_${this.currentStyle.slug}_photorender.png`;
    a.click();
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);

      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      if (this.photoSession) {
        const ph = this.photoSession;
        if (ph.pt.samples < ph.max) ph.pt.renderSample();
        const curSamples = Math.floor(ph.pt.samples);
        this.callbacks.onPathTraceProgress?.({
          active: true,
          samples: curSamples,
          maxSamples: ph.max,
          compiling: false,
          message:
            curSamples >= ph.max
              ? `Path-traced render complete (${ph.max} passes)`
              : `Path tracing: ${curSamples} / ${ph.max} passes`,
        });
        return;
      }

      if (this.sunTimelapse) {
        this.sunHour += dt * 1.45;
        if (this.sunHour > 20) this.sunHour = 5.5;
        this.applySolar(false);
        this.callbacks.onSunTimelapseTick?.(this.sunHour);
      }

      this.mats.glowMats.forEach(() => {});
      this.ctx.fansStatic.concat(this.ctx.fansStyle).forEach((f) => {
        f.rotation.y += dt * 5;
      });
      if (this.compareCtx) {
        this.compareCtx.fansStyle.forEach((f) => {
          f.rotation.y += dt * 5;
        });
      }

      if (this.videoSession) {
        const vs = this.videoSession;
        vs.elapsed += dt;
        const p = Math.min(1, vs.elapsed / vs.duration);
        const angle = 0.62 + p * Math.PI * 2;
        const radius = 84;
        this.camera.position.set(Math.sin(angle) * radius, 26, 4 + Math.cos(angle) * radius);
        this.camera.lookAt(0, 10, 4);
        vs.onProgress?.(p);
        if (p >= 1) this.stopTurntableVideo();
      } else if (this.mode === 'tour' || this.mode === 'scroll') {
        const res = this.tour.step(
          dt,
          this.mode,
          this.camera,
          () => this.applyModeVisibility(),
          (cap) => this.callbacks.onChapterChange?.(cap)
        );
        this.callbacks.onTourProgress?.(res.progress, res.ended);
      } else if (this.mode === 'walk') {
        this.walk.step(dt, this.camera, this.ctx.colStatic, this.ctx.colStyle);
      } else {
        this.controls.update();
      }

      this.site.grassUniform.value += dt;
      this.solar.stepCloudTime(dt);
      this.site.windTrees.forEach((t) => {
        t.rotation.z = Math.sin(now / 1400 + (t.userData.ph as number)) * 0.012;
        t.rotation.x = Math.cos(now / 1700 + (t.userData.ph as number)) * 0.008;
      });
      if (this.site.dust.visible) {
        const arr = this.site.dust.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i] += Math.sin(now / 2300 + i) * 0.0016;
          arr[i + 1] += Math.cos(now / 3100 + i * 0.7) * 0.0012;
        }
        this.site.dust.geometry.attributes.position.needsUpdate = true;
      }

      this.grade.uniforms.uTime.value = now / 1000;
      this.lightPool.update(
        this.camera.position,
        this.ctx.lightsStatic,
        this.ctx.lightsStyle,
        this.solar.curIL,
        this.solar.extK
      );

      const cp = this.camera.position;
      const inside = Math.abs(cp.x) < 15 && Math.abs(cp.z) < 18.5 && cp.y > -1 && cp.y < 22;
      this.expK += ((inside ? this.solar.curT.inExp : 1) - this.expK) * Math.min(1, dt * 1.6);
      this.renderer.toneMappingExposure = this.solar.curT.exp * this.expK;

      const w = Math.max(1, this.container.clientWidth);
      const h = Math.max(1, this.container.clientHeight);

      if (this.compareMode && this.compareHandles && this.primaryHandles) {
        const splitX = Math.round(w * this.compareSplit);
        this.renderer.setScissorTest(true);

        this.primaryHandles.styleRoot.visible = true;
        this.compareHandles.styleRoot.visible = false;
        this.renderer.setScissor(0, 0, splitX, h);
        this.renderer.render(this.scene, this.camera);

        this.primaryHandles.styleRoot.visible = false;
        this.compareHandles.styleRoot.visible = true;
        this.renderer.setScissor(splitX, 0, w - splitX, h);
        this.renderer.render(this.scene, this.camera);

        this.primaryHandles.styleRoot.visible = true;
        this.compareHandles.styleRoot.visible = false;
        this.renderer.setScissorTest(false);
      } else if (this.fxOn) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      this.layersOverlay.updateLabels(this.viewLevel(), this.layersState, this.camera, w, h);

      this.fpsAcc += dt;
      if (++this.fpsN === 90) {
        if (this.fpsAcc / 90 > 0.045 && this.gtao.enabled) {
          this.gtao.enabled = false;
        }
        this.fpsAcc = 0;
        this.fpsN = 0;
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public getWallsForExport() {
    return { wallsStatic: this.ctx.wallsStatic, wallsStyle: this.ctx.wallsStyle };
  }

  public dispose(): void {
    this.disposed = true;
    this.stopTurntableVideo();
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.stopPhotoRender();
    window.removeEventListener('wheel', this.wheelListener);
    window.removeEventListener('keydown', this.keydownListener);
    window.removeEventListener('keyup', this.keyupListener);
    this.renderer.domElement.removeEventListener('pointerdown', this.pointerDownListener);
    this.renderer.domElement.removeEventListener('pointerup', this.canvasPointerUpListener);
    window.removeEventListener('pointerup', this.pointerUpListener);
    document.removeEventListener('pointerlockchange', this.pointerLockChangeListener);
    window.removeEventListener('pointermove', this.pointerMoveListener);
    this.resizeObserver.disconnect();
    this.layersOverlay.dispose();
    this.measure.dispose();
    this.controls.dispose();
    this.composer.dispose();
    this.pmrem.dispose();
    this.roomEnv.dispose();
    if (this.scene.environment) this.scene.environment.dispose();
    this.mats.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
