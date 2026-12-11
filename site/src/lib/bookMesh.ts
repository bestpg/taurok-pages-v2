import * as THREE from 'three';
import { ProjectTome } from '../data/projects';
import {
  createBookCoverTexture,
  createBookPageTexture,
} from './voxelBuilder';

export interface InteractiveBookHandle {
  project: ProjectTome;
  root: THREE.Group;
  frontCoverPivot: THREE.Group;
  hitProxy: THREE.Mesh;
  foilMaterial: THREE.MeshStandardMaterial;
  coverMaterial: THREE.MeshStandardMaterial;
  beaconMesh: THREE.Mesh;
  beaconMaterial: THREE.MeshStandardMaterial;
  /** Soft bone-white inverted-hull outline used for the locate highlight */
  glowMesh: THREE.Mesh;
  glowMaterial: THREE.MeshBasicMaterial;
  restPos: THREE.Vector3;
  restQuat: THREE.Quaternion;
  pullDir: THREE.Vector3;
  /** Tooltip world anchor relative to root */
  labelAnchor: THREE.Vector3;
  /** Runtime animation blend weights */
  hoverProgress: number;
  pickupProgress: number;
  openProgress: number;
  /** Locate-on-shelf highlight blend weight (0..1) */
  highlightProgress: number;
  /** Resources for cleanup */
  disposables: Array<{ dispose: () => void }>;
}

const _tmpEuler = new THREE.Euler();

/**
 * Constructs a composite multi-part (10+ voxel components) interactive leather-bound book
 * with hinged front cover, gold spine ribs, embossed cover plate, parchment pages,
 * hanging silk bookmark ribbon, brass corner clasps, and subtle gilt glint indicator.
 *
 * Local coordinate convention before shelf placement:
 * - Bottom of book rests at y = 0 (grounded bottom-center pivot)
 * - Thickness along local X (centered at 0)
 * - Height along local Y (from 0 to height)
 * - Depth along local Z (spine faces +Z toward viewer when facing 'z+')
 */
