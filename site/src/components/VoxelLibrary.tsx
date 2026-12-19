import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Flame,
  Moon,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  PROJECT_VISUALS as PROJECTS,
  ProjectTome,
} from '../data/projects';
import { useContent } from '../data/useContent';
import { useI18n } from '../i18n';
import { buildLibraryDiorama } from '../lib/libraryDiorama';
import {
  InteractiveBookHandle,
  createInteractiveBook,
  disposeGlowTexture,
} from '../lib/bookMesh';
import { libraryAudio } from '../lib/soundEffects';

export type CameraPresetId = 'isometric' | 'west' | 'east' | 'lectern';
export type LightingMood = 'candlelit' | 'moonlit';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  zoom: number;
}

const CAMERA_LABELS = {
  isometric: { de: 'Isometrisch', en: 'Isometric' },
  west: { de: 'Nordregale', en: 'North shelves' },
  east: { de: 'Kaminregale', en: 'Fireplace shelves' },
  lectern: { de: 'Lesepult', en: 'Reading desk' },
} as const;

const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'isometric',
    label: 'Isometric',
    position: [28, 22, 28],
    target: [-0.8, 5.2, -0.8],
    zoom: 1.0,
  },
  {
    id: 'west',
    label: 'North Shelves',
    position: [12, 14, 30],
    target: [0.2, 6.2, -9.2],
    zoom: 1.48,
  },
  {
    id: 'east',
    label: 'Fireplace Shelves',
    position: [30, 14, 12],
    target: [-9.2, 6.2, 0.2],
    zoom: 1.48,
  },
  {
    id: 'lectern',
    label: 'Reading Desk',
    position: [18, 17, 20],
    target: [1.4, 3.2, 1.2],
    zoom: 1.95,
  },
];

// Reusable math objects at module scope — zero GC allocations in the render loop
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camLeft = new THREE.Vector3();
const _camUp = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _rotMat = new THREE.Matrix4();
const _targetQuat = new THREE.Quaternion();
const _pointer = new THREE.Vector2();

interface HoverTooltipState {
  project: ProjectTome;
  x: number;
  y: number;
}

interface VoxelLibraryProps {
  activeProject: ProjectTome | null;
  pendingLocateId: string | null;
  onLocateHandled: () => void;
  onSelectProject: (project: ProjectTome) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const VoxelLibraryComponent: React.FC<VoxelLibraryProps> = ({
  activeProject,
  pendingLocateId,
  onLocateHandled,
  onSelectProject,
  theme,
  onToggleTheme,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('isometric');
  const [lightingMood, setLightingMood] = useState<LightingMood>('candlelit');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const [hoveredTooltip, setHoveredTooltip] = useState<HoverTooltipState | null>(null);
  const [pickingId, setPickingId] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const { t } = useI18n();
  const { projects: localizedProjects } = useContent();
  const localizedById = useMemo(
    () => new Map(localizedProjects.map((p) => [p.id, p] as const)),
    [localizedProjects],
  );

  // Refs bridging React state into the single-mount Three.js animation loop
  const activeIdRef = useRef<string | null>(activeProject?.id ?? null);
  const pickingIdRef = useRef<string | null>(null);
  const moodRef = useRef<LightingMood>(lightingMood);
  const themeRef = useRef<'dark' | 'light'>(theme);
  const onSelectRef = useRef(onSelectProject);
  const pickupTimerRef = useRef<number | null>(null);
  /** Book id pulsed by "Locate on Shelf"; cleared on selection or shelf interaction. */
  const highlightIdRef = useRef<string | null>(null);

  const transitionGoalRef = useRef<{
    active: boolean;
    position: THREE.Vector3;
    target: THREE.Vector3;
    zoom: number;
  }>({
    active: false,
    position: new THREE.Vector3(...CAMERA_PRESETS[0].position),
    target: new THREE.Vector3(...CAMERA_PRESETS[0].target),
    zoom: CAMERA_PRESETS[0].zoom,
  });

  useEffect(() => {
    activeIdRef.current = activeProject?.id ?? null;
    if (activeProject) {
      // A book was selected (3D click, catalogue or gallery) → settle the locate highlight.
      highlightIdRef.current = null;
    } else {
      pickingIdRef.current = null;
      setPickingId(null);
    }
  }, [activeProject]);

  useEffect(() => {
    moodRef.current = lightingMood;
  }, [lightingMood]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    onSelectRef.current = onSelectProject;
  }, [onSelectProject]);

  const applyCameraPreset = useCallback((id: CameraPresetId) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setCameraPreset(id);
    transitionGoalRef.current.active = true;
    transitionGoalRef.current.position.set(...preset.position);
    transitionGoalRef.current.target.set(...preset.target);
    transitionGoalRef.current.zoom = preset.zoom;
  }, []);

  const triggerBookPickup = useCallback((project: ProjectTome) => {
    if (pickupTimerRef.current) {
      window.clearTimeout(pickupTimerRef.current);
      pickupTimerRef.current = null;
    }
    libraryAudio.playBookPickup();
    pickingIdRef.current = project.id;
    setPickingId(project.id);
    setHoveredTooltip(null);
    setIndexOpen(false);

    // Let the user savor the 3D book sliding out & swinging its gold cover open before unfurling the monograph
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    pickupTimerRef.current = window.setTimeout(
      () => {
        onSelectRef.current(project);
        pickupTimerRef.current = null;
      },
      prefersReduced ? 60 : 460,
    );
  }, []);

