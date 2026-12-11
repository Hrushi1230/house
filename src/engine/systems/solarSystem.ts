import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { computeSunMetrics } from '@/data/researchMetrics';
import type { MaterialRegistry } from '@/engine/materials/materialRegistry';

export interface TodPreset {
  sky: { turb: number; ray: number; mie: number; g: number; elev: number; az: number };
  fog: number;
  hemi: number;
  sun: number;
  sc: number;
  exp: number;
  env: number;
  glow: number;
  il: number;
  bloom: number;
  vig: number;
  grain: number;
  sat: number;
  con: number;
  tint: [number, number, number];
  shadow: [number, number, number];
  fenv: number;
  inExp: number;
}

export const TODS: TodPreset[] = [
  // Crisp architectural daylight
  {
    sky: { turb: 1.8, ray: 1.0, mie: 0.002, g: 0.7, elev: 52, az: -26 },
    fog: 0xdbe8f4,
    hemi: 0.72,
    sun: 2.05,
    sc: 0xfffaf2,
    exp: 0.96,
    env: 0.25,
    glow: 0.4,
    il: 0.3,
    bloom: 0.0,
    vig: 0.04,
    grain: 0.0,
    sat: 1.02,
    con: 1.02,
    tint: [1, 1, 1],
    shadow: [0, 0, 0],
    fenv: 0.35,
    inExp: 1.15,
  },
  // Warm clear late-afternoon west sun (clean contrast, zero haze)
  {
    sky: { turb: 2.6, ray: 1.2, mie: 0.002, g: 0.72, elev: 7, az: -42 },
    fog: 0xe3e8ee,
    hemi: 0.6,
    sun: 2.1,
    sc: 0xfff0dc,
    exp: 0.96,
    env: 0.25,
    glow: 0.75,
    il: 0.42,
    bloom: 0.0,
    vig: 0.05,
    grain: 0.0,
    sat: 1.03,
    con: 1.02,
    tint: [1, 1, 1],
    shadow: [0, 0, 0],
    fenv: 0.36,
    inExp: 1.2,
  },
  // Evening / Night architectural lighting
  {
    sky: { turb: 1.2, ray: 0.2, mie: 0.001, g: 0.7, elev: -12, az: 0 },
    fog: 0x121b2d,
    hemi: 0.24,
    sun: 0.45,
    sc: 0x8aa8ff,
    exp: 1.08,
    env: 0.18,
    glow: 2.4,
    il: 1.15,
    bloom: 0.12,
    vig: 0.22,
    grain: 0.02,
    sat: 0.98,
    con: 1.06,
    tint: [0.95, 0.98, 1.04],
    shadow: [0, 0.01, 0.04],
    fenv: 0.3,
    inExp: 1.0,
  },
];

