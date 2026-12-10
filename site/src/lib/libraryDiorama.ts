import * as THREE from 'three';
import { PROJECT_VISUALS as PROJECTS } from '../data/projects';
import {
  VoxelBatcher,
  createContactShadowTexture,
  createVoxelFaceTexture,
  createVoxelMaterialLibrary,
} from './voxelBuilder';

export interface AnimatedFlame {
  mesh: THREE.Mesh;
  baseY: number;
  baseScaleY: number;
  phase: number;
  speed: number;
}

export interface DustMote {
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  radius: number;
  speed: number;
}

export interface LibraryDioramaHandle {
  group: THREE.Group;
  flames: AnimatedFlame[];
  globeGroup: THREE.Group;
  dustMesh: THREE.InstancedMesh;
  dustMotes: DustMote[];
  stainedGlassMats: THREE.MeshStandardMaterial[];
  dispose: () => void;
}

// Deterministic pseudo-random generator so the library arrangement is crisp and reproducible
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Muted vintage spine palette for decorative background filler books.
// Five low-saturation families — muted charcoal, dusty umber, faded slate,
// dark rust/oxblood, muted moss — kept deliberately subtler than the 8
// interactive gold-clasped project volumes.
const FILLER_BOOK_COLORS = [
  // Muted charcoal
  '#26272b',
  '#2c2e33',
  '#212226',
  // Dusty umber
  '#33281c',
  '#3a2e21',
  '#2e241a',
  // Faded slate
  '#28303a',
  '#2e3742',
  '#232a33',
  // Dark rust / oxblood
  '#361f1b',
  '#3d241f',
  '#2c1917',
  // Muted moss / olive-brown
  '#2c301f',
  '#333827',
  '#272b1c',
];

/**
 * Builds the entire MagicaVoxel-style isometric cutaway gothic library.
 */
