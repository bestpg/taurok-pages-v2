import React from 'react';

interface McPylonDiagramProps {
  className?: string;
}

export const McPylonDiagram: React.FC<McPylonDiagramProps> = ({ className = '' }) => {
  return (
    <div
      className={`w-full overflow-hidden rounded border border-[rgba(180,186,196,0.22)] bg-[#121417] ${className}`}
    >
      <svg
        viewBox="0 0 640 360"
        role="img"
        aria-label="mc-pylon architecture diagram: Web and Console connects to Cloudflare Worker, through a private Cloudflare Tunnel with no public RCON port, to the Ubuntu Server."
        className="block h-auto w-full select-none"
      >
        <defs>
          <pattern id="pylon-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.75" fill="rgba(180, 186, 196, 0.08)" />
          </pattern>
          <marker
            id="arrow-pewter"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 1 2 L 8 5 L 1 8 z" fill="rgba(180, 186, 196, 0.55)" />
          </marker>
          <marker
            id="arrow-crimson"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 1 2 L 8 5 L 1 8 z" fill="#8E2B2B" />
          </marker>
        </defs>

        <rect width="640" height="360" fill="#121417" />
        <rect width="640" height="360" fill="url(#pylon-grid)" />

        <path
          d="M 14 24 V 14 H 24 M 616 14 H 626 V 24 M 14 336 V 346 H 24 M 616 346 H 626 V 336"
          fill="none"
          stroke="rgba(180, 186, 196, 0.25)"
          strokeWidth="1"
        />

        <text
          x="28"
          y="34"
          fill="#7B7F87"
          fontSize="10"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          letterSpacing="1.8"
        >
          SYS.ARCH // MC-PYLON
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
          ZERO EXPOSED PORTS
        </text>

        <rect
          x="328"
          y="56"
          width="284"
          height="268"
          rx="4"
          fill="rgba(142, 43, 43, 0.04)"
          stroke="#8E2B2B"
          strokeWidth="1"
          strokeDasharray="4 3"
        />
        <rect x="342" y="48" width="144" height="16" fill="#121417" />
        <text
          x="414"
          y="59"
          textAnchor="middle"
          fill="#8E2B2B"
          fontSize="9.5"
          fontWeight="600"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          letterSpacing="1.1"
        >
          PRIVATE TUNNEL ZONE
        </text>

        <g transform="translate(36, 76)">
          <rect
            width="244"
            height="86"
            rx="3"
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
          >
            01 // CLIENT
          </text>
          <text
            x="16"
            y="48"
            fill="#D6D2C9"
            fontSize="15"
            fontWeight="600"
            fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
          >
            Web &amp; Console
          </text>
          <text
            x="16"
            y="69"
            fill="#7B7F87"
            fontSize="11.5"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          >
            UI / RCON client
          </text>
        </g>

        <line
          x1="158"
          y1="162"
          x2="158"
          y2="210"
          stroke="rgba(180, 186, 196, 0.45)"
          strokeWidth="1.25"
          markerEnd="url(#arrow-pewter)"
        />
        <text
          x="168"
          y="191"
          fill="#7B7F87"
          fontSize="10"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
        >
          HTTPS / GQL
        </text>

        <g transform="translate(36, 218)">
          <rect
            width="244"
            height="86"
            rx="3"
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
          >
            02 // EDGE API
          </text>
          <text
            x="16"
            y="48"
            fill="#D6D2C9"
            fontSize="15"
            fontWeight="600"
            fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
          >
            Cloudflare Worker
          </text>
          <text
            x="16"
            y="69"
            fill="#7B7F87"
            fontSize="11.5"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          >
            Pylon · GraphQL
          </text>
        </g>

        <line
          x1="280"
          y1="261"
          x2="342"
          y2="261"
          stroke="#8E2B2B"
          strokeWidth="1.4"
          markerEnd="url(#arrow-crimson)"
        />
        <text
          x="306"
          y="251"
          textAnchor="middle"
          fill="#8E2B2B"
          fontSize="9.5"
          fontWeight="600"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
        >
          VPC
        </text>

        <g transform="translate(350, 218)">
          <rect
            width="240"
            height="86"
            rx="3"
            fill="#0B0C0E"
            stroke="rgba(142, 43, 43, 0.65)"
            strokeWidth="1"
          />
          <text
            x="16"
            y="24"
            fill="#8E2B2B"
            fontSize="10"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          >
            03 // INGRESS GUARD
          </text>
          <text
            x="16"
            y="48"
            fill="#D6D2C9"
            fontSize="15"
            fontWeight="600"
            fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
          >
            Cloudflare Tunnel
          </text>
          <text
            x="16"
            y="69"
            fill="#7B7F87"
            fontSize="11.5"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          >
            No public RCON port
          </text>
        </g>

        <line
          x1="470"
          y1="218"
          x2="470"
          y2="170"
          stroke="#8E2B2B"
          strokeWidth="1.25"
          markerEnd="url(#arrow-crimson)"
        />
        <text
          x="480"
          y="197"
          fill="#7B7F87"
          fontSize="10"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
        >
          TCP :25575
        </text>

        <g transform="translate(350, 76)">
          <rect
            width="240"
            height="86"
            rx="3"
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
          >
            04 // ARM64 HOST
          </text>
          <text
            x="16"
            y="48"
            fill="#D6D2C9"
            fontSize="15"
            fontWeight="600"
            fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
          >
            Ubuntu Server
          </text>
          <text
            x="16"
            y="69"
            fill="#7B7F87"
            fontSize="11.5"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          >
            RCON · Bearer auth
          </text>
        </g>
      </svg>
    </div>
  );
};

export default McPylonDiagram;
