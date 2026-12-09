import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Languages, Menu, X } from 'lucide-react';
import { useI18n, type L10n } from './i18n';
import { useContent } from './data/useContent';
import type { ProjectTome } from './data/projects';
import { GothicDivider, GothicFrame } from './components/GothicFrame';
import { RconConsole } from './components/RconConsole';
import { BookModal } from './components/BookModal';
import { ProjectGallery } from './components/ProjectGallery';
import { ContactSection } from './components/ContactSection';

// Lazy-load the 3D library so Three.js ships in a separate chunk and does not
// block first paint.
const VoxelLibrary = React.lazy(() =>
  import('./components/VoxelLibrary').then((m) => ({ default: m.VoxelLibrary })),
);

const NAV_LINKS: Array<{ label: L10n; href: string }> = [
  { label: { de: 'Bibliothek', en: 'Library' }, href: '#library' },
  { label: { de: 'Galerie', en: 'Gallery' }, href: '#gallery' },
  { label: { de: 'Über mich', en: 'About' }, href: '#about' },
  { label: { de: 'Kontakt', en: 'Contact' }, href: '#contact' },
];

const RIBBON_ITEMS = [
  'Linux',
  'C#',
  'React',
  'Three.js',
  'Cloudflare',
  'HTML & CSS',
  'Git',
  'Modding',
];

const COPY = {
  eyebrow: {
    de: 'Softwareentwickler in Ausbildung · HTL Wien West · Wien',
    en: 'Software developer in training · HTL Wien West · Vienna',
  },
  heroRole: { de: 'Software & Sorgfalt', en: 'Software & craft' },
  heroStack: 'Linux · C# · React · Three.js',
  heroLead: { de: 'Saubere Software, mit ', en: 'Clean software, built with ' },
  heroAccent: { de: 'Sorgfalt', en: 'care' },
  heroTail: { de: ' gebaut', en: '' },
  heroBody: {
    de: 'Ich baue Dinge, die mich wirklich interessieren — vom eigenen Linux-Server über C#-Anwendungen bis zu interaktiven Web-Frontends. Hier findest du meine Projekte als Bücher in einer 3D-Bibliothek.',
    en: 'I build the things that genuinely interest me — from my own Linux server and C# apps to interactive web frontends. Here you will find my projects as books in a 3D library.',
  },
  explore: { de: '3D-Bibliothek', en: 'Explore 3D library' },
  gallery: { de: 'Galerie', en: 'Gallery' },
  cta: { de: 'Kontakt', en: 'Contact' },
  libraryKicker: { de: 'Interaktives Archiv', en: 'Interactive archive' },
  libraryTitle: { de: 'Die isometrische Bibliothek', en: 'The isometric library' },
  libraryBody: {
    de: 'Fünf Projekte als Bücher in einer Voxel-Bibliothek. Zieh ein Buch heraus, um seine Seite zu öffnen — oder öffne die Konsole oben für den Live-Status des Servers.',
    en: 'Five projects as books in a voxel library. Pull one out to open its page — or open the console above for the live server status.',
  },
  maker: { de: 'Der Entwickler', en: 'The developer' },
  aboutTitle: {
    de: 'Technik, die mich wirklich interessiert',
    en: 'Technology that genuinely interests me',
  },
  aboutP1: {
    de: 'Ich bin Mario Taurok, Softwareentwickler in Ausbildung an der HTL Wien West (Informationstechnologie, 3. von 5 Jahren). In meiner Freizeit setze ich am liebsten Dinge um, die mich begeistern: einen eigenen Minecraft-Server auf einem Ubuntu-Root-Server, ein selbst programmiertes Spiel in C# und meine Website.',
    en: 'I am Mario Taurok, a software developer in training at HTL Wien West (Information Technology, year 3 of 5). In my free time I build the things that excite me: my own Minecraft server on an Ubuntu root box, a self-written game in C#, and my website.',
  },
  aboutP2: {
    de: 'Besonders viel Spaß macht mir das Entwickeln mit KI-Agenten — und gleichzeitig will ich die Grundlagen dahinter richtig verstehen. Aktuell suche ich einen Ferialjob bzw. ein Praktikum in der IT, um praktisch dazuzulernen.',
    en: 'I especially enjoy building with AI agents — and at the same time I want to properly understand the fundamentals behind it. Right now I am looking for a summer job or internship in IT where I can learn by doing real work.',
  },
  languagesTitle: { de: 'Sprachen', en: 'Languages' },
  seeking: { de: 'Was ich suche', en: 'What I am looking for' },
  seekingBody: {
    de: 'Einen Ferialjob oder ein Praktikum in der IT, bei dem ich an echten Aufgaben mitarbeite und praktisch dazulerne — von Servern und Infrastruktur bis hin zu Anwendungsentwicklung.',
    en: 'A summer job or internship in IT where I contribute to real tasks and learn by doing — from servers and infrastructure to application development.',
  },
};

