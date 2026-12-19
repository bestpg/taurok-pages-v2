import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Compass,
  LayoutGrid,
  List,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  PROJECT_CATEGORY_KEYS,
  ProjectCategory,
  ProjectTome,
} from '../data/projects';
import { useContent } from '../data/useContent';
import { useI18n, type L10n } from '../i18n';
import { ProjectPlate } from './ProjectPlate';
import { libraryAudio } from '../lib/soundEffects';

interface ProjectGalleryProps {
  onOpenProject: (project: ProjectTome) => void;
  onLocateInLibrary: (project: ProjectTome) => void;
}

const ProjectGalleryComponent: React.FC<ProjectGalleryProps> = ({
  onOpenProject,
  onLocateInLibrary,
}) => {
  const { t } = useI18n();
  const { projects } = useContent();
  const [selectedCategory, setSelectedCategory] = useState<'all' | ProjectCategory>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filtered = useMemo(() => {
    if (selectedCategory === 'all') return projects;
    return projects.filter((p) => p.category === selectedCategory);
  }, [selectedCategory, projects]);

  const handleOpen = (project: ProjectTome) => {
    libraryAudio.playBookPickup();
    onOpenProject(project);
  };

  return (
    <section
      className="mx-auto max-w-[1320px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      {/* Section Header & Interactive Filter Toolbar */}
      <div className="flex flex-col justify-between gap-6 border-b border-border-hair pb-8 lg:flex-row lg:items-end">
        <div className="max-w-xl">
          <p className="font-display text-base italic text-brass">
            {t({ de: 'Übersicht', en: 'Overview' })}
          </p>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-[2.75rem]">
            {t({ de: 'Was ich bisher gebaut habe', en: "What I've Built So Far" })}
          </h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-ink-muted">
            {t({
              de: 'Falls du nicht durch das 3D-Regal klicken willst: Hier sind alle Projekte mit Code-Auszügen und Setup-Details auf einen Blick.',
              en: "If you'd rather skip the 3D shelves: here are all projects with code excerpts and setup notes in one place.",
            })}
          </p>
        </div>

        {/* Filter Controls + Grid/Catalogue View Switcher */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex items-center gap-1 overflow-x-auto border border-border-ornate bg-surface p-1"
            role="group"
            aria-label={t({ de: 'Projekte nach Disziplin filtern', en: 'Filter projects by discipline' })}
          >
            {(['all', ...PROJECT_CATEGORY_KEYS] as Array<'all' | ProjectCategory>).map((category) => {
              const active = selectedCategory === category;
              const label: L10n =
                category === 'all'
                  ? { de: 'Alle', en: 'All' }
                  : CATEGORY_LABELS[category];
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-accent/10 text-accent-hover border border-accent/70'
                      : 'border border-transparent text-ink-muted hover:text-ink'
                  }`}
                >
                  {t(label)}
                </button>
              );
            })}
          </div>

          <div
            className="inline-flex border border-border-ornate bg-surface p-1"
            role="group"
            aria-label={t({ de: 'Ansicht der Galerie', en: 'Gallery view layout' })}
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'grid'
                  ? 'bg-accent/10 text-accent-hover'
                  : 'text-ink-muted hover:text-ink'
              }`}
              title={t({ de: 'Kartenansicht', en: 'Cards view' })}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              {t({ de: 'Karten', en: 'Cards' })}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'list'
                  ? 'bg-accent/10 text-accent-hover'
                  : 'text-ink-muted hover:text-ink'
              }`}
              title={t({ de: 'Tabellenansicht', en: 'Table view' })}
            >
              <List className="h-3.5 w-3.5" />
              {t({ de: 'Tabelle', en: 'Table' })}
            </button>
          </div>
        </div>
      </div>

      {/* Results count — clean unboxed text */}
      <div className="mt-4 flex items-center justify-between text-xs text-ink-faint font-mono tabular-nums">
        <span>
          {filtered.length} / {projects.length}
        </span>
        <span className="hidden sm:inline font-sans">
          {t({ de: 'Karte öffnen, um die Monografie zu lesen', en: 'Select any card to open the monograph' })}
        </span>
      </div>

      {/* ASYMMETRIC ARCHIVAL LEDGER VIEW */}
      {viewMode === 'grid' ? (
        <div className="mt-10 columns-1 gap-x-6 md:columns-2 lg:columns-3">
          {filtered.map((project, index) => {
            const isFeatured = index === 0;
            const staggerClass = index % 2 === 1 ? 'md:mt-8' : '';

            return (
              <article
                key={project.id}
                className={`group mb-8 break-inside-avoid transition-transform duration-300 ease-out hover:-translate-y-1 focus-within:-translate-y-1 ${staggerClass}`}
              >
                {/* Dark iron specimen frame around the bright screenshot */}
                <button
                  type="button"
                  onClick={() => handleOpen(project)}
                  className="relative block w-full overflow-hidden border border-[rgba(180,186,196,0.2)] bg-surface-inset p-1.5 text-left transition-[border-color,box-shadow] duration-300 group-hover:border-[rgba(142,43,43,0.5)] group-hover:shadow-[0_22px_48px_-24px_rgba(142,43,43,0.5)] focus-visible:z-30 focus-visible:border-[rgba(142,43,43,0.6)]"
                  aria-label={`${project.title} · ${t({ de: 'Projektbuch öffnen', en: 'open project book' })}`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded border border-[rgba(180,186,196,0.22)] bg-[#0B0C0E]">
                    <ProjectPlate
                      project={project}
                      imageClassName="transition-transform duration-500 ease-out group-hover:scale-[1.035]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 shadow-[inset_0_0_28px_rgba(11,12,14,0.75)]"
                    />
                  </div>
                </button>

                <div className="mt-4 px-0.5">
                  <div className="flex items-center gap-2 text-xs text-ink-muted">
                    <span
                      className="inline-block h-2.5 w-1.5 border border-brass/50 shrink-0"
                      style={{ backgroundColor: project.book.coverColor }}
                      aria-hidden="true"
                    />
                    <span className="font-mono tabular-nums text-brass">
                      {project.volume}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t(CATEGORY_LABELS[project.category])}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{project.year}</span>
                  </div>

                  <h3
                    className={`mt-2.5 font-display font-semibold tracking-tight text-ink transition-colors group-hover:text-brass-bright ${
                      isFeatured ? 'text-3xl sm:text-4xl' : 'text-2xl'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpen(project)}
                      className="text-left focus-visible:outline-none"
                    >
                      {project.title}
                    </button>
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {project.summary}
                  </p>

                  {isFeatured && (
                    <div className="mt-5 grid grid-cols-3 gap-3 py-1">
                      {project.metrics.map((m) => (
                        <div key={m.label}>
                          <p className="font-mono text-base font-medium tabular-nums text-brass">
                            {m.value}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-ink-faint">
                            {m.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-4">
                    <p className="truncate text-xs text-ink-faint">
                      {project.stack.slice(0, 4).join(' · ')}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => handleOpen(project)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-ink transition-colors hover:text-brass whitespace-nowrap shrink-0"
                      >
                        {t({ de: 'Band öffnen', en: 'Open volume' })}
                        <ArrowUpRight className="h-3.5 w-3.5 text-brass" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onLocateInLibrary(project)}
                        className="inline-flex items-center gap-1 text-xs text-ink-muted transition-colors hover:text-brass whitespace-nowrap shrink-0"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        {t({ de: 'Im Regal verorten', en: 'Locate on shelf' })}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* CATALOGUE INDEX LIST VIEW */
        <div className="mt-8 border border-border-ornate bg-surface">
          <div className="hidden grid-cols-12 gap-4 border-b border-border-hair px-6 py-3 text-xs text-ink-faint lg:grid">
            <span className="col-span-1">{t({ de: 'Band', en: 'Vol.' })}</span>
            <span className="col-span-4">{t({ de: 'Titel & Auftraggeber', en: 'Title & Client' })}</span>
            <span className="col-span-2">{t({ de: 'Disziplin', en: 'Discipline' })}</span>
            <span className="col-span-2">{t({ de: 'Regalort', en: 'Shelf location' })}</span>
            <span className="col-span-1 text-right">{t({ de: 'Jahr', en: 'Year' })}</span>
            <span className="col-span-2 text-right">{t({ de: 'Aktion', en: 'Action' })}</span>
          </div>
          <ul className="divide-y divide-border-hair">
            {filtered.map((project) => (
              <li
                key={project.id}
                className="group grid grid-cols-1 items-center gap-3 px-5 py-4 transition-[background-color,box-shadow] duration-200 hover:bg-surface-raised hover:shadow-[inset_3px_0_0_0_rgba(142,43,43,0.45)] focus-within:bg-surface-raised focus-within:shadow-[inset_3px_0_0_0_rgba(142,43,43,0.45)] sm:px-6 lg:grid-cols-12 lg:gap-4"
              >
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-brass lg:col-span-1">
                  <span
                    className="h-4 w-1.5 border border-brass/50 shrink-0"
                    style={{ backgroundColor: project.book.coverColor }}
                    aria-hidden="true"
                  />
                  {project.volume}
                </div>

                <div className="lg:col-span-4">
                  <button
                    type="button"
                    onClick={() => handleOpen(project)}
                    className="text-left font-display text-xl font-semibold text-ink transition-colors group-hover:text-brass-bright"
                  >
                    {project.title}
                  </button>
                  <p className="text-xs text-ink-muted">
                    {project.client} · {project.role}
                  </p>
                </div>

                <div className="text-xs text-ink-muted lg:col-span-2">
                  {t(CATEGORY_LABELS[project.category])}
                </div>

                <div className="text-xs text-ink-faint lg:col-span-2">
                  {project.book.shelfLabel}
                </div>

                <div className="font-mono text-xs tabular-nums text-ink-muted lg:col-span-1 lg:text-right">
                  {project.year}
                </div>

                <div className="flex items-center gap-4 lg:col-span-2 lg:justify-end">
                  <button
                    type="button"
                    onClick={() => onLocateInLibrary(project)}
                    className="text-xs text-ink-muted transition-colors hover:text-brass whitespace-nowrap shrink-0"
                  >
                    {t({ de: 'Regal', en: 'Shelf' })}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpen(project)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brass hover:text-brass-bright whitespace-nowrap shrink-0"
                  >
                    {t({ de: 'Lesen', en: 'Read' })}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

// Memoized: props are stable callbacks, so the gallery only re-renders when the
// active language (and therefore the resolved project objects) changes.
export const ProjectGallery = React.memo(ProjectGalleryComponent);
