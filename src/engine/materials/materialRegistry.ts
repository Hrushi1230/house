import * as THREE from 'three';

const W_COMMON = `#include <common>
varying vec3 vWP;
float wGrout = 0.0;
float h31(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

const W_COLOR: Record<string, string> = {
  plaster: `{ float n = vn(vWP * 1.3) * .55 + vn(vWP * 4.7) * .3 + vn(vWP * 15.0) * .15; diffuseColor.rgb *= (.92 + .16 * n);
    float gr = smoothstep(2.4, -1.2, vWP.y); diffuseColor.rgb *= (1.0 - .2 * gr);
    float st = vn(vec3(vWP.x * 3.0, vWP.y * .35, vWP.z * 3.0)); diffuseColor.rgb *= (1.0 - .06 * smoothstep(.55, 1.0, st)); }`,
  tex: `{ float n = vn(vWP * 1.3) * .6 + vn(vWP * 5.0) * .4; diffuseColor.rgb *= (.9 + .2 * n); }`,
  plain: `{ float n = vn(vWP * 6.0); diffuseColor.rgb *= (.97 + .06 * n); }`,
  tile: `{ vec2 tp = vWP.xz / 2.0; vec2 tf = fract(tp); vec2 ti = floor(tp);
    float gl = min(min(tf.x, 1.0 - tf.x), min(tf.y, 1.0 - tf.y)); float grout = 1.0 - smoothstep(0.004, 0.011, gl);
    float tv = h31(vec3(ti, 7.0));
    float vein = smoothstep(.6, .72, vn(vec3(vWP.x * 1.1 + vn(vWP * 2.3) * 2.2 + tv * 11.0, vWP.z * 1.1, tv * 5.0)));
    diffuseColor.rgb *= (.95 + .07 * tv) * (1.0 - .08 * vein);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .5, grout); wGrout = grout; }`,
  wood: `{ float px = vWP.x / .45; float pi = floor(px); float pf = fract(px);
    float off = h31(vec3(pi, 1.0, 3.0)) * 4.0; float pz = (vWP.z + off) / 4.0; float pj = floor(pz); float gz = fract(pz);
    float tone = h31(vec3(pi, pj, 5.0));
    float gap = max(1.0 - smoothstep(0.0, .035, min(pf, 1.0 - pf)), 1.0 - smoothstep(0.0, .004, min(gz, 1.0 - gz)));
    float grain = vn(vec3(vWP.x * 16.0 + tone * 20.0, vWP.z * 1.3, tone * 9.0)) * .6 + vn(vec3(vWP.x * 40.0, vWP.z * 3.0, tone * 4.0)) * .4;
    diffuseColor.rgb *= (.78 + .34 * tone) * (.9 + .2 * grain);
    diffuseColor.rgb *= 1.0 - .55 * gap; wGrout = gap; }`,
};

const W_BUMP = `#include <normal_fragment_maps>
{ vec3 vp = -vViewPosition; vec3 dpx = dFdx(vp), dpy = dFdy(vp);
  float hh = (vn(vWP * 9.0) * .5 + vn(vWP * 27.0) * .35 + vn(vWP * 70.0) * .15) * .012 * clamp(1.0 - length(vp) / 45.0, 0.0, 1.0);
  float hx = dFdx(hh), hy = dFdy(hh); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
  vec3 sg = sign(det) * (hx * r1 + hy * r2); normal = normalize(abs(det) * normal - sg); }`;

export type WeatherKind = 'plaster' | 'tex' | 'plain' | 'tile' | 'wood';

function applyWeatherShader(m: THREE.MeshStandardMaterial, kind: WeatherKind = 'tex'): void {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    let f = sh.fragmentShader
      .replace('#include <common>', W_COMMON)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${W_COLOR[kind]}`);
    f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .85, wGrout);');
    if (kind === 'plaster') {
      f = f.replace('#include <normal_fragment_maps>', W_BUMP);
    }
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `w_${kind}`;
}

