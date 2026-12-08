import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUp, Menu, X } from 'lucide-react';
import {
  DISCIPLINES,
  ProjectTome,
  STUDIO_METRICS,
} from './data/projects';
import { GothicDivider, GothicFrame } from './components/GothicFrame';
import { VoxelLibrary } from './components/VoxelLibrary';
import { BookModal } from './components/BookModal';
import { ProjectGallery } from './components/ProjectGallery';
import { ContactSection } from './components/ContactSection';

const NAV_LINKS = [
  { label: 'Library', href: '#library' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

const RIBBON_ITEMS = [
  'Isometric Archive',
  'Interactive WebGL',
  'Design Systems',
  'Editorial Typography',
  'Web Audio Tools',
  'Accessible Engineering',
  'Edinburgh Studio',
];

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeProject, setActiveProject] = useState<ProjectTome | null>(null);
  const [pendingLocateId, setPendingLocateId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleLocateInLibrary = useCallback((project: ProjectTome) => {
    const el = document.getElementById('library-stage');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setPendingLocateId(project.id);
  }, []);

  const handleLocateHandled = useCallback(() => {
    setPendingLocateId(null);
  }, []);

  const scrollToContact = () => {
    setMobileMenuOpen(false);
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div id="top" className="min-h-screen bg-canvas text-ink archival-backdrop">
      {/* =====================================================================
          TOP BAR — Strict 3-Zone Contract (Wordmark — 4 Links — 1 Primary CTA)
          ===================================================================== */}
      <header className="sticky top-0 z-40 border-b border-border-ornate/70 bg-canvas/95">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single text element brand wordmark */}
          <a
            href="#top"
            className="font-display text-2xl font-semibold tracking-tight text-ink transition-colors hover:text-brass whitespace-nowrap shrink-0"
          >
            Rowan Thorne
          </a>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav
            className="hidden items-center gap-8 text-sm text-ink-muted md:flex"
            aria-label="Primary navigation"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="border-b border-transparent py-1 transition-colors hover:border-brass hover:text-ink whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: 1 primary CTA action (+ mobile menu toggle on narrow viewports) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={scrollToContact}
              className="border border-brass bg-brass px-4 py-2 text-xs font-semibold text-[#120d09] transition-colors hover:bg-brass-bright whitespace-nowrap shrink-0"
            >
              Commission
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center border border-border-ornate text-ink md:hidden"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Clean collapsible mobile drawer */}
        {mobileMenuOpen && (
          <nav
            className="border-t border-border-hair bg-surface px-4 py-3 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 text-sm text-ink-muted transition-colors hover:text-brass"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* ===================================================================
            SECTION 1 — HERO & INTERACTIVE ISOMETRIC VOXEL LIBRARY
            =================================================================== */}
        <section
          id="library"
          className="mx-auto max-w-[1320px] px-4 pt-10 pb-12 sm:px-6 lg:px-8 lg:pt-12 lg:pb-16"
        >
          {/* Concise Editorial Opening Above the Dominant 3D Anchor */}
          <div className="mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs text-ink-muted">
                Frontend Engineer · Edinburgh, Scotland · Archive 2024–2026
              </p>
              <h1 className="mt-2 font-display text-[clamp(2.35rem,4.2vw,3.75rem)] leading-[1.06] font-semibold tracking-tight text-ink">
                Interactive interfaces bound with{' '}
                <span className="italic text-brass">lasting craft</span>
              </h1>
            </div>
            <p className="max-w-md text-[15px] leading-relaxed text-ink-muted lg:text-right">
              Eight recent projects shelved inside a candlelit voxel study. Pick
              up any gold-clasped book to turn its pages, or browse the
              catalogue below.
            </p>
          </div>

          {/* Dominant Focal Anchor: Intricate Gothic-Framed 3D Voxel Library */}
          <div id="library-stage">
            <GothicFrame
              cornerSize="lg"
              showMedallions
              className="shadow-[0_24px_70px_rgba(0,0,0,0.52)]"
              innerClassName="p-[6px]"
            >
              <VoxelLibrary
                activeProject={activeProject}
                pendingLocateId={pendingLocateId}
                onLocateHandled={handleLocateHandled}
                onSelectProject={setActiveProject}
                theme={theme}
                onToggleTheme={handleToggleTheme}
              />
            </GothicFrame>
          </div>

          {/* Full-Width 4-Column Quantitative Proof Strip Below the Hero */}
          <div className="mt-8 grid grid-cols-2 divide-y divide-border-hair border-y border-border-ornate/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {STUDIO_METRICS.map((metric) => (
              <div
                key={metric.label}
                className="px-4 py-5 first:pl-1 sm:px-6 lg:py-6"
              >
                <p className="font-display text-2xl font-semibold tabular-nums text-brass sm:text-3xl">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs leading-snug text-ink-muted">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Subtle Editorial Section Ribbon */}
        <div
          aria-hidden="true"
          className="overflow-hidden border-y border-border-hair bg-surface/65 py-3 select-none"
        >
          <div className="animate-archival-ribbon flex w-max items-center gap-8 font-display text-sm italic text-ink-muted">
            {[...RIBBON_ITEMS, ...RIBBON_ITEMS, ...RIBBON_ITEMS, ...RIBBON_ITEMS].map(
              (item, idx) => (
                <span key={idx} className="inline-flex items-center gap-8 whitespace-nowrap">
                  <span>{item}</span>
                  <span className="text-brass/65">◆</span>
                </span>
              ),
            )}
          </div>
        </div>

        {/* ===================================================================
            SECTION 2 — RESPONSIVE PROJECT GALLERY
            =================================================================== */}
        <ProjectGallery
          onOpenProject={setActiveProject}
          onLocateInLibrary={handleLocateInLibrary}
        />

        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <GothicDivider label="Practice & Discipline" />
        </div>

        {/* ===================================================================
            SECTION 3 — ABOUT, DISCIPLINE CHAPTERS & ATTRIBUTABLE TESTIMONIAL
            =================================================================== */}
        <section
          id="about"
          className="mx-auto max-w-[1320px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
        >
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
            {/* Left Column: Editorial Bio & Adjacent Attributable Testimonial */}
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <p className="font-display text-base italic text-brass">
                  The Maker
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem]">
                  Engineering at the pace of careful print
                </h2>
                <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-ink-muted">
                  <p>
                    I am Rowan Thorne, an independent frontend engineer based in
                    Edinburgh. Over the past eight years I have partnered with
                    cultural institutions, audio makers, and product teams to
                    build browser software that rewards close attention.
                  </p>
                  <p>
                    My work sits where classical editorial proportion meets
                    disciplined systems code— pairing crisp React and TypeScript
                    architecture with custom Three.js spaces, shaders, and
                    accessible keyboard interactions.
                  </p>
                </div>
              </div>

              {/* Attributable Testimonial with subtle all-around gothic hairline frame (zero thick left bar!) */}
              <figure className="mt-10 border border-border-ornate bg-surface p-6">
                <blockquote className="font-display text-xl italic leading-relaxed text-ink">
                  “Before working with Rowan, our exhibition archive lost half
                  its mobile visitors before the first canvas loaded. His tiled
                  WebGL rebuild held 60 frames per second across older tablets
                  and tripled average session time.”
                </blockquote>
                <figcaption className="mt-4 border-t border-border-hair pt-3 text-xs text-ink-muted">
                  <span className="font-medium text-ink">Dr. Maren Wallace</span>
                  <span className="mx-2 text-brass" aria-hidden="true">
                    ·
                  </span>
                  <span>Head of Digital Publishing, National Galleries Digital</span>
                </figcaption>
              </figure>
            </div>

            {/* Right Column: Three Editorial Discipline Chapters */}
            <div className="lg:col-span-7">
              <div className="divide-y divide-border-hair border-y border-border-ornate/75">
                {DISCIPLINES.map((item) => (
                  <div key={item.index} className="py-7 first:pt-6 last:pb-6">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-5">
                      <span className="font-mono text-sm tabular-nums text-brass">
                        {item.index}
                      </span>
                      <div className="flex-1">
                        <h3 className="font-display text-2xl font-semibold text-ink">
                          {item.title}
                        </h3>
                        <p className="mt-2 max-w-prose text-[15px] leading-relaxed text-ink-muted">
                          {item.description}
                        </p>
                        <p className="mt-3 text-xs text-ink-faint">
                          {item.tools.join(' · ')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <GothicDivider label="Inquiries" />
        </div>

        {/* ===================================================================
            SECTION 4 — CORRESPONDENCE / CONTACT FORM
            =================================================================== */}
        <ContactSection />
      </main>

      {/* =====================================================================
          QUIET ARCHIVAL FOOTER (No fake telemetry or status tickers)
          ===================================================================== */}
      <footer className="border-t border-border-ornate/60 bg-surface/50">
        <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-ink-muted sm:flex-row sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className="font-display text-base font-semibold text-ink">
              Rowan Thorne
            </span>
            <span aria-hidden="true">·</span>
            <span>© 2026 · Edinburgh, Scotland</span>
          </div>

          <div className="flex items-center gap-6">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="transition-colors hover:text-brass whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#top"
              className="inline-flex items-center gap-1 text-brass transition-colors hover:text-brass-bright whitespace-nowrap shrink-0"
            >
              Top
              <ArrowUp className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </footer>

      {/* =====================================================================
          INTERACTIVE OPEN BOOK MONOGRAPH MODAL
          ===================================================================== */}
      <BookModal
        project={activeProject}
        onClose={() => setActiveProject(null)}
        onNavigate={setActiveProject}
      />
    </div>
  );
}

export default App;