export function buildLibraryDiorama(
  maxAnisotropy: number,
  enableShadows: boolean,
): LibraryDioramaHandle {
  const rand = mulberry32(202607);
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const faceTex = createVoxelFaceTexture(maxAnisotropy, 11, 0.17);
  const shadowTex = createContactShadowTexture();
  const materials = createVoxelMaterialLibrary(faceTex);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  disposables.push(faceTex, shadowTex, unitBox, ...Object.values(materials));

  const v = new VoxelBatcher();

  // ============================================================================
  // 1. GROUNDED CONTACT SHADOW & STEPPED GOTHIC DIORAMA PLINTH
  // ============================================================================
  const shadowPlaneGeo = new THREE.PlaneGeometry(36, 36);
  const shadowPlaneMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  disposables.push(shadowPlaneGeo, shadowPlaneMat);
  const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(-0.6, -1.42, -0.6);
  group.add(shadowPlane);

  // Lower obsidian-stone plinth base
  v.addBounds(-12.9, -1.4, -12.9, 11.4, -0.78, 11.4, '#15110f', 'slate');
  // Subtle recessed gothic plinth corner piers
  const plinthCorners: Array<[number, number]> = [
    [-12.9, -12.9],
    [10.4, -12.9],
    [-12.9, 10.4],
    [10.4, 10.4],
  ];
  for (const [cx, cz] of plinthCorners) {
    v.addBounds(cx - 0.18, -1.4, cz - 0.18, cx + 1.18, -0.46, cz + 1.18, '#1e1814', 'slate');
    v.addBounds(cx - 0.08, -0.46, cz - 0.08, cx + 1.08, -0.34, cz + 1.08, '#9b7b3e', 'bronze');
  }
  // Fine antique brass perimeter molding inlay around the diorama base
  v.addBounds(-12.55, -0.78, -12.55, 11.05, -0.62, 11.05, '#8f7038', 'bronze');
  // Upper dark walnut subfloor deck
  v.addBounds(-12.35, -0.62, -12.35, 10.85, 0.0, 10.85, '#1e1510', 'wood');

  // ============================================================================
  // 2. PARQUET DARK-WALNUT VOXEL FLOOR (top at y = 0.2)
  // ============================================================================
  const floorPalette = ['#2c1f16', '#261a12', '#322319', '#241811'];
  for (let gx = -11; gx < 10; gx += 1.5) {
    for (let gz = -11; gz < 10; gz += 1.5) {
      const idx = Math.abs(Math.floor(gx * 2) + Math.floor(gz * 3)) % floorPalette.length;
      const shade = floorPalette[idx];
      v.addBounds(gx, 0.0, gz, gx + 1.48, 0.2, gz + 1.48, shade, 'slate');
    }
  }
  // Outer bevel trim frame hugging open edges (+X and +Z)
  v.addBounds(-11.4, 0.0, 10.0, 10.4, 0.26, 10.55, '#1c130e', 'slate');
  v.addBounds(10.0, 0.0, -11.4, 10.55, 0.26, 10.55, '#1c130e', 'slate');
  v.addBounds(10.02, 0.26, -11.2, 10.16, 0.3, 10.16, '#8c6d35', 'bronze');
  v.addBounds(-11.2, 0.26, 10.02, 10.16, 0.3, 10.16, '#8c6d35', 'bronze');

  // ============================================================================
  // 3. WOVEN GOTHIC OXBLOOD & GOLD RUG (raised slightly: y = 0.22 to 0.33)
  // ============================================================================
  v.addBounds(-5.4, 0.22, -4.8, 6.4, 0.31, 6.2, '#4a1d19', 'fabric');
  // Outer gold pixel border
  v.addBounds(-5.1, 0.24, -4.5, 6.1, 0.33, -4.22, '#b89248', 'fabric');
  v.addBounds(-5.1, 0.24, 5.62, 6.1, 0.33, 5.9, '#b89248', 'fabric');
  v.addBounds(-5.1, 0.24, -4.5, -4.82, 0.33, 5.9, '#b89248', 'fabric');
  v.addBounds(5.82, 0.24, -4.5, 6.1, 0.33, 5.9, '#b89248', 'fabric');
  // Inner espresso border
  v.addBounds(-4.45, 0.24, -3.85, 5.45, 0.325, 5.25, '#2b1412', 'fabric');
  // Central crimson-umber field
  v.addBounds(-3.95, 0.24, -3.35, 4.95, 0.33, 4.75, '#54221d', 'fabric');
  // Stepped gothic diamond gold medallion center motif
  const rugCenterX = 0.5;
  const rugCenterZ = 0.7;
  for (let r = 0; r < 5; r++) {
    const w = (5 - r) * 0.55;
    const col = r % 2 === 0 ? '#a8833e' : '#3a1714';
    v.addCenter(rugCenterX, 0.305 + r * 0.012, rugCenterZ, w * 2, 0.08, (r + 1) * 0.9, col, 'fabric');
  }
  // Tiny cream voxel tassels on rug ends
  for (let tz = -4.6; tz <= 6.0; tz += 0.65) {
    v.addBounds(-5.72, 0.22, tz, -5.4, 0.27, tz + 0.26, '#c8b48e', 'fabric');
    v.addBounds(6.4, 0.22, tz, 6.72, 0.27, tz + 0.26, '#c8b48e', 'fabric');
  }

  // ============================================================================
  // 4. TWO CUTAWAY GOTHIC BACK WALLS (stone exterior + walnut wainscot interior)
  // ============================================================================
  // Wall Z (z = -12.2 to -11.2, facing +Z) — leave opening for stained glass window x: [-1.4, 2.6], y: [2.2, 13.0]
  v.addBounds(-12.3, 0.0, -12.25, -1.4, 15.2, -11.2, '#221b17', 'slate');
  v.addBounds(2.6, 0.0, -12.25, 10.55, 15.2, -11.2, '#221b17', 'slate');
  v.addBounds(-1.4, 0.0, -12.25, 2.6, 2.2, -11.2, '#221b17', 'slate');
  v.addBounds(-1.4, 13.0, -12.25, 2.6, 15.2, -11.2, '#221b17', 'slate');
  // Subtle dark ashlar stone texture blocks on exterior/upper wall
  for (let bx = -11.5; bx < 9.5; bx += 2.6) {
    if (bx > -2.5 && bx < 3.0) continue;
    v.addBounds(bx, 13.8, -11.22, bx + 2.2, 14.8, -11.05, '#2b221c', 'slate');
  }

  // Wall X (x = -12.25 to -11.2, facing +X)
  v.addBounds(-12.25, 0.0, -11.2, -11.2, 15.2, 10.55, '#201915', 'slate');
  for (let bz = -10.5; bz < 9.5; bz += 2.6) {
    v.addBounds(-11.22, 13.8, bz, -11.05, 14.8, bz + 2.2, '#2a211b', 'slate');
  }

  // Stepped gothic wall crown cornice & subtle crenellation + brass trim
  v.addBounds(-12.5, 15.2, -12.5, 10.75, 15.75, -10.85, '#19130f', 'slate');
  v.addBounds(-12.5, 15.2, -11.2, -10.85, 15.75, 10.75, '#19130f', 'slate');
  v.addBounds(-12.35, 15.75, -12.35, 10.6, 15.96, -11.0, '#9a7a3d', 'bronze');
  v.addBounds(-12.35, 15.75, -11.2, -11.0, 15.96, 10.6, '#9a7a3d', 'bronze');
  // Cutaway gothic corner stone finial piers
  const wallEnds: Array<[number, number]> = [
    [-11.8, -11.8],
    [10.0, -11.8],
    [-11.8, 10.0],
  ];
  for (const [wx, wz] of wallEnds) {
    v.addCenter(wx, 8.2, wz, 1.35, 16.4, 1.35, '#261e19', 'slate');
    v.addCenter(wx, 16.55, wz, 1.0, 0.55, 1.0, '#1c1511', 'slate');
    v.addCenter(wx, 17.05, wz, 0.45, 0.65, 0.45, '#b69249', 'bronze');
    v.addCenter(wx, 17.52, wz, 0.22, 0.35, 0.22, '#dfc07a', 'bronze');
  }

  // Exposed stub ceiling rafters hugging the top of the cutaway walls
  for (const rx of [-7.8, -2.6, 3.6, 8.2]) {
    v.addBounds(rx - 0.32, 14.35, -11.2, rx + 0.32, 15.15, -9.1, '#291c14', 'oak');
    v.addBounds(rx - 0.24, 13.85, -11.2, rx + 0.24, 14.35, -10.1, '#36251a', 'oak');
  }
  for (const rz of [-7.4, -2.0, 4.2, 8.4]) {
    v.addBounds(-11.2, 14.35, rz - 0.32, -9.1, 15.15, rz + 0.32, '#291c14', 'oak');
    v.addBounds(-11.2, 13.85, rz - 0.24, -10.1, 14.35, rz + 0.24, '#36251a', 'oak');
  }

  // Interior corner ribbed walnut pilaster
  v.addBounds(-11.25, 0.2, -11.25, -9.3, 14.2, -9.3, '#281b13', 'oak');
  v.addBounds(-11.25, 13.7, -11.25, -9.05, 14.35, -9.05, '#3b281c', 'oak');
  v.addBounds(-9.4, 13.5, -9.4, -9.05, 13.72, -9.05, '#b59148', 'bronze');

  // ============================================================================
  // 5. POINTED-ARCH GOTHIC STAINED GLASS WINDOW (Wall Z, x: [-1.4, 2.6])
  // ============================================================================
  // Heavy carved stone frame jambs & sill
  v.addBounds(-1.75, 1.8, -12.35, 2.95, 2.25, -10.45, '#322922', 'stone');
  v.addBounds(-1.6, 0.2, -11.2, 2.8, 1.8, -10.8, '#2b1e15', 'oak'); // wainscoting below sill
  v.addBounds(-1.7, 2.2, -12.3, -1.2, 13.4, -10.75, '#302720', 'stone');
  v.addBounds(2.4, 2.2, -12.3, 2.9, 13.4, -10.75, '#302720', 'stone');

  // Stepped gothic lancet pointed arch stones at the top of the window
  const archSteps: Array<[number, number, number]> = [
    [10.2, 0.25, 0.6],
    [10.8, 0.55, 0.6],
    [11.4, 0.88, 0.6],
    [12.0, 1.25, 0.6],
    [12.6, 1.58, 0.55],
  ];
  for (const [ay, inset, ah] of archSteps) {
    v.addBounds(-1.4, ay, -12.28, -1.2 + inset, ay + ah, -10.72, '#302720', 'stone');
    v.addBounds(2.4 - inset, ay, -12.28, 2.6, ay + ah, -10.72, '#302720', 'stone');
  }
  // Keystone brass diamond above pointed arch
  v.addCenter(0.6, 13.35, -10.85, 0.62, 0.72, 0.45, '#3c3128', 'stone');
  v.addCenter(0.6, 13.35, -10.6, 0.3, 0.34, 0.14, '#c8a45c', 'bronze');

  // Recessed backlit stained-glass voxel mosaic
  for (let gx = -1.15; gx <= 2.3; gx += 0.45) {
    for (let gy = 2.3; gy <= 12.1; gy += 0.55) {
      const distFromCenter = Math.abs(gx - 0.6);
      // Clip inside pointed gothic lancet arch
      if (gy > 9.9 && distFromCenter > (12.7 - gy) * 0.62) continue;

      let kind: 'glassAmber' | 'glassBlue' | 'glassGold' = 'glassBlue';
      let col = '#3d5878';
      const roseDist = Math.hypot(gx - 0.6, gy - 9.8);
      if (roseDist < 0.72) {
        kind = 'glassGold';
        col = '#f5d27a';
      } else if (roseDist < 1.25) {
        kind = 'glassAmber';
        col = '#d48d36';
      } else if (Math.abs(distFromCenter - 0.9) < 0.28 && gy < 8.8) {
        kind = 'glassAmber';
        col = '#c98532';
      } else if ((Math.floor(gy * 2) + Math.floor(gx * 2)) % 3 === 0) {
        kind = 'glassGold';
        col = '#e5bd67';
      }
      v.addBounds(gx, gy, -11.95, gx + 0.4, gy + 0.49, -11.72, col, kind);
    }
  }
  // Central gothic stone mullion & horizontal transoms
  v.addBounds(0.47, 2.25, -11.92, 0.73, 10.1, -11.32, '#1d1612', 'stone');
  v.addBounds(-1.25, 5.2, -11.88, 2.45, 5.42, -11.35, '#1d1612', 'stone');
  v.addBounds(-1.25, 8.2, -11.88, 2.45, 8.42, -11.35, '#1d1612', 'stone');
  // Rose window tracery ring (blocky cross + diamond frame)
  v.addCenter(0.6, 9.8, -11.42, 1.55, 0.16, 0.24, '#1d1612', 'stone');
  v.addCenter(0.6, 9.8, -11.42, 0.16, 1.55, 0.24, '#1d1612', 'stone');

  // ============================================================================
  // 6. FOUR CARVED GOTHIC OAK BOOKCASES + DECORATIVE FILLER BOOKS
  // ============================================================================
  const shelfLevels = [1.8, 4.7, 7.6, 10.5]; // exact top surface Y of each shelf!

  const buildBookcaseZ = (xMin: number, xMax: number) => {
    const zBack = -11.18;
    const zFront = -9.12;
    const woodDark = '#291c14';
    const woodMid = '#38261a';
    const woodTrim = '#473122';

    // Back panel
    v.addBounds(xMin, 0.2, zBack, xMax, 13.6, zBack + 0.28, '#1a110c', 'oak');
    // Outer pilasters (strictly outside [xMin, xMax] so they never overlap shelf top faces)
    v.addBounds(xMin - 0.38, 0.2, zBack, xMin - 0.01, 13.8, zFront + 0.22, woodMid, 'oak');
    v.addBounds(xMax + 0.01, 0.2, zBack, xMax + 0.38, 13.8, zFront + 0.22, woodMid, 'oak');
    // Brass vertical flute accents on pilasters
    v.addBounds(xMin - 0.24, 2.2, zFront + 0.22, xMin - 0.1, 13.1, zFront + 0.29, '#9d7c3f', 'brass');
    v.addBounds(xMax + 0.1, 2.2, zFront + 0.22, xMax + 0.24, 13.1, zFront + 0.29, '#9d7c3f', 'brass');

    // Center divider pillar for architectural structure
    const xMid = (xMin + xMax) * 0.5;
    v.addBounds(xMid - 0.16, 1.8, zBack + 0.28, xMid + 0.16, 13.2, zFront, woodDark, 'oak');

    // Lower cabinet credenza base (stops at y = 1.44, cleanly beneath the lowest shelf board)
    v.addBounds(xMin, 0.2, zBack + 0.28, xMax, 1.44, zFront + 0.06, woodDark, 'oak');
    // Inset cabinet doors + tiny brass handles
    const doorW = (xMax - xMin - 0.9) * 0.5;
    v.addBounds(xMin + 0.25, 0.42, zFront + 0.06, xMin + 0.25 + doorW, 1.28, zFront + 0.15, woodTrim, 'oak');
    v.addBounds(xMax - 0.25 - doorW, 0.42, zFront + 0.06, xMax - 0.25, 1.28, zFront + 0.15, woodTrim, 'oak');
    v.addCenter(xMin + 0.25 + doorW - 0.25, 0.85, zFront + 0.2, 0.14, 0.22, 0.1, '#c8a45c', 'brass');
    v.addCenter(xMax - 0.25 - doorW + 0.25, 0.85, zFront + 0.2, 0.14, 0.22, 0.1, '#c8a45c', 'brass');

    // Horizontal shelf boards (top surfaces at 1.8, 4.7, 7.6, 10.5)
    for (const sy of shelfLevels) {
      const shelfFront = sy === 1.8 ? zFront + 0.14 : zFront + 0.08;
      v.addBounds(xMin, sy - 0.36, zBack + 0.28, xMax, sy, shelfFront, woodMid, 'oak');
      // Subtle brass label-holder edge strip
      v.addBounds(xMin + 0.1, sy - 0.22, shelfFront, xMax - 0.1, sy - 0.14, shelfFront + 0.05, '#826532', 'brass');
    }

    // Carved gothic crown pediment & stepped pointed-arch valance (y: 13.0 -> 14.3)
    v.addBounds(xMin - 0.48, 13.2, zBack, xMax + 0.48, 13.95, zFront + 0.35, woodTrim, 'oak');
    v.addBounds(xMin - 0.3, 13.95, zBack, xMax + 0.3, 14.22, zFront + 0.22, '#9a7a3d', 'brass');
    // Carved gothic corbel arch corners at top of each sub-bay
    for (const [b0, b1] of [
      [xMin + 0.08, xMid - 0.16],
      [xMid + 0.16, xMax - 0.08],
    ]) {
      v.addBounds(b0, 12.6, zFront - 0.2, b0 + 0.45, 13.2, zFront + 0.08, woodMid, 'oak');
      v.addBounds(b1 - 0.45, 12.6, zFront - 0.2, b1, 13.2, zFront + 0.08, woodMid, 'oak');
      v.addBounds(b0, 12.95, zFront - 0.2, b0 + 0.85, 13.2, zFront + 0.08, woodMid, 'oak');
      v.addBounds(b1 - 0.85, 12.95, zFront - 0.2, b1, 13.2, zFront + 0.08, woodMid, 'oak');
    }

    // Populate decorative filler books while reserving clear breathing slots around interactive project volumes
    for (const sy of shelfLevels) {
      let cx = xMin + 0.22;
      while (cx < xMax - 0.45) {
        // Avoid center vertical pillar
        if (cx + 0.45 > xMid - 0.24 && cx < xMid + 0.24) {
          cx = xMid + 0.26;
          continue;
        }
        const bw = 0.34 + rand() * 0.32;
        const centerX = cx + bw * 0.5;

        // Check overlap with any interactive 'z+' project book on this shelf
        const clashes = PROJECTS.some((p) => {
          if (p.book.facing !== 'z+') return false;
          if (Math.abs(p.book.position[1] - sy) > 0.3) return false;
          return Math.abs(p.book.position[0] - centerX) < p.book.thickness * 0.5 + bw * 0.5 + 0.22;
        });

        if (clashes) {
          cx += 0.32;
          continue;
        }

        // Occasional intentional gap with a tiny horizontal book stack or brass artifact
        if (rand() < 0.16 && cx < xMax - 1.3 && Math.abs(centerX - xMid) > 0.85) {
          const stackH = 0.34;
          const colA = FILLER_BOOK_COLORS[Math.floor(rand() * FILLER_BOOK_COLORS.length)];
          const colB = FILLER_BOOK_COLORS[Math.floor(rand() * FILLER_BOOK_COLORS.length)];
          v.addBounds(cx, sy, -10.75, cx + 1.15, sy + stackH, -9.55, colA, 'spine');
          v.addBounds(cx + 0.08, sy + stackH, -10.68, cx + 1.05, sy + stackH * 1.9, -9.62, colB, 'spine');
          if (rand() < 0.65) {
            // Miniature brass orb / vase curiosity
            v.addCenter(cx + 0.58, sy + stackH * 1.9 + 0.26, -10.15, 0.34, 0.48, 0.34, '#9b7b3e', 'brass');
          }
          cx += 1.32;
          continue;
        }

        const bh = 1.42 + rand() * 0.78;
        const bd = 1.18 + rand() * 0.3;
        const col = FILLER_BOOK_COLORS[Math.floor(rand() * FILLER_BOOK_COLORS.length)];
        const zSpine = -9.45 - rand() * 0.18;
        v.addBounds(cx, sy, zSpine - bd, cx + bw - 0.03, sy + bh, zSpine, col, 'spine');
        // Cream page top edge inset
        v.addBounds(cx + 0.04, sy + bh - 0.08, zSpine - bd + 0.04, cx + bw - 0.07, sy + bh + 0.01, zSpine - 0.08, '#cfc1a6', 'paper');
        // Occasional understated thin spine band
        if (rand() < 0.45) {
          v.addBounds(cx, sy + bh * 0.72, zSpine - 0.02, cx + bw - 0.03, sy + bh * 0.77, zSpine + 0.025, '#8c6e38', 'brass');
        }
        cx += bw + 0.03;
      }
    }
  };

  const buildBookcaseX = (zMin: number, zMax: number) => {
    const xBack = -11.18;
    const xFront = -9.12;
    const woodDark = '#291c14';
    const woodMid = '#38261a';
    const woodTrim = '#473122';

    v.addBounds(xBack, 0.2, zMin, xBack + 0.28, 13.6, zMax, '#1a110c', 'oak');
    v.addBounds(xBack, 0.2, zMin - 0.38, xFront + 0.22, 13.8, zMin - 0.01, woodMid, 'oak');
    v.addBounds(xBack, 0.2, zMax + 0.01, xFront + 0.22, 13.8, zMax + 0.38, woodMid, 'oak');
    v.addBounds(xFront + 0.22, 2.2, zMin - 0.24, xFront + 0.29, 13.1, zMin - 0.1, '#9d7c3f', 'brass');
    v.addBounds(xFront + 0.22, 2.2, zMax + 0.1, xFront + 0.29, 13.1, zMax + 0.24, '#9d7c3f', 'brass');

    const zMid = (zMin + zMax) * 0.5;
    v.addBounds(xBack + 0.28, 1.8, zMid - 0.16, xFront, 13.2, zMid + 0.16, woodDark, 'oak');

    // Lower cabinet base (stops at y = 1.44, cleanly beneath the lowest shelf board)
    v.addBounds(xBack + 0.28, 0.2, zMin, xFront + 0.06, 1.44, zMax, woodDark, 'oak');
    const doorW = (zMax - zMin - 0.9) * 0.5;
    v.addBounds(xFront + 0.06, 0.42, zMin + 0.25, xFront + 0.15, 1.28, zMin + 0.25 + doorW, woodTrim, 'oak');
    v.addBounds(xFront + 0.06, 0.42, zMax - 0.25 - doorW, xFront + 0.15, 1.28, zMax - 0.25, woodTrim, 'oak');
    v.addCenter(xFront + 0.2, 0.85, zMin + 0.25 + doorW - 0.25, 0.1, 0.22, 0.14, '#c8a45c', 'brass');
    v.addCenter(xFront + 0.2, 0.85, zMax - 0.25 - doorW + 0.25, 0.1, 0.22, 0.14, '#c8a45c', 'brass');

    for (const sy of shelfLevels) {
      const shelfFront = sy === 1.8 ? xFront + 0.14 : xFront + 0.08;
      v.addBounds(xBack + 0.28, sy - 0.36, zMin, shelfFront, sy, zMax, woodMid, 'oak');
      v.addBounds(shelfFront, sy - 0.22, zMin + 0.1, shelfFront + 0.05, sy - 0.14, zMax - 0.1, '#826532', 'brass');
    }

    // Crown pediment
    v.addBounds(xBack, 13.2, zMin - 0.48, xFront + 0.35, 13.95, zMax + 0.48, woodTrim, 'oak');
    v.addBounds(xBack, 13.95, zMin - 0.3, xFront + 0.22, 14.22, zMax + 0.3, '#9a7a3d', 'brass');
    for (const [b0, b1] of [
      [zMin + 0.08, zMid - 0.16],
      [zMid + 0.16, zMax - 0.08],
    ]) {
      v.addBounds(xFront - 0.2, 12.6, b0, xFront + 0.08, 13.2, b0 + 0.45, woodMid, 'oak');
      v.addBounds(xFront - 0.2, 12.6, b1 - 0.45, xFront + 0.08, 13.2, b1, woodMid, 'oak');
      v.addBounds(xFront - 0.2, 12.95, b0, xFront + 0.08, 13.2, b0 + 0.85, woodMid, 'oak');
      v.addBounds(xFront - 0.2, 12.95, b1 - 0.85, xFront + 0.08, 13.2, b1, woodMid, 'oak');
    }

    for (const sy of shelfLevels) {
      let cz = zMin + 0.22;
      while (cz < zMax - 0.45) {
        if (cz + 0.45 > zMid - 0.24 && cz < zMid + 0.24) {
          cz = zMid + 0.26;
          continue;
        }
        const bw = 0.34 + rand() * 0.32;
        const centerZ = cz + bw * 0.5;

        const clashes = PROJECTS.some((p) => {
          if (p.book.facing !== 'x+') return false;
          if (Math.abs(p.book.position[1] - sy) > 0.3) return false;
          return Math.abs(p.book.position[2] - centerZ) < p.book.thickness * 0.5 + bw * 0.5 + 0.22;
        });

        if (clashes) {
          cz += 0.32;
          continue;
        }

        if (rand() < 0.16 && cz < zMax - 1.3 && Math.abs(centerZ - zMid) > 0.85) {
          const stackH = 0.34;
          const colA = FILLER_BOOK_COLORS[Math.floor(rand() * FILLER_BOOK_COLORS.length)];
          const colB = FILLER_BOOK_COLORS[Math.floor(rand() * FILLER_BOOK_COLORS.length)];
          v.addBounds(-10.75, sy, cz, -9.55, sy + stackH, cz + 1.15, colA, 'spine');
          v.addBounds(-10.68, sy + stackH, cz + 0.08, -9.62, sy + stackH * 1.9, cz + 1.05, colB, 'spine');
          if (rand() < 0.65) {
            v.addCenter(-10.15, sy + stackH * 1.9 + 0.26, cz + 0.58, 0.34, 0.48, 0.34, '#9b7b3e', 'brass');
          }
          cz += 1.32;
          continue;
        }

        const bh = 1.42 + rand() * 0.78;
        const bd = 1.18 + rand() * 0.3;
        const col = FILLER_BOOK_COLORS[Math.floor(rand() * FILLER_BOOK_COLORS.length)];
        const xSpine = -9.45 - rand() * 0.18;
        v.addBounds(xSpine - bd, sy, cz, xSpine, sy + bh, cz + bw - 0.03, col, 'spine');
        v.addBounds(xSpine - bd + 0.04, sy + bh - 0.08, cz + 0.04, xSpine - 0.08, sy + bh + 0.01, cz + bw - 0.07, '#cfc1a6', 'paper');
        if (rand() < 0.45) {
          v.addBounds(xSpine - 0.02, sy + bh * 0.72, cz, xSpine + 0.025, sy + bh * 0.77, cz + bw - 0.03, '#8c6e38', 'brass');
        }
        cz += bw + 0.03;
      }
    }
  };

  // Build the 4 gothic bookcase bays
  buildBookcaseZ(-8.6, -2.3);
  buildBookcaseZ(3.4, 9.2);
  buildBookcaseX(-8.4, -1.7);
  buildBookcaseX(3.7, 9.1);

  // ============================================================================
  // 7. BRASS ROLLING LIBRARY LADDER (parked along the right Wall Z bay)
  // ============================================================================
  v.addBounds(3.0, 10.65, -8.85, 9.6, 10.8, -8.7, '#c29e54', 'bronze');
  // Ladder angled rails built as tiny stepped voxel segments for true MagicaVoxel charm
  const ladderXLeft = 7.75;
  const ladderXRight = 8.92;
  const ladderSteps = 10;
  for (let s = 0; s <= ladderSteps; s++) {
    const t = s / ladderSteps;
    const ly = 0.25 + t * 10.45;
    const lz = -6.75 - t * 2.05;
    v.addCenter(ladderXLeft, ly, lz, 0.22, 1.15, 0.24, '#4c3423', 'oak');
    v.addCenter(ladderXRight, ly, lz, 0.22, 1.15, 0.24, '#4c3423', 'oak');
    if (s > 0 && s < ladderSteps) {
      v.addBounds(ladderXLeft, ly - 0.08, lz - 0.14, ladderXRight, ly + 0.08, lz + 0.14, '#5a3e2a', 'oak');
      v.addBounds(ladderXLeft + 0.08, ly + 0.07, lz - 0.05, ladderXRight - 0.08, ly + 0.11, lz + 0.05, '#a88440', 'bronze');
    }
  }
  // Brass top hooks gripping the rail
  v.addCenter(ladderXLeft, 10.82, -8.78, 0.26, 0.34, 0.32, '#d4b165', 'bronze');
  v.addCenter(ladderXRight, 10.82, -8.78, 0.26, 0.34, 0.32, '#d4b165', 'bronze');

  // ============================================================================
  // 8. GRAND CARVED GOTHIC STONE FIREPLACE (Wall X, z: [-0.85, 2.95])
  // ============================================================================
  // Raised stone hearth slab
  v.addBounds(-11.2, 0.2, -1.1, -7.45, 0.62, 3.2, '#2d2520', 'stone');
  v.addBounds(-7.52, 0.56, -1.05, -7.42, 0.65, 3.15, '#92733a', 'bronze');
  // Side stone piers
  v.addBounds(-11.2, 0.62, -0.85, -8.55, 4.9, 0.05, '#332a24', 'stone');
  v.addBounds(-11.2, 0.62, 2.05, -8.55, 4.9, 2.95, '#332a24', 'stone');
  // Recessed dark soot firebox
  v.addBounds(-11.2, 0.62, 0.05, -10.35, 3.9, 2.05, '#0f0b09', 'stone');
  // Pointed gothic firebox lintel arch
  v.addBounds(-10.4, 3.25, 0.05, -8.55, 4.9, 0.48, '#332a24', 'stone');
  v.addBounds(-10.4, 3.25, 1.62, -8.55, 4.9, 2.05, '#332a24', 'stone');
  v.addBounds(-10.4, 3.72, 0.4, -8.55, 4.9, 1.7, '#332a24', 'stone');
  // Heavy walnut mantlepiece shelf
  v.addBounds(-11.2, 4.9, -1.12, -8.22, 5.46, 3.22, '#3a271b', 'oak');
  v.addBounds(-8.3, 5.1, -1.08, -8.18, 5.24, 3.18, '#b6924a', 'bronze');
  // Tapered upper stone chimney breast
  v.addBounds(-11.2, 5.46, -0.58, -9.15, 15.2, 2.68, '#28201b', 'stone');

  // Framed dark-gold gothic oil artwork above mantle
  v.addBounds(-9.18, 6.9, 0.0, -8.92, 10.6, 2.1, '#a98541', 'bronze');
  v.addBounds(-9.05, 7.18, 0.26, -8.88, 10.32, 1.84, '#1b1411', 'fabric');
  // Subtle voxel crescent moon & mountain silhouette inside painting
  v.addBounds(-8.9, 7.22, 0.3, -8.84, 8.2, 1.8, '#2d1e17', 'fabric');
  v.addBounds(-8.9, 8.1, 0.55, -8.84, 8.75, 1.45, '#3b281c', 'fabric');
  v.addCenter(-8.86, 9.45, 1.05, 0.06, 0.62, 0.62, '#e2be70', 'bronze');

  // Iron grate & charred voxel fireplace logs
  v.addBounds(-10.15, 0.65, 0.45, -9.05, 0.9, 1.65, '#191412', 'stone');
  v.addCenter(-9.65, 1.08, 1.05, 0.45, 0.36, 1.35, '#2b1b13', 'oak', 0.16);
  v.addCenter(-9.55, 1.28, 1.05, 0.42, 0.34, 1.18, '#362116', 'oak', -0.28);
  // Glowing hearth embers
  v.addCenter(-9.6, 0.88, 1.05, 0.85, 0.18, 0.95, '#d95b1e', 'flame');

  // ============================================================================
  // 9. GRAND CARVED WALNUT READING DESK (top at y = 3.12)
  // ============================================================================
  // Left & right pedestal drawer cabinets
  v.addBounds(-0.45, 0.33, -0.35, 0.72, 2.75, 2.85, '#2d1e15', 'ebony');
  v.addBounds(3.15, 0.33, -0.35, 4.32, 2.75, 2.85, '#2d1e15', 'ebony');
  // Modesty back panel
  v.addBounds(0.72, 0.65, -0.18, 3.15, 2.75, 0.18, '#241810', 'ebony');
  // Brass drawer pulls facing +Z
  for (const dy of [1.05, 1.72, 2.32]) {
    v.addBounds(-0.28, dy - 0.22, 2.83, 0.55, dy + 0.22, 2.91, '#3b281c', 'ebony');
    v.addCenter(0.13, dy, 2.95, 0.28, 0.1, 0.08, '#c8a45c', 'bronze');
    v.addBounds(3.32, dy - 0.22, 2.83, 4.15, dy + 0.22, 2.91, '#3b281c', 'ebony');
    v.addCenter(3.73, dy, 2.95, 0.28, 0.1, 0.08, '#c8a45c', 'bronze');
  }
  // Overhanging thick desktop slab (y: 2.75 -> 3.12)
  v.addBounds(-0.72, 2.75, -0.62, 4.58, 3.12, 3.12, '#3c281b', 'ebony');
  // Brass inlaid desk perimeter edge
  v.addBounds(-0.74, 2.92, -0.64, 4.6, 3.01, 3.14, '#9b7b3e', 'bronze');
  // Deep oxblood leather desk blotter (offset carefully above 3.12 -> 3.14)
  v.addBounds(0.18, 3.08, 0.05, 3.05, 3.145, 2.48, '#331715', 'oxblood');
  // Small stack of miniature reference books on desk left corner
  v.addBounds(-0.42, 3.12, -0.18, 0.45, 3.44, 0.88, '#2b3a2f', 'oxblood');
  v.addBounds(-0.34, 3.44, -0.08, 0.36, 3.7, 0.78, '#4a3122', 'oxblood');
  // Brass inkwell + cream voxel quill pen
  v.addCenter(3.42, 3.3, 1.95, 0.32, 0.36, 0.32, '#b8944b', 'bronze');
  v.addCenter(3.52, 3.68, 2.02, 0.09, 0.55, 0.09, '#e9dec6', 'paper', 0.25);
  v.addCenter(3.62, 4.02, 2.08, 0.2, 0.42, 0.08, '#f0e6d2', 'paper', 0.25);
  // Brass candlestick desk lamp on rear-right corner of desk
  v.addCenter(3.82, 3.24, 0.18, 0.62, 0.22, 0.62, '#c8a45c', 'bronze');
  v.addCenter(3.82, 3.72, 0.18, 0.22, 0.8, 0.22, '#b69148', 'bronze');
  v.addCenter(3.82, 4.18, 0.18, 0.52, 0.16, 0.52, '#d8b66b', 'bronze');

  // Neat wooden reading bench / desk stool tucked at front of desk
  v.addBounds(1.25, 1.52, 3.25, 2.75, 1.84, 4.28, '#382519', 'ebony');
  v.addBounds(1.36, 1.84, 3.36, 2.64, 2.04, 4.17, '#58221d', 'oxblood');
  for (const [lx, lz] of [
    [1.36, 3.36],
    [2.54, 3.36],
    [1.36, 4.06],
    [2.54, 4.06],
  ]) {
    v.addBounds(lx, 0.32, lz, lx + 0.18, 1.52, lz + 0.18, '#281a12', 'ebony');
  }

  // ============================================================================
  // 10. TUFTED LEATHER WINGBACK READING CHAIR & FOOTSTOOL (near hearth)
  // ============================================================================
  const chairGroup = new THREE.Group();
  const chairBatch = new VoxelBatcher();
  // Legs
  for (const [lx, lz] of [
    [-0.95, -0.95],
    [0.75, -0.95],
    [-0.95, 0.75],
    [0.75, 0.75],
  ]) {
    chairBatch.addBounds(lx, 0, lz, lx + 0.22, 0.8, lz + 0.22, '#241710', 'ebony');
  }
  // Base & cushion
  chairBatch.addBounds(-1.1, 0.8, -1.05, 1.1, 1.48, 1.05, '#4c201b', 'oxblood');
  chairBatch.addBounds(-0.88, 1.48, -0.75, 0.88, 1.85, 0.98, '#5f2822', 'oxblood');
  // Rolled blocky armrests + brass stud nailhead trim
  chairBatch.addBounds(-1.22, 1.35, -0.95, -0.82, 2.38, 1.02, '#471d18', 'oxblood');
  chairBatch.addBounds(0.82, 1.35, -0.95, 1.22, 2.38, 1.02, '#471d18', 'oxblood');
  chairBatch.addCenter(-1.02, 2.15, 1.04, 0.12, 0.12, 0.06, '#c8a45c', 'bronze');
  chairBatch.addCenter(1.02, 2.15, 1.04, 0.12, 0.12, 0.06, '#c8a45c', 'bronze');
  // Tall wingback backrest
  chairBatch.addBounds(-1.12, 1.45, -1.16, 1.12, 4.15, -0.68, '#4e211c', 'oxblood');
  chairBatch.addBounds(-1.2, 2.38, -1.05, -0.82, 3.85, -0.22, '#441b17', 'oxblood');
  chairBatch.addBounds(0.82, 2.38, -1.05, 1.2, 3.85, -0.22, '#441b17', 'oxblood');
  // Tufted tiny pillow
  chairBatch.addCenter(0, 2.15, -0.35, 0.95, 0.65, 0.34, '#8b6d3b', 'oxblood');

  const compiledChair = chairBatch.compile(unitBox, materials, enableShadows);
  chairGroup.add(compiledChair.group);
  chairGroup.position.set(-4.3, 0.32, 3.85);
  chairGroup.rotation.y = -Math.PI * 0.66; // Facing warmly toward the fireplace & room center
  group.add(chairGroup);

  // Small round/blocky leather ottoman beside chair
  v.addCenter(-5.7, 0.85, 2.6, 1.15, 0.56, 1.15, '#54231e', 'oxblood', 0.45);
  v.addCenter(-5.7, 0.48, 2.6, 0.85, 0.36, 0.85, '#291b12', 'ebony', 0.45);

  // Small wooden step stool + tidy floor book stack near West alcove
  v.addBounds(-5.6, 0.2, -6.7, -4.1, 0.92, -5.55, '#3b281c', 'ebony');
  v.addBounds(-5.45, 0.92, -6.55, -4.25, 1.02, -5.7, '#4c3423', 'ebony');
  v.addBounds(-3.35, 0.2, -6.4, -2.15, 0.62, -5.3, '#3c251c', 'oxblood');
  v.addBounds(-3.22, 0.62, -6.28, -2.28, 0.96, -5.42, '#27362b', 'oxblood');
  v.addBounds(-3.12, 0.96, -6.18, -2.38, 1.26, -5.52, '#4e2722', 'oxblood');

  // Tall gothic floor candelabra stand framing the open front-right corner subtly
  v.addCenter(7.6, 0.36, 5.2, 1.25, 0.32, 1.25, '#2b2019', 'stone');
  v.addCenter(7.6, 2.2, 5.2, 0.28, 3.45, 0.28, '#9b7b3e', 'bronze');
  v.addCenter(7.6, 3.95, 5.2, 0.88, 0.22, 0.88, '#c8a45c', 'bronze');

  // Brass wall sconce lanterns flanking the stained-glass window & hearth
  const sconcePositions: Array<[number, number, number]> = [
    [-1.95, 7.6, -10.75],
    [3.12, 7.6, -10.75],
    [-10.75, 7.6, -1.25],
    [-10.75, 7.6, 3.35],
  ];
  for (const [sx, sy, sz] of sconcePositions) {
    v.addCenter(sx, sy, sz, 0.34, 0.72, 0.34, '#b8944a', 'bronze');
    v.addCenter(sx, sy + 0.42, sz, 0.48, 0.14, 0.48, '#d4b165', 'bronze');
  }

  // ============================================================================
  // 11. ROTATING BRASS CELESTIAL GLOBE ON FLUTED PEDESTAL
  // ============================================================================
  v.addCenter(5.6, 0.42, -4.6, 1.65, 0.44, 1.65, '#2b1d14', 'bronze');
  v.addCenter(5.6, 1.65, -4.6, 0.92, 2.1, 0.92, '#38261a', 'bronze');
  v.addCenter(5.6, 2.8, -4.6, 1.48, 0.26, 1.48, '#453021', 'bronze');
  v.addCenter(5.6, 2.98, -4.6, 0.92, 0.14, 0.92, '#c8a45c', 'bronze');
  // Brass cradle ring around globe
  v.addCenter(5.6, 4.1, -4.6, 2.05, 0.16, 0.2, '#c8a45c', 'bronze');
  v.addCenter(4.62, 4.1, -4.6, 0.16, 1.65, 0.2, '#c8a45c', 'bronze');
  v.addCenter(6.58, 4.1, -4.6, 0.16, 1.65, 0.2, '#c8a45c', 'bronze');
  v.addCenter(5.6, 3.22, -4.6, 0.26, 0.42, 0.26, '#c8a45c', 'bronze');

  const globeGroup = new THREE.Group();
  globeGroup.position.set(5.6, 4.15, -4.6);
  const globeBatch = new VoxelBatcher();
  // Blocky voxel sphere approximation (deep midnight blue + golden meridian bands)
  globeBatch.addCenter(0, 0, 0, 1.25, 1.25, 1.25, '#1d2d3d', 'globe');
  globeBatch.addCenter(0, 0, 0, 1.5, 0.92, 0.92, '#223548', 'globe');
  globeBatch.addCenter(0, 0, 0, 0.92, 1.5, 0.92, '#223548', 'globe');
  globeBatch.addCenter(0, 0, 0, 0.92, 0.92, 1.5, '#223548', 'globe');
  // Golden equator & constellations
  globeBatch.addCenter(0, 0, 0, 1.56, 0.12, 1.56, '#d9b566', 'globeGrid');
  globeBatch.addCenter(0.32, 0.42, 0.56, 0.22, 0.22, 0.22, '#e8c97a', 'globeGrid');
  globeBatch.addCenter(-0.42, -0.24, 0.58, 0.18, 0.18, 0.18, '#e8c97a', 'globeGrid');
  globeBatch.addCenter(0.15, 0.28, -0.62, 0.24, 0.18, 0.22, '#e8c97a', 'globeGrid');
  const compiledGlobe = globeBatch.compile(unitBox, materials, enableShadows);
  globeGroup.add(compiledGlobe.group);
  globeGroup.rotation.z = 0.26;
  group.add(globeGroup);

  // ============================================================================
  // 12. CANDLES & ANIMATED VOXEL FLAMES
  // ============================================================================
  const flames: AnimatedFlame[] = [];
  const flameGeo = new THREE.BoxGeometry(1, 1, 1);
  disposables.push(flameGeo);

  const addCandle = (x: number, yBase: number, z: number, height: number, width = 0.24) => {
    v.addCenter(x, yBase + height * 0.5, z, width, height, width, '#e8dcc3', 'wax');
    const fm = new THREE.Mesh(flameGeo, materials.flame);
    const fScaleY = 0.28 + rand() * 0.12;
    fm.scale.set(width * 0.58, fScaleY, width * 0.58);
    fm.position.set(x, yBase + height + fScaleY * 0.5 + 0.02, z);
    group.add(fm);
    flames.push({
      mesh: fm,
      baseY: fm.position.y,
      baseScaleY: fScaleY,
      phase: rand() * Math.PI * 2,
      speed: 5.2 + rand() * 3.8,
    });
  };

  // Desk lamp candle
  addCandle(3.82, 4.26, 0.18, 0.65, 0.26);
  // Floor stand candelabra trio
  addCandle(7.6, 4.06, 5.2, 0.85, 0.24);
  addCandle(7.32, 4.06, 5.42, 0.55, 0.2);
  addCandle(7.86, 4.06, 4.98, 0.62, 0.2);
  // Stained-glass window sill candles
  addCandle(-0.55, 2.25, -10.85, 0.72, 0.24);
  addCandle(-0.18, 2.25, -10.72, 0.45, 0.2);
  addCandle(1.75, 2.25, -10.8, 0.64, 0.22);
  // Fireplace mantle candelabra
  v.addCenter(-8.65, 5.56, 1.05, 0.45, 0.2, 1.15, '#c8a45c', 'bronze');
  addCandle(-8.65, 5.66, 0.62, 0.58, 0.19);
  addCandle(-8.65, 5.66, 1.05, 0.82, 0.21);
  addCandle(-8.65, 5.66, 1.48, 0.55, 0.19);
  // Wall sconces
  for (const [sx, sy, sz] of sconcePositions) {
    addCandle(sx, sy + 0.49, sz, 0.48, 0.18);
  }

  // Crackling multi-voxel hearth flames
  const hearthFlameSpecs: Array<[number, number, number, number, number]> = [
    [-9.62, 1.45, 1.05, 0.36, 0.78],
    [-9.48, 1.38, 0.76, 0.28, 0.58],
    [-9.72, 1.38, 1.34, 0.28, 0.62],
    [-9.52, 1.62, 1.08, 0.22, 0.48],
  ];
  for (const [fx, fy, fz, fw, fh] of hearthFlameSpecs) {
    const fm = new THREE.Mesh(flameGeo, materials.flame);
    fm.scale.set(fw, fh, fw);
    fm.position.set(fx, fy + fh * 0.45, fz);
    group.add(fm);
    flames.push({
      mesh: fm,
      baseY: fm.position.y,
      baseScaleY: fh,
      phase: rand() * Math.PI * 2,
      speed: 7.5 + rand() * 4.5,
    });
  }

  // Compile all static voxels into minimal InstancedMeshes
  const compiled = v.compile(unitBox, materials, enableShadows);
  group.add(compiled.group);

  // ============================================================================
  // 13. FLOATING GOLDEN DUST MOTES (single InstancedMesh)
  // ============================================================================
  const dustCount = 38;
  const dustGeo = new THREE.BoxGeometry(0.085, 0.085, 0.085);
  const dustMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#f2d48c'),
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  disposables.push(dustGeo, dustMat);
  const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  dustMesh.frustumCulled = false;

  const dustMotes: DustMote[] = [];
  const initM4 = new THREE.Matrix4();
  for (let i = 0; i < dustCount; i++) {
    const mote: DustMote = {
      baseX: -7.2 + rand() * 14.5,
      baseY: 1.4 + rand() * 10.6,
      baseZ: -8.5 + rand() * 14.5,
      phase: rand() * Math.PI * 2,
      radius: 0.25 + rand() * 0.45,
      speed: 0.35 + rand() * 0.45,
    };
    dustMotes.push(mote);
    initM4.makeTranslation(mote.baseX, mote.baseY, mote.baseZ);
    dustMesh.setMatrixAt(i, initM4);
  }
  dustMesh.instanceMatrix.needsUpdate = true;
  group.add(dustMesh);

  return {
    group,
    flames,
    globeGroup,
    dustMesh,
    dustMotes,
    stainedGlassMats: [materials.glassAmber, materials.glassGold, materials.glassBlue],
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
      for (const m of compiled.meshes) m.dispose();
      for (const m of compiledChair.meshes) m.dispose();
      for (const m of compiledGlobe.meshes) m.dispose();
      dustMesh.dispose();
    },
  };
}
