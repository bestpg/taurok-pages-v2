import nocturneImg from '../assets/images/project_nocturne_synth_1796651909165.jpg';
import velvetAtlasImg from '../assets/images/project_velvet_atlas_1796651910913.jpg';
import obsidianTypeImg from '../assets/images/project_obsidian_type_1796651912722.jpg';
import verdigrisGalleryImg from '../assets/images/project_verdigris_gallery_1796651914106.jpg';
import chronicleCmsImg from '../assets/images/project_chronicle_cms_1796651913805.jpg';
import solsticeClockImg from '../assets/images/project_solstice_clock_1796651915715.jpg';

export type ProjectCategory =
  | '3D & WebGL'
  | 'Design Systems'
  | 'Editorial'
  | 'Creative Tools';

export interface ProjectMetric {
  value: string;
  label: string;
}

export interface BookPlacement {
  /** Which shelf area the book lives in for camera focusing */
  zone: 'west' | 'east' | 'lectern';
  /** World voxel coordinates of the bottom-center of the book */
  position: [number, number, number];
  /** Orientation on shelf: facing +Z (west wall), facing +X (east wall), or lying flat on lectern/desk */
  facing: 'z+' | 'x+' | 'flat';
  /** Tilt slightly if leaning on a shelf */
  tilt?: number;
  /** Book dimensions in voxel units */
  thickness: number;
  height: number;
  depth: number;
  /** Leather binding hex color */
  coverColor: string;
  /** Secondary spine inlay hex */
  accentColor: string;
  /** Gold foil tone */
  foilColor: string;
  /** Ribbon bookmark color */
  ribbonColor: string;
  /** Shelf location label displayed in catalogue */
  shelfLabel: string;
}

export interface ProjectTome {
  id: string;
  volume: string;
  callNumber: string;
  title: string;
  subtitle: string;
  category: ProjectCategory;
  year: string;
  client: string;
  role: string;
  duration: string;
  summary: string;
  narrative: string[];
  architectureNotes: string[];
  stack: string[];
  metrics: ProjectMetric[];
  image?: string;
  imageAlt: string;
  plateVariant?: 'hearthstone-tokens' | 'loom-lattice';
  liveUrl: string;
  sourceUrl: string;
  book: BookPlacement;
  featured?: boolean;
  codeExcerpt: {
    filename: string;
    caption: string;
    snippet: string;
  };
}

export const PROJECT_CATEGORIES: Array<'All Works' | ProjectCategory> = [
  'All Works',
  '3D & WebGL',
  'Design Systems',
  'Editorial',
  'Creative Tools',
];

