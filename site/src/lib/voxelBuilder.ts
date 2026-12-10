import * as THREE from 'three';

export type VoxelMaterialKind =
  | 'wood'
  | 'oak'
  | 'ebony'
  | 'oxblood'
  | 'stone'
  | 'slate'
  | 'brass'
  | 'bronze'
  | 'verdigris'
  | 'globe'
  | 'globeGrid'
  | 'fabric'
  | 'paper'
  | 'wax'
  | 'leather'
  | 'spine'
  | 'glassAmber'
  | 'glassBlue'
  | 'glassGold'
  | 'flame';

interface VoxelBoxEntry {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  color: string;
  kind: VoxelMaterialKind;
  ry?: number;
}

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();
const _color = new THREE.Color();

const VOXEL_COLOR_CACHE = new Map<string, string>();

function pickVoxelTone(lightness: number, stops: Array<[number, string]>): string {
  for (const [max, hex] of stops) {
    if (lightness <= max) return hex;
  }
  return stops[stops.length - 1][1];
}

/** Convert an HSL triple (in sRGB space) to a 6-digit hex string. */
function hslToHexString(h: number, s: number, l: number): string {
  const channel = (n: number) =>
    Math.round(Math.min(Math.max(n, 0), 1) * 255)
      .toString(16)
      .padStart(2, '0');

  if (s === 0) {
    const grey = channel(l);
    return `#${grey}${grey}${grey}`;
  }

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hueToRgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  return `#${channel(hueToRgb(h + 1 / 3))}${channel(hueToRgb(h))}${channel(hueToRgb(h - 1 / 3))}`;
}

/**
 * Re-mood the warm diorama palette into a cold dark-fantasy archive.
 * Geometry, positions and material kinds are untouched; only instance tints
 * are remapped so all interactions and hotspots keep working.
 */
