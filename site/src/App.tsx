import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Languages, Menu, X } from 'lucide-react';
import { useI18n, type L10n } from './i18n';
import { useContent } from './data/useContent';
import type { ProjectTome } from './data/projects';
import { GothicDivider, GothicFrame } from './components/GothicFrame';
import { RconConsole } from './components/RconConsole';
import { ContactSection } from './components/ContactSection';

// Lazy-load below-the-fold / heavy views so they ship in separate chunks and do
// not block first paint. Three.js (VoxelLibrary) and the animated book modal
// (motion) are the two heaviest dependencies; both load only when needed.
const VoxelLibrary = React.lazy(() =>
  import('./components/VoxelLibrary').then((m) => ({ default: m.VoxelLibrary })),
);
const ProjectGallery = React.lazy(() =>
  import('./components/ProjectGallery').then((m) => ({ default: m.ProjectGallery })),
);
const BookModal = React.lazy(() =>
  import('./components/BookModal').then((m) => ({ default: m.BookModal })),
);

/**
 * Defers mounting its children until the wrapper scrolls near the viewport
 * (IntersectionObserver with a generous rootMargin). Reserves a placeholder
 * height so the deferred content does not shift the layout when it mounts.
 */
const Deferred: React.FC<{
  children: React.ReactNode;
  placeholderClassName?: string;
  fallback?: React.ReactNode;
  id?: string;
}> = ({ children, placeholderClassName = '', fallback = null, id }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (mounted) return;
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMounted(true);
          io.disconnect();
        }
      },
      { rootMargin: '500px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mounted]);

  return (
    <div
      id={id}
      ref={ref}
      className={mounted ? undefined : placeholderClassName}
    >
      {mounted ? children : fallback}
    </div>
  );
};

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
    de: 'HTL Wien West (IT) · Wien',
    en: 'HTL Wien West (IT) · Vienna',
  },
  heroRole: { de: 'Linux, C# & Web', en: 'Linux, C# & Web' },
  heroStack: 'Linux · C# · React · Three.js',
  heroLead: { de: 'Ich baue Zeug, ', en: 'I build things ' },
  heroAccent: { de: 'das wirklich', en: 'that actually' },
  heroTail: { de: ' läuft.', en: ' run.' },
  heroBody: {
    de: 'Statt fertiger Baukästen setze ich lieber alles selbst auf: vom Ubuntu-Server mit Cron-Backups bis zu C#-Tools und kleinen APIs. Meine bisherigen Projekte stehen hier als Bücher im Regal.',
    en: 'Instead of off-the-shelf panels, I prefer wiring things up myself, from an Ubuntu server with cron backups to C# tools and small APIs. My projects so far sit on the shelves below.',
  },
  explore: { de: 'Ins Archiv', en: 'Enter Archive' },
  gallery: { de: 'Alle Projekte', en: 'All Projects' },
  cta: { de: 'Schreib mir', en: 'Get in Touch' },
  libraryKicker: { de: '3D-Ansicht', en: '3D View' },
  libraryTitle: { de: 'Projekt-Archiv', en: 'Project Archive' },
  libraryBody: {
    de: 'Jedes Projekt liegt hier als Buch im Regal. Zieh eines heraus für Details, Code-Snippets und Setup-Notizen, oder schau unten in die Liste.',
    en: 'Every project sits on a shelf here as a book. Pull one out for details, code snippets, and setup notes, or use the list below.',
  },
  maker: { de: 'Kurz zu mir', en: 'About me' },
  aboutTitle: {
    de: 'Wer hinter dem Archiv steckt',
    en: "Who's behind the archive",
  },
  aboutP1: {
    de: 'Ich bin Mario, 16, und gehe in die 3. Klasse IT an der HTL Wien West. Nachmittags sitze ich meistens an eigenen Projekten: meinem Ubuntu-Root-Server, einem eigenen C#-Spiel oder dieser Website.',
    en: "I'm Mario, 16, in year 3 of the IT track at HTL Wien West. Most afternoons I'm tinkering with my own projects: my Ubuntu root server, a C# game I'm writing, or this site.",
  },
  aboutP2: {
    de: 'Ich arbeite gerne mit KI-Agenten, um schneller voranzukommen, will aber immer selbst verstehen, was unter der Haube passiert. Aktuell suche ich einen Ferialjob oder ein Praktikum in der IT, um echte Praxisluft zu schnuppern.',
    en: "I like working with AI agents to move faster, as long as I actually understand what's going on under the hood. Right now I'm looking for a summer job or internship in IT to get real-world experience.",
  },
  languagesTitle: { de: 'Sprachen', en: 'Languages' },
  seeking: { de: 'Was ich suche', en: 'What I am looking for' },
  seekingBody: {
    de: 'Einen Ferialjob oder ein Praktikum in der IT (egal ob Entwicklung, Linux/Server oder Infrastruktur), wo ich nicht nur zuschaue, sondern richtig mitanpacken kann.',
    en: 'A summer job or internship in IT, whether dev, Linux/servers, or infrastructure, where I can actually ship things instead of just watching.',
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
  const [imprintOpen, setImprintOpen] = useState(false);
  // Once the first volume is opened we keep the (lazy) modal mounted so its
  // exit animation still plays when the reader returns the book to the shelf.
  const [modalReady, setModalReady] = useState(false);

  const activeProject = useMemo(
    () => (activeProjectId ? projects.find((p) => p.id === activeProjectId) ?? null : null),
    [activeProjectId, projects],
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  useEffect(() => {
    if (!imprintOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setImprintOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [imprintOpen]);

  const handleToggleTheme = useCallback(
    () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark')),
    [],
  );

  const openProject = useCallback((project: ProjectTome) => {
    setModalReady(true);
    setActiveProjectId(project.id);
  }, []);
  const navigateProject = useCallback((project: ProjectTome) => setActiveProjectId(project.id), []);
  const closeProject = useCallback(() => setActiveProjectId(null), []);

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
            <Deferred
              placeholderClassName="min-h-[540px] sm:min-h-[600px] lg:min-h-[660px]"
              fallback={
                <div className="flex min-h-[540px] items-center justify-center bg-surface-inset text-sm text-ink-muted sm:min-h-[600px] lg:min-h-[660px]">
                  {lang === 'de' ? 'Bibliothek wird geladen …' : 'Loading library …'}
                </div>
              }
            >
              <GothicFrame
                cornerSize="lg"
                showMedallions
                className="shadow-[0_24px_70px_rgba(0,0,0,0.52)]"
                innerClassName="p-[6px]"
              >
                <React.Suspense
                  fallback={
                    <div className="flex min-h-[540px] items-center justify-center bg-surface-inset text-sm text-ink-muted sm:min-h-[600px] lg:min-h-[660px]">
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
            </Deferred>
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

        {/* ===== GALLERY (below the fold — mounts when scrolled near) ===== */}
        <Deferred
          id="gallery"
          placeholderClassName="min-h-[560px]"
          fallback={<div className="min-h-[560px]" aria-hidden="true" />}
        >
          <React.Suspense fallback={<div className="min-h-[560px]" aria-hidden="true" />}>
            <ProjectGallery onOpenProject={openProject} onLocateInLibrary={handleLocateInLibrary} />
          </React.Suspense>
        </Deferred>

        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <GothicDivider label={lang === 'de' ? 'Womit ich arbeite' : 'What I work with'} />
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
          <GothicDivider label={lang === 'de' ? 'Kontakt' : 'Contact'} />
        </div>

        <ContactSection />
      </main>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-border-ornate/60 bg-surface/50">
        <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-ink-muted sm:flex-row sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className="font-display text-base font-semibold text-ink">Mario Taurok</span>
            <span aria-hidden="true">·</span>
            <span>{t({ de: '© 2026 · Wien, Österreich', en: '© 2026 · Vienna, Austria' })}</span>
          </div>

          <div className="flex items-center gap-6">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="transition-colors hover:text-brass whitespace-nowrap shrink-0">
                {t(link.label)}
              </a>
            ))}
            <button
              type="button"
              onClick={() => setImprintOpen(true)}
              className="transition-colors hover:text-brass whitespace-nowrap shrink-0"
            >
              {t({ de: 'Impressum', en: 'Imprint' })}
            </button>
            <a href="#top" className="inline-flex items-center gap-1 text-brass transition-colors hover:text-brass-bright whitespace-nowrap shrink-0">
              {lang === 'de' ? 'Nach oben' : 'Top'}
              <ArrowUp className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </footer>

      {modalReady && (
        <React.Suspense fallback={null}>
          <BookModal project={activeProject} onClose={closeProject} onNavigate={navigateProject} />
        </React.Suspense>
      )}

      {/* ===== IMPRINT / IMPRESSUM MODAL ===== */}
      {imprintOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/82 p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="imprint-title"
          onClick={() => setImprintOpen(false)}
        >
          <div
            className="relative flex max-h-[90vh] w-full max-w-xl flex-col border border-border-ornate bg-surface p-6 shadow-[0_32px_90px_rgba(0,0,0,0.85)] sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-border-hair pb-3">
              <div>
                <p className="font-display text-base italic text-brass">
                  {lang === 'de' ? 'Rechtliches' : 'Legal'}
                </p>
                <h2 id="imprint-title" className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">
                  {t({ de: 'Impressum', en: 'Imprint' })}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setImprintOpen(false)}
                className="inline-flex items-center gap-1.5 border border-border-ornate bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-brass hover:text-brass whitespace-nowrap shrink-0"
              >
                <X className="h-3.5 w-3.5" />
                {t({ de: 'Schließen', en: 'Close' })}
              </button>
            </div>

            {/* Imprint content carried over from the previous taurok.com site. */}
            {/* Street, number and postal code are intentionally omitted for now;
                add them here later if a complete postal address is required. */}
            <div className="mt-5 space-y-5 overflow-y-auto text-sm leading-relaxed text-ink-muted">
              <div>
                <h3 className="text-xs uppercase tracking-wider text-ink-faint">
                  {t({ de: 'Diensteanbieter / Hosting', en: 'Service provider / hosting' })}
                </h3>
                <p className="mt-1 text-ink">
                  Netsnek
                  <br />
                  Florian Kleber
                  <br />
                  <a
                    href="https://netsnek.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brass underline transition-colors hover:text-brass-bright"
                  >
                    netsnek.com
                  </a>
                </p>
              </div>

              <div>
                <h3 className="text-xs uppercase tracking-wider text-ink-faint">
                  {t({ de: 'Inhaltlich verantwortlich', en: 'Responsible for content' })}
                </h3>
                <p className="mt-1 text-ink">
                  Mario Taurok
                  <br />
                  Wien, {t({ de: 'Österreich', en: 'Austria' })}
                  <br />
                  {t({ de: 'E-Mail:', en: 'Email:' })}{' '}
                  <a
                    href="mailto:mario.taurok@proton.me"
                    className="text-brass transition-colors hover:text-brass-bright"
                  >
                    mario.taurok@proton.me
                  </a>
                </p>
              </div>

              <div>
                <h3 className="text-xs uppercase tracking-wider text-ink-faint">
                  {t({ de: 'Inhalt der Website', en: 'Content of the website' })}
                </h3>
                <p className="mt-1">
                  {t({
                    de: 'Diese Website dient der persönlichen Vorstellung und Bewerbung von Mario Taurok.',
                    en: 'This website serves as a personal introduction and application presentation of Mario Taurok.',
                  })}
                </p>
              </div>

              <div>
                <h3 className="text-xs uppercase tracking-wider text-ink-faint">
                  {t({ de: 'Haftungsausschluss', en: 'Disclaimer' })}
                </h3>
                <p className="mt-1">
                  {t({
                    de: 'Die Inhalte dieser Website wurden mit größtmöglicher Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und Aktualität der Inhalte wird jedoch keine Gewähr übernommen.',
                    en: 'The contents of this website were created with the greatest possible care. However, no guarantee is given for the accuracy, completeness or topicality of the contents.',
                  })}
                </p>
              </div>

              <div>
                <h3 className="text-xs uppercase tracking-wider text-ink-faint">
                  {t({ de: 'Urheberrecht', en: 'Copyright' })}
                </h3>
                <p className="mt-1">
                  {t({
                    de: 'Die durch die Seitenbetreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen dem österreichischen Urheberrecht. Die Vervielfältigung, Bearbeitung, Verbreitung und jede Art der Verwertung außerhalb der Grenzen des Urheberrechtes bedürfen der schriftlichen Zustimmung des jeweiligen Autors bzw. Erstellers.',
                    en: 'The contents and works created by the site operators on these pages are subject to Austrian copyright law. Reproduction, editing, distribution and any kind of exploitation outside the limits of copyright require the written consent of the respective author or creator.',
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;