export function createInteractiveBook(
  project: ProjectTome,
  maxAnisotropy: number,
  enableShadows: boolean,
): InteractiveBookHandle {
  const { book } = project;
  const { thickness: t, height: h, depth: d } = book;
  const disposables: Array<{ dispose: () => void }> = [];

  const root = new THREE.Group();
  root.name = `book-${project.id}`;

  const coverTex = createBookCoverTexture(
    project.volume,
    book.coverColor,
    book.foilColor,
    maxAnisotropy,
  );
  const pageTex = createBookPageTexture(maxAnisotropy);
  disposables.push(coverTex, pageTex);

  const coverMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(book.coverColor),
    roughness: 0.52,
    metalness: 0.08,
    emissive: new THREE.Color('#1a1414'),
    emissiveIntensity: 0.0,
  });

  const embossedFrontMat = new THREE.MeshStandardMaterial({
    map: coverTex,
    roughness: 0.44,
    metalness: 0.14,
    emissive: new THREE.Color('#1e1814'),
    emissiveIntensity: 0.04,
  });

  const spineAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(book.accentColor),
    roughness: 0.58,
    metalness: 0.06,
  });

  const foilMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(book.foilColor),
    roughness: 0.22,
    metalness: 0.9,
    emissive: new THREE.Color(book.foilColor),
    emissiveIntensity: 0.12,
    envMapIntensity: 0.7,
  });

  const pageMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c9c3b6'),
    roughness: 0.9,
    metalness: 0.0,
  });

  const innerPageMat = new THREE.MeshStandardMaterial({
    map: pageTex,
    roughness: 0.86,
    metalness: 0.0,
  });

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(book.ribbonColor),
    roughness: 0.78,
    metalness: 0.05,
  });

  const beaconMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#a33636'),
    emissive: new THREE.Color('#8e2b2b'),
    emissiveIntensity: 0.5,
    roughness: 0.32,
    metalness: 0.55,
  });

  disposables.push(
    coverMaterial,
    embossedFrontMat,
    spineAccentMat,
    foilMaterial,
    pageMat,
    innerPageMat,
    ribbonMat,
    beaconMaterial,
  );

  const boardT = Math.max(0.11, t * 0.19);
  const pageT = Math.max(0.22, t - boardT * 2);

  // 1. Spine block (faces +Z)
  const spineGeo = new THREE.BoxGeometry(t * 1.02, h, boardT * 1.15);
  disposables.push(spineGeo);
  const spine = new THREE.Mesh(spineGeo, coverMaterial);
  spine.position.set(0, h * 0.5, d * 0.5 - boardT * 0.55);
  spine.castShadow = enableShadows;
  spine.receiveShadow = enableShadows;
  root.add(spine);

  // 2. Inset spine leather label plate
  const labelGeo = new THREE.BoxGeometry(t * 0.82, h * 0.26, 0.045);
  disposables.push(labelGeo);
  const labelPlate = new THREE.Mesh(labelGeo, spineAccentMat);
  labelPlate.position.set(0, h * 0.65, d * 0.5 + 0.015);
  root.add(labelPlate);

  // 3. Raised antique gold spine ribs (4 classic gothic bands)
  const ribGeo = new THREE.BoxGeometry(t * 1.08, 0.095, 0.075);
  disposables.push(ribGeo);
  const ribHeights = [0.14, 0.36, 0.5, 0.84];
  for (const rf of ribHeights) {
    const rib = new THREE.Mesh(ribGeo, foilMaterial);
    rib.position.set(0, h * rf, d * 0.5 + 0.025);
    root.add(rib);
  }

  // 4. Center diamond gold emblem on spine (subtle interactive signifier)
  const beaconGeo = new THREE.BoxGeometry(t * 0.36, t * 0.36, 0.075);
  disposables.push(beaconGeo);
  const beaconMesh = new THREE.Mesh(beaconGeo, beaconMaterial);
  beaconMesh.position.set(0, h * 0.65, d * 0.5 + 0.042);
  beaconMesh.rotation.z = Math.PI / 4;
  root.add(beaconMesh);

  // 5. Back board cover (-X side)
  const backGeo = new THREE.BoxGeometry(boardT, h, d);
  disposables.push(backGeo);
  const backBoard = new THREE.Mesh(backGeo, coverMaterial);
  backBoard.position.set(-t * 0.5 + boardT * 0.5, h * 0.5, 0);
  backBoard.castShadow = enableShadows;
  backBoard.receiveShadow = enableShadows;
  root.add(backBoard);

  // 6. Parchment page block (inset slightly for authentic overhanging boards)
  const pageGeo = new THREE.BoxGeometry(pageT, h * 0.91, d * 0.92);
  disposables.push(pageGeo);
  const pages = new THREE.Mesh(pageGeo, [
    innerPageMat, // +X face revealed when front cover swings open!
    pageMat,
    pageMat,
    pageMat,
    pageMat,
    pageMat,
  ]);
  pages.position.set(0, h * 0.5, -0.02);
  pages.castShadow = enableShadows;
  pages.receiveShadow = enableShadows;
  root.add(pages);

  // 7. Hinged Front Cover Pivot (+X edge hinged along spine at z = +d/2)
  const frontCoverPivot = new THREE.Group();
  frontCoverPivot.position.set(t * 0.5 - boardT * 0.5, h * 0.5, d * 0.5 - boardT * 0.4);

  const frontGeo = new THREE.BoxGeometry(boardT, h, d);
  disposables.push(frontGeo);
  const frontBoard = new THREE.Mesh(frontGeo, [
    embossedFrontMat, // outward +X embossed cover art
    innerPageMat, // inside endpaper
    coverMaterial,
    coverMaterial,
    coverMaterial,
    coverMaterial,
  ]);
  frontBoard.position.set(0, 0, -d * 0.5 + boardT * 0.4);
  frontBoard.castShadow = enableShadows;
  frontBoard.receiveShadow = enableShadows;
  frontCoverPivot.add(frontBoard);

  // 8. Brass front-cover clasp & corner bosses
  const claspGeo = new THREE.BoxGeometry(boardT * 1.45, h * 0.14, 0.14);
  disposables.push(claspGeo);
  const clasp = new THREE.Mesh(claspGeo, foilMaterial);
  clasp.position.set(0.02, 0, -d + boardT * 0.48);
  frontCoverPivot.add(clasp);

  const cornerGeo = new THREE.BoxGeometry(boardT * 1.25, 0.22, 0.22);
  disposables.push(cornerGeo);
  const cornerOffsets: Array<[number, number]> = [
    [h * 0.5 - 0.11, -d + boardT * 0.4 + 0.11],
    [-h * 0.5 + 0.11, -d + boardT * 0.4 + 0.11],
  ];
  for (const [cy, cz] of cornerOffsets) {
    const boss = new THREE.Mesh(cornerGeo, foilMaterial);
    boss.position.set(0.01, cy, cz);
    frontCoverPivot.add(boss);
  }
  root.add(frontCoverPivot);

  // 9. Silk bookmark ribbon peeking out from top & spine bottom
  const ribbonTopGeo = new THREE.BoxGeometry(0.11, 0.24, 0.16);
  disposables.push(ribbonTopGeo);
  const ribbonTop = new THREE.Mesh(ribbonTopGeo, ribbonMat);
  ribbonTop.position.set(0, h * 0.96, d * 0.22);
  root.add(ribbonTop);

  // 10. Slightly enlarged invisible proxy box for forgiving, crisp raycasting
  const proxyGeo = new THREE.BoxGeometry(t + 0.46, h + 0.28, d + 0.45);
  const proxyMat = new THREE.MeshBasicMaterial({
    visible: false,
  });
  disposables.push(proxyGeo, proxyMat);
  const hitProxy = new THREE.Mesh(proxyGeo, proxyMat);
  hitProxy.position.set(0, h * 0.5, 0.08);
  hitProxy.userData.bookId = project.id;
  root.add(hitProxy);

  // 11. Soft bone-white inverted-hull outline for the locate highlight.
  //     BackSide + additive renders only the silhouette behind the book, so it
  //     reads as a clean white halo without tinting the book's own colors.
  const glowGeo = new THREE.BoxGeometry(t * 1.5, h * 1.12, d * 1.5);
  const glowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#f5f5f0'),
    transparent: true,
    opacity: 0,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const glowMesh = new THREE.Mesh(glowGeo, glowMat);
  glowMesh.position.set(0, h * 0.5, 0);
  glowMesh.renderOrder = 3;
  glowMesh.visible = false;
  glowMesh.raycast = () => {};
  disposables.push(glowGeo, glowMat);
  root.add(glowMesh);

  // Compute rest transform on shelf or flat on desk
  const restPos = new THREE.Vector3(...book.position);
  const restQuat = new THREE.Quaternion();
  const pullDir = new THREE.Vector3();

  if (book.facing === 'z+') {
    _tmpEuler.set(0, 0, book.tilt ?? 0);
    restQuat.setFromEuler(_tmpEuler);
    pullDir.set(0, 0.18, 0.95);
  } else if (book.facing === 'x+') {
    _tmpEuler.set(0, Math.PI * 0.5, book.tilt ?? 0);
    restQuat.setFromEuler(_tmpEuler);
    pullDir.set(0.95, 0.18, 0);
  } else {
    // Lying flat on the center reading desk, front cover facing straight up (+Y)
    _tmpEuler.set(0, -0.32, Math.PI * 0.5);
    restQuat.setFromEuler(_tmpEuler);
    // Offset Y by half thickness so bottom board sits flush on desk top surface
    restPos.y += t * 0.5 + 0.02;
    pullDir.set(0, 0.82, 0.12);
  }

  root.position.copy(restPos);
  root.quaternion.copy(restQuat);

  const labelAnchor =
    book.facing === 'flat'
      ? new THREE.Vector3(0.95, h * 0.5, 0)
      : new THREE.Vector3(0, h + 0.55, d * 0.35);

  return {
    project,
    root,
    frontCoverPivot,
    hitProxy,
    foilMaterial,
    coverMaterial,
    beaconMesh,
    beaconMaterial,
    glowMesh,
    glowMaterial: glowMat,
    restPos,
    restQuat,
    pullDir,
    labelAnchor,
    hoverProgress: 0,
    pickupProgress: 0,
    openProgress: 0,
    highlightProgress: 0,
    disposables,
  };
}
