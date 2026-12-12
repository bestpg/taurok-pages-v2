import type { L10n, Lang } from '../i18n';
import minecraftImg from '../assets/images/real/minecraft.webp';
import portfolioV1Img from '../assets/images/real/web-view.webp';
import portfolioV2Img from '../assets/images/real/portfolio-v2.jpg';

// Same build-time override as the console: Pages repo variable VITE_API_URL,
// falling back to the production mc-pylon Worker for local/dev builds.
const API_URL = import.meta.env.VITE_API_URL || 'https://mc-pylon.ferryman6761.workers.dev/graphql';

// ---------------------------------------------------------------------------
// Public shape consumed by the UI. Text fields are plain strings because they
// are resolved for the active language before rendering (see getProjects).
// ---------------------------------------------------------------------------

export type ProjectCategory = 'server' | 'web' | 'contest' | 'tooling';

export interface ProjectMetric {
  value: string;
  label: string;
}

export interface BookPlacement {
  zone: 'west' | 'east' | 'lectern';
  position: [number, number, number];
  facing: 'z+' | 'x+' | 'flat';
  tilt?: number;
  thickness: number;
  height: number;
  depth: number;
  coverColor: string;
  accentColor: string;
  foilColor: string;
  ribbonColor: string;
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

// ---------------------------------------------------------------------------
// Bilingual source data.
// ---------------------------------------------------------------------------

interface RawProject {
  id: string;
  volume: string;
  callNumber: string;
  category: ProjectCategory;
  year: string;
  stack: string[];
  metrics: Array<{ value: string; label: L10n }>;
  image?: string;
  imageAlt: L10n;
  plateVariant?: 'hearthstone-tokens' | 'loom-lattice';
  liveUrl: string;
  sourceUrl: string;
  book: Omit<BookPlacement, 'shelfLabel'> & { shelfLabel: L10n };
  featured?: boolean;
  codeExcerpt: { filename: string; caption: L10n; snippet: string };
  title: L10n;
  subtitle: L10n;
  client: L10n;
  role: L10n;
  duration: L10n;
  summary: L10n;
  narrative: L10n[];
  architectureNotes: L10n[];
}

export const CATEGORY_LABELS: Record<ProjectCategory, L10n> = {
  server: { de: 'Server & Infrastruktur', en: 'Server & infrastructure' },
  web: { de: 'Web & Design', en: 'Web & design' },
  contest: { de: 'Wettbewerb', en: 'Contest' },
  tooling: { de: 'Tooling & API', en: 'Tooling & API' },
};

export const PROJECT_CATEGORY_KEYS: ProjectCategory[] = [
  'server',
  'web',
  'contest',
  'tooling',
];

const RAW: RawProject[] = [
  {
    id: 'minecraft-server',
    volume: 'Vol. I',
    callNumber: 'TAU-01',
    category: 'server',
    year: '2026',
    featured: true,
    stack: ['Linux', 'Ubuntu', 'systemd', 'Oracle Cloud', 'Git', 'Cron'],
    metrics: [
      { value: 'ARM64', label: { de: 'Oracle Cloud · Ubuntu', en: 'Oracle Cloud · Ubuntu' } },
      { value: 'systemd', label: { de: 'Autostart & Crash-Restart', en: 'Autostart & crash restart' } },
      { value: 'täglich', label: { de: 'Cron-Backup in Object Storage', en: 'Cron backup to Object Storage' } },
    ],
    image: minecraftImg,
    imageAlt: {
      de: 'In-Game-Ansicht des gemoddeten Minecraft-Servers Better MC BMC5',
      en: 'In-game view of the modded Better MC BMC5 Minecraft server',
    },
    liveUrl: '',
    sourceUrl: 'https://github.com/bestpg/Better-MC-Server',
    book: {
      zone: 'west',
      position: [-6.85, 7.6, -9.95],
      facing: 'z+',
      thickness: 0.72,
      height: 2.35,
      depth: 1.55,
      coverColor: '#2b4a36',
      accentColor: '#1b2f22',
      foilColor: '#d9b566',
      ribbonColor: '#c8a45c',
      shelfLabel: { de: 'Westkasten · Oberes Fach', en: 'West case · Upper tier' },
    },
    codeExcerpt: {
      filename: 'scripts/backup.sh',
      caption: { de: 'Tägliches Welt-Backup per Cron in den Object Storage', en: 'Daily world backup via cron to Object Storage' },
      snippet: `#!/usr/bin/env bash
set -euo pipefail
STAMP="$(date +%F-%H%M)"
tar -C /home/ubuntu/bettermc -czf "/tmp/world-\${STAMP}.tgz" world
rclone copy "/tmp/world-\${STAMP}.tgz" remote:mc-backups
find /tmp -name 'world-*.tgz' -mtime +7 -delete`,
    },
    title: { de: 'Minecraft-Server', en: 'Minecraft Server' },
    subtitle: {
      de: 'Better MC BMC5, selbst aufgesetzt auf Ubuntu ARM64',
      en: 'Better MC BMC5, built from scratch on Ubuntu ARM64',
    },
    client: { de: 'Eigenprojekt · privat', en: 'Own project · private' },
    role: { de: 'Setup & Betrieb', en: 'Setup & operations' },
    duration: { de: 'Laufend', en: 'Ongoing' },
    summary: {
      de: 'Ein gemoddeter Minecraft-Server für Freunde auf einer kostenlosen Oracle-ARM-VM. Kein fertiges Web-Panel: komplett über SSH, systemd und eigene Backup-Skripte gebaut.',
      en: 'A modded Minecraft server for friends running on a free Oracle ARM VM. No turnkey web panel: configured entirely over SSH with systemd and custom backup scripts.',
    },
    narrative: [
      {
        de: 'Fertige Hoster nehmen einem alles ab, und genau das wollte ich nicht. Also habe ich den Server komplett nackt auf Ubuntu ARM64 aufgesetzt, inklusive DuckDNS und zweistufiger Firewall (Oracle Security List + iptables).',
        en: 'Managed hosts do everything for you, which was the exact opposite of what I wanted. I set the box up bare on Ubuntu ARM64, wiring DuckDNS and a double firewall (Oracle Security List + iptables) myself.',
      },
      {
        de: 'Nach einigen Crashes durch inkompatible ARM-Mods läuft das Setup jetzt stabil über systemd, inklusive täglichem Cron-Backup in den Object Storage.',
        en: 'After hunting down a few mod crashes specific to ARM, it now runs reliably under systemd with daily cron backups to Object Storage.',
      },
    ],
    architectureNotes: [
      {
        de: 'Dynamisches DNS über DuckDNS führt die wechselnde öffentliche IP automatisch nach.',
        en: 'Dynamic DNS via DuckDNS keeps the changing public IP up to date automatically.',
      },
      {
        de: 'Doppelte Firewall sauber konfiguriert: Oracle Security List plus persistente iptables-Regeln.',
        en: 'A double firewall set up properly: Oracle Security List plus persistent iptables rules.',
      },
      {
        de: 'Crash-Troubleshooting auf einer experimentellen ARM-Plattform: inkompatible Mods gezielt anhand der Server-Logs identifiziert und entfernt.',
        en: 'Crash troubleshooting on an experimental ARM platform: incompatible mods identified from the server logs and removed.',
      },
    ],
  },
  {
    id: 'portfolio-v1',
    volume: 'Vol. II',
    callNumber: 'TAU-02',
    category: 'web',
    year: '2026',
    stack: ['HTML', 'CSS', 'Domain', 'Cloudflare', 'KI-gestützt'],
    metrics: [
      { value: 'HTML/CSS', label: { de: 'Ohne Framework', en: 'No framework' } },
      { value: 'taurok.com', label: { de: 'Eigene Domain · Cloudflare', en: 'Own domain · Cloudflare' } },
      { value: 'live', label: { de: 'Öffentlich erreichbar', en: 'Publicly reachable' } },
    ],
    image: portfolioV1Img,
    imageAlt: {
      de: 'Desktop-Ansicht meiner ersten Portfolio-Website taurok.com',
      en: 'Desktop view of my first portfolio site taurok.com',
    },
    liveUrl: 'https://taurok.com',
    sourceUrl: 'https://github.com/bestpg/taurok-pages',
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
      shelfLabel: { de: 'Westkasten · Mittleres Fach', en: 'West case · Middle tier' },
    },
    codeExcerpt: {
      filename: 'style.css',
      caption: { de: 'Design-Tokens als CSS Custom Properties', en: 'Design tokens as CSS custom properties' },
      snippet: `:root {
  --bg:    #0b0b11;
  --text:  #ecebf3;
  --muted: #a2a0b4;
  --accent: #e0457b;
  --radius: 16px;
  --maxw: 1080px;
}`,
    },
    title: { de: 'Portfolio v1', en: 'Portfolio v1' },
    subtitle: {
      de: 'taurok.com, meine erste eigene Seite (nur HTML & CSS)',
      en: 'taurok.com, my first live site (just HTML & CSS)',
    },
    client: { de: 'Eigenprojekt', en: 'Own project' },
    role: { de: 'Design & Umsetzung', en: 'Design & build' },
    duration: { de: 'Mehrere Wochen', en: 'Several weeks' },
    summary: {
      de: 'Mein erster Versuch mit eigener Domain: reines HTML und CSS ohne Framework, zusammen mit Claude gebaut und über Cloudflare online gestellt.',
      en: 'My first shot at owning a domain: plain HTML and CSS with zero frameworks, built together with Claude and put online through Cloudflare.',
    },
    narrative: [
      {
        de: 'Bevor ich auf React und 3D umgestiegen bin, wollte ich erst einmal eine ganz normale Seite komplett selbst ins Netz bringen. Layout und Farben habe ich vorgegeben und zusammen mit Claude in sauberes HTML/CSS gegossen.',
        en: 'Before jumping into React and 3D, I wanted to ship a simple, straightforward site from scratch. I defined the layout and styling and worked with Claude to turn it into clean HTML/CSS.',
      },
      {
        de: 'Dabei habe ich zum ersten Mal DNS, Domain-Setup und Cloudflare selbst eingerichtet, statt alles lokal liegen zu lassen.',
        en: 'It was my first time wiring up DNS, domain registration, and Cloudflare myself instead of leaving projects on localhost.',
      },
    ],
    architectureNotes: [
      {
        de: 'Eigene Domain taurok.com, registriert, konfiguriert und über Cloudflare ausgeliefert.',
        en: 'Own domain taurok.com, registered, configured and served through Cloudflare.',
      },
      {
        de: 'Responsives Layout von Hand, ohne Framework oder Baukasten.',
        en: 'Responsive layout written by hand, without a framework or page builder.',
      },
      {
        de: 'Tema-Umschaltung und eine kleine, sauber strukturierte Stylesheet-Architektur.',
        en: 'Theme switching and a small, cleanly structured stylesheet architecture.',
      },
    ],
  },
  {
    id: 'portfolio-v2',
    volume: 'Vol. III',
    callNumber: 'TAU-03',
    category: 'web',
    year: '2026',
    stack: ['React', 'TypeScript', 'Tailwind v4', 'Three.js', 'Vite', 'Cloudflare'],
    metrics: [
      { value: 'React 19', label: { de: 'TypeScript + Tailwind v4', en: 'TypeScript + Tailwind v4' } },
      { value: 'Three.js', label: { de: 'Interaktive Voxel-Bibliothek', en: 'Interactive voxel library' } },
      { value: 'DE/EN', label: { de: 'Zweisprachig ohne Backend', en: 'Bilingual, no backend' } },
    ],
    image: portfolioV2Img,
    imageAlt: {
      de: 'Grafische Ansicht dieses zweiten Portfolios',
      en: 'Graphic view of this second portfolio',
    },
    liveUrl: 'https://taurok.com',
    sourceUrl: 'https://github.com/bestpg/taurok-pages-v2',
    book: {
      zone: 'west',
      position: [4.75, 7.6, -9.92],
      facing: 'z+',
      thickness: 0.68,
      height: 2.38,
      depth: 1.54,
      coverColor: '#4f3322',
      accentColor: '#311e13',
      foilColor: '#d8b464',
      ribbonColor: '#c8a45c',
      shelfLabel: { de: 'Nordost-Bucht · Oberes Fach', en: 'North-east bay · Upper tier' },
    },
    codeExcerpt: {
      filename: 'src/i18n.tsx',
      caption: { de: 'Zweisprachige Auflösung ohne Backend', en: 'Bilingual resolution without a backend' },
      snippet: `export interface L10n {
  de: string;
  en: string;
}

export const l = (v: L10n, lang: 'de' | 'en') => v[lang];`,
    },
    title: { de: 'Portfolio v2', en: 'Portfolio v2' },
    subtitle: {
      de: 'Diese Seite: 3D-Bibliothek mit React, TypeScript & Three.js',
      en: 'This site: 3D library built with React, TypeScript & Three.js',
    },
    client: { de: 'Eigenprojekt', en: 'Own project' },
    role: { de: 'Konzept & Entwicklung', en: 'Concept & development' },
    duration: { de: '2026', en: '2026' },
    summary: {
      de: 'Die zweite Version meiner Website: Statt einer normalen Karten-Seite gibt es eine interaktive 3D-Bibliothek inklusive Live-Konsole zu meinem Server.',
      en: 'Version two of my site: instead of a standard card layout, I built an interactive 3D library hooked up to a live console for my Minecraft server.',
    },
    narrative: [
      {
        de: 'Eine normale Portfolio-Seite war mir nach v1 zu langweilig. Also habe ich meine Projekte als Bücher in einen isometrischen Three.js-Raum gepackt und oben direkt die Konsole meines Servers integriert.',
        en: 'A standard portfolio felt too static after v1, so I turned my projects into books inside an isometric Three.js room and wired my live server console straight into the header.',
      },
      {
        de: 'Unter der Haube laufen React, TypeScript und Tailwind v4; die DE/EN-Umschaltung passiert komplett im Browser.',
        en: 'Under the hood it runs React, TypeScript, and Tailwind v4, with client-side DE/EN switching.',
      },
    ],
    architectureNotes: [
      {
        de: 'Sprache DE/EN rein clientseitig über einen React-Kontext, mit Speicherung der Wahl im localStorage.',
        en: 'DE/EN language handled purely client-side through a React context, persisting the choice in localStorage.',
      },
      {
        de: 'Die 3D-Bibliothek baut auf Three.js und bleibt auch auf schwächeren Geräten flüssig.',
        en: 'The 3D library builds on Three.js and stays smooth even on weaker devices.',
      },
      {
        de: 'Build über Vite, Auslieferung über Cloudflare Pages.',
        en: 'Built with Vite, delivered via Cloudflare Pages.',
      },
    ],
  },
  {
    id: 'cloudflight-2025-2026',
    volume: 'Vol. IV',
    callNumber: 'TAU-04',
    category: 'contest',
    year: '2026',
    stack: ['Algorithmik', 'Problemlösung', 'C#', 'Team'],
    metrics: [
      { value: '2025/26', label: { de: 'Zwei Durchgänge', en: 'Two editions' } },
      { value: 'Team', label: { de: 'Gemeinsame Lösung', en: 'Team solution' } },
      { value: 'C#', label: { de: 'Algorithmen unter Zeitdruck', en: 'Algorithms under time pressure' } },
    ],
    imageAlt: {
      de: 'Grafische Darstellung des Cloudflight Coding Contest',
      en: 'Graphic representation of the Cloudflight Coding Contest',
    },
    liveUrl: '',
    sourceUrl: '',
    book: {
      zone: 'east',
      position: [-9.92, 4.7, -3.25],
      facing: 'x+',
      thickness: 0.72,
      height: 2.26,
      depth: 1.54,
      coverColor: '#694a21',
      accentColor: '#422d11',
      foilColor: '#f0d28b',
      ribbonColor: '#7a2b24',
      shelfLabel: { de: 'Ostkasten · Mittleres Fach', en: 'East case · Middle tier' },
    },
    codeExcerpt: {
      filename: 'Beispiel/Sum.cs',
      caption: { de: 'Illustratives Beispiel · Problemslösung in C#', en: 'Illustrative example · problem solving in C#' },
      snippet: `static long Sum(IReadOnlyList<int> xs)
{
    long total = 0;
    foreach (var x in xs) total += x;
    return total;
}`,
    },
    title: { de: 'Cloudflight Coding Contest', en: 'Cloudflight Coding Contest' },
    subtitle: {
      de: '2025 & 2026: Algorithmen-Stress im Team',
      en: '2025 & 2026: Timed algorithm sprints in a team',
    },
    client: { de: 'Wettbewerb · Team', en: 'Contest · team' },
    role: { de: 'Teilnehmer', en: 'Participant' },
    duration: { de: 'Zwei Durchgänge', en: 'Two editions' },
    summary: {
      de: '2025 und 2026 habe ich im Team beim Cloudflight Coding Contest mitgemacht: mehrere Stunden am Stück Algorithmen-Rätsel in C# knacken, bevor die Zeit abläuft.',
      en: 'Competed in the Cloudflight Coding Contest in both 2025 and 2026, spending hours cracking multi-level algorithm problems in C# before the clock runs out.',
    },
    narrative: [
      {
        de: 'Beim CCC bekommt man ein Problem, das von Level zu Level fieser wird. Wir haben im Team die Aufgaben aufgeteilt und unsere Lösungen in C# runtergeschrieben.',
        en: 'CCC throws a problem at you that gets nastier with every level. As a team we split the sub-problems and wrote our solutions in C#.',
      },
      {
        de: 'Man lernt dabei ziemlich schnell, wie man unter Zeitdruck ruhig bleibt, saubere Datenstrukturen wählt und nicht an blöden Off-by-one-Fehlern hängen bleibt.',
        en: 'You learn fast how to stay calm under a countdown, pick decent data structures, and avoid wasting 20 minutes on an off-by-one bug.',
      },
    ],
    architectureNotes: [
      {
        de: 'Teilnahme in beiden Jahren 2025 und 2026.',
        en: 'Participated in both editions, 2025 and 2026.',
      },
      {
        de: 'Teamarbeit: Aufgaben gemeinsam aufteilen, Ideen ausdiskutieren, Lösung zusammensetzen.',
        en: 'Teamwork: split tasks, discuss ideas and assemble the solution together.',
      },
      {
        de: 'Schwerpunkt Algorithmik und Problemlösung unter Zeitdruck.',
        en: 'Focus on algorithms and problem solving under time pressure.',
      },
    ],
  },
  {
    id: 'mc-pylon',
    volume: 'Vol. V',
    callNumber: 'TAU-05',
    category: 'tooling',
    year: '2026',
    stack: ['Cloudflare Workers', 'GraphQL', 'Pylon', 'RCON', 'Cloudflare Tunnel'],
    metrics: [
      { value: 'GraphQL', label: { de: 'Cloudflare Worker (Pylon)', en: 'Cloudflare Worker (Pylon)' } },
      { value: 'RCON', label: { de: 'Live-Server-Status', en: 'Live server status' } },
      { value: 'Tunnel', label: { de: 'Kein offener Port', en: 'No open port' } },
    ],
    imageAlt: {
      de: 'Architektur-Diagramm der mc-pylon GraphQL-API',
      en: 'Architecture diagram of the mc-pylon GraphQL API',
    },
    liveUrl: API_URL,
    sourceUrl: 'https://github.com/bestpg/mc-pylon',
    book: {
      zone: 'lectern',
      position: [2.45, 3.16, 1.32],
      facing: 'flat',
      thickness: 0.56,
      height: 2.32,
      depth: 1.72,
      coverColor: '#3a2b3d',
      accentColor: '#231926',
      foilColor: '#ebd08a',
      ribbonColor: '#c8a45c',
      shelfLabel: { de: 'Lesepult · Offenes Folio', en: 'Reading desk · Open folio' },
    },
    codeExcerpt: {
      filename: 'mc-pylon/src/rcon.ts',
      caption: { de: 'RCON-Paket für Auth und Befehle', en: 'RCON packet for auth and commands' },
      snippet: `function encodePacket(id: number, type: number, body: string): Uint8Array {
  const bodyBytes = new TextEncoder().encode(body);
  const length = 4 + 4 + bodyBytes.length + 2;
  const buf = new Uint8Array(4 + length);
  const view = new DataView(buf.buffer);
  view.setInt32(0, length, true);
  view.setInt32(4, id, true);
  view.setInt32(8, type, true);
  buf.set(bodyBytes, 12);
  return buf;
}`,
    },
    title: { de: 'mc-pylon', en: 'mc-pylon' },
    subtitle: {
      de: 'GraphQL-API für meinen Minecraft-Server über Cloudflare',
      en: 'GraphQL API for my Minecraft server via Cloudflare',
    },
    client: { de: 'Eigenprojekt', en: 'Own project' },
    role: { de: 'Architektur & Implementierung', en: 'Architecture & implementation' },
    duration: { de: 'Laufend', en: 'Ongoing' },
    summary: {
      de: 'Die Brücke zwischen dieser Website und meinem Server: Ein Cloudflare Worker spricht per RCON über einen Tunnel mit Minecraft, komplett ohne offenen Port.',
      en: 'The bridge between this site and my server: a Cloudflare Worker talks RCON to Minecraft over a private tunnel, with zero open ports required.',
    },
    narrative: [
      {
        de: 'Ich wollte den Live-Status meines Servers direkt auf der Website haben, aber sicher nicht den RCON-Port ins offene Netz stellen. Also habe ich mit Pylon auf Cloudflare Workers eine kleine GraphQL-API gebaut.',
        en: 'I wanted live server status on my site without exposing the RCON port to the open internet. So I built a small GraphQL API using Pylon on Cloudflare Workers.',
      },
      {
        de: 'Der Worker geht über einen Cloudflare Tunnel rein, liest Status/Spieler aus und lässt mit meinem Bearer-Token sogar Admin-Befehle wie say oder kick zu.',
        en: 'It reaches the box over a Cloudflare Tunnel, fetches player counts, and lets me run admin commands like say or kick with a Bearer token.',
      },
    ],
    architectureNotes: [
      {
        de: 'GraphQL-Schema und Resolver über Pylon auf einem Cloudflare Worker.',
        en: 'GraphQL schema and resolvers via Pylon on a Cloudflare Worker.',
      },
      {
        de: 'RCON-Verbindung über TCP-Sockets; in Produktion über ein Workers-VPC-Network-Binding an den Tunnel angebunden.',
        en: 'RCON connection over TCP sockets; in production wired to the tunnel through a Workers VPC network binding.',
      },
      {
        de: 'Alle Befehle und Mutationen sind mit einem Bearer-Token abgesichert; keine Geheimnisse im Repository.',
        en: 'All commands and mutations are guarded by a Bearer token; no secrets in the repository.',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Resolution helpers — map the bilingual source to the public string shape.
// ---------------------------------------------------------------------------

function resolveProject(raw: RawProject, lang: Lang): ProjectTome {
  return {
    id: raw.id,
    volume: raw.volume,
    callNumber: raw.callNumber,
    title: raw.title[lang],
    subtitle: raw.subtitle[lang],
    category: raw.category,
    year: raw.year,
    client: raw.client[lang],
    role: raw.role[lang],
    duration: raw.duration[lang],
    summary: raw.summary[lang],
    narrative: raw.narrative.map((n) => n[lang]),
    architectureNotes: raw.architectureNotes.map((n) => n[lang]),
    stack: raw.stack,
    metrics: raw.metrics.map((m) => ({ value: m.value, label: m.label[lang] })),
    image: raw.image,
    imageAlt: raw.imageAlt[lang],
    plateVariant: raw.plateVariant,
    liveUrl: raw.liveUrl,
    sourceUrl: raw.sourceUrl,
    book: { ...raw.book, shelfLabel: raw.book.shelfLabel[lang] },
    featured: raw.featured,
    codeExcerpt: {
      filename: raw.codeExcerpt.filename,
      caption: raw.codeExcerpt.caption[lang],
      snippet: raw.codeExcerpt.snippet,
    },
  };
}

export function getProjects(lang: Lang): ProjectTome[] {
  return RAW.map((raw) => resolveProject(raw, lang));
}

/** Language-neutral list for 3D geometry (text fields resolved to German). */
export const PROJECT_VISUALS: ProjectTome[] = getProjects('de');

export const STUDIO_METRICS: Array<{ value: string; label: L10n }> = [
  { value: 'HTL', label: { de: 'Wien West · 3. Klasse IT', en: 'Vienna West · Year 3 IT' } },
  { value: '5', label: { de: 'Fertige Projekte im Archiv', en: 'Finished builds in archive' } },
  { value: '2×', label: { de: 'Cloudflight Coding Contest', en: 'Cloudflight Coding Contest' } },
  { value: '24/7', label: { de: 'Eigener Ubuntu-Server', en: 'Self-hosted Ubuntu box' } },
];

export const DISCIPLINES: Array<{
  index: string;
  title: L10n;
  description: L10n;
  tools: string[];
}> = [
  {
    index: '01.',
    title: { de: 'Softwareentwicklung', en: 'Software development' },
    description: {
      de: 'C# und .NET, objektorientierte Programmierung (OOP), Desktop-Apps mit WPF und Algorithmen — von der ersten Skizze bis zum fertigen Programm.',
      en: 'C# and .NET, object-oriented programming (OOP), WPF desktop apps and algorithm problem solving — from rough idea to working binary.',
    },
    tools: ['C#', '.NET', 'OOP', 'WPF', 'Algorithmen'],
  },
  {
    index: '02.',
    title: { de: 'Web & Frontend', en: 'Web & frontend' },
    description: {
      de: 'Sauberes HTML und CSS von Hand, React und TypeScript, Tailwind v4, Three.js und Vite für schnelle, interaktive Frontends.',
      en: 'Hand-written HTML and CSS, React and TypeScript, Tailwind v4, Three.js and Vite for fast, interactive frontends.',
    },
    tools: ['HTML', 'CSS', 'React', 'TypeScript', 'Tailwind v4', 'Three.js', 'Vite'],
  },
  {
    index: '03.',
    title: { de: 'Linux & Server', en: 'Linux & servers' },
    description: {
      de: 'Ubuntu Linux auf ARM64, systemd-Dienste, cron-Backups, rclone, iptables-Firewall und DuckDNS für dynamisches DNS.',
      en: 'Ubuntu Linux on ARM64, systemd services, cron backups, rclone, iptables firewall and DuckDNS for dynamic DNS.',
    },
    tools: ['Ubuntu Linux', 'ARM64', 'systemd', 'cron', 'rclone', 'iptables', 'DuckDNS'],
  },
  {
    index: '04.',
    title: { de: 'Cloud & Tooling', en: 'Cloud & tooling' },
    description: {
      de: 'Cloudflare Workers und Pages mit Pylon- und GraphQL-APIs, Tunnel ohne offene Ports, DNS sowie Git und KI-gestützte Entwicklung.',
      en: 'Cloudflare Workers and Pages with Pylon and GraphQL APIs, tunnels with no open ports, DNS, plus Git and AI-assisted development.',
    },
    tools: ['Cloudflare Workers', 'Pylon', 'GraphQL', 'Cloudflare Tunnel', 'Cloudflare Pages', 'DNS', 'Git', 'KI-gestützt'],
  },
];