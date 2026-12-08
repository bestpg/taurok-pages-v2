import type { L10n, Lang } from '../i18n';
import minecraftImg from '../assets/images/real/minecraft.webp';
import portfolioV1Img from '../assets/images/real/web-view.webp';
import portfolioV2Img from '../assets/images/real/portfolio-v2.jpg';

// Same build-time override as the console: Pages repo variable VITE_API_URL,
// falling back to the production Worker for local/dev builds.
const API_URL = import.meta.env.VITE_API_URL || 'https://api.taurok.com/graphql';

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
    year: '2024–2026',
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
      de: 'Better MC BMC5 — selbst gehostet auf Oracle Cloud (ARM)',
      en: 'Better MC BMC5 — self-hosted on Oracle Cloud (ARM)',
    },
    client: { de: 'Eigenprojekt · privat', en: 'Own project · private' },
    role: { de: 'Setup & Betrieb', en: 'Setup & operations' },
    duration: { de: 'Laufend', en: 'Ongoing' },
    summary: {
      de: 'Ein eigenhändig aufgesetzter, gemoddeter Minecraft-Server auf einem kostenlosen Ubuntu-Root-Box — mit systemd-Autostart, täglichem Backup und doppelter Firewall.',
      en: 'A hand-built, modded Minecraft server on a free Ubuntu root box — with systemd autostart, daily backups and a double firewall.',
    },
    narrative: [
      {
        de: 'Ein vollständig selbst gehosteter Minecraft-Server für eine Gruppe von Freunden, von Grund auf aufgesetzt — ohne fertiges Hosting-Panel. Ziel war es, einen modifizierten Server stabil und kostenlos zu betreiben und dabei die gesamte Infrastruktur selbst zu verstehen.',
        en: 'A fully self-hosted Minecraft server for a group of friends, built from scratch without a turnkey hosting panel. The goal: run a modded server reliably and for free while understanding the whole infrastructure myself.',
      },
      {
        de: 'Als Basis dient eine Always-Free-Instanz von Oracle Cloud auf ARM (Ampere A1). Der Server läuft als systemd-Dienst, startet nach jedem Reboot automatisch neu und erholt sich selbstständig von einem Absturz. Ein zeitgesteuertes Backup-Skript sichert die Welt täglich in den Object Storage.',
        en: 'The base is an Oracle Cloud Always-Free instance on ARM (Ampere A1). The server runs as a systemd service, restarts after every reboot, and recovers on its own after a crash. A scheduled backup script copies the world to Object Storage every day.',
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
        de: 'Crash-Troubleshooting auf einer experimentellen ARM-Plattform — inkompatible Mods gezielt anhand der Server-Logs identifiziert und entfernt.',
        en: 'Crash troubleshooting on an experimental ARM platform — incompatible mods identified from the server logs and removed.',
      },
    ],
  },
  {
    id: 'portfolio-v1',
    volume: 'Vol. II',
    callNumber: 'TAU-02',
    category: 'web',
    year: '2025',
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
    sourceUrl: 'https://github.com/bestpg/portfolio-website',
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
      de: 'taurok.com — reine HTML/CSS-Seite auf eigener Domain',
      en: 'taurok.com — a pure HTML/CSS site on an own domain',
    },
    client: { de: 'Eigenprojekt', en: 'Own project' },
    role: { de: 'Design & Umsetzung', en: 'Design & build' },
    duration: { de: 'Mehrere Wochen', en: 'Several weeks' },
    summary: {
      de: 'Meine erste eigene Portfolio-Website unter einer selbst registrierten Domain — reines HTML und CSS, gemeinsam mit dem KI-Agenten Claude umgesetzt und live veröffentlicht.',
      en: 'My first own portfolio site under a self-registered domain — pure HTML and CSS, built together with the AI agent Claude and published live.',
    },
    narrative: [
      {
        de: 'taurok.com ist meine eigene Portfolio-Website unter einer selbst registrierten Domain. Gebaut habe ich sie gemeinsam mit dem KI-Agenten Claude: Ich gebe Idee und Design vor und setze sie Schritt für Schritt mit der KI um.',
        en: 'taurok.com is my own portfolio site under a self-registered domain. I built it together with the AI agent Claude: I set the idea and design direction, then implemented it step by step with the AI.',
      },
      {
        de: 'Für mich war das ein wichtiger Schritt, weil ich zum ersten Mal eine eigene Website komplett selbst online gebracht habe — inklusive Domain, Hosting und Cloudflare-Konfiguration.',
        en: 'For me this was an important step, because it was the first time I brought a site of my own fully online myself — including domain, hosting and Cloudflare configuration.',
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
    sourceUrl: 'https://github.com/bestpg/portfolio',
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
      de: 'Dieses Archiv — eine interaktive Voxel-Bibliothek',
      en: 'This archive — an interactive voxel library',
    },
    client: { de: 'Eigenprojekt', en: 'Own project' },
    role: { de: 'Konzept & Entwicklung', en: 'Concept & development' },
    duration: { de: '2026', en: '2026' },
    summary: {
      de: 'Die zweite Ausbaustufe meines Portfolios: eine dreidimensionale Bibliothek, in der jedes Buch ein Projekt öffnet, zweisprachig umschaltbar und live über Cloudflare ausgeliefert.',
      en: 'The second iteration of my portfolio: a three-dimensional library where every book opens a project, switchable between two languages and served live via Cloudflare.',
    },
    narrative: [
      {
        de: 'Dieses Portfolio ist der Nachfolger von taurok.com. Statt einer flachen Seite gibt es jetzt eine interaktive Voxel-Bibliothek: Jedes Projekt liegt als Buch auf einem Regal und lässt sich herausziehen und aufschlagen.',
        en: 'This portfolio is the successor to taurok.com. Instead of a flat page, there is now an interactive voxel library: every project sits as a book on a shelf and can be pulled out and opened.',
      },
      {
        de: 'Technisch setzt es auf React mit TypeScript, Three.js für die 3D-Szene und Tailwind v4 für die Gestaltung. Die Sprachumschaltung läuft komplett im Browser, ohne Backend.',
        en: 'Technically it is built on React with TypeScript, Three.js for the 3D scene and Tailwind v4 for styling. Language switching runs entirely in the browser, without a backend.',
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
    year: '2025 & 2026',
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
      de: '2025 & 2026 — Algorithmen im Team unter Zeitdruck',
      en: '2025 & 2026 — algorithms in a team under time pressure',
    },
    client: { de: 'Wettbewerb · Team', en: 'Contest · team' },
    role: { de: 'Teilnehmer', en: 'Participant' },
    duration: { de: 'Zwei Durchgänge', en: 'Two editions' },
    summary: {
      de: 'Teilnahme am Cloudflight Coding Contest in den Jahren 2025 und 2026 — knifflige Aufgaben zu Algorithmen und Problemlösung, im Team und unter Zeitdruck gelöst.',
      en: 'Took part in the Cloudflight Coding Contest in 2025 and 2026 — tricky algorithm and problem-solving tasks, solved in a team under time pressure.',
    },
    narrative: [
      {
        de: 'Der Cloudflight Coding Contest stellt in kurzer Zeit eine Reihe anspruchsvoller Programmieraufgaben. Ich habe 2025 und 2026 im Team teilgenommen und dabei vor allem geübt, unter Zeitdruck sauber zu denken und gemeinsam Lösungen zu finden.',
        en: 'The Cloudflight Coding Contest poses a series of demanding programming tasks within a short time. I took part in 2025 and 2026 as part of a team, mostly practising how to think clearly under time pressure and find solutions together.',
      },
      {
        de: 'Im Mittelpunkt standen Algorithmen und systematische Problemlösung — genau die Grundlagen, die mir auch bei meinen eigenen Projekten helfen.',
        en: 'The focus was on algorithms and systematic problem solving — exactly the foundations that also help me in my own projects.',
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
    year: '2025–2026',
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
    sourceUrl: 'https://github.com/bestpg/portfolio',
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
      de: 'GraphQL-API zum Minecraft-Server über Cloudflare',
      en: 'GraphQL API to the Minecraft server via Cloudflare',
    },
    client: { de: 'Eigenprojekt', en: 'Own project' },
    role: { de: 'Architektur & Implementierung', en: 'Architecture & implementation' },
    duration: { de: 'Laufend', en: 'Ongoing' },
    summary: {
      de: 'Eine kleine, abgesicherte GraphQL-API, die Live-Status und Befehle des Minecraft-Servers über einen Cloudflare Worker bereitstellt — ohne den RCON-Port je öffentlich zu machen.',
      en: 'A small, secured GraphQL API that exposes live status and commands of the Minecraft server through a Cloudflare Worker — without ever exposing the RCON port publicly.',
    },
    narrative: [
      {
        de: 'mc-pylon verbindet die Portfolio-Website mit dem Minecraft-Server. Ein Cloudflare Worker stellt eine GraphQL-API bereit, die auf der Website den Live-Status anzeigt und — mit Token — Befehle wie say oder kick ausführen kann.',
        en: 'mc-pylon connects the portfolio site with the Minecraft server. A Cloudflare Worker provides a GraphQL API that shows the live status on the site and, with a token, can run commands like say or kick.',
      },
      {
        de: 'Sicherheit stand im Vordergrund: Der RCON-Port bleibt hinter einem Cloudflare Tunnel verborgen, alle Befehle verlangen ein Bearer-Token, und Geheimnisse liegen ausschließlich in Wrangler- bzw. GitHub-Secrets.',
        en: 'Security came first: the RCON port stays hidden behind a Cloudflare Tunnel, every command requires a Bearer token, and secrets live only in Wrangler or GitHub secrets.',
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
  { value: 'HTL', label: { de: 'Wien West · Informationstechnologie', en: 'Vienna West · Information Technology' } },
  { value: '5', label: { de: 'Projekte in diesem Archiv', en: 'projects in this archive' } },
  { value: '2×', label: { de: 'Cloudflight Coding Contest', en: 'Cloudflight Coding Contest' } },
  { value: '24/7', label: { de: 'Eigener Root-Server', en: 'own root server' } },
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
      de: 'Objektorientiertes Programmieren mit C# und .NET, Desktop-Anwendungen mit WPF und saubere Problemlösung mit Algorithmen — von der Idee bis zum laufenden Programm.',
      en: 'Object-oriented programming with C# and .NET, desktop apps with WPF, and clean problem solving with algorithms — from the idea to a running program.',
    },
    tools: ['C#', '.NET', 'OOP', 'WPF', 'Algorithmen'],
  },
  {
    index: '02.',
    title: { de: 'Web & Design', en: 'Web & design' },
    description: {
      de: 'Websites von Hand mit HTML und CSS, moderne Frontends mit React und TypeScript und KI-gestützte Entwicklung — mit Blick für Layout, Typografie und Details.',
      en: 'Websites by hand with HTML and CSS, modern frontends with React and TypeScript, and AI-assisted development — with an eye for layout, typography and detail.',
    },
    tools: ['HTML', 'CSS', 'React', 'TypeScript', 'Tailwind', 'KI-gestützt'],
  },
  {
    index: '03.',
    title: { de: 'Server & Infrastruktur', en: 'Server & infrastructure' },
    description: {
      de: 'Eigene Linux-Server unter Ubuntu, Dienste über systemd, Oracle Cloud, DNS und Firewall sowie Versionierung mit Git — bis hin zu automatischen Backups.',
      en: 'Own Linux servers on Ubuntu, services via systemd, Oracle Cloud, DNS and firewalls, plus version control with Git — up to automatic backups.',
    },
    tools: ['Ubuntu', 'systemd', 'Oracle Cloud', 'Git', 'DNS', 'Firewall'],
  },
];