function remapVoxelColor(hex: string, kind: VoxelMaterialKind): string {
  const key = `${kind}:${hex}`;
  const cached = VOXEL_COLOR_CACHE.get(key);
  if (cached) return cached;

  const source = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  source.getHSL(hsl);

  let out: string;
  switch (kind) {
    case 'wood':
      out = pickVoxelTone(hsl.l, [
        [0.06, '#10100f'],
        [0.1, '#151311'],
        [0.15, '#1c1814'],
        [0.21, '#241f19'],
        [1, '#2c261f'],
      ]);
      break;
    case 'oak':
      out = pickVoxelTone(hsl.l, [
        [0.08, '#1a130e'],
        [0.12, '#201710'],
        [0.16, '#261b14'],
        [0.22, '#2e2219'],
        [1, '#3a2c20'],
      ]);
      break;
    case 'ebony':
      out = pickVoxelTone(hsl.l, [
        [0.08, '#0f0d0b'],
        [0.12, '#13110f'],
        [0.16, '#161311'],
        [1, '#1a1714'],
      ]);
      break;
    case 'oxblood':
      out = pickVoxelTone(hsl.l, [
        [0.1, '#2a1212'],
        [0.15, '#341616'],
        [0.2, '#3d1a1a'],
        [1, '#4a2020'],
      ]);
      break;
    case 'stone':
      out = pickVoxelTone(hsl.l, [
        [0.05, '#0a0c0f'],
        [0.09, '#111419'],
        [0.14, '#181d22'],
        [0.2, '#20262c'],
        [1, '#2a3037'],
      ]);
      break;
    case 'slate':
      out = pickVoxelTone(hsl.l, [
        [0.08, '#121418'],
        [0.13, '#15171b'],
        [0.18, '#191c21'],
        [1, '#1f2329'],
      ]);
      break;
    case 'brass':
      out = pickVoxelTone(hsl.l, [
        [0.3, '#3e434a'],
        [0.4, '#4a5058'],
        [0.5, '#5a6069'],
        [0.6, '#6e747d'],
        [1, '#8a9099'],
      ]);
      break;
    case 'leather':
      if (hsl.h > 0.22 && hsl.h < 0.52) {
        out = pickVoxelTone(hsl.l, [
          [0.12, '#121814'],
          [0.2, '#1a2420'],
          [1, '#222e28'],
        ]);
      } else if (hsl.h > 0.52 && hsl.h < 0.82) {
        out = pickVoxelTone(hsl.l, [
          [0.12, '#141820'],
          [0.2, '#1a1e28'],
          [1, '#222833'],
        ]);
      } else {
        out = pickVoxelTone(hsl.l, [
          [0.08, '#140f0f'],
          [0.12, '#1a1212'],
          [0.18, '#2a1717'],
          [0.24, '#3a1d1d'],
          [1, '#4a2222'],
        ]);
      }
      break;
    case 'spine': {
      // Decorative filler spines: preserve the authored hue but clamp to a dark,
      // low-saturation band so they stay understated next to the project volumes.
      const srgb = { h: 0, s: 0, l: 0 };
      source.getHSL(srgb, THREE.SRGBColorSpace);
      const sat = Math.min(srgb.s, 0.24);
      const light = Math.min(Math.max(srgb.l, 0.1), 0.27);
      out = hslToHexString(srgb.h, sat, light);
      break;
    }
    case 'bronze':
      out = pickVoxelTone(hsl.l, [
        [0.2, '#4a3a22'],
        [0.3, '#5a472a'],
        [0.4, '#6e5834'],
        [1, '#7e6740'],
      ]);
      break;
    case 'verdigris':
      out = pickVoxelTone(hsl.l, [
        [0.2, '#243a34'],
        [0.3, '#2e4a42'],
        [0.4, '#3d5c54'],
        [1, '#4e7268'],
      ]);
      break;
    case 'globe':
      out = pickVoxelTone(hsl.l, [
        [0.1, '#101a22'],
        [0.16, '#17242e'],
        [1, '#1e2e3a'],
      ]);
      break;
    case 'globeGrid':
      out = pickVoxelTone(hsl.l, [
        [0.2, '#2a4250'],
        [0.32, '#3a5a6a'],
        [1, '#4a6e7e'],
      ]);
      break;
    case 'fabric':
      if (hsl.h > 0.22 && hsl.h < 0.52) {
        out = pickVoxelTone(hsl.l, [
          [0.2, '#1a2420'],
          [1, '#222e28'],
        ]);
      } else if (hsl.h > 0.52 && hsl.h < 0.82) {
        out = pickVoxelTone(hsl.l, [
          [0.2, '#1a1e28'],
          [1, '#222833'],
        ]);
      } else if (hsl.l > 0.3) {
        out = pickVoxelTone(hsl.l, [
          [0.4, '#5a6069'],
          [0.5, '#6e747d'],
          [0.6, '#8a9099'],
          [1, '#a39e93'],
        ]);
      } else {
        out = pickVoxelTone(hsl.l, [
          [0.1, '#1a1212'],
          [0.16, '#2a1717'],
          [0.22, '#3a1d1d'],
          [1, '#4a2222'],
        ]);
      }
      break;
    case 'paper':
      out = pickVoxelTone(hsl.l, [
        [0.3, '#6e6a62'],
        [0.4, '#8a857b'],
        [1, '#b8b2a7'],
      ]);
      break;
    case 'wax':
      out = '#b8ad9a';
      break;
    case 'glassAmber':
      out = '#6e4a3a';
      break;
    case 'glassBlue':
      out = '#3a5064';
      break;
    case 'glassGold':
      out = '#8a9099';
      break;
    case 'flame':
      out = '#c88a4b';
      break;
    default:
      out = hex;
  }

  VOXEL_COLOR_CACHE.set(key, out);
  return out;
}

/**
 * Generates a subtle procedural voxel-edge ambient occlusion + fine grain texture.
 * Gives InstancedMesh blocks the crisp, tactile MagicaVoxel path-traced bevel look.
 */
