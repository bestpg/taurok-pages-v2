import React from 'react';

interface CloudflightPlateProps {
  className?: string;
}

const COLS = 6;
const ROWS = 5;
const CELL = 34;
const GAP = 6;

// Blocked obstacle cells [col, row]
const OBSTACLES = new Set([
  '1,0',
  '1,1',
  '3,1',
  '3,2',
  '1,3',
  '4,3',
  '2,4',
]);

// Valid shortest path from [0,0] to [5,4]
const PATH_COORDS: [number, number][] = [
  [0, 0],
  [0, 1],
  [0, 2],
  [1, 2],
  [2, 2],
  [2, 3],
  [3, 3],
  [3, 4],
  [4, 4],
  [5, 4],
];

const PATH_SET = new Set(PATH_COORDS.map(([c, r]) => `${c},${r}`));

const LEVELS = [
  { label: 'LVL 01', tag: 'PARSE', fill: 0.24, active: false },
  { label: 'LVL 02', tag: 'SIM', fill: 0.42, active: false },
  { label: 'LVL 03', tag: 'GRID', fill: 0.62, active: false },
  { label: 'LVL 04', tag: 'GRAPH', fill: 0.82, active: false },
  { label: 'LVL 05', tag: 'OPT', fill: 1.0, active: true },
];