export const PROJECTS: ProjectTome[] = [
  {
    id: 'nocturne-audio',
    volume: 'Vol. I',
    callNumber: 'ARC-101',
    title: 'Nocturne Synth',
    subtitle: 'Browser-native wavetable synthesizer and convolution hall',
    category: 'Creative Tools',
    year: '2026',
    client: 'Kestrel Instruments',
    role: 'Lead Frontend Engineer',
    duration: '14 Weeks',
    summary:
      'Low-latency polyphonic audio workbench pairing custom Web Audio DSP with tactile brass-dial canvas controls and real-time harmonic oscilloscopes.',
    narrative: [
      'Kestrel Instruments needed a browser edition of their flagship desktop synthesizer that felt physical under a trackpad and stayed glitch-free during live performance.',
      'I engineered an AudioWorklet voice scheduler running off the main thread, coupled to a 60fps Canvas2D waveform renderer and accessible keyboard-navigable rotary dials with fine-grain shift attenuation.',
    ],
    architectureNotes: [
      'Lock-free SharedArrayBuffer ring buffer streams FFT spectrum bins directly into the oscilloscope without garbage-collection pauses.',
      'Custom rotary pointer capture handles vertical drag, mouse-wheel nudging, double-click reset, and ARIA slider announcements.',
      'Preset patches serialize into compact base64 URL fragments so composers share custom timbres with a single link.',
    ],
    stack: ['TypeScript', 'React', 'Web Audio API', 'AudioWorklet', 'Canvas 2D', 'WebMIDI'],
    metrics: [
      { value: '4.2ms', label: 'Round-trip audio buffer latency' },
      { value: '64', label: 'Simultaneous polyphonic voices' },
      { value: '18,400', label: 'Monthly active composers' },
    ],
    image: nocturneImg,
    imageAlt:
      'Dark-mode audio synthesizer interface displaying warm golden sound waveforms beside brushed brass hardware dials on a walnut desk',
    liveUrl: 'https://nocturne.rowthorne.studio',
    sourceUrl: 'https://github.com/rowthorne/nocturne-synth',
    featured: true,
    book: {
      zone: 'west',
      position: [-6.85, 7.6, -9.95],
      facing: 'z+',
      thickness: 0.72,
      height: 2.35,
      depth: 1.55,
      coverColor: '#5c241e',
      accentColor: '#3b1511',
      foilColor: '#d9b566',
      ribbonColor: '#c8a45c',
      shelfLabel: 'West Case · Upper Tier',
    },
    codeExcerpt: {
      filename: 'worklet/voicePool.ts',
      caption: 'Voice allocation with zero per-frame allocations',
      snippet: `export function allocateVoice(pool: Voice[], freq: number): Voice {
  let oldest = pool[0];
  for (let i = 0; i < pool.length; i++) {
    if (!pool[i].active) return pool[i].trigger(freq);
    if (pool[i].startedAt < oldest.startedAt) oldest = pool[i];
  }
  return oldest.steal(freq);
}`,
    },
  },
  {
    id: 'velvet-atlas',
    volume: 'Vol. II',
    callNumber: 'ARC-104',
    title: 'Celestial Atlas',
    subtitle: 'Interactive 1850 star-chart globe built with Three.js',
    category: '3D & WebGL',
    year: '2026',
    client: 'Royal Observatory Trust',
    role: 'Creative Frontend Developer',
    duration: '11 Weeks',
    summary:
      'A WebGL archival globe projecting 9,100 catalogued stars, engraved brass meridian arcs, and historical constellation plates across centuries of precession.',
    narrative: [
      'Digitized astronomical plates rarely convey the spatial wonder of turning a brass-mounted celestial globe under lamplight. We turned a collection of 19th-century engravings into an interactive instrument.',
      'Instanced star geometry encodes visual magnitude and spectral warmth directly in vertex attributes while custom GLSL shaders fade engraved meridian lines gracefully along grazing angles.',
    ],
    architectureNotes: [
      'Single InstancedMesh renders 9,110 Yale Bright Star Catalogue entries with magnitude-scaled point attenuation.',
      'Spherical quaternion camera transitions let visitors glide smoothly between constellations with zero gimbal lock.',
      'Precession scrubber computes axial tilt transformations across 6,000 years in under 0.3 milliseconds per frame.',
    ],
    stack: ['Three.js', 'GLSL Shaders', 'TypeScript', 'React', 'WebGL2'],
    metrics: [
      { value: '9,110', label: 'Catalogued stars in one draw call' },
      { value: '60fps', label: 'Sustained frame rate on mobile' },
      { value: '6m 40s', label: 'Median exhibition dwell time' },
    ],
    image: velvetAtlasImg,
    imageAlt:
      'Interactive dark celestial globe with delicate golden latitude markings beside an engraved 1850 star chart and brass desk lamp',
    liveUrl: 'https://atlas.rowthorne.studio',
    sourceUrl: 'https://github.com/rowthorne/celestial-atlas',
    book: {
      zone: 'west',
      position: [-3.85, 4.7, -9.92],
      facing: 'z+',
      thickness: 0.78,
      height: 2.28,
      depth: 1.58,
      coverColor: '#253542',
      accentColor: '#16212a',
      foilColor: '#e0be78',
      ribbonColor: '#9f3d32',
      shelfLabel: 'West Case · Middle Tier',
    },
    codeExcerpt: {
      filename: 'shaders/meridian.frag',
      caption: 'Grazing-angle brass graticule attenuation',
      snippet: `float fresnel = pow(1.0 - abs(dot(vNormal, vViewDir)), 2.2);
float grid = max(smoothGrid(vLat, 15.0), smoothGrid(vLon, 15.0));
vec3 gilt = mix(vec3(0.55, 0.42, 0.20), vec3(0.92, 0.78, 0.48), fresnel);
gl_FragColor = vec4(gilt, grid * (0.28 + 0.55 * fresnel));`,
    },
  },
  {
    id: 'obsidian-type',
    volume: 'Vol. III',
    callNumber: 'ARC-108',
    title: 'Calder Specimen',
    subtitle: 'Digital type foundry showcase and variable-axis tester',
    category: 'Editorial',
    year: '2025',
    client: 'Calder Foundry',
    role: 'Design Engineer',
    duration: '8 Weeks',
    summary:
      'An editorial monograph and live OpenType playground for a revival serif family, featuring continuous optical-size interpolation, glyph inspection, and print-ready PDF proofs.',
    narrative: [
      'Calder Foundry approached me to launch their six-axis serif revival without burying its classical poise beneath cluttered slider panels.',
      'I crafted an interactive specimen shaped like an opened ledger—every paragraph is directly editable in place, with subtle keyboard shortcuts to toggle historical ligatures, oldstyle figures, and optical sizing.',
    ],
    architectureNotes: [
      'Subsets variable WOFF2 binaries into Latin core and extended glyphs, cutting initial font payload by 68%.',
      'Bézier outline inspector extracts real glyph contour points via opentype.js to display anchor handles on hover.',
      'CSS print stylesheet turns the active browser tester directly into a boundable A4 specimen sheet.',
    ],
    stack: ['TypeScript', 'React', 'Variable Fonts', 'SVG', 'Tailwind CSS'],
    metrics: [
      { value: '68%', label: 'Reduction in WOFF2 load weight' },
      { value: '412', label: 'Inspectable vector glyph outlines' },
      { value: '+54%', label: 'Trial-to-license checkout lift' },
    ],
    image: obsidianTypeImg,
    imageAlt:
      'Open dark leather-bound serif typography specimen book embossed with fine gold foil geometric letterforms resting on dark walnut wood',
    liveUrl: 'https://calder.rowthorne.studio',
    sourceUrl: 'https://github.com/rowthorne/calder-specimen',
    book: {
      zone: 'west',
      position: [4.75, 7.6, -9.92],
      facing: 'z+',
      thickness: 0.68,
      height: 2.38,
      depth: 1.54,
      coverColor: '#2c3d31',
      accentColor: '#1b271e',
      foilColor: '#d8b464',
      ribbonColor: '#c8a45c',
      shelfLabel: 'North-East Bay · Upper Tier',
    },
    codeExcerpt: {
      filename: 'hooks/useFontAxes.ts',
      caption: 'Clamped variable-font optical size syncing',
      snippet: `export function buildVariationSettings(axes: FontAxes): string {
  const opsz = Math.min(144, Math.max(8, axes.fontSize));
  return [
    \`"wght" \${axes.weight}\`,
    \`"opsz" \${opsz.toFixed(1)}\`,
    \`"SOFT" \${axes.softness}\`,
  ].join(', ');
}`,
    },
  },
  {
    id: 'verdigris-gallery',
    volume: 'Vol. IV',
    callNumber: 'ARC-112',
    title: 'Abbey Rooms',
    subtitle: 'Virtual gothic exhibition space with spatial curatorial guides',
    category: '3D & WebGL',
    year: '2025',
    client: 'National Galleries Digital',
    role: 'Senior Frontend Engineer',
    duration: '16 Weeks',
    summary:
      'A walkable arched exhibition archive preserving a temporary Dutch chiaroscuro retrospective with progressive tiled oil-painting zoom and whispered spatial audio.',
    narrative: [
      'When a sold-out candlelit retrospective closed its physical doors in Edinburgh, curators wanted remote students and researchers to still read brushwork and room proportions together.',
      'I built a lightweight architectural walk-through using baked ambient occlusion lightmaps and Deep Zoom tiled textures so visitors move from vaulted rooms right up to millimeter-scale craquelure.',
    ],
    architectureNotes: [
      'Progressive DZI tile loader streams 120-megapixel scans cleanly over mobile connections without GPU stalls.',
      'Dual navigation mode pairs free keyboard/pointer touring with a WCAG-AA screen-reader guided room index.',
      'Baked shadow maps replace dynamic per-painting spotlights, holding draw calls under 24 per gallery wing.',
    ],
    stack: ['Three.js', 'TypeScript', 'React', 'Web Audio API', 'KTX2 Textures'],
    metrics: [
      { value: '120MP', label: 'Maximum oil-canvas zoom detail' },
      { value: '24', label: 'Total GPU draw calls per wing' },
      { value: '94,000', label: 'Global virtual visitors in Q4' },
    ],
    image: verdigrisGalleryImg,
    imageAlt:
      'Dark gothic exhibition corridor with pointed stone arches, dark walnut paneling, and warm golden spotlights illuminating framed oil paintings',
    liveUrl: 'https://abbey.rowthorne.studio',
    sourceUrl: 'https://github.com/rowthorne/abbey-rooms',
    book: {
      zone: 'east',
      position: [-9.95, 7.6, -6.65],
      facing: 'x+',
      thickness: 0.76,
      height: 2.34,
      depth: 1.56,
      coverColor: '#4f3322',
      accentColor: '#311e13',
      foilColor: '#e2c27d',
      ribbonColor: '#8c3a32',
      shelfLabel: 'East Case · Upper Tier',
    },
    codeExcerpt: {
      filename: 'viewer/tileCache.ts',
      caption: 'LRU eviction for high-resolution canvas tiles',
      snippet: `export function touchTile(cache: Map<string, Texture>, key: string, max = 64) {
  const tex = cache.get(key);
  if (!tex) return null;
  cache.delete(key);
  cache.set(key, tex);
  if (cache.size > max) cache.get(cache.keys().next().value!)?.dispose();
  return tex;
}`,
    },
  },
  {
    id: 'chronicle-cms',
    volume: 'Vol. V',
    callNumber: 'ARC-117',
    title: 'Folio Press',
    subtitle: 'Distraction-free manuscript editor for independent publishers',
    category: 'Editorial',
    year: '2025',
    client: 'Aldgate Literary',
    role: 'Principal Frontend Architect',
    duration: '18 Weeks',
    summary:
      'A calm split-pane literary authoring environment with live galley pagination, footnote numbering, revision margin notes, and offline-first local snapshots.',
    narrative: [
      'Editors were bouncing manuscripts between word processors, layout software, and messy email chains. Folio Press brings typesetting fidelity directly into the drafting loop.',
      'I led the frontend architecture from blank canvas to first three book imprints, ensuring rapid keystroke latency even inside 140,000-word monographs.',
    ],
    architectureNotes: [
      'Virtualized chapter rendering and incremental DOM patching keep typing latency under 8ms on long manuscripts.',
      'Automatic optical footnote balancing recalculates widow/orphan lines asynchronously inside a Web Worker.',
      'IndexedDB checkpoint snapshots guarantee zero lost edits across flaky train connections.',
    ],
    stack: ['React', 'TypeScript', 'ProseMirror', 'IndexedDB', 'Web Workers'],
    metrics: [
      { value: '7.4ms', label: 'P95 keystroke latency at 140k words' },
      { value: '38', label: 'Print titles typeset in year one' },
      { value: '4.2×', label: 'Faster proof-review turnaround' },
    ],
    image: chronicleCmsImg,
    imageAlt:
      'Minimalist dark literary publishing workspace on a laptop beside stacked leather volumes and a warm glowing brass banker lamp on a mahogany desk',
    liveUrl: 'https://foliopress.rowthorne.studio',
    sourceUrl: 'https://github.com/rowthorne/folio-press',
    book: {
      zone: 'east',
      position: [-9.92, 4.7, -3.25],
      facing: 'x+',
      thickness: 0.72,
      height: 2.26,
      depth: 1.54,
      coverColor: '#3a2b3d',
      accentColor: '#231926',
      foilColor: '#d9b566',
      ribbonColor: '#c8a45c',
      shelfLabel: 'East Case · Middle Tier',
    },
    codeExcerpt: {
      filename: 'editor/footnoteSync.ts',
      caption: 'Deterministic chapter footnote re-indexing',
      snippet: `export function reindexFootnotes(doc: Node): FootnoteIndex[] {
  const entries: FootnoteIndex[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name === 'footnote') {
      entries.push({ pos, label: entries.length + 1, id: node.attrs.id });
    }
  });
  return entries;
}`,
    },
  },
  {
    id: 'solstice-clock',
    volume: 'Vol. VI',
    callNumber: 'ARC-121',
    title: 'Solstice Orrery',
    subtitle: 'Mechanical horology explainer and live lunar-phase calculator',
    category: 'Creative Tools',
    year: '2024',
    client: 'Independent Commission',
    role: 'Creator & Engineer',
    duration: '6 Weeks',
    summary:
      'An interactive mechanical watchmaking monograph simulating real involute gear trains, escapement impulses, and accurate ephemeris lunar-phase cycles for any coordinate on Earth.',
    narrative: [
      'Born from a winter fascination with Scottish grandfather clocks, Solstice Orrery pairs genuine astronomical math with crisp procedural vector and 3D gear ratios.',
      'Visitors can speed time by a millionfold, inspect exact tooth-count ratios that drive a 29.53-day lunar disc, and listen to a synthesized anchor-escapement tick.',
    ],
    architectureNotes: [
      'Exact tooth-mesh ratios (135-tooth lunar ring driven by a dual-pinion carrier) yield a drift under 1 day per 122 years.',
      'Julian ephemeris algorithm computes local sunrise, twilight arcs, and synodic moon illumination entirely offline.',
      'Procedural Web Audio click filter models brass pallet-fork impulses synced to the animation phase.',
    ],
    stack: ['TypeScript', 'Three.js', 'SVG Geometry', 'Web Audio API', 'React'],
    metrics: [
      { value: '122 yr', label: 'Simulated lunar phase accuracy' },
      { value: '135', label: 'Parametric involute gear teeth' },
      { value: '42KB', label: 'Gzipped core bundle footprint' },
    ],
    image: solsticeClockImg,
    imageAlt:
      'Macro view of an intricate mechanical astronomical clock built from dark walnut, blackened bronze, and brushed gold gears with a deep midnight moonphase dial',
    liveUrl: 'https://solstice.rowthorne.studio',
    sourceUrl: 'https://github.com/rowthorne/solstice-orrery',
    book: {
      zone: 'east',
      position: [-9.92, 7.6, 4.95],
      facing: 'x+',
      thickness: 0.74,
      height: 2.36,
      depth: 1.56,
      coverColor: '#694a21',
      accentColor: '#422d11',
      foilColor: '#f0d28b',
      ribbonColor: '#7a2b24',
      shelfLabel: 'South-East Hearth Bay · Upper',
    },
    codeExcerpt: {
      filename: 'math/ephemeris.ts',
      caption: 'Synodic lunar illumination phase calculation',
      snippet: `export function moonPhaseFraction(date: Date): number {
  const synodicMonth = 29.53058867;
  const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
  const days = (date.getTime() - knownNewMoon) / 86_400_000;
  return ((days % synodicMonth) + synodicMonth) % synodicMonth / synodicMonth;
}`,
    },
  },
  {
    id: 'hearthstone-system',
    volume: 'Vol. VII',
    callNumber: 'ARC-125',
    title: 'Hearthstone UI',
    subtitle: 'Multi-theme accessible component architecture for 14 product teams',
    category: 'Design Systems',
    year: '2024',
    client: 'Northbridge Financial',
    role: 'Staff UI Engineer',
    duration: '24 Weeks',
    summary:
      'A token-driven React component library unifying four legacy banking portals under strict WCAG AAA contrast guarantees, zero-runtime CSS variables, and keyboard-first primitives.',
    narrative: [
      'Four acquired financial suites had accumulated nearly 900 incompatible stylesheet overrides. Our task was to forge one calm, auditable component language without halting feature teams.',
      'We compiled semantic surface, border, and contrast tokens from a single W3C JSON graph into CSS custom properties, Figma variables, and automated Storybook contrast assertions.',
    ],
    architectureNotes: [
      '48 headless primitives implement full roving tabindex, focus trapping, and reduced-motion springs out of the box.',
      'Automated CI contrast gate rejects any token pair falling below 4.5:1 normal or 7:1 high-contrast ratios.',
      'Strict tree-shaking cuts average downstream CSS payload by 61% during incremental portal migrations.',
    ],
    stack: ['React', 'TypeScript', 'Style Dictionary', 'Tailwind CSS', 'Playwright', 'ARIA'],
    metrics: [
      { value: '48', label: 'Audited accessible primitives' },
      { value: '61%', label: 'Average CSS payload reduction' },
      { value: '14', label: 'Adopting engineering squads' },
    ],
    imageAlt:
      'Hearthstone UI typographic and color-token specimen plate displaying paired dark walnut, brass, and alabaster contrast ratios',
    plateVariant: 'hearthstone-tokens',
    liveUrl: 'https://hearthstone.rowthorne.studio',
    sourceUrl: 'https://github.com/rowthorne/hearthstone-ui',
    book: {
      zone: 'west',
      position: [7.15, 4.7, -9.95],
      facing: 'z+',
      thickness: 0.72,
      height: 2.25,
      depth: 1.54,
      coverColor: '#3f2e24',
      accentColor: '#261a14',
      foilColor: '#d9b566',
      ribbonColor: '#486b53',
      shelfLabel: 'North-East Bay · Middle Tier',
    },
    codeExcerpt: {
      filename: 'tokens/contrastGate.ts',
      caption: 'Automated relative luminance check in CI',
      snippet: `export function contrastRatio(fgLum: number, bgLum: number): number {
  const [light, dark] = fgLum >= bgLum ? [fgLum, bgLum] : [bgLum, fgLum];
  return (light + 0.05) / (dark + 0.05);
}`,
    },
  },
  {
    id: 'loom-lattice',
    volume: 'Vol. VIII',
    callNumber: 'ARC-129',
    title: 'Loom Lattice',
    subtitle: 'Node-based isometric voxel and shader pattern composer',
    category: 'Design Systems',
    year: '2026',
    client: 'Open Source Archive',
    role: 'Author & Maintainer',
    duration: 'Ongoing',
    summary:
      'A visual micro-tool for generating procedural architectural trims, gothic rosette SVG frames, and repeatable tileable grain textures exported directly as clean code.',
    narrative: [
      'Every time I designed an ornate border, guilloché frame, or procedural roughness map, I found myself tweaking magic numbers in isolation. Loom Lattice turns those formulas into a serene brass-ruled workshop.',
      'The very filigree rules and parametric voxel textures used across this portfolio were authored and exported straight from Loom Lattice.',
    ],
    architectureNotes: [
      'Pure mathematical SVG path generator emits rounded-precision coordinates with zero redundant grouping nodes.',
      'Real-time symmetry folding supports 4-fold quatrefoil, 6-fold lancet, and 8-fold rose-window lattices.',
      'One-click export outputs React TSX components, clean SVG strings, or 512px Canvas roughness maps.',
    ],
    stack: ['TypeScript', 'React', 'SVG Math', 'Canvas 2D', 'Tailwind CSS'],
    metrics: [
      { value: '2,800', label: 'GitHub repository stars' },
      { value: '0', label: 'Runtime third-party dependencies' },
      { value: '1.1KB', label: 'Average exported SVG ornament size' },
    ],
    imageAlt:
      'Loom Lattice architectural gothic rosette and isometric brass wireframe geometry plate on an obsidian grid',
    plateVariant: 'loom-lattice',
    liveUrl: 'https://loom.rowthorne.studio',
    sourceUrl: 'https://github.com/rowthorne/loom-lattice',
    book: {
      zone: 'lectern',
      position: [2.45, 3.16, 1.32],
      facing: 'flat',
      thickness: 0.56,
      height: 2.32,
      depth: 1.72,
      coverColor: '#662821',
      accentColor: '#3f1510',
      foilColor: '#ebd08a',
      ribbonColor: '#c8a45c',
      shelfLabel: 'Center Reading Desk · Open Folio',
    },
    codeExcerpt: {
      filename: 'geometry/quatrefoil.ts',
      caption: 'Four-fold gothic foil arc path generator',
      snippet: `export function quatrefoilPath(radius: number): string {
  const r = (radius * 0.52).toFixed(2);
  const o = (radius * 0.42).toFixed(2);
  return \`M0,-\${radius} A\${r},\${r} 0 1,1 \${o},-\${o} \`
       + \`A\${r},\${r} 0 1,1 \${o},\${o} A\${r},\${r} 0 1,1 -\${o},\${o} Z\`;
}`,
    },
  },
];

