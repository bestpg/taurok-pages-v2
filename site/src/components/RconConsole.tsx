import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useI18n } from '../i18n';

// Build-time override (Cloudflare Pages repo variable VITE_API_URL), with the
// production Worker (mc-pylon) as the fallback for local development and
// production builds.
const API_URL = import.meta.env.VITE_API_URL || 'https://mc-pylon.ferryman6761.workers.dev/graphql';
const API_HOST = (() => {
  try {
    return new URL(API_URL).host;
  } catch {
    return API_URL;
  }
})();

/**
 * Interactive Minecraft terminal. The command set, output lines, marker glyphs
 * (● › !) and tone mirror the public terminal on taurok.com: read-only queries
 * hit the live GraphQL API, and mutating commands are intentionally not exposed
 * here (the admin token is never shipped to the browser).
 */
const DEFAULT = 'text-[#D6D2C9]';
const DIM = 'text-[#6E737B]';
const ACCENT = 'text-[#8E2B2B]';
const ERR = 'text-[#A33636]';
const OK = 'text-[#7FA46B]';
const STRONG = 'font-semibold text-[#EDE9E0]';

interface Player {
  name: string;
  x: number | null;
  y: number | null;
  z: number | null;
  dimension: string | null;
}
interface PlayersInfo {
  online: number;
  max: number;
  players: Player[];
}
interface StatusInfo {
  motd: string | null;
  online: number;
  max: number;
  version: string | null;
  players: string[];
  uptime: string | null;
  running: boolean;
}
interface UptimeInfo {
  running: boolean;
  human: string | null;
}

type Entry =
  | { id: number; kind: 'command'; text: string }
  | { id: number; kind: 'dim'; de: string; en: string }
  | { id: number; kind: 'error'; de: string; en: string }
  | { id: number; kind: 'players'; data: PlayersInfo }
  | { id: number; kind: 'status'; data: StatusInfo }
  | { id: number; kind: 'uptime'; data: UptimeInfo }
  | { id: number; kind: 'intro' }
  | { id: number; kind: 'help' }
  | { id: number; kind: 'about' }
  | { id: number; kind: 'whoami' }
  | { id: number; kind: 'unknown'; name: string };

type DistributiveOmit<T, K extends keyof any> = T extends unknown ? Omit<T, K> : never;
type NewEntry = DistributiveOmit<Entry, 'id'>;

interface StatusQuery {
  serverStatus: {
    online: number;
    max: number;
    players: string[];
    version: string | null;
    motd: string | null;
    uptime?: { running: boolean; human: string } | null;
  };
}
interface PlayersQuery {
  players: { online: number; max: number; players: Player[] };
}