export const CloudflightPlate: React.FC<CloudflightPlateProps> = ({ className = '' }) => {
  const pathPoints = PATH_COORDS.map(([c, r]) => {
    const cx = c * (CELL + GAP) + CELL / 2;
    const cy = r * (CELL + GAP) + CELL / 2;
    return `${cx},${cy}`;
  }).join(' ');

  return (
    <div
      className={`w-full overflow-hidden rounded border border-[rgba(180,186,196,0.22)] bg-[#121417] ${className}`}
    >
      <svg
        viewBox="0 0 640 360"
        role="img"
        aria-label="Cloudflight Coding Contest 2025 and 2026 archival diagram: 6 by 5 pathfinding grid alongside 5 progressive algorithmic levels in C#."
        className="block h-auto w-full select-none"
      >
        <defs>
          <pattern id="ccc-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.75" fill="rgba(180, 186, 196, 0.08)" />
          </pattern>

          <pattern
            id="ccc-hatch"
            width="6"
            height="6"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="6"
              stroke="rgba(180, 186, 196, 0.14)"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        {/* Base card surface & architectural dot grid */}
        <rect width="640" height="360" fill="#121417" />
        <rect width="640" height="360" fill="url(#ccc-grid)" />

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
          TIMED ALGORITHM SPRINT
        </text>

        {/* ==================== LEFT: 6x5 PATHFINDING GRID ==================== */}
        <g transform="translate(36, 56)">
          <rect
            width="284"
            height="268"
            rx="4"
            fill="#0B0C0E"
            stroke="rgba(180, 186, 196, 0.22)"
            strokeWidth="1"
          />
          <text
            x="16"
            y="24"
            fill="#7B7F87"
            fontSize="10"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
            letterSpacing="1.1"
          >
            01 // TRAVERSAL MATRIX [6×5]
          </text>

          {/* Grid Cells */}
          <g transform="translate(25, 42)">
            {Array.from({ length: ROWS }).map((_, r) =>
              Array.from({ length: COLS }).map((__, c) => {
                const key = `${c},${r}`;
                const x = c * (CELL + GAP);
                const y = r * (CELL + GAP);
                const isObstacle = OBSTACLES.has(key);
                const isPath = PATH_SET.has(key);
                const isStart = c === 0 && r === 0;
                const isTarget = c === 5 && r === 4;

                return (
                  <g key={key}>
                    <rect
                      x={x}
                      y={y}
                      width={CELL}
                      height={CELL}
                      rx="2"
                      fill={
                        isObstacle
                          ? 'url(#ccc-hatch)'
                          : isStart || isTarget
                            ? 'rgba(142, 43, 43, 0.22)'
                            : isPath
                              ? 'rgba(142, 43, 43, 0.08)'
                              : '#121417'
                      }
                      stroke={
                        isStart || isTarget
                          ? '#8E2B2B'
                          : isPath
                            ? 'rgba(142, 43, 43, 0.45)'
                            : 'rgba(180, 186, 196, 0.16)'
                      }
                      strokeWidth="1"
                    />
                  </g>
                );
              })
            )}

            {/* Crimson shortest-path polyline */}
            <polyline
              points={pathPoints}
              fill="none"
              stroke="#8E2B2B"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Intermediate path nodes */}
            {PATH_COORDS.slice(1, -1).map(([c, r]) => (
              <circle
                key={`node-${c}-${r}`}
                cx={c * (CELL + GAP) + CELL / 2}
                cy={r * (CELL + GAP) + CELL / 2}
                r="2.5"
                fill="#D6D2C9"
              />
            ))}

            {/* START marker [0,0] */}
            <circle cx={CELL / 2} cy={CELL / 2} r="5" fill="#8E2B2B" />
            <circle cx={CELL / 2} cy={CELL / 2} r="2" fill="#D6D2C9" />

            {/* TARGET marker [5,4] */}
            <rect
              x={5 * (CELL + GAP) + CELL / 2 - 4.5}
              y={4 * (CELL + GAP) + CELL / 2 - 4.5}
              width="9"
              height="9"
              rx="1"
              fill="#8E2B2B"
              stroke="#D6D2C9"
              strokeWidth="1"
            />
          </g>

          {/* Bottom legend inside grid panel */}
          <text
            x="25"
            y="253"
            fill="#D6D2C9"
            fontSize="9.5"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          >
            START [0,0]
          </text>
          <text
            x="259"
            y="253"
            textAnchor="end"
            fill="#8E2B2B"
            fontSize="9.5"
            fontWeight="600"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          >
            TARGET [5,4]
          </text>
        </g>

        {/* ==================== RIGHT: 5-LEVEL PROGRESSION & SPEC ==================== */}
        <g transform="translate(340, 56)">
          {/* Level progression panel */}
          <rect
            width="264"
            height="196"
            rx="4"
            fill="#0B0C0E"
            stroke="rgba(180, 186, 196, 0.22)"
            strokeWidth="1"
          />
          <text
            x="16"
            y="24"
            fill="#7B7F87"
            fontSize="10"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
            letterSpacing="1.1"
          >
            02 // LEVEL ESCALATION
          </text>

          {LEVELS.map((lvl, idx) => {
            const rowY = 44 + idx * 28;
            const barMaxW = 118;
            const barW = Math.round(barMaxW * lvl.fill);

            return (
              <g key={lvl.label} transform={`translate(16, ${rowY})`}>
                <text
                  x="0"
                  y="11"
                  fill={lvl.active ? '#D6D2C9' : '#7B7F87'}
                  fontSize="10.5"
                  fontWeight={lvl.active ? '600' : '400'}
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
                >
                  {lvl.label}
                </text>

                {/* Track */}
                <rect
                  x="56"
                  y="2"
                  width={barMaxW}
                  height="11"
                  rx="1.5"
                  fill="#121417"
                  stroke="rgba(180, 186, 196, 0.16)"
                  strokeWidth="1"
                />

                {/* Complexity bar */}
                <rect
                  x="56"
                  y="2"
                  width={barW}
                  height="11"
                  rx="1.5"
                  fill={lvl.active ? '#8E2B2B' : 'rgba(180, 186, 196, 0.34)'}
                />

                <text
                  x="232"
                  y="11"
                  textAnchor="end"
                  fill={lvl.active ? '#8E2B2B' : '#7B7F87'}
                  fontSize="9.5"
                  fontWeight={lvl.active ? '600' : '400'}
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
                >
                  {lvl.tag}
                </text>
              </g>
            );
          })}

          {/* Bottom recessed spec badge */}
          <g transform="translate(0, 212)">
            <rect
              width="264"
              height="56"
              rx="4"
              fill="#0B0C0E"
              stroke="rgba(142, 43, 43, 0.55)"
              strokeWidth="1"
            />
            <text
              x="16"
              y="22"
              fill="#7B7F87"
              fontSize="9.5"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
              letterSpacing="1.1"
            >
              03 // RUNTIME &amp; FORMAT
            </text>
            <text
              x="16"
              y="42"
              fill="#D6D2C9"
              fontSize="12.5"
              fontWeight="600"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
              letterSpacing="0.8"
            >
              C# · TEAM · 4H LIMIT
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
};

export default CloudflightPlate;