export const STUDIO_METRICS = [
  { value: '8 Years', label: 'Production frontend engineering' },
  { value: '42 Shipped', label: 'Client products & interactive builds' },
  { value: '99.4%', label: 'Core Web Vitals passing score' },
  { value: '32ms', label: 'Median interaction-to-next-paint' },
];

export const DISCIPLINES = [
  {
    index: '01.',
    title: 'Interactive Graphics & Motion',
    description:
      'Bespoke Three.js dioramas, hardware-accelerated shaders, procedural Canvas visualizations, and spring-damped micro-interactions engineered to feel tactile without taxing battery or frame budgets.',
    tools: ['Three.js', 'WebGL2', 'GLSL', 'Canvas 2D', 'Motion', 'Web Audio API'],
  },
  {
    index: '02.',
    title: 'Design Systems & Architecture',
    description:
      'Multi-brand token pipelines, accessible React primitives, strict TypeScript APIs, and living documentation that bridge editorial craft and large-scale engineering velocity.',
    tools: ['React', 'TypeScript', 'Tailwind CSS', 'Style Dictionary', 'ARIA', 'Playwright'],
  },
  {
    index: '03.',
    title: 'Editorial Web & Performance',
    description:
      'Refined typographic hierarchy, variable-font optimization, progressive high-resolution media streaming, and resilient responsive layouts down to 360px viewports.',
    tools: ['Variable Fonts', 'Vite', 'Semantic HTML', 'SVG Craft', 'Core Web Vitals'],
  },
];