async function gql<T>(query: string): Promise<T> {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.errors) {
    const msg = json?.errors?.[0]?.message ?? `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return json.data as T;
}

/** Command rows shown by `help`, matching taurok.com's list and alignment. */
const HELP_ROWS: ReadonlyArray<{ name: string; de: string; en: string }> = [
  { name: 'status', de: 'voller Server-Status (Version, MOTD, Uptime)', en: 'full server status (version, MOTD, uptime)' },
  { name: 'players', de: 'nur Spielerliste', en: 'player list only' },
  { name: 'uptime', de: 'Laufzeit des Servers', en: 'server uptime' },
  { name: 'about', de: 'Infos zum Server', en: 'server information' },
  { name: 'clear', de: 'Terminal leeren', en: 'clear the terminal' },
];

const CONNECTION_ERROR = {
  de: '! Verbindung fehlgeschlagen (evtl. CORS oder offline)',
  en: '! connection failed (maybe CORS or offline)',
};

function describeError(err: unknown): NewEntry {
  if (err instanceof TypeError) return { kind: 'error', ...CONNECTION_ERROR };
  const message = (err as Error).message || 'keine Daten';
  return { kind: 'error', de: `! ${message}`, en: `! ${message}` };
}

/**
 * Query the fuller status first, then retry without `uptime` for APIs that do
 * not expose it (the Cloudflare Worker build has no OS-level uptime read).
 */
async function queryStatus(): Promise<StatusQuery['serverStatus']> {
  try {
    const data = await gql<StatusQuery>(
      '{ serverStatus { online max players version motd uptime { running human } } }',
    );
    return data.serverStatus;
  } catch (err) {
    if (!/uptime/i.test((err as Error).message)) throw err;
    const data = await gql<StatusQuery>(
      '{ serverStatus { online max players version motd } }',
    );
    return data.serverStatus;
  }
}

const rnd = (v: number | null) => (v == null ? '?' : String(Math.round(v)));
const cleanDimension = (d: string | null) => (d ? d.replace('minecraft:', '') : '');

export const RconConsole: React.FC = () => {
  const { lang } = useI18n();
  const tr = (de: string, en: string) => (lang === 'de' ? de : en);

  const [logs, setLogs] = useState<Entry[]>([]);
  const [input, setInput] = useState('');
  const [online, setOnline] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  const idRef = useRef(1);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const historyRef = useRef<string[]>([]);
  const histIdxRef = useRef(0);

  const push = useCallback((entry: NewEntry) => {
    const id = idRef.current++;
    setLogs((prev) => [...prev.slice(-80), { ...entry, id } as Entry]);
    return id;
  }, []);

  const dropEntry = useCallback((id: number) => {
    setLogs((prev) => prev.filter((entry) => entry.id !== id));
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight });
  }, [logs]);

  const fetchPlayers = useCallback(async () => {
    setBusy(true);
    const pendingId = push({ kind: 'dim', de: `… frage ${API_HOST}`, en: `… querying ${API_HOST}` });
    try {
      const data = await gql<PlayersQuery>(
        '{ players { online max players { name x y z dimension } } }',
      );
      dropEntry(pendingId);
      setOnline(true);
      push({ kind: 'players', data: data.players });
    } catch (err) {
      dropEntry(pendingId);
      setOnline(false);
      push(describeError(err));
    } finally {
      setBusy(false);
    }
  }, [push, dropEntry]);

  const fetchStatus = useCallback(
    async (echo: boolean) => {
      if (echo) push({ kind: 'command', text: 'status' });
      setBusy(true);
      const pendingId = push({ kind: 'dim', de: `… frage ${API_HOST}`, en: `… querying ${API_HOST}` });
      try {
        const s = await queryStatus();
        dropEntry(pendingId);
        setOnline(true);
        push({
          kind: 'status',
          data: {
            motd: s.motd,
            online: s.online,
            max: s.max,
            version: s.version,
            players: s.players,
            uptime: s.uptime?.human ?? null,
            running: s.uptime ? s.uptime.running : true,
          },
        });
      } catch (err) {
        dropEntry(pendingId);
        setOnline(false);
        push(describeError(err));
      } finally {
        setBusy(false);
      }
    },
    [push, dropEntry],
  );

  const fetchUptime = useCallback(async () => {
    setBusy(true);
    const pendingId = push({ kind: 'dim', de: '…', en: '…' });
    try {
      const data = await gql<{ serverStatus: { uptime?: UptimeInfo | null } }>(
        '{ serverStatus { uptime { running human } } }',
      );
      dropEntry(pendingId);
      const uptime = data.serverStatus?.uptime ?? null;
      if (!uptime) {
        push({ kind: 'error', de: '! keine Daten', en: '! no data' });
      } else {
        setOnline(uptime.running);
        push({ kind: 'uptime', data: uptime });
      }
    } catch (err) {
      dropEntry(pendingId);
      if (/uptime/i.test((err as Error).message)) {
        push({ kind: 'error', de: '! keine Daten', en: '! no data' });
      } else {
        push({ kind: 'error', de: '! Verbindung fehlgeschlagen', en: '! connection failed' });
      }
    } finally {
      setBusy(false);
    }
  }, [push, dropEntry]);

  useEffect(() => {
    push({ kind: 'intro' });
    void fetchPlayers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runCommand = (raw: string) => {
    const cmd = raw.trim();
    setInput('');
    if (!cmd) {
      push({ kind: 'command', text: '' });
      return;
    }
    push({ kind: 'command', text: cmd });

    const name = cmd.split(/\s+/)[0].toLowerCase();
    switch (name) {
      case 'help':
        push({ kind: 'help' });
        return;
      case 'players':
      case 'online':
        void fetchPlayers();
        return;
      case 'status':
      case 'serverstatus':
        void fetchStatus(false);
        return;
      case 'uptime':
        void fetchUptime();
        return;
      case 'about':
        push({ kind: 'about' });
        return;
      case 'whoami':
        push({ kind: 'whoami' });
        return;
      case 'clear':
        setLogs([]);
        return;
      default:
        push({ kind: 'unknown', name });
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (input.trim()) historyRef.current.push(input);
    histIdxRef.current = historyRef.current.length;
    runCommand(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const history = historyRef.current;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (histIdxRef.current > 0) {
        histIdxRef.current -= 1;
        setInput(history[histIdxRef.current] ?? '');
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdxRef.current < history.length) {
        histIdxRef.current += 1;
        setInput(history[histIdxRef.current] ?? '');
      }
    }
  };

  // Clicking anywhere in the console focuses the prompt, unless the user is
  // selecting text, clicking a link, or pressing the refresh/action buttons.
  const handleConsoleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, select, textarea')) return;
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 0) return;
    inputRef.current?.focus();
  };

  const prompt = (
    <span className="shrink-0 select-none text-[#8E2B2B]">taurok@bmc5:~$</span>
  );
  const statusLabel = online === null ? 'connecting' : online ? 'live' : 'offline';

  const renderEntry = (entry: Entry) => {
    switch (entry.kind) {
      case 'command':
        return (
          <div className="flex gap-1.5 break-all whitespace-pre-wrap">
            {prompt}
            <span className={DEFAULT}>{entry.text}</span>
          </div>
        );
      case 'intro':
        return (
          <div className={`break-words whitespace-pre-wrap ${DIM}`}>
            minecraft-server · {tr('tippe', 'type')} <span className={ACCENT}>help</span>
            {tr(' für Befehle', ' for commands')}
          </div>
        );
      case 'dim':
        return <div className={`break-words whitespace-pre-wrap ${DIM}`}>{tr(entry.de, entry.en)}</div>;
      case 'error':
        return <div className={`break-words whitespace-pre-wrap ${ERR}`}>{tr(entry.de, entry.en)}</div>;
      case 'help':
        return (
          <div className="break-words whitespace-pre-wrap">
            <div className={DEFAULT}>{tr('verfügbare Befehle:', 'available commands:')}</div>
            {HELP_ROWS.map((row) => (
              <div key={row.name} className={DEFAULT}>
                {'  '}
                <span className={ACCENT}>{row.name}</span>
                {' '.repeat(Math.max(0, 10 - row.name.length))}
                {tr(row.de, row.en)}
              </div>
            ))}
          </div>
        );
      case 'about':
        return (
          <div className="break-words whitespace-pre-wrap">
            <div className={DEFAULT}>minecraft-server · Better MC BMC5 (NeoForge 1.21.1)</div>
            <div className={DEFAULT}>Oracle Cloud · ARM/aarch64 · Ubuntu · systemd</div>
          </div>
        );
      case 'whoami':
        return <div className={`break-words whitespace-pre-wrap ${DEFAULT}`}>gast@taurok</div>;
      case 'players': {
        const { online: count, max, players } = entry.data;
        return (
          <div className="break-words whitespace-pre-wrap">
            <div className={DEFAULT}>
              <span className={OK}>●</span> online <b className={STRONG}>{count}</b>{' '}
              <span className={DIM}>/ {max}</span>
            </div>
            {players.length === 0 ? (
              <div className={DIM}>{tr('niemand online', 'nobody online right now')}</div>
            ) : (
              players.map((player, index) => (
                <React.Fragment key={index}>
                  <div className={DEFAULT}>
                    <span className={ACCENT}>›</span> {player.name}
                  </div>
                  <div className={DIM}>
                    {'  '}x {rnd(player.x)} y {rnd(player.y)} z {rnd(player.z)}
                    {cleanDimension(player.dimension) ? ` · ${cleanDimension(player.dimension)}` : ''}
                  </div>
                  {index < players.length - 1 && <div>&nbsp;</div>}
                </React.Fragment>
              ))
            )}
          </div>
        );
      }
      case 'status': {
        const s = entry.data;
        return (
          <div className="break-words whitespace-pre-wrap">
            <div className={ACCENT}>{s.motd || 'Server'}</div>
            <div className={DEFAULT}>
              {s.running ? (
                <>
                  <span className={OK}>●</span> {tr('läuft', 'running')}
                </>
              ) : (
                <>
                  <span className={ERR}>●</span> offline
                </>
              )}
            </div>
            <div className={DEFAULT}>
              <span className={DIM}>{tr('spieler', 'players')}</span>{' '}
              <b className={STRONG}>{s.online}</b> <span className={DIM}>/ {s.max}</span>
            </div>
            <div className={DEFAULT}>
              <span className={DIM}>version</span> {s.version || '-'}
            </div>
            <div className={DEFAULT}>
              <span className={DIM}>uptime</span>  {s.uptime || '-'}
            </div>
            {s.players.map((name, index) => (
              <div key={index} className={DEFAULT}>
                {'  '}
                <span className={ACCENT}>›</span> {name}
              </div>
            ))}
          </div>
        );
      }
      case 'uptime':
        return (
          <div className={`break-words whitespace-pre-wrap ${DEFAULT}`}>
            {entry.data.running ? (
              <>
                uptime: <b className={STRONG}>{entry.data.human || '-'}</b>
              </>
            ) : (
              <span className={ERR}>Server offline</span>
            )}
          </div>
        );
      case 'unknown':
        return (
          <div className="break-words whitespace-pre-wrap">
            <span className={ERR}>command not found: {entry.name}</span>{' '}
            <span className={DIM}>({tr("tippe 'help'", "type 'help'")})</span>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="flex h-full min-h-[360px] cursor-text flex-col overflow-hidden rounded-[3px] border border-[rgba(180,186,196,0.2)] bg-[#101215]"
      onClick={handleConsoleClick}
    >
      {/* Inlaid iron header: hairline division, wax status bead, quiet refresh */}
      <div
        className="flex items-center gap-2 border-b border-[rgba(180,186,196,0.16)] bg-[#0c0e10] px-3 py-2"
        title={API_URL}
      >
        <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#8E2B2B] motion-reduce:animate-none" />
        <span className="truncate font-mono text-[12px] text-[#7B7F87]">
          minecraft-server · {statusLabel}
        </span>
        <span className="ml-auto flex items-center border-l border-[rgba(180,186,196,0.16)] pl-2">
          <button
            type="button"
            onClick={() => fetchStatus(true)}
            disabled={busy}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[3px] text-[#7B7F87] transition-colors hover:text-[#D6D2C9] disabled:cursor-default disabled:opacity-40"
            aria-label={tr('Status aktualisieren', 'Refresh status')}
            title={tr('Aktualisieren', 'Refresh')}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </span>
      </div>

      {/* Terminal output + inline prompt */}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto bg-[#101215] px-4 py-3 font-mono text-[13.5px] leading-[1.7] text-[#D6D2C9] sm:px-5"
      >
        <div role="log" aria-live="polite">
          {logs.map((entry) => (
            <React.Fragment key={entry.id}>{renderEntry(entry)}</React.Fragment>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-2 flex items-center gap-1.5">
          {prompt}
          <div className="relative min-w-0 flex-1">
            {!input && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-0 h-[15px] w-px -translate-y-1/2 animate-pulse bg-[#8E2B2B] motion-reduce:animate-none"
              />
            )}
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              autoComplete="off"
              aria-label={tr('Terminal-Eingabe', 'Terminal input')}
              className={`w-full border-0 bg-transparent p-0 font-mono text-[13.5px] text-[#D6D2C9] outline-none ${
                input ? 'caret-[#8E2B2B]' : 'caret-transparent'
              }`}
            />
          </div>
        </form>
      </div>
    </div>
  );
};