type Lang = 'de' | 'en';

const LANGUAGES: Array<{ label: L10n; level: L10n }> = [
  { label: { de: 'Deutsch', en: 'German' }, level: { de: 'Muttersprache', en: 'Native' } },
  { label: { de: 'Thailändisch', en: 'Thai' }, level: { de: 'Muttersprache', en: 'Native' } },
  { label: { de: 'Laotisch', en: 'Lao' }, level: { de: 'Muttersprache', en: 'Native' } },
  { label: { de: 'Englisch', en: 'English' }, level: { de: 'verhandlungssicher', en: 'fluent' } },
];

export function App() {
  const { lang, toggle, t } = useI18n();
  const { projects, metrics, disciplines } = useContent();

  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [pendingLocateId, setPendingLocateId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeProject = useMemo(
    () => (activeProjectId ? projects.find((p) => p.id === activeProjectId) ?? null : null),
    [activeProjectId, projects],
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  const handleToggleTheme = useCallback(
    () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark')),
    [],
  );

  const openProject = useCallback((project: ProjectTome) => setActiveProjectId(project.id), []);
  const navigateProject = useCallback((project: ProjectTome) => setActiveProjectId(project.id), []);

  const handleLocateInLibrary = useCallback((project: ProjectTome) => {
    document.getElementById('library-stage')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setPendingLocateId(project.id);
  }, []);

  const handleLocateHandled = useCallback(() => setPendingLocateId(null), []);

  const scrollToContact = () => {
    setMobileMenuOpen(false);
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  const nextLangLabel: Record<Lang, string> = { de: 'EN', en: 'DE' };

  return (
    <div id="top" className="min-h-screen bg-canvas text-ink archival-backdrop">
      {/* ===== TOP BAR ===== */}
      <header className="sticky top-0 z-40 border-b border-border-ornate/70 bg-canvas/95">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="font-display text-2xl font-semibold tracking-tight text-ink transition-colors hover:text-brass whitespace-nowrap shrink-0"
          >
            Mario Taurok
          </a>

          <nav className="hidden items-center gap-8 text-sm text-ink-muted md:flex" aria-label={t({ de: 'Hauptnavigation', en: 'Primary navigation' })}>
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="border-b border-transparent py-1 transition-colors hover:border-brass hover:text-ink whitespace-nowrap shrink-0"
              >
                {t(link.label)}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggle}
              className="inline-flex items-center gap-1.5 border border-border-ornate px-3 py-2 text-xs font-semibold text-ink-muted transition-colors hover:border-brass hover:text-ink"
              aria-label={lang === 'de' ? 'Auf Englisch umschalten' : 'Switch to German'}
            >
              <Languages className="h-3.5 w-3.5" />
              {nextLangLabel[lang]}
            </button>
            <button
              type="button"
              onClick={scrollToContact}
              className="border border-accent bg-accent px-4 py-2 text-xs font-semibold text-[#F2EFE7] transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
            >
              {t(COPY.cta)}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center border border-border-ornate text-ink md:hidden"
              aria-label={mobileMenuOpen ? t({ de: 'Menü schließen', en: 'Close menu' }) : t({ de: 'Menü öffnen', en: 'Open menu' })}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="border-t border-border-hair bg-surface px-4 py-3 md:hidden" aria-label={t({ de: 'Mobile Navigation', en: 'Mobile navigation' })}>
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 text-sm text-ink-muted transition-colors hover:text-brass"
                >
                  {t(link.label)}
                </a>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* ===== HERO: bio + console ===== */}
        <section id="hero" className="mx-auto max-w-[1320px] px-4 pt-10 pb-12 sm:px-6 lg:px-8 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <GothicFrame
                    cornerSize="sm"
                    className="h-24 w-24 shrink-0 bg-surface-inset sm:h-28 sm:w-28"
                    innerClassName="flex items-center justify-center h-full w-full p-1"
                  >
                    <span className="font-display text-3xl font-semibold text-brass">MT</span>
                  </GothicFrame>

                  <div>
                    <p className="text-xs text-ink-muted">{t(COPY.eyebrow)}</p>
                    <p className="mt-1 font-display text-xl italic text-brass">{t(COPY.heroRole)}</p>
                    <p className="mt-1.5 text-xs text-ink-faint">{COPY.heroStack}</p>
                  </div>
                </div>

                <h1 className="mt-6 font-display text-[clamp(2.25rem,3.8vw,3.5rem)] leading-[1.07] font-semibold tracking-tight text-ink">
                  {t(COPY.heroLead)}
                  <span className="italic text-brass">{t(COPY.heroAccent)}</span>
                  {t(COPY.heroTail)}
                </h1>

                <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-muted">{t(COPY.heroBody)}</p>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#library"
                  className="inline-flex items-center gap-2 border border-accent bg-accent px-5 py-2.5 text-xs font-semibold text-[#F2EFE7] transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
                >
                  {t(COPY.explore)}
                  <ArrowDown className="h-3.5 w-3.5" />
                </a>
                <a
                  href="#gallery"
                  className="inline-flex items-center gap-2 border border-border-ornate bg-surface px-5 py-2.5 text-xs font-medium text-ink transition-colors hover:border-brass hover:text-brass whitespace-nowrap shrink-0"
                >
                  {t(COPY.gallery)}
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <RconConsole />
            </div>
          </div>

          <div className="mt-10 grid grid-cols-2 divide-y divide-border-hair border-y border-border-ornate/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {metrics.map((metric) => (
              <div key={metric.label} className="px-4 py-5 first:pl-1 sm:px-6 lg:py-6">
                <p className="font-display text-2xl font-semibold tabular-nums text-brass sm:text-3xl">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs leading-snug text-ink-muted">{metric.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ===== LIBRARY ===== */}
        <section id="library" className="mx-auto max-w-[1320px] px-4 pt-6 pb-14 sm:px-6 lg:px-8 lg:pb-16">
          <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className="font-display text-base italic text-brass">{t(COPY.libraryKicker)}</p>
              <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                {t(COPY.libraryTitle)}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-ink-muted lg:text-right">{t(COPY.libraryBody)}</p>
          </div>

          <div id="library-stage">
            <GothicFrame
              cornerSize="lg"
              showMedallions
              className="shadow-[0_24px_70px_rgba(0,0,0,0.52)]"
              innerClassName="p-[6px]"
            >
              <React.Suspense
                fallback={
                  <div className="flex min-h-[420px] items-center justify-center bg-surface-inset text-sm text-ink-muted">
                    {lang === 'de' ? 'Bibliothek wird geladen …' : 'Loading library …'}
                  </div>
                }
              >
                <VoxelLibrary
                  activeProject={activeProject}
                  pendingLocateId={pendingLocateId}
                  onLocateHandled={handleLocateHandled}
                  onSelectProject={openProject}
                  theme={theme}
                  onToggleTheme={handleToggleTheme}
                />
              </React.Suspense>
            </GothicFrame>
          </div>
        </section>

        {/* ===== RIBBON ===== */}
        <div aria-hidden="true" className="overflow-hidden border-y border-border-hair bg-surface/65 py-3 select-none">
          <div className="animate-archival-ribbon flex w-max items-center gap-8 font-display text-sm italic text-ink-muted">
            {[...RIBBON_ITEMS, ...RIBBON_ITEMS, ...RIBBON_ITEMS, ...RIBBON_ITEMS].map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-8 whitespace-nowrap">
                <span>{item}</span>
                <span className="text-brass/65">◆</span>
              </span>
            ))}
          </div>
        </div>

        {/* ===== GALLERY ===== */}
        <ProjectGallery onOpenProject={openProject} onLocateInLibrary={handleLocateInLibrary} />

        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <GothicDivider label={lang === 'de' ? 'Handwerk & Disziplin' : 'Craft & Discipline'} />
        </div>

        {/* ===== ABOUT ===== */}
        <section id="about" className="mx-auto max-w-[1320px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <p className="font-display text-base italic text-brass">{t(COPY.maker)}</p>
                <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem]">
                  {t(COPY.aboutTitle)}
                </h2>
                <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-ink-muted">
                  <p>{t(COPY.aboutP1)}</p>
                  <p>{t(COPY.aboutP2)}</p>
                </div>

                <div className="mt-6">
                  <p className="text-xs uppercase tracking-wider text-ink-faint">{t(COPY.languagesTitle)}</p>
                  <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted">
                    {LANGUAGES.map((l) => (
                      <li key={l.label.en}>
                        <span className="font-medium text-ink">{t(l.label)}</span>
                        <span className="mx-1.5 text-brass" aria-hidden="true">·</span>
                        <span>{t(l.level)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <figure className="mt-10 border border-border-ornate bg-surface p-6">
                <p className="font-display text-base italic text-brass">{t(COPY.seeking)}</p>
                <blockquote className="mt-2 font-display text-xl italic leading-relaxed text-ink">
                  {t(COPY.seekingBody)}
                </blockquote>
              </figure>
            </div>

            <div className="lg:col-span-7">
              <div className="divide-y divide-border-hair border-y border-border-ornate/75">
                {disciplines.map((item) => (
                  <div key={item.index} className="py-7 first:pt-6 last:pb-6">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-5">
                      <span className="font-mono text-sm tabular-nums text-brass">{item.index}</span>
                      <div className="flex-1">
                        <h3 className="font-display text-2xl font-semibold text-ink">{item.title}</h3>
                        <p className="mt-2 max-w-prose text-[15px] leading-relaxed text-ink-muted">
                          {item.description}
                        </p>
                        <p className="mt-3 text-xs text-ink-faint">{item.tools.join(' · ')}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <GothicDivider label={lang === 'de' ? 'Kontakt' : 'Inquiries'} />
        </div>

        <ContactSection />
      </main>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-border-ornate/60 bg-surface/50">
        <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-ink-muted sm:flex-row sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className="font-display text-base font-semibold text-ink">Mario Taurok</span>
            <span aria-hidden="true">·</span>
            <span>© 2026 · Wien, Österreich</span>
          </div>

          <div className="flex items-center gap-6">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="transition-colors hover:text-brass whitespace-nowrap shrink-0">
                {t(link.label)}
              </a>
            ))}
            <a href="#top" className="inline-flex items-center gap-1 text-brass transition-colors hover:text-brass-bright whitespace-nowrap shrink-0">
              {lang === 'de' ? 'Nach oben' : 'Top'}
              <ArrowUp className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </footer>

      <BookModal project={activeProject} onClose={() => setActiveProjectId(null)} onNavigate={navigateProject} />
    </div>
  );
}

export default App;