export const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVig: { value: 0.08 },
    uGrain: { value: 0.008 },
    uSat: { value: 1.02 },
    uCon: { value: 1.02 },
    uTint: { value: new THREE.Vector3(1, 1, 1) },
    uShadow: { value: new THREE.Vector3(0, 0, 0) },
    uCA: { value: 0.0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uSat, uCon, uCA; uniform vec3 uTint, uShadow; varying vec2 vUv;
  float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){ vec2 d = vUv - .5; float r2 = dot(d, d);
    vec3 c; c.r = texture2D(tDiffuse, vUv + d * uCA * r2 * 8.0).r; c.g = texture2D(tDiffuse, vUv).g; c.b = texture2D(tDiffuse, vUv - d * uCA * r2 * 8.0).b;
    float l = dot(c, vec3(.2126, .7152, .0722));
    c = mix(vec3(l), c, uSat); c = (c - .5) * uCon + .5; c *= mix(vec3(1.0), uTint, smoothstep(.2, .9, l)); c += uShadow * (1.0 - smoothstep(0.0, .45, l));
    c *= 1.0 - uVig * smoothstep(.28, .85, sqrt(r2) * 1.4);
    c += (rnd(vUv * vec2(1920., 1080.) + fract(uTime) * 91.7) - .5) * uGrain;
    gl_FragColor = vec4(max(c, 0.0), 1.0); }`,
};

const _ca = new THREE.Color();
const _cb = new THREE.Color();

function mixTod(A: TodPreset, B: TodPreset, t: number): TodPreset {
  const out: Record<string, unknown> = {};
  const mixObj = (aObj: Record<string, unknown>, bObj: Record<string, unknown>): Record<string, unknown> => {
    const res: Record<string, unknown> = {};
    for (const k of Object.keys(aObj)) {
      const a = aObj[k];
      const b = bObj[k];
      if (k === 'fog' || k === 'sc') {
        res[k] = _ca.set(a as number).lerp(_cb.set(b as number), t).getHex();
      } else if (typeof a === 'number') {
        res[k] = a + ((b as number) - a) * t;
      } else if (Array.isArray(a)) {
        res[k] = a.map((v, idx) => (v as number) + ((b as number[])[idx] - (v as number)) * t);
      } else if (a && typeof a === 'object') {
        res[k] = mixObj(a as Record<string, unknown>, b as Record<string, unknown>);
      }
    }
    return res;
  };
  Object.assign(out, mixObj(A as unknown as Record<string, unknown>, B as unknown as Record<string, unknown>));
  return out as unknown as TodPreset;
}

function patchSkyDim(sk: Sky, k: number): void {
  const fsrc = sk.material.fragmentShader;
  const key = 'gl_FragColor = vec4( texColor, 1.0 );';
  if (fsrc.includes(key)) {
    sk.material.uniforms.uK = { value: k };
    sk.material.fragmentShader = `uniform float uK;\n${fsrc.replace(key, 'gl_FragColor = vec4( texColor * uK, 1.0 );')}`;
    sk.material.needsUpdate = true;
  }
}

export class SolarSystem {
  public sky: Sky;
  public envScene: THREE.Scene;
  public envSky: Sky;
  public curT: TodPreset = TODS[1];
  public curIL = 0.45;
  public extK = 1;
  private lastEnvHour = -99;
  private pmrem: THREE.PMREMGenerator;

  constructor(scene: THREE.Scene, pmrem: THREE.PMREMGenerator) {
    this.pmrem = pmrem;
    this.sky = new Sky();
    this.sky.scale.setScalar(10000);
    patchSkyDim(this.sky, 0.5);
    // Keep sun disc hidden from direct sky HDR bloom; sun directional light provides crisp illumination
    this.sky.material.uniforms.showSunDisc.value = 0;
    this.sky.material.uniforms.cloudCoverage.value = 0.22;
    this.sky.material.uniforms.cloudDensity.value = 0.3;
    scene.add(this.sky);

    this.envScene = new THREE.Scene();
    this.envSky = new Sky();
    this.envSky.scale.setScalar(10000);
    patchSkyDim(this.envSky, 0.28);
    this.envSky.material.uniforms.showSunDisc.value = 0;
    this.envSky.material.uniforms.cloudCoverage.value = 0;
    this.envScene.add(this.envSky);
  }

  public applyTime(
    hour: number,
    season: -1 | 0 | 1,
    opts: {
      scene: THREE.Scene;
      sun: THREE.DirectionalLight;
      hemi: THREE.HemisphereLight;
      mats: MaterialRegistry;
      bloom: UnrealBloomPass;
      grade: ShaderPass;
      dust: THREE.Points;
      regenEnv: boolean;
    }
  ): void {
    const sp = computeSunMetrics(hour, season);
    const e = sp.elevDeg;
    const n = e < 0 ? Math.min(1, -e / 6) : 0;
    const T = (this.curT =
      e >= 0
        ? mixTod(TODS[0], TODS[1], Math.max(0, Math.min(1, 1 - e / 35)))
        : mixTod(TODS[1], TODS[2], n));

    const sunDir = new THREE.Vector3(sp.dir[0], sp.dir[1], sp.dir[2]);
    const doEnv = opts.regenEnv || Math.abs(hour - this.lastEnvHour) > 0.75;
    if (doEnv) this.lastEnvHour = hour;

    for (const sk of [this.sky, this.envSky]) {
      const u = sk.material.uniforms;
      u.turbidity.value = T.sky.turb;
      u.rayleigh.value = T.sky.ray;
      u.mieCoefficient.value = T.sky.mie;
      u.mieDirectionalG.value = T.sky.g;
      u.sunPosition.value.copy(sunDir);
    }
    this.sky.material.uniforms.uK.value = e < 0 ? 0.22 : 0.48;

    if (doEnv) {
      if (opts.scene.environment) opts.scene.environment.dispose();
      opts.scene.environment = this.pmrem.fromScene(this.envScene, 0.02).texture;
    }

    if (e > 0) {
      opts.sun.position.copy(sunDir).multiplyScalar(140);
      opts.sun.intensity = T.sun * Math.min(1, Math.max(0.25, e / 6));
    } else {
      opts.sun.position.set(-0.35, 0.62, 0.7).normalize().multiplyScalar(140);
      opts.sun.intensity = 0.45 * n;
    }

    if (opts.scene.fog) opts.scene.fog.color.setHex(T.fog);
    opts.hemi.intensity = T.hemi;
    opts.sun.color.setHex(T.sc);

    opts.mats.allMats.forEach((m) => {
      const std = m as THREE.MeshStandardMaterial;
      std.envMapIntensity = m.userData.floor ? T.fenv : T.env;
    });
    opts.mats.GLASS.envMapIntensity = T.env * 1.4;
    opts.mats.GLASSP.envMapIntensity = T.env * 1.4;
    opts.mats.glowMats.forEach((m) => {
      m.emissiveIntensity = 0.2 * (m.userData.k || 1) * T.glow * (1 + 1.5 * n);
    });

    this.curIL = T.il;
    this.extK = e > 12 ? 0 : e < 2 ? 1 : (12 - e) / 10;

    opts.bloom.enabled = e < 0;
    opts.bloom.strength = e < 0 ? T.bloom : 0;
    const u = opts.grade.uniforms;
    u.uVig.value = T.vig;
    u.uGrain.value = T.grain;
    u.uSat.value = T.sat;
    u.uCon.value = T.con;
    u.uTint.value.set(...T.tint);
    u.uShadow.value.set(...T.shadow);
    opts.dust.visible = false; // Keep clear daytime air without glowing additive particles
  }

  public stepCloudTime(dt: number): void {
    this.sky.material.uniforms.time.value += dt * 0.4;
  }
}
