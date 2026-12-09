import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Code2,
  X,
  BookMarked,
} from 'lucide-react';
import { CATEGORY_LABELS, ProjectTome } from '../data/projects';
import { useContent } from '../data/useContent';
import { useI18n } from '../i18n';
import { CornerFiligree, QuatrefoilCrest } from './GothicFrame';
import { ProjectPlate } from './ProjectPlate';
import { libraryAudio } from '../lib/soundEffects';

interface BookModalProps {
  project: ProjectTome | null;
  onClose: () => void;
  onNavigate: (project: ProjectTome) => void;
}

type SpreadTab = 'overview' | 'architecture';

/**
 * Interactive open two-page illustrated gothic book modal representing a picked-up project volume.
 */
export const BookModal: React.FC<BookModalProps> = ({
  project,
  onClose,
  onNavigate,
}) => {
  const { t } = useI18n();
  const { projects } = useContent();
  const [spread, setSpread] = useState<SpreadTab>('overview');
  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  // Reset to first spread when switching volumes
  useEffect(() => {
    setSpread('overview');
    setCopiedLink(null);
  }, [project?.id]);

  // Keyboard navigation: Escape closes, Left/Right switches adjacent volumes
  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        libraryAudio.playBookReturn();
        onClose();
      } else if (e.key === 'ArrowRight') {
        const idx = projects.findIndex((p) => p.id === project.id);
        const next = projects[(idx + 1) % projects.length];
        libraryAudio.playPageFlip();
        onNavigate(next);
      } else if (e.key === 'ArrowLeft') {
        const idx = projects.findIndex((p) => p.id === project.id);
        const prev = projects[(idx - 1 + projects.length) % projects.length];
        libraryAudio.playPageFlip();
        onNavigate(prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose, onNavigate]);

  const handleClose = () => {
    libraryAudio.playBookReturn();
    onClose();
  };

  const handleSwitchSpread = (next: SpreadTab) => {
    if (next === spread) return;
    libraryAudio.playPageFlip();
    setSpread(next);
  };

  const handleStepVolume = (delta: number) => {
    if (!project) return;
    const idx = projects.findIndex((p) => p.id === project.id);
    const next = projects[(idx + delta + projects.length) % projects.length];
    libraryAudio.playPageFlip();
    onNavigate(next);
  };

  const handleCopyDemoUrl = (label: string, url: string) => {
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(label);
    window.setTimeout(() => setCopiedLink(null), 2200);
  };

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          key="book-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="open-book-title"
          onClick={handleClose}
        >
          {/* Outer heavy leather-bound folio shell */}
          <motion.div
            key={project.id}
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-[1080px] flex-col border-2 border-brass/75 bg-walnut p-2 shadow-[0_32px_90px_rgba(0,0,0,0.85)] sm:p-3"
          >
            {/* Brass corner filigree clasps on outer leather board */}
            <CornerFiligree size="md" className="absolute -top-[2px] -left-[2px] z-30" />
            <CornerFiligree size="md" className="absolute -top-[2px] -right-[2px] z-30 scale-x-[-1]" />
            <CornerFiligree size="md" className="absolute -bottom-[2px] -left-[2px] z-30 scale-y-[-1]" />
            <CornerFiligree size="md" className="absolute -bottom-[2px] -right-[2px] z-30 scale-[-1]" />

            {/* Hanging silk bookmark ribbon from top gutter */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-1/2 z-30 hidden h-12 w-3.5 -translate-x-1/2 shadow-md lg:block"
              style={{
                backgroundColor: project.book.ribbonColor,
                clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)',
              }}
            />

            {/* Top book folio utility bar */}
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-ink-muted">
              <div className="flex items-center gap-2 font-mono tabular-nums">
                <BookMarked className="h-3.5 w-3.5 text-brass" />
                <span className="text-brass">{project.volume}</span>
                <span aria-hidden="true">·</span>
                <span>{project.callNumber}</span>
                <span className="hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="hidden sm:inline font-sans text-ink-muted">
                  {project.book.shelfLabel}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Spread switcher */}
                <div
                  className="inline-flex border border-border-ornate bg-surface-inset p-0.5"
                  role="tablist"
                  aria-label={t({ de: 'Buchdoppelseiten', en: 'Book spreads' })}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={spread === 'overview'}
                    onClick={() => handleSwitchSpread('overview')}
                    className={`px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      spread === 'overview'
                        ? 'bg-accent/10 text-accent-hover'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {t({ de: 'Überblick', en: 'Overview' })}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={spread === 'architecture'}
                    onClick={() => handleSwitchSpread('architecture')}
                    className={`px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      spread === 'architecture'
                        ? 'bg-accent/10 text-accent-hover'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {t({ de: 'Technik', en: 'Architecture' })}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  className="inline-flex items-center gap-1.5 border border-border-ornate bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-brass hover:text-brass whitespace-nowrap shrink-0"
                  aria-label={t({ de: 'Buch zurück ins Regal', en: 'Return book to shelf' })}
                >
                  <X className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t({ de: 'Zurück zum Regal', en: 'Return to shelf' })}</span>
                </button>
              </div>
            </div>

            {/* Layered stacked parchment edge border around two-page spread */}
            <div className="relative flex-1 overflow-y-auto border border-brass/45 bg-page shadow-[inset_0_0_0_3px_var(--theme-page-deep)]">
              {/* Subtle vertical spine crease line on desktop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-px -translate-x-1/2 bg-brass/40 lg:block"
              />

              <AnimatePresence mode="wait">
                {spread === 'overview' ? (
                  <motion.div
                    key="spread-overview"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.18 }}
                    className="grid min-h-[500px] grid-cols-1 lg:grid-cols-2"
                  >
                    {/* LEFT PAGE: Illustrated Plate & Spec Colophon */}
                    <div className="relative flex flex-col justify-between border-b border-border-hair p-6 sm:p-8 lg:border-r-0 lg:border-b-0 lg:pr-10">
                      <div
                        aria-hidden="true"
                        className="book-gutter-left pointer-events-none absolute inset-y-0 right-0 hidden w-12 lg:block"
                      />

                      <div className="relative z-10">
                        <div className="mb-4 flex items-center justify-between border-b border-border-hair pb-2 text-xs text-page-muted">
                          <span className="font-display italic">
                            {t({ de: 'Illustrierte Tafel', en: 'Illustrated plate' })} · {project.volume}
                          </span>
                          <span className="font-mono tabular-nums">{project.year}</span>
                        </div>

                        {/* Framed 4:3 High-Res Plate */}
                        <div className="relative aspect-[4/3] w-full overflow-hidden border border-[rgba(180,186,196,0.2)] p-1.5 bg-page-deep">
                          <ProjectPlate project={project} />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_28px_rgba(11,12,14,0.75)]"
                          />
                        </div>

                        <p className="mt-2.5 text-xs italic text-page-muted">
                          {t({ de: 'Abb. 1 ·', en: 'Fig. 1 ·' })} {project.subtitle}
                        </p>
                      </div>

                      {/* Colophon Metadata Ledger (clean hairline rows, zero pills) */}
                      <dl className="relative z-10 mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-border-hair pt-4 text-xs">
                        <div>
                          <dt className="text-page-muted">{t({ de: 'Auftraggeber', en: 'Client' })}</dt>
                          <dd className="mt-0.5 font-medium text-page-ink">
                            {project.client}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-page-muted">{t({ de: 'Rolle', en: 'Role' })}</dt>
                          <dd className="mt-0.5 font-medium text-page-ink">
                            {project.role}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-page-muted">{t({ de: 'Disziplin', en: 'Discipline' })}</dt>
                          <dd className="mt-0.5 font-medium text-page-ink">
                            {t(CATEGORY_LABELS[project.category])}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-page-muted">{t({ de: 'Zeitraum', en: 'Timeline' })}</dt>
                          <dd className="mt-0.5 font-mono tabular-nums text-page-ink">
                            {project.duration}
                          </dd>
                        </div>
                      </dl>

                      <div className="relative z-10 mt-5 hidden text-center font-mono text-[11px] tabular-nums text-page-muted/75 lg:block">
                        i
                      </div>
                    </div>

                    {/* RIGHT PAGE: Title, Narrative with Illuminated Drop-Cap, Metrics & Links */}
                    <div className="relative flex flex-col justify-between p-6 sm:p-8 lg:pl-10">
                      <div
                        aria-hidden="true"
                        className="book-gutter-right pointer-events-none absolute inset-y-0 left-0 hidden w-12 lg:block"
                      />

                      <div className="relative z-10">
                        <div className="mb-4 flex items-center justify-between border-b border-border-hair pb-2 text-xs text-page-muted">
                          <span>{t({ de: 'Mario Taurok Archiv', en: 'Mario Taurok Archive' })}</span>
                          <span className="font-display italic">{t(CATEGORY_LABELS[project.category])}</span>
                        </div>

                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="font-mono text-xs tabular-nums text-brass">
                              {project.volume} · {project.year}
                            </p>
                            <h2
                              id="open-book-title"
                              className="mt-1 font-display text-3xl font-semibold tracking-tight text-page-ink sm:text-4xl"
                            >
                              {project.title}
                            </h2>
                            <p className="mt-1.5 font-display text-lg italic text-page-muted">
                              {project.subtitle}
                            </p>
                          </div>
                          <QuatrefoilCrest className="hidden h-10 w-10 shrink-0 opacity-75 sm:block" />
                        </div>

                        <div className="brass-rule-pattern my-5 opacity-60" />

                        {/* Editorial prose with gothic-inspired illuminated drop-cap */}
                        <div className="space-y-4 text-[15px] leading-relaxed text-page-ink/95">
                          {project.narrative.map((para, i) => (
                            <p
                              key={i}
                              className={
                                i === 0
                                  ? 'first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 first-letter:border first-letter:border-brass/60 first-letter:bg-page-deep first-letter:px-2.5 first-letter:py-0.5 first-letter:font-display first-letter:text-4xl first-letter:leading-none first-letter:font-semibold first-letter:text-brass'
                                  : ''
                              }
                            >
                              {para}
                            </p>
                          ))}
                        </div>

                        {/* Quantitative Outcome Strip */}
                        <div className="mt-6 grid grid-cols-3 gap-3 border-y border-border-hair py-4">
                          {project.metrics.map((m) => (
                            <div key={m.label}>
                              <p className="font-mono text-lg font-medium tabular-nums text-brass sm:text-xl">
                                {m.value}
                              </p>
                              <p className="mt-0.5 text-[11px] leading-snug text-page-muted">
                                {m.label}
                              </p>
                            </div>
                          ))}
                        </div>

                        {/* Unboxed technology stack with subtle middot separators */}
                        <div className="mt-5">
                          <p className="text-xs text-page-muted">{t({ de: 'Stack', en: 'Stack' })}</p>
                          <p className="mt-1 text-sm text-page-ink">
                            {project.stack.join(' · ')}
                          </p>
                        </div>
                      </div>

                      <div className="relative z-10 mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-border-hair pt-4">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleCopyDemoUrl('demo', project.liveUrl)}
                            className="inline-flex items-center gap-1.5 border border-accent bg-accent px-4 py-2 text-xs font-semibold text-[#F2EFE7] transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            {copiedLink === 'demo' ? t({ de: 'URL kopiert', en: 'URL copied' }) : t({ de: 'Live-URL kopieren', en: 'Copy live URL' })}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyDemoUrl('src', project.sourceUrl)}
                            className="inline-flex items-center gap-1.5 border border-border-ornate bg-page-deep px-4 py-2 text-xs font-medium text-page-ink transition-colors hover:border-brass hover:text-brass whitespace-nowrap shrink-0"
                          >
                            <Code2 className="h-3.5 w-3.5" />
                            {copiedLink === 'src' ? t({ de: 'Repo kopiert', en: 'Repo copied' }) : t({ de: 'Repo-URL kopieren', en: 'Copy repo URL' })}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSwitchSpread('architecture')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-brass hover:text-brass-bright whitespace-nowrap shrink-0"
                        >
                          {t({ de: 'Notizen lesen', en: 'Read notes' })}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="spread-architecture"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.18 }}
                    className="grid min-h-[500px] grid-cols-1 lg:grid-cols-2"
                  >
                    {/* LEFT PAGE: Engineering Architecture Notes */}
                    <div className="relative flex flex-col justify-between border-b border-border-hair p-6 sm:p-8 lg:border-b-0 lg:pr-10">
                      <div
                        aria-hidden="true"
                        className="book-gutter-left pointer-events-none absolute inset-y-0 right-0 hidden w-12 lg:block"
                      />
                      <div className="relative z-10">
                        <div className="mb-4 flex items-center justify-between border-b border-border-hair pb-2 text-xs text-page-muted">
                          <span className="font-display italic">
                            {t({ de: 'Kapitel II · Technische Notizen', en: 'Chapter II · Engineering notes' })}
                          </span>
                          <span className="font-mono tabular-nums">{project.callNumber}</span>
                        </div>

                        <h3 className="font-display text-2xl font-semibold text-page-ink sm:text-3xl">
                          {t({ de: 'Systemarchitektur &amp; Entscheidungen', en: 'System architecture & decisions' })}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-page-muted">
                          {t({ de: 'Wie ', en: 'How ' })}
                          <span className="italic text-page-ink">{project.title}</span>
                          {t({
                            de: ' aufgebaut ist und worauf ich geachtet habe.',
                            en: ' is wired up and what mattered during the build.',
                          })}
                        </p>

                        <ol className="mt-6 space-y-5">
                          {project.architectureNotes.map((note, idx) => (
                            <li
                              key={idx}
                              className="border-b border-border-hair pb-4 last:border-b-0"
                            >
                              <p className="font-mono text-xs tabular-nums text-brass">
                                0{idx + 1}. {t({ de: 'Notiz', en: 'Note' })}
                              </p>
                              <p className="mt-1.5 text-[15px] leading-relaxed text-page-ink/95">
                                {note}
                              </p>
                            </li>
                          ))}
                        </ol>
                      </div>

                      <div className="relative z-10 mt-6 flex items-center justify-between border-t border-border-hair pt-3">
                        <button
                          type="button"
                          onClick={() => handleSwitchSpread('overview')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-brass hover:text-brass-bright whitespace-nowrap shrink-0"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          {t({ de: 'Zurück zum Überblick', en: 'Back to overview' })}
                        </button>
                        <span className="font-mono text-[11px] tabular-nums text-page-muted/75">
                          iii
                        </span>
                      </div>
                    </div>

                    {/* RIGHT PAGE: Annotated Source Excerpt & Shelf Binding Info */}
                    <div className="relative flex flex-col justify-between p-6 sm:p-8 lg:pl-10">
                      <div
                        aria-hidden="true"
                        className="book-gutter-right pointer-events-none absolute inset-y-0 left-0 hidden w-12 lg:block"
                      />
                      <div className="relative z-10">
                        <div className="mb-4 flex items-center justify-between border-b border-border-hair pb-2 text-xs text-page-muted">
                          <span className="font-mono">{project.codeExcerpt.filename}</span>
                          <span>{t({ de: 'Auszug', en: 'Excerpt' })}</span>
                        </div>

                        <p className="font-display text-xl italic text-page-ink">
                          {project.codeExcerpt.caption}
                        </p>

                        <pre className="mt-4 overflow-x-auto border border-border-ornate bg-surface-inset p-4 font-mono text-xs leading-relaxed text-ink">
                          <code>{project.codeExcerpt.snippet}</code>
                        </pre>

                        <div className="mt-6 border border-border-hair bg-page-deep p-4">
                          <p className="font-display text-base font-semibold text-page-ink">
                            {t({ de: 'Verwendete Tools', en: 'Tools used' })}
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-page-muted">
                            {project.stack.join(' · ')}
                          </p>
                          <p className="mt-3 text-xs text-page-muted">
                            {t({ de: 'Archivierte URL:', en: 'Archived URL:' })}{' '}
                            <span className="font-mono text-page-ink">
                              {project.liveUrl}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="relative z-10 mt-6 flex items-center justify-between border-t border-border-hair pt-3 text-xs text-page-muted">
                        <span className="font-display italic">
                          {t({ de: 'Gebunden', en: 'Bound in' })} {project.year}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums opacity-75">
                          iv
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Bottom previous / next volume bar */}
            <div className="mt-2 flex items-center justify-between gap-2 px-1 text-xs">
              <button
                type="button"
                onClick={() => handleStepVolume(-1)}
                className="inline-flex items-center gap-1.5 border border-transparent px-2.5 py-1.5 font-medium text-ink-muted transition-colors hover:border-border-ornate hover:text-ink whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-brass" />
                {t({ de: 'Voriges Band', en: 'Previous volume' })}
              </button>

              <span className="hidden font-mono text-[11px] tabular-nums text-ink-muted sm:inline">
                {t({ de: 'Band', en: 'Volume' })} {projects.findIndex((p) => p.id === project.id) + 1} {t({ de: 'von', en: 'of' })}{' '}
                {projects.length} · {t({ de: 'Pfeiltasten zum Blättern', en: 'Arrow keys to turn' })}
              </span>

              <button
                type="button"
                onClick={() => handleStepVolume(1)}
                className="inline-flex items-center gap-1.5 border border-transparent px-2.5 py-1.5 font-medium text-ink-muted transition-colors hover:border-border-ornate hover:text-ink whitespace-nowrap shrink-0"
              >
                {t({ de: 'Nächstes Band', en: 'Next volume' })}
                <ArrowRight className="h-3.5 w-3.5 text-brass" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