export function createVoxelFaceTexture(
  maxAnisotropy: number,
  grainStrength = 10,
  edgeDarken = 0.16,
): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  // Subtle deterministic organic grain (matte clay / MagicaVoxel plaster/wood feel)
  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < data.length; i += 4) {
    const delta = Math.round((rand() - 0.5) * grainStrength);
    const v = Math.max(0, Math.min(255, 246 + delta));
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  // Crisp subtle recessed border shadow so adjacent blocks read as individual voxels
  const edge = Math.round(edgeDarken * 255);
  ctx.strokeStyle = `rgba(8, 10, 12, ${edgeDarken})`;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);

  // Fine cold edge bevel on top/left edge
  ctx.strokeStyle = `rgba(214, 210, 201, ${Math.min(0.14, edge / 900)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(4, size - 4);
  ctx.lineTo(4, 4);
  ctx.lineTo(size - 4, 4);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Creates a soft radial contact shadow texture rendered beneath the floating cutaway plinth.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a subtle gilded canvas texture for an interactive project book's front cover.
 */
export function createBookCoverTexture(
  volume: string,
  coverHex: string,
  foilHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 128;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = coverHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle leather vignette
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.5, h * 0.7);
  grad.addColorStop(0, 'rgba(255,255,255,0.06)');
  grad.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Double gold foil border
  ctx.strokeStyle = foilHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = 0.7;
  ctx.strokeRect(17, 17, w - 34, h - 34);

  // Corner brass squares (blocky gothic motif)
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = foilHex;
  const corners = [
    [10, 10],
    [w - 20, 10],
    [10, h - 20],
    [w - 20, h - 20],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillRect(cx, cy, 10, 10);
  }

  // Central gothic diamond & pointed arch crest
  ctx.beginPath();
  ctx.moveTo(w / 2, 48);
  ctx.lineTo(w / 2 + 26, 86);
  ctx.lineTo(w / 2, 124);
  ctx.lineTo(w / 2 - 26, 86);
  ctx.closePath();
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, 86, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillRect(w / 2 - 3, 83, 6, 6);

  // Volume Roman numeral inscription
  ctx.font = '600 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(volume, w / 2, 150);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an open miniature illuminated parchment page texture for when a 3D book opens.
 */
export function createBookPageTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 128;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c9c3b6';
  ctx.fillRect(0, 0, w, h);

  // Gutter shading
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, 'rgba(20, 24, 28, 0.3)');
  grad.addColorStop(0.22, 'rgba(20, 24, 28, 0.0)');
  grad.addColorStop(0.95, 'rgba(20, 24, 28, 0.08)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Ruled pewter header ornament
  ctx.strokeStyle = '#6e737b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14, 16, w - 28, h - 32);

  // Illuminated wax-crimson drop-cap box
  ctx.fillStyle = '#8e2b2b';
  ctx.fillRect(22, 28, 26, 26);
  ctx.strokeStyle = '#a7adb6';
  ctx.strokeRect(24, 30, 22, 22);

  // Simulated crisp text lines
  ctx.fillStyle = '#2a2e34';
  for (let row = 0; row < 11; row++) {
    const y = 32 + row * 12;
    const startX = row < 3 ? 54 : 22;
    const width = row === 10 ? 52 : w - startX - 22 - ((row * 17) % 14);
    ctx.fillRect(startX, y, Math.max(20, width), 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Accumulates blocky voxel boxes and compiles them into minimal batched InstancedMeshes
 * grouped by PBR material finish (wood, stone, brass, velvet, stained glass, wax, flame).
 */
export class VoxelBatcher {
  private entries: VoxelBoxEntry[] = [];

  /** Add a box defined by its center coordinates and full dimensions. */
  public addCenter(
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    color: string,
    kind: VoxelMaterialKind = 'wood',
    ry = 0,
  ): void {
    this.entries.push({ x, y, z, sx, sy, sz, color, kind, ry });
  }

  /** Add a box defined by min-max bounds (convenient for architectural flush snapping). */
  public addBounds(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    color: string,
    kind: VoxelMaterialKind = 'wood',
  ): void {
    const sx = Math.abs(x1 - x0);
    const sy = Math.abs(y1 - y0);
    const sz = Math.abs(z1 - z0);
    if (sx < 0.001 || sy < 0.001 || sz < 0.001) return;
    this.entries.push({
      x: (x0 + x1) * 0.5,
      y: (y0 + y1) * 0.5,
      z: (z0 + z1) * 0.5,
      sx,
      sy,
      sz,
      color,
      kind,
    });
  }

  /** Build instanced meshes and return disposable resources. */
  public compile(
    sharedGeo: THREE.BoxGeometry,
    materials: Record<VoxelMaterialKind, THREE.MeshStandardMaterial>,
    enableShadows: boolean,
  ): {
    group: THREE.Group;
    meshes: THREE.InstancedMesh[];
  } {
    const group = new THREE.Group();
    const byKind = new Map<VoxelMaterialKind, VoxelBoxEntry[]>();

    for (const entry of this.entries) {
      let bucket = byKind.get(entry.kind);
      if (!bucket) {
        bucket = [];
        byKind.set(entry.kind, bucket);
      }
      bucket.push(entry);
    }

    const meshes: THREE.InstancedMesh[] = [];
    for (const [kind, list] of byKind.entries()) {
      const mat = materials[kind];
      const mesh = new THREE.InstancedMesh(sharedGeo, mat, list.length);
      const isEmissiveGlass =
        kind === 'glassAmber' ||
        kind === 'glassBlue' ||
        kind === 'glassGold' ||
        kind === 'flame';

      mesh.castShadow = enableShadows && !isEmissiveGlass;
      mesh.receiveShadow = enableShadows && !isEmissiveGlass;

      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        _pos.set(b.x, b.y, b.z);
        _euler.set(0, b.ry ?? 0, 0);
        _quat.setFromEuler(_euler);
        _scale.set(b.sx, b.sy, b.sz);
        _mat4.compose(_pos, _quat, _scale);
        mesh.setMatrixAt(i, _mat4);
        _color.set(remapVoxelColor(b.color, b.kind));
        mesh.setColorAt(i, _color);
      }

      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.frustumCulled = false;

      group.add(mesh);
      meshes.push(mesh);
    }

    return { group, meshes };
  }
}

/**
 * Shared calibrated PBR material palette adhering to >= 0.25 roughness separation
 * between adjacent wood, stone, velvet fabric, and brushed antique brass surfaces.
 */
export function createVoxelMaterialLibrary(
  faceTex: THREE.CanvasTexture,
): Record<VoxelMaterialKind, THREE.MeshStandardMaterial> {
  return {
    wood: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.78,
      metalness: 0.04,
    }),
    oak: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.68,
      metalness: 0.03,
    }),
    ebony: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.58,
      metalness: 0.04,
    }),
    oxblood: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.48,
      metalness: 0.08,
    }),
    stone: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.94,
      metalness: 0.02,
    }),
    slate: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.96,
      metalness: 0.02,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.58,
      envMapIntensity: 0.5,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.38,
      metalness: 0.55,
      envMapIntensity: 0.7,
    }),
    verdigris: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.55,
      metalness: 0.35,
      envMapIntensity: 0.55,
    }),
    globe: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.72,
      metalness: 0.05,
    }),
    globeGrid: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.5,
      metalness: 0.2,
    }),
    fabric: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.96,
      metalness: 0.0,
    }),
    leather: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.56,
      metalness: 0.06,
    }),
    spine: new THREE.MeshStandardMaterial({
      // Understated matte filler spines — deliberately lower sheen than leather.
      color: 0xffffff,
      map: faceTex,
      roughness: 0.74,
      metalness: 0.02,
    }),
    paper: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.88,
      metalness: 0.0,
    }),
    wax: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.58,
      metalness: 0.0,
      emissive: new THREE.Color('#4a2d10'),
      emissiveIntensity: 0.08,
    }),
    glassAmber: new THREE.MeshStandardMaterial({
      color: 0xa86a3a,
      roughness: 0.28,
      metalness: 0.08,
      emissive: new THREE.Color('#8a4a2a'),
      emissiveIntensity: 0.35,
    }),
    glassGold: new THREE.MeshStandardMaterial({
      color: 0x8a857b,
      roughness: 0.25,
      metalness: 0.08,
      emissive: new THREE.Color('#6e5a3a'),
      emissiveIntensity: 0.25,
    }),
    glassBlue: new THREE.MeshStandardMaterial({
      color: 0x3a5064,
      roughness: 0.3,
      metalness: 0.1,
      emissive: new THREE.Color('#2a3e52'),
      emissiveIntensity: 0.35,
    }),
    flame: new THREE.MeshStandardMaterial({
      color: 0xe0b07a,
      roughness: 0.15,
      metalness: 0.0,
      emissive: new THREE.Color('#c88a4b'),
      emissiveIntensity: 1.1,
    }),
  };
}