export function createCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void
): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    const t = new THREE.CanvasTexture(undefined as unknown as HTMLCanvasElement);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class MaterialRegistry {
  public allMats: THREE.Material[] = [];
  public glowMats: THREE.MeshStandardMaterial[] = [];
  public staticGlowCount = 0;

  private cache: Record<string, THREE.MeshStandardMaterial> = {};
  private picCache: Record<number, THREE.MeshStandardMaterial> = {};
  private rugCache: Record<number, THREE.MeshStandardMaterial> = {};
  private textures: THREE.Texture[] = [];
  private roomEnv: THREE.Texture | null = null;

  public GLASS: THREE.MeshPhysicalMaterial;
  public GLASSP: THREE.MeshPhysicalMaterial;
  public woodBase: THREE.CanvasTexture;
  public brickBase: THREE.CanvasTexture;
  public stoneBase: THREE.CanvasTexture;
  public grassTex: THREE.CanvasTexture;
  public tileMat: THREE.MeshStandardMaterial;

  constructor(roomEnv: THREE.Texture | null) {
    this.roomEnv = roomEnv;
    this.GLASS = new THREE.MeshPhysicalMaterial({
      color: 0x9cc4d8,
      transparent: true,
      opacity: 0.3,
      roughness: 0.04,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.GLASSP = new THREE.MeshPhysicalMaterial({
      color: 0xd3eaf4,
      transparent: true,
      opacity: 0.26,
      roughness: 0.04,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.allMats.push(this.GLASS, this.GLASSP);

    this.woodBase = createCanvasTexture(128, 128, (g, w, h) => {
      g.fillStyle = '#e8e0d6';
      g.fillRect(0, 0, w, h);
      let s = 11;
      const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      for (let i = 0; i < 70; i++) {
        const x = r() * w;
        const a = 190 + r() * 55;
        g.strokeStyle = `rgba(${a - 70},${a - 90},${a - 120},${0.25 + r() * 0.25})`;
        g.lineWidth = 0.6 + r() * 1.6;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + r() * 6 - 3, h * 0.3, x + r() * 6 - 3, h * 0.6, x + r() * 4 - 2, h);
        g.stroke();
      }
    });

    this.brickBase = createCanvasTexture(96, 96, (g, w, h) => {
      g.fillStyle = '#7d4535';
      g.fillRect(0, 0, w, h);
      for (let r = 0; r < 12; r++) {
        for (let c = -1; c < 6; c++) {
          g.fillStyle = ['#b45f45', '#a65540', '#bd6a4d', '#b05a42'][(r * 3 + c + 9) % 4];
          g.fillRect(c * 16 + (r % 2 ? 8 : 0) + 1, r * 8 + 1, 14, 6);
        }
      }
    });

    this.stoneBase = createCanvasTexture(128, 128, (g, w, h) => {
      g.fillStyle = '#4e3b2d';
      g.fillRect(0, 0, w, h);
      let s = 7;
      const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      for (let k = 0; k < 8; k++) {
        let x = 0;
        while (x < w) {
          const ww = 14 + r() * 24;
          g.fillStyle = `hsl(25,${20 + r() * 12}%,${28 + r() * 16}%)`;
          g.fillRect(x + 1, k * 16 + 1, ww - 2, 14);
          x += ww;
        }
      }
    });

    this.grassTex = createCanvasTexture(128, 128, (g, w, h) => {
      g.fillStyle = '#6f9a50';
      g.fillRect(0, 0, w, h);
      let s = 3;
      const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `hsl(${88 + r() * 20},${35 + r() * 20}%,${28 + r() * 18}%)`;
        g.fillRect(r() * w, r() * h, 2, 2 + r() * 3);
      }
    });
    this.grassTex.repeat.set(70, 70);

    const tileTex = createCanvasTexture(64, 64, (g, w, h) => {
      g.fillStyle = '#e8e2d6';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#3d4a52';
      g.beginPath();
      g.moveTo(32, 4);
      g.lineTo(60, 32);
      g.lineTo(32, 60);
      g.lineTo(4, 32);
      g.closePath();
      g.fill();
      g.fillStyle = '#b9764a';
      g.beginPath();
      g.moveTo(32, 20);
      g.lineTo(44, 32);
      g.lineTo(32, 44);
      g.lineTo(20, 32);
      g.closePath();
      g.fill();
    });
    tileTex.repeat.set(3, 8);
    this.tileMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.5 });

    this.textures.push(this.woodBase, this.brickBase, this.stoneBase, this.grassTex, tileTex);
    this.allMats.push(this.tileMat);
  }

  public M(c: number, o: { r?: number; m?: number; k?: WeatherKind } = {}): THREE.MeshStandardMaterial {
    const r = o.r ?? 0.85;
    const key = `${c}|${r}|${o.m ?? 0}|${o.k ?? ''}`;
    if (!this.cache[key]) {
      const m = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: o.m ?? 0 });
      m.envMapIntensity = 0.5;
      const kind: WeatherKind = o.k || (r >= 0.8 && !(o.m && o.m > 0) ? 'plaster' : 'plain');
      applyWeatherShader(m, kind);
      if ((kind === 'tile' || kind === 'wood') && this.roomEnv) {
        m.envMap = this.roomEnv;
        m.userData.floor = true;
      }
      this.cache[key] = m;
      this.allMats.push(m);
    }
    return this.cache[key];
  }

  public FLM(c: number): THREE.MeshStandardMaterial {
    if (c === 0xb88a5a) return this.M(c, { r: 0.36, k: 'wood' });
    if (c === 0xc4beb0 || c === 0xa9a396 || c === 0xcfc9bd) return this.M(c, { r: 0.6, k: 'tile' });
    return this.M(c, { r: 0.14, k: 'tile' });
  }

  public GLOW(c: number, k = 1): THREE.MeshStandardMaterial {
    const m = new THREE.MeshStandardMaterial({
      color: c,
      emissive: c,
      emissiveIntensity: 0.25 * k,
      roughness: 0.5,
    });
    m.userData.k = k;
    this.glowMats.push(m);
    return m;
  }

  public texMat(
    base: THREE.CanvasTexture,
    w: number,
    h: number,
    tw: number,
    th: number,
    tint = 0xffffff,
    rough = 0.85
  ): THREE.MeshStandardMaterial {
    const t = base.clone();
    t.needsUpdate = true;
    t.repeat.set(w / tw, h / th);
    this.textures.push(t);
    const m = new THREE.MeshStandardMaterial({ map: t, color: tint, roughness: rough });
    m.envMapIntensity = 0.5;
    applyWeatherShader(m, 'tex');
    this.allMats.push(m);
    return m;
  }

  public woodM(c: number, w = 1, h = 8): THREE.MeshStandardMaterial {
    return this.texMat(this.woodBase, w, h, 1.2, 6, c, 0.7);
  }

  public brickM(w: number, h: number): THREE.MeshStandardMaterial {
    return this.texMat(this.brickBase, w, h, 6, 4);
  }

  public stoneM(w: number, h: number): THREE.MeshStandardMaterial {
    return this.texMat(this.stoneBase, w, h, 4, 4);
  }

  public picMat(kind: number): THREE.MeshStandardMaterial {
    if (this.picCache[kind]) return this.picCache[kind];
    const land = kind === 0 || kind === 4;
    const t = createCanvasTexture(land ? 384 : 256, land ? 256 : 352, (g, W, H) => {
      if (kind === 0) {
        const sk = g.createLinearGradient(0, 0, 0, H);
        sk.addColorStop(0, '#2c3e63');
        sk.addColorStop(0.45, '#e08a5b');
        sk.addColorStop(0.62, '#f6d29a');
        g.fillStyle = sk;
        g.fillRect(0, 0, W, H);
        g.fillStyle = '#fff3d0';
        g.beginPath();
        g.arc(W * 0.62, H * 0.5, H * 0.07, 0, 7);
        g.fill();
        [
          ['#6d5a7a', 0.5, 40],
          ['#4a4463', 0.6, 28],
          ['#2b2d45', 0.72, 18],
        ].forEach(([c, base, amp], k) => {
          g.fillStyle = c as string;
          g.beginPath();
          g.moveTo(0, H);
          for (let x = 0; x <= W; x += 8) {
            g.lineTo(x, H * (base as number) - Math.abs(Math.sin(x * 0.021 + k * 1.7)) * (amp as number) - Math.sin(x * 0.07 + k) * 6);
          }
          g.lineTo(W, H);
          g.fill();
        });
        const lk = g.createLinearGradient(0, H * 0.82, 0, H);
        lk.addColorStop(0, '#c98562');
        lk.addColorStop(1, '#1f2336');
        g.fillStyle = lk;
        g.fillRect(0, H * 0.82, W, H * 0.18);
      } else if (kind === 1) {
        g.fillStyle = '#f3efe6';
        g.fillRect(0, 0, W, H);
        g.strokeStyle = '#3f5a44';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(W * 0.5, H * 0.95);
        g.quadraticCurveTo(W * 0.42, H * 0.5, W * 0.55, H * 0.08);
        g.stroke();
        for (let i = 0; i < 9; i++) {
          const ty = 0.85 - i * 0.085;
          const sd = i % 2 ? 1 : -1;
          g.save();
          g.translate(W * (0.48 + (1 - ty) * 0.06), H * ty);
          g.rotate(sd * (0.9 - i * 0.04));
          g.fillStyle = i % 3 ? '#4f6f52' : '#7a9a6a';
          g.beginPath();
          g.ellipse(0, -H * 0.09, W * 0.075, H * 0.1, 0, 0, 7);
          g.fill();
          g.restore();
        }
      } else if (kind === 2) {
        g.fillStyle = '#efe6d8';
        g.fillRect(0, 0, W, H);
        [
          ['#b5673f', 0.5, 0.62, 0.34],
          ['#d9a46a', 0.5, 0.62, 0.25],
          ['#3f5a4a', 0.5, 0.62, 0.16],
        ].forEach(([c, cx, cy, r]) => {
          g.fillStyle = c as string;
          g.beginPath();
          g.arc(W * (cx as number), H * (cy as number), W * (r as number), Math.PI, 0);
          g.fill();
        });
        g.fillStyle = '#2d3a4f';
        g.beginPath();
        g.arc(W * 0.68, H * 0.22, W * 0.11, 0, 7);
        g.fill();
        g.strokeStyle = '#2d3a4f';
        g.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
          g.beginPath();
          g.moveTo(W * 0.16, H * (0.72 + i * 0.045));
          g.lineTo(W * 0.84, H * (0.72 + i * 0.045));
          g.stroke();
        }
      } else if (kind === 3) {
        g.fillStyle = '#1f2a33';
        g.fillRect(0, 0, W, H);
        g.strokeStyle = '#c9a45c';
        g.lineWidth = 2;
        for (let i = 0; i < 9; i++) {
          g.beginPath();
          g.arc(W * 0.5, H * 1.02, W * (0.12 + i * 0.1), Math.PI * 1.05, Math.PI * 1.95);
          g.stroke();
        }
        g.fillStyle = '#c9a45c';
        g.beginPath();
        g.arc(W * 0.5, H * 0.2, W * 0.07, 0, 7);
        g.fill();
      } else {
        const sk = g.createLinearGradient(0, 0, 0, H);
        sk.addColorStop(0, '#e6ece9');
        sk.addColorStop(1, '#9fb3ac');
        g.fillStyle = sk;
        g.fillRect(0, 0, W, H);
        let q = 9;
        const r = () => (q = (q * 9301 + 49297) % 233280) / 233280;
        for (let L = 0; L < 4; L++) {
          g.fillStyle = ['#b9c9c3', '#8fa59d', '#5f7a70', '#334a43'][L];
          for (let i = 0; i < 16; i++) {
            const x = r() * W;
            const h = H * (0.25 + L * 0.1 + r() * 0.12);
            const b = H * (0.62 + L * 0.13);
            g.beginPath();
            g.moveTo(x, b - h);
            g.lineTo(x - 14 - L * 4, b);
            g.lineTo(x + 14 + L * 4, b);
            g.fill();
          }
          g.fillRect(0, H * (0.62 + L * 0.13) - 1, W, H);
        }
      }
    });
    this.textures.push(t);
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 });
    m.envMapIntensity = 0.1;
    this.allMats.push(m);
    this.picCache[kind] = m;
    return m;
  }

  public rugMat(kind: number): THREE.MeshStandardMaterial {
    if (this.rugCache[kind]) return this.rugCache[kind];
    const t = createCanvasTexture(256, 384, (c, W, H) => {
      const base = ['#d9cfbf', '#c9bba6', '#dcd6cc'][kind] ?? '#d9cfbf';
      const line = ['#8a5a40', '#5a4a3a', '#8f9a94'][kind] ?? '#8a5a40';
      c.fillStyle = base;
      c.fillRect(0, 0, W, H);
      let q = 5 + kind;
      const r = () => (q = (q * 9301 + 49297) % 233280) / 233280;
      for (let i = 0; i < 5000; i++) {
        c.fillStyle = `rgba(${r() > 0.5 ? 255 : 60},${r() > 0.5 ? 250 : 50},${r() > 0.5 ? 240 : 40},.07)`;
        c.fillRect(r() * W, r() * H, 2, 2);
      }
      c.strokeStyle = line;
      c.lineWidth = 3;
      c.strokeRect(14, 14, W - 28, H - 28);
      c.lineWidth = 1;
      c.strokeRect(22, 22, W - 44, H - 44);
      c.globalAlpha = 0.35;
      for (let j = 0; j < 7; j++) {
        for (let i = 0; i < 5; i++) {
          const cx = 44 + i * 42;
          const cy = 50 + j * 47;
          c.beginPath();
          c.moveTo(cx, cy - 16);
          c.lineTo(cx + 14, cy);
          c.lineTo(cx, cy + 16);
          c.lineTo(cx - 14, cy);
          c.closePath();
          c.stroke();
        }
      }
      c.globalAlpha = 1;
    });
    this.textures.push(t);
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
    m.envMapIntensity = 0.05;
    this.allMats.push(m);
    this.rugCache[kind] = m;
    return m;
  }

  public dispose(): void {
    this.allMats.forEach((m) => m.dispose());
    this.glowMats.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.allMats = [];
    this.glowMats = [];
    this.textures = [];
    this.cache = {};
    this.picCache = {};
    this.rugCache = {};
  }
}
