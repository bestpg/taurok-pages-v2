import React from 'react';

interface CloudflightPlateProps {
  className?: string;
}

const TELEMETRY_ITEMS = [
  { index: '01', label: 'EDITIONS', value: '2× (2025 / 2026)' },
  { index: '02', label: 'FORMAT', value: 'Team · C# / .NET' },
  { index: '03', label: 'STRUCTURE', value: 'Timed Levels' },
];

export const CloudflightPlate: React.FC<CloudflightPlateProps> = ({ className = '' }) => {
  return (
    <div
      className={`w-full overflow-hidden rounded border border-[rgba(180,186,196,0.22)] bg-[#121417] ${className}`}
    >
      <svg
        viewBox="0 0 640 360"
        role="img"
        aria-label="Cloudflight Coding Contest 2025 and 2026 archival emblem and telemetry plate: 2 editions, team format, and timed levels."
        className="block h-auto w-full select-none"
      >
        <defs>
          <pattern id="ccc-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.75" fill="rgba(180, 186, 196, 0.08)" />
          </pattern>
        </defs>

        {/* Base card surface & architectural dot grid */}
        <rect width="640" height="360" fill="#121417" />
        <rect width="640" height="360" fill="url(#ccc-dot-grid)" />

        {/* Corner registration marks */}
        <path
          d="M 14 24 V 14 H 24 M 616 14 H 626 V 24 M 14 336 V 346 H 24 M 616 346 H 626 V 336"
          fill="none"
          stroke="rgba(180, 186, 196, 0.25)"
          strokeWidth="1"
        />

        {/* Top archival header */}
        <text
          x="28"
          y="34"
          fill="#7B7F87"
          fontSize="10"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          letterSpacing="1.8"
        >
          SYS.LOG // CCC 2025–2026
        </text>
        <text
          x="612"
          y="34"
          textAnchor="end"
          fill="#8E2B2B"
          fontSize="10"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          letterSpacing="1.2"
        >
          ARCHIVAL RECORD
        </text>

        {/* ==================== LEFT: GEOMETRIC ARCHIVAL STAMP ==================== */}
        <g transform="translate(36, 56)">
          <rect
            width="268"
            height="268"
            rx="4"
            fill="#0B0C0E"
            stroke="rgba(180, 186, 196, 0.22)"
            strokeWidth="1"
          />

          {/* Centered octagonal seal & crosshairs */}
          <g transform="translate(134, 134)">
            {/* Subtle axis crosshairs */}
            <line
              x1="-96"
              y1="0"
              x2="96"
              y2="0"
              stroke="rgba(180, 186, 196, 0.14)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <line
              x1="0"
              y1="-96"
              x2="0"
              y2="96"
              stroke="rgba(180, 186, 196, 0.14)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />

            {/* Outer pewter octagon */}
            <polygon
              points="0,-82 58,-58 82,0 58,58 0,82 -58,58 -82,0 -58,-58"
              fill="#121417"
              stroke="rgba(180, 186, 196, 0.35)"
              strokeWidth="1.2"
            />

            {/* Inner wax-crimson octagon */}
            <polygon
              points="0,-66 47,-47 66,0 47,47 0,66 -47,47 -66,0 -47,-47"
              fill="rgba(142, 43, 43, 0.08)"
              stroke="#8E2B2B"
              strokeWidth="1.2"
            />

            {/* Corner cardinal ticks */}
            <circle cx="0" cy="-82" r="2.2" fill="#8E2B2B" />
            <circle cx="82" cy="0" r="2.2" fill="#8E2B2B" />
            <circle cx="0" cy="82" r="2.2" fill="#8E2B2B" />
            <circle cx="-82" cy="0" r="2.2" fill="#8E2B2B" />

            {/* Stamp typography */}
            <text
              x="0"
              y="-14"
              textAnchor="middle"
              fill="#7B7F87"
              fontSize="9.5"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
              letterSpacing="1.6"
            >
              CLOUDFLIGHT
            </text>
            <text
              x="0"
              y="10"
              textAnchor="middle"
              fill="#D6D2C9"
              fontSize="22"
              fontWeight="700"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
              letterSpacing="1"
            >
              C# // CCC
            </text>
            <text
              x="0"
              y="30"
              textAnchor="middle"
              fill="#8E2B2B"
              fontSize="10"
              fontWeight="600"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
              letterSpacing="1.2"
            >
              O(n log n)
            </text>
          </g>
        </g>

        {/* ==================== RIGHT: THREE CORE TELEMETRY ROWS ==================== */}
        <g transform="translate(324, 56)">
          {TELEMETRY_ITEMS.map((item, idx) => {
            const y = idx * 96;
            const isLast = idx === TELEMETRY_ITEMS.length - 1;

            return (
              <g key={item.index} transform={`translate(0, ${y})`}>
                <rect
                  width="280"
                  height="76"
                  rx="4"
                  fill="#0B0C0E"
                  stroke={isLast ? 'rgba(142, 43, 43, 0.55)' : 'rgba(180, 186, 196, 0.22)'}
                  strokeWidth="1"
                />
                <text
                  x="16"
                  y="25"
                  fill={isLast ? '#8E2B2B' : '#7B7F87'}
                  fontSize="10"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
                  letterSpacing="1.2"
                >
                  {item.index} // {item.label}
                </text>
                <text
                  x="16"
                  y="53"
                  fill="#D6D2C9"
                  fontSize="16"
                  fontWeight="600"
                  fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
                >
                  {item.value}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};

export default CloudflightPlate;
