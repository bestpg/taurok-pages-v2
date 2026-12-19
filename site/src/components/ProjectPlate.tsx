import React, { useState } from 'react';
import { CATEGORY_LABELS, ProjectTome } from '../data/projects';
import { useI18n } from '../i18n';
import { McPylonDiagram } from './McPylonDiagram';
import { CloudflightPlate } from './CloudflightPlate';

interface ProjectPlateProps {
  project: ProjectTome;
  className?: string;
  imageClassName?: string;
}

/**
 * Renders a project's high-resolution generated photography with zero-broken-image fallback,
 * OR bespoke museum-grade inline SVG/CSS specimen plates for projects 7 & 8.
 */
const ProjectPlateComponent: React.FC<ProjectPlateProps> = ({
  project,
  className = '',
  imageClassName = '',
}) => {
  const [failed, setFailed] = useState(false);
  const { t } = useI18n();

  if (project.plateVariant === 'hearthstone-tokens') {
    return (
      <div
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0B0C0E] p-5 text-ink sm:p-6 ${className}`}
        role="img"
        aria-label={project.imageAlt}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 border border-[#A7ADB6]/30"
        />
        <div className="relative z-10 flex items-center justify-between text-[11px] font-mono tabular-nums text-[#A7ADB6]/90">
          <span>Plate VII · Token Matrix</span>
          <span>WCAG AAA Verified</span>
        </div>

        <div className="relative z-10 my-auto grid grid-cols-4 gap-2.5 py-4">
          {[
            { name: 'Obsidian', hex: '#0B0C0E', ratio: '16.4:1', fg: '#D6D2C9' },
            { name: 'Slate', hex: '#121417', ratio: '11.2:1', fg: '#D6D2C9' },
            { name: 'Wax', hex: '#8E2B2B', ratio: '8.7:1', fg: '#F2EFE7' },
            { name: 'Pewter', hex: '#A7ADB6', ratio: '8.1:1', fg: '#0B0C0E' },
          ].map((swatch) => (
            <div
              key={swatch.name}
              className="flex flex-col justify-between border border-[#A7ADB6]/35 p-2.5 aspect-[3/4]"
              style={{ backgroundColor: swatch.hex, color: swatch.fg }}
            >
              <span className="font-mono text-[10px] tabular-nums opacity-85">
                {swatch.ratio}
              </span>
              <div>
                <p className="font-display text-sm font-semibold leading-tight">
                  {swatch.name}
                </p>
                <p className="font-mono text-[9px] opacity-75">{swatch.hex}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="relative z-10 flex items-end justify-between border-t border-[#A7ADB6]/25 pt-3">
          <div>
            <p className="font-display text-xl italic leading-none text-ink">
              Aa Bb Gg 0123
            </p>
            <p className="mt-1 text-[11px] text-ink-muted">
              48 headless primitives · zero runtime CSS
            </p>
          </div>
          <span className="font-mono text-[10px] tabular-nums text-[#A7ADB6]">
            4px / 8px / 16px
          </span>
        </div>
      </div>
    );
  }

  if (project.plateVariant === 'loom-lattice') {
    return (
      <div
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0B0C0E] p-5 text-ink ${className}`}
        role="img"
        aria-label={project.imageAlt}
      >
        <svg
          viewBox="0 0 400 300"
          className="absolute inset-0 h-full w-full"
          fill="none"
          aria-hidden="true"
        >
          {/* Fine isometric architectural blueprint grid */}
          <g stroke="#A7ADB6" strokeOpacity="0.11" strokeWidth="0.75">
            {Array.from({ length: 15 }).map((_, i) => (
              <line key={`h-${i}`} x1="0" y1={i * 22} x2="400" y2={i * 22} />
            ))}
            {Array.from({ length: 19 }).map((_, i) => (
              <line key={`v-${i}`} x1={i * 22} y1="0" x2={i * 22} y2="300" />
            ))}
          </g>
          {/* Outer gothic lancet border */}
          <rect
            x="22"
            y="22"
            width="356"
            height="256"
            stroke="#A7ADB6"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
          <rect
            x="30"
            y="30"
            width="340"
            height="240"
            stroke="#A7ADB6"
            strokeOpacity="0.22"
            strokeWidth="0.75"
          />
          {/* Central eight-fold gothic rose window & isometric cube wireframe */}
          <g transform="translate(200 150)" stroke="#A7ADB6">
            <circle r="86" strokeOpacity="0.52" strokeWidth="1" />
            <circle r="78" strokeOpacity="0.28" strokeWidth="0.75" strokeDasharray="3 4" />
            <circle r="54" strokeOpacity="0.65" strokeWidth="1" />
            {Array.from({ length: 8 }).map((_, idx) => {
              const deg = idx * 45;
              return (
                <g key={deg} transform={`rotate(${deg})`}>
                  <path
                    d="M0,-86 C18,-62 18,-28 0,0 C-18,-28 -18,-62 0,-86 Z"
                    strokeOpacity="0.58"
                    strokeWidth="0.95"
                  />
                  <circle cx="0" cy="-68" r="5.5" strokeOpacity="0.72" strokeWidth="0.9" />
                </g>
              );
            })}
            {/* Embedded isometric voxel cube center */}
            <polygon
              points="0,-32 28,-16 28,16 0,32 -28,16 -28,-16"
              fill="#121417"
              fillOpacity="0.85"
              stroke="#8E2B2B"
              strokeWidth="1.25"
            />
            <path
              d="M0,-32 L0,0 M28,-16 L0,0 M-28,-16 L0,0 M0,0 L0,32"
              stroke="#8E2B2B"
              strokeOpacity="0.85"
              strokeWidth="1"
            />
            <circle r="3.2" fill="#8E2B2B" />
          </g>
        </svg>

        <div className="relative z-10 flex items-center justify-between px-3 pt-2 text-[11px] font-mono tabular-nums text-[#A7ADB6]">
          <span>Plate VIII · 8-Fold Rosette</span>
          <span>r = 86 · θ = 45°</span>
        </div>
        <div className="relative z-10 flex items-center justify-between px-3 pb-2 text-[11px] text-ink-muted">
          <span className="font-display text-sm italic text-ink">
            Parametric tracery composer
          </span>
          <span className="font-mono tabular-nums">1.1KB SVG</span>
        </div>
      </div>
    );
  }

  if (project.id === 'cloudflight-2025-2026') {
    return (
      <div
        className={`flex h-full w-full items-center justify-center overflow-hidden bg-[#0B0C0E] ${className}`}
        role="img"
        aria-label={project.imageAlt}
      >
        <CloudflightPlate className={imageClassName} />
      </div>
    );
  }

  if (project.id === 'mc-pylon') {
    return (
      <div
        className={`flex h-full w-full items-center justify-center overflow-hidden bg-[#0B0C0E] ${className}`}
        role="img"
        aria-label={project.imageAlt}
      >
        <McPylonDiagram className={imageClassName} />
      </div>
    );
  }

  if (!project.image || failed) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-surface-raised p-6 text-center ${className}`}
      >
        <span className="font-mono text-xs tabular-nums text-brass">
          {project.volume}
        </span>
        <p className="mt-1 font-display text-2xl font-semibold text-ink">
          {project.title}
        </p>
        <p className="mt-1 text-xs text-ink-muted">{t(CATEGORY_LABELS[project.category])}</p>
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full overflow-hidden bg-surface-inset ${className}`}>
      <img
        src={project.image}
        alt={project.imageAlt}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover object-top ${imageClassName}`}
      />
      {/* Subtle archival warm vignette frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/15"
      />
    </div>
  );
};

// Memoized so filtering/language-independent re-renders of the grid or modal do
// not rebuild each plate subtree.
export const ProjectPlate = React.memo(ProjectPlateComponent);