  // Support "Locate on Shelf" triggered from the responsive Gallery below:
  // smoothly frame the bay and pulse a wax-crimson highlight on the book.
  useEffect(() => {
    if (!pendingLocateId) return;
    const found = PROJECTS.find((p) => p.id === pendingLocateId);
    if (found) {
      applyCameraPreset(found.book.zone);
      highlightIdRef.current = found.id;
    }
    onLocateHandled();
  }, [pendingLocateId, applyCameraPreset, onLocateHandled]);

  // Keyboard shortcut 'H' to toggle HUD dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (activeIdRef.current) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    libraryAudio.setEnabled(next);
    if (next) libraryAudio.playHover();
  };

  // Single-mount stable Three.js WebGL initialization
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // Detect software WebGL (SwiftShader, llvmpipe, WARP) for rendering-cost adaptation only
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // Low-end / mobile adaptation: coarse-pointer (touch) devices get a lower
    // device-pixel-ratio cap and smaller shadow maps to stay within the fill
    // rate budget while keeping the dark-fantasy look.
    const coarsePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    const dprCap = isSoftwareGl ? 1 : coarsePointer ? 1.5 : 2;
    const shadowSize = coarsePointer ? 1024 : 2048;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError(
        'WebGL rendering is unavailable in this browser. Browse every volume below in the Shelf Index or Project Gallery.',
      );
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initialW = Math.max(mount.clientWidth, 320);
    const initialH = Math.max(mount.clientHeight, 320);
    renderer.setSize(initialW, initialH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // Theme bases: obsidian (dark) vs weathered aged-iron slate (light). Both dark.
    const darkBg = new THREE.Color('#0b0c0e');
    const lightBg = new THREE.Color('#16191e');
    // Mood-driven fog tints (exact per lighting mode).
    const candleFog = new THREE.Color('#120e0b');
    const moonFog = new THREE.Color('#0c1016');
    const _bgTint = new THREE.Color();
    scene.background = (themeRef.current === 'dark' ? darkBg : lightBg).clone();
    scene.fog = new THREE.FogExp2(candleFog.getHex(), 0.012);

    // Procedural RoomEnvironment for rich brushed antique brass reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.28;
    pmremGenerator.dispose();

    // True Isometric Orthographic Camera
    const computeFrustum = (w: number) => (w < 640 ? 34 : w < 1024 ? 27.5 : 24.5);
    let frustumSize = computeFrustum(initialW);
    const aspect = initialW / initialH;
    const camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      -40,
      140,
    );
    camera.position.set(...CAMERA_PRESETS[0].position);
    camera.lookAt(...CAMERA_PRESETS[0].target);
    camera.zoom = CAMERA_PRESETS[0].zoom;
    camera.updateProjectionMatrix();

    // Smooth constrained OrbitControls so user can inspect the cutaway from natural angles
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minZoom = 0.78;
    controls.maxZoom = 2.6;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.minAzimuthAngle = Math.PI * 0.04;
    controls.maxAzimuthAngle = Math.PI * 0.46;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.85;
    controls.update();

    const cancelCameraTransition = () => {
      transitionGoalRef.current.active = false;
    };
    controls.addEventListener('start', cancelCameraTransition);

    // =========================================================================
    // WARM / COOL BALANCED STUDIO LIGHTING RIG (<= 2 shadow casters)
    // =========================================================================
    // Cold moonlit ambience; the room is now mostly shadow.
    const hemiLight = new THREE.HemisphereLight('#1b222c', '#0b0c0e', 0.35);
    scene.add(hemiLight);

    // Low, cold directional key light (casts the heavy moody shadows)
    const keyLight = new THREE.DirectionalLight('#8fa3bc', 0.8);
    keyLight.position.set(19, 28, 16);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    keyLight.shadow.camera.left = -20;
    keyLight.shadow.camera.right = 20;
    keyLight.shadow.camera.top = 20;
    keyLight.shadow.camera.bottom = -20;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 75;
    keyLight.shadow.bias = -0.0006;
    keyLight.shadow.normalBias = 0.035;
    scene.add(keyLight);

    // Cold rim separation for stone arches and shelf edges.
    const rimLight = new THREE.DirectionalLight('#5c728c', 0.45);
    rimLight.position.set(-18, 16, -14);
    scene.add(rimLight);

    // Barely-there cold front fill (the warm room bounce is candleFill below).
    const shelfFill = new THREE.DirectionalLight('#1b222c', 0.18);
    shelfFill.position.set(12, 8, 22);
    scene.add(shelfFill);

    // Warm tallow candles — boosted amber in Candle mode, near-off in Moon mode.
    const hearthLight = new THREE.PointLight('#d8893a', 4.5, 9.5, 2);
    hearthLight.position.set(-8.1, 2.3, 1.05);
    scene.add(hearthLight);

    // Tallow candle on the reading desk.
    const deskLight = new THREE.PointLight('#d8893a', 3.4, 7.8, 2);
    deskLight.position.set(3.8, 5.2, 0.2);
    scene.add(deskLight);

    // Faint cold glow through the stained-glass window (recolored per mood below).
    const windowLight = new THREE.PointLight('#6b5a3f', 1.0, 6.0, 2);
    windowLight.position.set(0.6, 7.2, -9.2);
    scene.add(windowLight);

    // Cold arcane/CRT glow at the desk terminal/server corner.
    const arcaneLight = new THREE.PointLight('#5a8276', 2.0, 4.5, 2);
    arcaneLight.position.set(4.2, 3.8, 1.4);
    scene.add(arcaneLight);

    // A second dim tallow sconce by the shelves.
    const shelfLight = new THREE.PointLight('#d8893a', 1.4, 6.0, 2);
    shelfLight.position.set(-1.95, 8.2, -9.8);
    scene.add(shelfLight);

    // Gentle warm room fill/bounce so dark wood and corners stay legible in
    // Candle mode; held at zero in Moon mode to keep that pass untouched.
    const candleFill = new THREE.PointLight('#d8893a', 0, 40, 2);
    candleFill.position.set(0.5, 6.4, 0.8);
    scene.add(candleFill);

    // Soft white rim light paired with the locate halo (repositioned to the
    // highlighted book each frame; off when nothing is located).
    const highlightLight = new THREE.PointLight('#ffffff', 0, 3.4, 2);
    highlightLight.position.set(0, 6, 0);
    scene.add(highlightLight);

    // =========================================================================
    // MOONBEAM — focused cool spotlight pouring in through the window
    // =========================================================================
    const moonTarget = new THREE.Object3D();
    moonTarget.position.set(1.6, 0.25, 2.4);
    scene.add(moonTarget);

    const moonBeam = new THREE.SpotLight('#82a8d4', 0, 70, 0.34, 0.9, 2);
    moonBeam.position.set(0.6, 11.2, -10.5);
    moonBeam.target = moonTarget;
    moonBeam.castShadow = !isSoftwareGl;
    moonBeam.shadow.mapSize.set(shadowSize, shadowSize);
    moonBeam.shadow.camera.near = 1;
    moonBeam.shadow.camera.far = 60;
    moonBeam.shadow.focus = 1;
    moonBeam.shadow.bias = -0.0009;
    moonBeam.shadow.normalBias = 0.04;
    scene.add(moonBeam);

    // Faint angled light-shaft cue (additive, never blocks clicks).
    // A vertical alpha gradient feathers both ends so the cone has no hard rims.
    const beamFadeCanvas = document.createElement('canvas');
    beamFadeCanvas.width = 8;
    beamFadeCanvas.height = 128;
    const beamFadeCtx = beamFadeCanvas.getContext('2d');
    if (beamFadeCtx) {
      const beamFadeGradient = beamFadeCtx.createLinearGradient(0, 0, 0, 128);
      beamFadeGradient.addColorStop(0.0, '#000000');
      beamFadeGradient.addColorStop(0.2, '#ffffff');
      beamFadeGradient.addColorStop(0.55, '#ffffff');
      beamFadeGradient.addColorStop(0.82, '#b4b4b4');
      beamFadeGradient.addColorStop(1.0, '#000000');
      beamFadeCtx.fillStyle = beamFadeGradient;
      beamFadeCtx.fillRect(0, 0, 8, 128);
    }
    const beamFadeTex = new THREE.CanvasTexture(beamFadeCanvas);
    beamFadeTex.colorSpace = THREE.NoColorSpace;
    beamFadeTex.needsUpdate = true;

    const beamStart = new THREE.Vector3(0.6, 11.2, -10.5);
    const beamEnd = new THREE.Vector3(1.6, 0.25, 2.4);
    const beamDelta = new THREE.Vector3().subVectors(beamEnd, beamStart);
    const beamLength = beamDelta.length();
    const beamGeo = new THREE.ConeGeometry(2.6, beamLength, 28, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#8fb6e6'),
      alphaMap: beamFadeTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beamShaft = new THREE.Mesh(beamGeo, beamMat);
    beamShaft.position.copy(beamStart).addScaledVector(beamDelta, 0.5);
    beamShaft.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      beamDelta.clone().normalize().negate(),
    );
    beamShaft.renderOrder = 2;
    beamShaft.raycast = () => {};
    scene.add(beamShaft);

    // =========================================================================
    // BUILD MAGICAL VOXEL LIBRARY DIORAMA + 8 INTERACTIVE PROJECT BOOKS
    // =========================================================================
    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const diorama = buildLibraryDiorama(maxAnisotropy, !isSoftwareGl);
    scene.add(diorama.group);

    const bookHandles: InteractiveBookHandle[] = [];
    const hitProxies: THREE.Mesh[] = [];
    const bookById = new Map<string, InteractiveBookHandle>();

    for (const proj of PROJECTS) {
      const handle = createInteractiveBook(proj, maxAnisotropy, !isSoftwareGl);
      scene.add(handle.root);
      bookHandles.push(handle);
      hitProxies.push(handle.hitProxy);
      bookById.set(proj.id, handle);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // =========================================================================
    // RAYCASTING FOR BOOK HOVER & CLICK (throttled on pointermove)
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    let hoveredId: string | null = null;
    let lastRaycastTime = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return true;
    };

    const pickBookAtPointer = (): InteractiveBookHandle | null => {
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(hitProxies, false);
      if (hits.length === 0) return null;
      const id = hits[0].object.userData.bookId as string | undefined;
      return id ? bookById.get(id) ?? null : null;
    };

    const projectTooltipPosition = (handle: InteractiveBookHandle) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _vec3A.copy(handle.labelAnchor).applyMatrix4(handle.root.matrixWorld);
      _vec3A.project(camera);
      const rawX = ((_vec3A.x + 1) * 0.5) * rect.width;
      const rawY = ((-_vec3A.y + 1) * 0.5) * rect.height;
      // Clamp cleanly inside viewport bounds
      return {
        x: Math.max(125, Math.min(rect.width - 125, rawX)),
        y: Math.max(58, Math.min(rect.height - 130, rawY)),
      };
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (activeIdRef.current || pickingIdRef.current) {
        if (hoveredId) {
          hoveredId = null;
          renderer.domElement.style.cursor = 'grab';
          setHoveredTooltip(null);
        }
        return;
      }
      const now = performance.now();
      if (now - lastRaycastTime < 40) return;
      lastRaycastTime = now;

      if (!updatePointerNdc(e.clientX, e.clientY)) return;
      const hit = pickBookAtPointer();
      const nextId = hit ? hit.project.id : null;

      if (nextId !== hoveredId) {
        hoveredId = nextId;
        if (hit) {
          renderer.domElement.style.cursor = 'pointer';
          libraryAudio.playHover();
          const pt = projectTooltipPosition(hit);
          setHoveredTooltip({ project: hit.project, x: pt.x, y: pt.y });
        } else {
          renderer.domElement.style.cursor = 'grab';
          setHoveredTooltip(null);
        }
      } else if (hit) {
        const pt = projectTooltipPosition(hit);
        setHoveredTooltip((prev) =>
          prev && prev.project.id === hit.project.id
            ? { project: hit.project, x: pt.x, y: pt.y }
            : prev,
        );
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      // Any direct interaction with the shelf settles the locate highlight.
      highlightIdRef.current = null;
      if (!hoveredId) renderer.domElement.style.cursor = 'grabbing';
    };

    const handlePointerUp = (e: PointerEvent) => {
      renderer.domElement.style.cursor = hoveredId ? 'pointer' : 'grab';
      if (activeIdRef.current || pickingIdRef.current) return;
      const dragDist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y,
      );
      // Distinguish crisp click/tap from orbiting drag
      if (dragDist > 7) return;
      if (!updatePointerNdc(e.clientX, e.clientY)) return;
      const hit = pickBookAtPointer();
      if (hit) {
        triggerBookPickup(hit.project);
      }
    };

    const handlePointerLeave = () => {
      hoveredId = null;
      renderer.domElement.style.cursor = 'grab';
      setHoveredTooltip(null);
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    // WebGL context loss safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.floor(entry.contentRect.width), 280);
        const h = Math.max(Math.floor(entry.contentRect.height), 280);
        frustumSize = computeFrustum(w);
        const nextAspect = w / h;
        camera.left = (-frustumSize * nextAspect) / 2;
        camera.right = (frustumSize * nextAspect) / 2;
        camera.top = frustumSize / 2;
        camera.bottom = -frustumSize / 2;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(mount);

    // =========================================================================
    // CONTINUOUS ANIMATION LOOP (fenceSync paced on Software WebGL!)
    // =========================================================================
    let frameId = 0;
    let disposed = false;
    let paused = false;
    let intersecting = true;
    let lastTime = performance.now();
    let elapsed = 0;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const scheduleNext = () => {
      if (disposed || paused) return;
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    // Pause rendering entirely when the library scrolls offscreen or the tab is
    // hidden — saves CPU/GPU and battery on mobile without changing the look
    // whenever it is visible.
    const pause = () => {
      if (paused) return;
      paused = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };
    const resume = () => {
      if (!paused || disposed) return;
      paused = false;
      lastTime = performance.now();
      scheduleNext();
    };

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        intersecting = entries[entries.length - 1]?.isIntersecting ?? true;
        if (intersecting && !document.hidden) resume();
        else pause();
      },
      { threshold: 0.01 },
    );
    visibilityObserver.observe(mount);

    const onVisibilityChange = () => {
      if (document.hidden) pause();
      else if (intersecting) resume();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const tick = () => {
      if (disposed || paused) return;

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      elapsed += prefersReducedMotion ? dt * 0.08 : dt;

      // 1. Smooth background + fog tint (theme base, mood-tinted)
      const isCandle = moodRef.current === 'candlelit';
      const themeBase = themeRef.current === 'dark' ? darkBg : lightBg;
      const moodFog = isCandle ? candleFog : moonFog;
      // Fog carries the exact mood tint; the page beyond reads as the theme base.
      (scene.background as THREE.Color).lerp(
        _bgTint.copy(moodFog).lerp(themeBase, 0.4),
        1 - Math.exp(-6 * dt),
      );
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(moodFog, 1 - Math.exp(-6 * dt));
      }

      // 2. Smooth lighting mood crossfade (Candlelit warm amber vs Moonlit blue-silver)
      const flickerA = 1 + Math.sin(elapsed * 7.4) * 0.08 + Math.sin(elapsed * 13.1) * 0.04;
      const flickerB = 1 + Math.cos(elapsed * 6.2) * 0.05;
      const arcanePulse = 1 + Math.sin(elapsed * 0.8) * 0.08;
      const kMood = 1 - Math.exp(-4 * dt);

      // Exposure keeps Candle warm/bright and Moon deeper for strong contrast.
      renderer.toneMappingExposure = THREE.MathUtils.damp(
        renderer.toneMappingExposure,
        isCandle ? 1.1 : 0.93,
        4,
        dt,
      );

      // Cool key/rim stay present in both modes but lead in Moon mode.
      keyLight.intensity = THREE.MathUtils.damp(
        keyLight.intensity,
        isCandle ? 0.3 : 0.95,
        4.5,
        dt,
      );
      keyLight.color.lerp(
        isCandle ? _vec3Color('#907b59') : _vec3Color('#8faece'),
        kMood,
      );
      rimLight.intensity = THREE.MathUtils.damp(
        rimLight.intensity,
        isCandle ? 0.18 : 0.6,
        4.5,
        dt,
      );

      // Shared ambient/hemisphere — never washes out or zeroes a mode.
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        isCandle ? 0.14 : 0.42,
        4.5,
        dt,
      );
      hemiLight.color.lerp(
        isCandle ? _vec3Color('#31200f') : _vec3Color('#1b2735'),
        kMood,
      );
      hemiLight.groundColor.lerp(
        isCandle ? _vec3Color('#150d06') : _vec3Color('#0a0d12'),
        kMood,
      );
      scene.environmentIntensity = THREE.MathUtils.damp(
        scene.environmentIntensity,
        isCandle ? 0.1 : 0.3,
        4,
        dt,
      );

      // Warm tallow sources — strong amber in Candle mode, near-off in Moon mode.
      hearthLight.intensity = (isCandle ? 14.5 : 0.3) * flickerA;
      hearthLight.color.lerp(_vec3Color('#d8893a'), kMood);
      deskLight.intensity = (isCandle ? 11 : 0.24) * flickerB;
      deskLight.color.lerp(_vec3Color('#d8893a'), kMood);
      shelfLight.intensity = (isCandle ? 5.2 : 0.16) * flickerB;
      shelfLight.color.lerp(_vec3Color('#d8893a'), kMood);
      // Gentle warm bounce; strictly zero in Moon mode.
      candleFill.intensity = THREE.MathUtils.damp(
        candleFill.intensity,
        isCandle ? 5 : 0,
        4,
        dt,
      );

      // Window glow — muted warm in Candle mode, cool moonlight read in Moon mode.
      windowLight.intensity = THREE.MathUtils.damp(
        windowLight.intensity,
        isCandle ? 0.3 : 1.1,
        4,
        dt,
      );
      windowLight.color.lerp(
        isCandle ? _vec3Color('#6b5a3f') : _vec3Color('#6e8fa6'),
        kMood,
      );

      arcaneLight.intensity =
        THREE.MathUtils.damp(arcaneLight.intensity, isCandle ? 1.6 : 2.4, 4, dt) *
        arcanePulse;

      // Focused moonbeam spotlight + faint shaft cue (Moon mode only).
      moonBeam.intensity = THREE.MathUtils.damp(
        moonBeam.intensity,
        isCandle ? 0 : 153,
        4,
        dt,
      );
      beamMat.opacity = THREE.MathUtils.damp(beamMat.opacity, isCandle ? 0 : 0.026, 4, dt);
      beamShaft.visible = beamMat.opacity > 0.005;

      // Window stained-glass rim: cool moonlit highlight vs faint warm inner glow.
      for (const glassMat of diorama.stainedGlassMats) {
        glassMat.emissive.lerp(
          isCandle ? _vec3Color('#2a1c0e') : _vec3Color('#7fa4ce'),
          kMood,
        );
        glassMat.emissiveIntensity = THREE.MathUtils.damp(
          glassMat.emissiveIntensity,
          isCandle ? 0.18 : 0.62,
          4,
          dt,
        );
      }

      // 3. Smooth damped camera preset transitions
      const goal = transitionGoalRef.current;
      if (goal.active) {
        const lambda = isSoftwareGl ? 10 : 5.8;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.position.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.position.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.position.z, lambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, goal.target.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, goal.target.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, goal.target.z, lambda, dt);
        camera.zoom = THREE.MathUtils.damp(camera.zoom, goal.zoom, lambda, dt);
        camera.updateProjectionMatrix();

        if (
          camera.position.distanceTo(goal.position) < 0.08 &&
          controls.target.distanceTo(goal.target) < 0.08 &&
          Math.abs(camera.zoom - goal.zoom) < 0.008
        ) {
          goal.active = false;
        }
      }
      controls.update();

      // 4. Animate crackling voxel candle & hearth flames
      for (let i = 0; i < diorama.flames.length; i++) {
        const f = diorama.flames[i];
        const wave = Math.sin(elapsed * f.speed + f.phase);
        const sy = f.baseScaleY * (0.86 + wave * 0.22);
        f.mesh.scale.y = sy;
        f.mesh.position.y = f.baseY + (sy - f.baseScaleY) * 0.45;
      }

      // 5. Gently rotate the brass celestial globe
      diorama.globeGroup.rotation.y += dt * (prefersReducedMotion ? 0 : 0.26);

      // 6. Drift floating golden dust motes
      if (!prefersReducedMotion) {
        for (let i = 0; i < diorama.dustMotes.length; i++) {
          const m = diorama.dustMotes[i];
          const mx = m.baseX + Math.sin(elapsed * m.speed + m.phase) * m.radius;
          const my = m.baseY + Math.cos(elapsed * m.speed * 0.72 + m.phase) * 0.42;
          const mz = m.baseZ + Math.cos(elapsed * m.speed * 0.9 + m.phase) * m.radius;
          _mat4.makeTranslation(mx, my, mz);
          diorama.dustMesh.setMatrixAt(i, _mat4);
        }
        diorama.dustMesh.instanceMatrix.needsUpdate = true;
      }

      // 7. Compute camera basis once for book hero presentation orientation
      camera.getWorldDirection(_camForward);
      _camRight.crossVectors(_camForward, camera.up).normalize();
      _camUp.crossVectors(_camRight, _camForward).normalize();

      // Orient picked-up book so its +X embossed front cover faces the viewer cleanly.
      // Use a proper right-handed basis: X=toward camera, Y=up, Z=left.  The
      // previous +camRight column was a reflection and mirrored the open book.
      _vec3C.copy(_camForward).negate(); // points toward camera -> local +X
      _camLeft.copy(_camRight).negate();
      _rotMat.makeBasis(_vec3C, _camUp, _camLeft);
      _targetQuat.setFromRotationMatrix(_rotMat);

      const selectedId = activeIdRef.current ?? pickingIdRef.current;
      const highlightId = highlightIdRef.current;
      const hlPulse = 0.62 + 0.38 * Math.sin(elapsed * 3.4);

      // 8. Animate each of the 8 interactive project books
      for (let i = 0; i < bookHandles.length; i++) {
        const bh = bookHandles[i];
        const isPicked = selectedId === bh.project.id;
        const isHovered = hoveredId === bh.project.id && !selectedId;
        const isHighlighted =
          highlightId === bh.project.id && !selectedId && !isHovered;

        bh.hoverProgress = THREE.MathUtils.damp(
          bh.hoverProgress,
          isHovered ? 1 : 0,
          11,
          dt,
        );
        // Locate highlight: wax-crimson pulse + a slightly larger forward nudge.
        bh.highlightProgress = THREE.MathUtils.damp(
          bh.highlightProgress,
          isHighlighted ? 1 : 0,
          5,
          dt,
        );
        bh.pickupProgress = THREE.MathUtils.damp(
          bh.pickupProgress,
          isPicked ? 1 : 0,
          7.2,
          dt,
        );
        bh.openProgress = THREE.MathUtils.damp(
          bh.openProgress,
          isPicked && bh.pickupProgress > 0.42 ? 1 : 0,
          6.8,
          dt,
        );

        const hl = bh.highlightProgress;

        // Rest + subtle hover slide-out, plus a larger locate highlight nudge
        _vec3A
          .copy(bh.restPos)
          .addScaledVector(bh.pullDir, bh.hoverProgress * 0.07 + hl * 0.13);

        if (bh.pickupProgress > 0.002) {
          // Camera-anchored foreground spot: half-way between the camera and the
          // orbit target, so the open book always floats in the open front of the
          // room — clear of every shelf and wall regardless of camera angle.
          const camDistance = camera.position.distanceTo(controls.target);
          const foregroundDistance = THREE.MathUtils.clamp(camDistance * 0.5, 9, 20);
          _vec3B
            .copy(camera.position)
            .addScaledVector(_camForward, foregroundDistance)
            .addScaledVector(_camUp, -0.7);

          // Gentle arc lift as the volume leaves the shelf.
          const arcLift = Math.sin(bh.pickupProgress * Math.PI) * 0.9;
          bh.root.position.lerpVectors(_vec3A, _vec3B, bh.pickupProgress);
          bh.root.position.y += arcLift;

          bh.root.quaternion.slerpQuaternions(
            bh.restQuat,
            _targetQuat,
            bh.pickupProgress,
          );
          const s = 1 + bh.pickupProgress * 1.15;
          bh.root.scale.setScalar(s);
        } else {
          bh.root.position.copy(_vec3A);
          bh.root.quaternion.copy(bh.restQuat);
          const s = 1 + bh.hoverProgress * 0.07 + hl * 0.06;
          bh.root.scale.setScalar(s);
        }

        // Swing the hinged front cover toward the viewer/left and lay it almost
        // flat beside the pages. The negative direction keeps the cover on the
        // front side of the book instead of folding it in behind the pages.
        bh.frontCoverPivot.rotation.y = -bh.openProgress * Math.PI * 0.98;

        // Subtle warm golden glint on interactive spines (elevated smoothly on hover).
        // The locate highlight never tints the book's own spine/trim colors.
        const basePulse = 0.22 + Math.sin(elapsed * 1.65 + i * 0.9) * 0.08;
        bh.foilMaterial.emissiveIntensity =
          basePulse + bh.hoverProgress * 0.65 + bh.pickupProgress * 0.4;
        bh.beaconMaterial.emissiveIntensity =
          0.45 + Math.sin(elapsed * 2.1 + i * 1.1) * 0.2 + bh.hoverProgress * 0.9;
        bh.coverMaterial.emissiveIntensity =
          bh.hoverProgress * 0.48 + bh.pickupProgress * 0.3;

        // Soft diffused white halo for the located book (fades while picked).
        const glowOpacity = hl * (0.55 + 0.18 * hlPulse) * (1 - bh.pickupProgress * 0.7);
        bh.glowMaterial.opacity = glowOpacity;
        const glowBreath = 1 + hl * 0.08 * (0.5 + 0.5 * hlPulse);
        bh.glowSprite.scale.set(
          bh.glowBaseSize * glowBreath,
          bh.glowBaseSize * glowBreath,
          1,
        );
        bh.glowSprite.visible = glowOpacity > 0.006;
      }

      // Single shared white rim light placed on the located book's halo.
      const glowBook = highlightId ? bookById.get(highlightId) : undefined;
      if (glowBook && selectedId === null && glowBook.highlightProgress > 0.01) {
        glowBook.glowSprite.updateWorldMatrix(true, false);
        glowBook.glowSprite.getWorldPosition(_vec3A);
        highlightLight.position.copy(_vec3A);
        highlightLight.intensity = glowBook.highlightProgress * (1.5 + 0.6 * hlPulse);
      } else {
        highlightLight.intensity = THREE.MathUtils.damp(highlightLight.intensity, 0, 6, dt);
      }

      renderer.render(scene, camera);

      scheduleNext();
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (pickupTimerRef.current) {
        window.clearTimeout(pickupTimerRef.current);
      }
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelCameraTransition);
      controls.dispose();

      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      diorama.dispose();
      for (const bh of bookHandles) {
        for (const d of bh.disposables) d.dispose();
      }
      disposeGlowTexture();
      beamGeo.dispose();
      beamMat.dispose();
      beamFadeTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [triggerBookPickup]);

  return (
    <div
      ref={containerRef}
      className="relative h-[540px] w-full overflow-hidden bg-surface-inset sm:h-[600px] lg:h-[660px]"
    >
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label={t({ de: 'Interaktive isometrische gotische Voxel-Bibliothek mit fünf aufnehmbaren Projektbüchern. Benutze den Regal-Index unten, um ein Buch per Tastatur zu wählen, oder klicke direkt auf ein goldbeschlagenes Buch.', en: 'Interactive isometric gothic voxel library with five pick-up-able project books. Use the shelf index controls below to select a book with keyboard or click any gold-clasped book directly.' })}
      />

      {/* Fallback UI if WebGL fails or loses context */}
      {(webglError || contextLost) && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-surface p-8 text-center">
          <BookOpen className="mb-3 h-8 w-8 text-brass" />
          <p className="font-display text-2xl text-ink">
            {contextLost ? t({ de: 'Bibliotheksansicht wird wiederhergestellt', en: 'Restoring library view' }) : t({ de: '3D-Archiv nicht verfügbar', en: '3D archive unavailable' })}
          </p>
          <p className="mt-2 max-w-md text-sm text-ink-muted">
            {webglError || t({ de: 'Der WebGL-Kontext wurde unterbrochen. Benutze den Regal-Index unten, um einen Projektband zu öffnen.', en: 'The WebGL context was interrupted. Use the shelf index below to open any project volume.' })}
          </p>
        </div>
      )}

      {/* Subtle corner orientation caption (non-obstructive, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 hidden sm:block">
        <div className="border border-border-ornate/80 bg-surface/95 px-3 py-1.5 text-xs text-ink-muted">
          <span className="font-display text-sm italic text-brass">
            {pickingId ? t({ de: 'Band wird geöffnet …', en: 'Opening volume…' }) : t({ de: 'Klick auf ein Buch', en: 'Click any book' })}
          </span>
          <span className="mx-2 text-border-ornate" aria-hidden="true">
            ·
          </span>
          <span>{t({ de: 'Zum Drehen ziehen', en: 'Drag to orbit' })}</span>
        </div>
      </div>

      {/* World-projected floating hover tooltip for the hovered book */}
      {hoveredTooltip && !activeProject && !pickingId && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full pb-3 transition-opacity duration-150"
          style={{
            left: `${hoveredTooltip.x}px`,
            top: `${hoveredTooltip.y}px`,
          }}
        >
          <div className="min-w-[210px] border border-brass/75 bg-surface px-3.5 py-2.5 shadow-xl">
            <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-brass">
              <span>{hoveredTooltip.project.volume}</span>
              <span aria-hidden="true">·</span>
              <span>{hoveredTooltip.project.year}</span>
            </div>
            <p className="mt-0.5 font-display text-xl leading-tight font-semibold text-ink">
              {localizedById.get(hoveredTooltip.project.id)?.title ?? hoveredTooltip.project.title}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {t(CATEGORY_LABELS[hoveredTooltip.project.category])}
            </p>
          </div>
          {/* Tiny diamond pointer tick */}
          <div className="mx-auto -mt-1.5 h-2.5 w-2.5 rotate-45 border-r border-b border-brass/75 bg-surface" />
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Side-Panel Occlusion, Zero backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-center px-3">
        {/* Collapse / Expand toggle tab hugging the top of the dock */}
        <button
          type="button"
          onClick={() => {
            setDockCollapsed((prev) => !prev);
            setIndexOpen(false);
          }}
          className="pointer-events-auto mb-1 inline-flex items-center gap-1.5 border border-border-ornate bg-surface/95 px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-brass hover:text-ink whitespace-nowrap shrink-0"
          aria-expanded={!dockCollapsed}
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5 text-brass" />
              {t({ de: 'Steuerung zeigen', en: 'Show controls' })}
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5 text-brass" />
              {t({ de: 'Steuerung verbergen', en: 'Hide controls' })}
            </>
          )}
        </button>

        {/* Expandable Shelf Index Drawer directly above the dock */}
        {!dockCollapsed && indexOpen && (
          <div className="pointer-events-auto mb-1.5 w-full max-w-[900px] border border-border-ornate bg-surface/98 p-3 shadow-2xl">
            <div className="mb-2 flex items-center justify-between border-b border-border-hair pb-1.5">
              <span className="font-display text-base font-semibold text-ink">
                {t({ de: 'Regalkatalog', en: 'Shelf catalogue' })}
              </span>
              <span className="text-xs text-ink-muted">
                {t({ de: 'Band direkt auswählen', en: 'Jump to a volume' })}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
              {PROJECTS.map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => {
                    applyCameraPreset(proj.book.zone);
                    triggerBookPickup(proj);
                  }}
                  className="group flex items-center gap-2.5 border border-border-hair bg-surface-raised px-2.5 py-2 text-left transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[rgba(142,43,43,0.5)] hover:shadow-[0_10px_24px_-14px_rgba(142,43,43,0.55)] focus-visible:border-[rgba(142,43,43,0.6)]"
                >
                  <span
                    className="h-7 w-2 shrink-0 border border-brass/50"
                    style={{ backgroundColor: proj.book.coverColor }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-sm font-semibold text-ink group-hover:text-brass">
                      {localizedById.get(proj.id)?.title ?? proj.title}
                    </span>
                    <span className="block truncate text-[11px] font-mono tabular-nums text-ink-muted">
                      {proj.volume} · {proj.year}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Main Horizontal Bottom Control Dock */}
        <div
          className={`pointer-events-auto max-w-[min(940px,96vw)] overflow-x-auto border border-border-ornate bg-surface/96 px-2 py-1.5 shadow-2xl transition-all duration-200 ${
            dockCollapsed
              ? 'pointer-events-none translate-y-16 opacity-0'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <div className="flex items-center gap-1.5">
            {/* Camera View Presets */}
            <div
              className="flex items-center gap-1"
              role="group"
              aria-label={t({ de: 'Kameraansichten', en: 'Camera views' })}
            >
              {CAMERA_PRESETS.map((preset) => {
                const active = cameraPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyCameraPreset(preset.id)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border border-accent/70 bg-accent/10 text-accent-hover'
                        : 'border border-transparent text-ink-muted hover:text-ink'
                    }`}
                  >
                    {t(CAMERA_LABELS[preset.id])}
                  </button>
                );
              })}
            </div>

            <span className="mx-1 h-4 w-px shrink-0 bg-border-hair" aria-hidden="true" />

            {/* Shelf Catalogue Index Trigger */}
            <button
              type="button"
              onClick={() => setIndexOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                indexOpen
                  ? 'border border-accent/70 bg-accent/10 text-accent-hover'
                  : 'border border-border-hair text-ink hover:border-brass'
              }`}
              aria-expanded={indexOpen}
            >
              <BookOpen className="h-3.5 w-3.5 text-brass" />
              {t({ de: 'Bücher', en: 'Books' })} ({PROJECTS.length})
            </button>

            <span className="mx-1 h-4 w-px shrink-0 bg-border-hair" aria-hidden="true" />

            {/* Lighting Mood Toggle */}
            <button
              type="button"
              onClick={() =>
                setLightingMood((m) => (m === 'candlelit' ? 'moonlit' : 'candlelit'))
              }
              className="inline-flex items-center gap-1.5 border border-transparent px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-border-hair hover:text-ink whitespace-nowrap shrink-0"
              title={t({ de: 'Bibliotheksbeleuchtung umschalten', en: 'Switch library lighting' })}
            >
              {lightingMood === 'candlelit' ? (
                <>
                  <Flame className="h-3.5 w-3.5 text-brass" />
                  {t({ de: 'Kerze', en: 'Candle' })}
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-brass" />
                  {t({ de: 'Mond', en: 'Moon' })}
                </>
              )}
            </button>

            {/* Audio Toggle */}
            <button
              type="button"
              onClick={handleToggleSound}
              className="inline-flex items-center gap-1.5 border border-transparent px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-border-hair hover:text-ink whitespace-nowrap shrink-0"
              aria-pressed={soundEnabled}
              title={t({ de: 'Dezente Seiten- und Regalgeräusche umschalten', en: 'Toggle subtle page and shelf audio' })}
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-brass" />
                  {t({ de: 'Ton an', en: 'Sound on' })}
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5" />
                  {t({ de: 'Stumm', en: 'Muted' })}
                </>
              )}
            </button>

            {/* Site Theme Toggle (Dark Mode default / Aged Vellum light) */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 border border-transparent px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-border-hair hover:text-ink whitespace-nowrap shrink-0"
              title={t({ de: 'Zwischen dunklem Obsidian und hellem Pergament umschalten', en: 'Switch between dark obsidian and aged vellum theme' })}
            >
              {theme === 'dark' ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-brass" />
                  {t({ de: 'Dunkel', en: 'Dark' })}
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-brass" />
                  {t({ de: 'Hell', en: 'Light' })}
                </>
              )}
            </button>

            {/* Reset Isometric View */}
            <button
              type="button"
              onClick={() => applyCameraPreset('isometric')}
              className="inline-flex items-center justify-center border border-transparent p-1.5 text-ink-muted transition-colors hover:border-border-hair hover:text-ink shrink-0"
              aria-label={t({ de: 'Kamera auf isometrische Ansicht zurücksetzen', en: 'Reset camera to isometric view' })}
              title={t({ de: 'Ansicht zurücksetzen', en: 'Reset view' })}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Memoized: the Three.js scene lives in a single mount effect, so re-renders of
// the parent (menu, theme toggle, modal open) need not redraw the HUD.
export const VoxelLibrary = React.memo(VoxelLibraryComponent);

// Pre-allocated color scratch map to prevent allocations in the lighting crossfade
const colorCache = new Map<string, THREE.Color>();
function _vec3Color(hex: string): THREE.Color {
  let c = colorCache.get(hex);
  if (!c) {
    c = new THREE.Color(hex);
    colorCache.set(hex, c);
  }
  return c;
}
