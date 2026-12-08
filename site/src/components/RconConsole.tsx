import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CornerDownLeft, Plug, RotateCcw, Terminal } from 'lucide-react';
import { useI18n } from '../i18n';
import { GothicFrame } from './GothicFrame';

// Build-time override (Cloudflare Pages repo variable VITE_API_URL), with the
// production API as the fallback for local development and production builds.
const API_URL = import.meta.env.VITE_API_URL || 'https://api.taurok.com/graphql';
const API_HOST = (() => {
  try {
    return new URL(API_URL).host;
  } catch {
    return API_URL;
  }
})();

type EntryKind = 'system' | 'command' | 'response' | 'error';
interface Entry {
  id: number;
  kind: EntryKind;
  text: string;
}

interface StatusData {
  serverStatus: { online: number; max: number; version: string | null; motd: string | null };
}
interface PlayersData {
  players: { online: number; max: number; players: Array<{ name: string }> };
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

const QUICK_COMMANDS = ['status', 'list', 'help'];

/**
 * Interactive Minecraft console. Public read-only queries hit the live GraphQL
 * API; the admin token is never shipped to the browser, so mutating commands are
 * intentionally disabled here.
 */
export const RconConsole: React.FC = () => {
  const { lang } = useI18n();
  const tr = (de: string, en: string) => (lang === 'de' ? de : en);

  const [logs, setLogs] = useState<Entry[]>([]);
  const [input, setInput] = useState('');
  const [online, setOnline] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  const idRef = useRef(1);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const push = useCallback((kind: EntryKind, text: string) => {
    setLogs((prev) => [...prev.slice(-60), { id: idRef.current++, kind, text }]);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [logs]);

  const fetchStatus = useCallback(
    async (echo: boolean) => {
      if (echo) push('command', 'status');
      setBusy(true);
      try {
        const data = await gql<StatusData>('{ serverStatus { online max version motd } }');
        const s = data.serverStatus;
        setOnline(true);
        push(
          'response',
          tr(
            `online ${s.online}/${s.max} · version ${s.version ?? '-'}${s.motd ? ' · ' + s.motd : ''}`,
            `online ${s.online}/${s.max} · version ${s.version ?? '-'}${s.motd ? ' · ' + s.motd : ''}`,
          ),
        );
      } catch (err) {
        setOnline(false);
        push(
          'error',
          `${tr('Server nicht erreichbar', 'Server unreachable')} — ${(err as Error).message}`,
        );
      } finally {
        setBusy(false);
      }
    },
    // tr depends on lang
    [push, lang],
  );

  // Initial greeting + first live status probe.
  useEffect(() => {
    push('system', tr(`Verbinde mit ${API_HOST} …`, `Connecting to ${API_HOST} …`));
    void fetchStatus(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchPlayers = useCallback(async () => {
    setBusy(true);
    try {
      const data = await gql<PlayersData>('{ players { online max players { name } } }');
      const p = data.players;
      const names =
        p.players.map((x) => x.name).join(', ') || tr('niemand online', 'nobody online');
      setOnline(true);
      push('response', `${p.online}/${p.max} · ${names}`);
    } catch (err) {
      setOnline(false);
      push('error', (err as Error).message);
    } finally {
      setBusy(false);
    }
  }, [push, lang]);

  const runCommand = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    setInput('');

    if (cmd === 'clear' || cmd === 'cls') {
      setLogs([]);
      return;
    }

    push('command', cmd);
    const lower = cmd.toLowerCase();

    if (lower === 'help' || lower === '?') {
      push(
        'response',
        tr(
          'Öffentlich: status, list, whoami, help, clear. Befehle wie say/weather/kick brauchen das Admin-Token und sind im öffentlichen Demo deaktiviert.',
          'Public: status, list, whoami, help, clear. Commands such as say/weather/kick need the admin token and are disabled in the public demo.',
        ),
      );
      return;
    }
    if (lower === 'whoami') {
      push('response', tr('gast@taurok', 'guest@taurok'));
      return;
    }
    if (lower === 'status' || lower === 'serverstatus') {
      void fetchStatus(false);
      return;
    }
    if (lower === 'list' || lower === 'players' || lower === 'online') {
      void fetchPlayers();
      return;
    }
    if (/^(say|weather|time|seed|tps|kick|connect|disconnect)\b/.test(lower)) {
      push(
        'error',
        tr(
          'Verwaltungsbefehl — im öffentlichen Demo deaktiviert.',
          'Admin command — disabled in the public demo.',
        ),
      );
      return;
    }
    push(
      'error',
      tr(`Unbekannter Befehl "${cmd}". Tippe "help".`, `Unknown command "${cmd}". Type "help".`),
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runCommand(input);
  };

  const stateLabel =
    online === null ? tr('Prüfe …', 'Checking …') : online ? tr('Live', 'Live') : tr('Offline', 'Offline');

  return (
    <GothicFrame
      cornerSize="md"
      showMedallions
      className="flex h-full flex-col shadow-[0_20px_55px_rgba(0,0,0,0.45)]"
      innerClassName="flex h-full flex-col p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-hair pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Terminal className="h-4 w-4 shrink-0 text-brass" />
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-semibold leading-tight text-ink">
              {tr('Minecraft-Konsole', 'Minecraft console')}
            </h2>
            <p className="truncate text-[11px] text-ink-faint">
              {tr(`Live-Status über ${API_HOST}`, `Live status via ${API_HOST}`)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-medium ${
              online
                ? 'border-brass/70 bg-walnut text-brass-bright'
                : 'border-border-ornate bg-surface-raised text-ink-muted'
            }`}
          >
            <Plug className="h-3 w-3" />
            {stateLabel}
          </span>
          <button
            type="button"
            onClick={() => fetchStatus(true)}
            disabled={busy}
            className="inline-flex h-7 w-7 items-center justify-center border border-border-hair text-ink-muted transition-colors hover:border-brass hover:text-ink disabled:opacity-50 shrink-0"
            aria-label={tr('Status aktualisieren', 'Refresh status')}
            title={tr('Aktualisieren', 'Refresh')}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 border border-border-hair bg-surface-inset px-3 py-2 font-mono text-[11px] text-ink-muted">
        <span className="shrink-0 text-brass">Host:</span>
        <span className="truncate text-ink">{API_URL}</span>
      </div>

      <div
        ref={scrollRef}
        className="mt-3 min-h-[210px] max-h-[260px] flex-1 overflow-y-auto border border-border-ornate/60 bg-surface-inset p-3.5 font-mono text-xs leading-relaxed"
        role="log"
        aria-live="polite"
        aria-label={tr('Konsolenausgabe', 'Console output')}
      >
        <div className="space-y-1.5">
          {logs.map((entry) => {
            if (entry.kind === 'command') {
              return (
                <div key={entry.id} className="flex items-start gap-2 text-brass-bright">
                  <span className="select-none text-brass">&gt;</span>
                  <span className="break-all">{entry.text}</span>
                </div>
              );
            }
            if (entry.kind === 'error') {
              return (
                <div key={entry.id} className="break-words text-[#e08b7e]">
                  {entry.text}
                </div>
              );
            }
            if (entry.kind === 'system') {
              return (
                <div key={entry.id} className="break-words text-ink-faint">
                  [{entry.text}]
                </div>
              );
            }
            return (
              <div key={entry.id} className="break-words text-ink/90">
                {entry.text}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] text-ink-faint">{tr('Probiere', 'Try')}:</span>
        {QUICK_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            onClick={() => runCommand(cmd)}
            className="border border-border-hair bg-surface-raised px-2 py-0.5 font-mono text-[11px] text-ink-muted transition-colors hover:border-brass hover:text-brass whitespace-nowrap shrink-0"
          >
            {cmd}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-3 flex items-center gap-2">
        <div className="relative flex-1">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-xs text-brass"
          >
            &gt;
          </span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={tr('Befehl eingeben (z. B. status, list, help) …', 'Enter a command (e.g. status, list, help) …')}
            aria-label={tr('Befehlseingabe', 'Command input')}
            className="w-full border border-border-ornate bg-surface-inset py-2 pr-3 pl-7 font-mono text-xs text-ink placeholder:text-ink-faint focus:border-brass focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 border border-brass bg-brass px-3.5 py-2 text-xs font-semibold text-[#120d09] transition-colors hover:bg-brass-bright whitespace-nowrap shrink-0"
        >
          {tr('Senden', 'Run')}
          <CornerDownLeft className="h-3.5 w-3.5" />
        </button>
      </form>
    </GothicFrame>
  );
};