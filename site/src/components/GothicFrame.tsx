import React from 'react';

interface CornerFiligreeProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Intricate gothic corner ornament with lancet curves, diamond finial, and hairline double-bracket.
 * Rotated cleanly via CSS transform for all four frame corners.
 */
export const CornerFiligree: React.FC<CornerFiligreeProps> = ({
  className = '',
  size = 'md',
}) => {
  const dim = size === 'sm' ? 22 : size === 'lg' ? 42 : 30;
  return (
    <svg
      width={dim}
      height={dim}
      viewBox="0 0 42 42"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none text-brass ${className}`}
    >
      {/* Outer hairline miter */}
      <path
        d="M1 41V6L6 1H41"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity="0.78"
      />
      {/* Inner inset miter with gothic notch */}
      <path
        d="M6 34V11.5C6 8.5 8.5 6 11.5 6H34"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeOpacity="0.52"
      />
      {/* Trefoil / lancet inner scroll */}
      <path
        d="M1 19C7.5 19 19 7.5 19 1"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.65"
      />
      <path
        d="M6 25C10.5 20.5 14 17 16 12C17 14 20.5 10.5 25 6"
        stroke="currentColor"
        strokeWidth="0.75"
        strokeOpacity="0.4"
      />
      {/* Carved diamond stud */}
      <path
        d="M6 2.5L9.5 6L6 9.5L2.5 6Z"
        fill="currentColor"
        fillOpacity="0.72"
      />
      {/* Fine terminal pips */}
      <circle cx="14" cy="14" r="1.4" fill="currentColor" fillOpacity="0.6" />
      <circle cx="38" cy="1" r="1.1" fill="currentColor" fillOpacity="0.55" />
      <circle cx="1" cy="38" r="1.1" fill="currentColor" fillOpacity="0.55" />
    </svg>
  );
};

interface GothicFrameProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  cornerSize?: 'sm' | 'md' | 'lg';
  showMedallions?: boolean;
}

/**
 * Reusable double-hairline antique brass frame with pointed gothic corner filigree.
 */
export const GothicFrame: React.FC<GothicFrameProps> = ({
  children,
  className = '',
  innerClassName = '',
  cornerSize = 'md',
  showMedallions = false,
}) => {
  return (
    <div
      className={`relative border border-border-ornate bg-surface ${className}`}
    >
      {/* Subtle inset hairline rule */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[5px] border border-border-hair"
      />

      {/* Four mirrored filigree corners */}
      <CornerFiligree
        size={cornerSize}
        className="absolute -top-[1px] -left-[1px] z-20"
      />
      <CornerFiligree
        size={cornerSize}
        className="absolute -top-[1px] -right-[1px] z-20 scale-x-[-1]"
      />
      <CornerFiligree
        size={cornerSize}
        className="absolute -bottom-[1px] -left-[1px] z-20 scale-y-[-1]"
      />
      <CornerFiligree
        size={cornerSize}
        className="absolute -bottom-[1px] -right-[1px] z-20 scale-[-1]"
      />

      {/* Optional top & bottom center gothic diamond clasps */}
      {showMedallions && (
        <>
          <svg
            width="64"
            height="14"
            viewBox="0 0 64 14"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute -top-[7px] left-1/2 z-20 -translate-x-1/2 text-brass"
          >
            <path d="M0 7H22M42 7H64" stroke="currentColor" strokeWidth="1" strokeOpacity="0.55" />
            <path
              d="M32 1L39 7L32 13L25 7Z"
              className="fill-canvas"
              stroke="currentColor"
              strokeWidth="1.1"
            />
            <path d="M32 4L35 7L32 10L29 7Z" fill="currentColor" fillOpacity="0.85" />
            <circle cx="19" cy="7" r="1.4" fill="currentColor" fillOpacity="0.6" />
            <circle cx="45" cy="7" r="1.4" fill="currentColor" fillOpacity="0.6" />
          </svg>
          <svg
            width="64"
            height="14"
            viewBox="0 0 64 14"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[7px] left-1/2 z-20 -translate-x-1/2 text-brass"
          >
            <path d="M0 7H22M42 7H64" stroke="currentColor" strokeWidth="1" strokeOpacity="0.55" />
            <path
              d="M32 1L39 7L32 13L25 7Z"
              className="fill-canvas"
              stroke="currentColor"
              strokeWidth="1.1"
            />
            <path d="M32 4L35 7L32 10L29 7Z" fill="currentColor" fillOpacity="0.85" />
            <circle cx="19" cy="7" r="1.4" fill="currentColor" fillOpacity="0.6" />
            <circle cx="45" cy="7" r="1.4" fill="currentColor" fillOpacity="0.6" />
          </svg>
        </>
      )}

      <div className={`relative z-10 ${innerClassName}`}>{children}</div>
    </div>
  );
};

interface GothicDividerProps {
  label?: string;
  className?: string;
}

/**
 * Architectural pointed-arch & quatrefoil section divider in fine antique brass.
 */
export const GothicDivider: React.FC<GothicDividerProps> = ({
  label,
  className = '',
}) => {
  return (
    <div
      className={`flex items-center justify-center gap-4 text-brass ${className}`}
      aria-hidden={!label}
    >
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-brass/35 to-brass/60" />
      <svg
        width="26"
        height="16"
        viewBox="0 0 26 16"
        fill="none"
        aria-hidden="true"
        className="shrink-0 opacity-75"
      >
        <path d="M1 8H10" stroke="currentColor" strokeWidth="0.9" />
        <path d="M13 3L18 8L13 13L8 8Z" stroke="currentColor" strokeWidth="0.95" />
        <circle cx="13" cy="8" r="1.5" fill="currentColor" />
        <path d="M18 8H25" stroke="currentColor" strokeWidth="0.9" />
      </svg>
      {label ? (
        <span className="font-display text-sm italic tracking-wide text-ink-muted whitespace-nowrap">
          {label}
        </span>
      ) : (
        <svg
          width="36"
          height="24"
          viewBox="0 0 36 24"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          {/* Quatrefoil central rosette */}
          <path
            d="M18 2C21.5 6 26 8.5 34 12C26 15.5 21.5 18 18 22C14.5 18 10 15.5 2 12C10 8.5 14.5 6 18 2Z"
            stroke="currentColor"
            strokeWidth="1"
            strokeOpacity="0.7"
          />
          <circle
            cx="18"
            cy="12"
            r="3.2"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeOpacity="0.85"
          />
          <circle cx="18" cy="12" r="1.1" fill="currentColor" />
        </svg>
      )}
      <svg
        width="26"
        height="16"
        viewBox="0 0 26 16"
        fill="none"
        aria-hidden="true"
        className="shrink-0 scale-x-[-1] opacity-75"
      >
        <path d="M1 8H10" stroke="currentColor" strokeWidth="0.9" />
        <path d="M13 3L18 8L13 13L8 8Z" stroke="currentColor" strokeWidth="0.95" />
        <circle cx="13" cy="8" r="1.5" fill="currentColor" />
        <path d="M18 8H25" stroke="currentColor" strokeWidth="0.9" />
      </svg>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-brass/35 to-brass/60" />
    </div>
  );
};

/**
 * Custom small inline crest used sparingly inside the Open Book title page and contact seal.
 */
export const QuatrefoilCrest: React.FC<{ className?: string }> = ({
  className = 'w-10 h-10',
}) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    aria-hidden="true"
    className={`text-brass ${className}`}
  >
    <path
      d="M24 3L29 15L41 12L34 24L45 24L34 24L41 36L29 33L24 45L19 33L7 36L14 24L3 24L14 24L7 12L19 15Z"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeOpacity="0.45"
    />
    <path
      d="M24 8C27.5 13 35 20.5 40 24C35 27.5 27.5 35 24 40C20.5 35 13 27.5 8 24C13 20.5 20.5 13 24 8Z"
      stroke="currentColor"
      strokeWidth="1.2"
    />
    <circle cx="24" cy="24" r="6" stroke="currentColor" strokeWidth="1" />
    <path d="M24 18V30M18 24H30" stroke="currentColor" strokeWidth="0.85" strokeOpacity="0.7" />
    <circle cx="24" cy="24" r="2" fill="currentColor" />
  </svg>
);
