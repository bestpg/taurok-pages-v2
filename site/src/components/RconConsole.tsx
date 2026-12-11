import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useI18n } from '../i18n';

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

type EntryKind = 'system' | 'command' | 'response' | 'error' | 'status';
interface Entry {
  id: number;
  kind: EntryKind;
  text: string;
  /** Render-time localized variant so status lines follow the active language. */
  locale?: 'emptyPlayers' | 'serverError';
}

interface StatusData {
  serverStatus: {
    online: number;
    max: number;
    version: string | null;
    motd: string | null;
    players: string[];
  };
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

/**
 * Interactive Minecraft terminal. Public read-only queries hit the live GraphQL
 * API; the admin token is never shipped to the browser, so mutating commands are
 * intentionally disabled here. The input lives on the terminal prompt line.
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
  const inputRef = useRef<HTMLInputElement | null>(null);

  const push = useCallback(
    (kind: EntryKind, text: string, locale?: Entry['locale']) => {
      setLogs((prev) => [...prev.slice(-80), { id: idRef.current++, kind, text, locale }]);
    },
    [],
  );

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight });
  }, [logs]);

  const fetchStatus = useCallback(
    async (echo: boolean) => {
      if (echo) push('command', 'status');
      setBusy(true);
      try {
        const data = await gql<StatusData>(
          '{ serverStatus { online max version motd players } }',
        );
        const s = data.serverStatus;
        setOnline(true);
        push('status', `online ${s.online} / ${s.max}`);
        if (s.version || s.motd) {
          push(
            'system',
            [s.version ? `version ${s.version}` : '', s.motd ?? '']
              .filter(Boolean)
              .join(' · '),
          );
        }
        push(
          'response',
          s.players.length ? s.players.join(', ') : '',
          s.players.length ? undefined : 'emptyPlayers',
        );
      } catch (err) {
        setOnline(false);
        push(
          'error',
          (err as Error).message,
          'serverError',
        );
      } finally {
        setBusy(false);
      }
    },
    [push, lang],
  );

  useEffect(() => {
    void fetchStatus(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchPlayers = useCallback(async () => {
    setBusy(true);
    try {
      const data = await gql<PlayersData>('{ players { online max players { name } } }');
      const p = data.players;
      setOnline(true);
      push('status', `online ${p.online} / ${p.max}`);
      push(
        'response',
        p.players.map((x) => x.name).join(', '),
        p.players.length ? undefined : 'emptyPlayers',
      );
    } catch (err) {
      setOnline(false);
      push(
        'error',
        (err as Error).message,
        'serverError',
      );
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
          'Frei: status, list, whoami, help, clear. Sachen wie say, weather oder kick brauchen mein Token und sind hier deaktiviert.',
          'Open: status, list, whoami, help, clear. Stuff like say, weather, or kick needs my token and is disabled here.',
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
          'Netter Versuch, aber dafür brauchst du das Admin-Token.',
          'Nice try, but you need the admin token for that.',
        ),
      );
      return;
    }
    push(
      'error',
      tr(`"${cmd}" gibt's nicht. Probier "help".`, `"${cmd}" isn't a command. Try "help".`),
    );
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    runCommand(input);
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
        <div className="text-[#6E737B]">
          minecraft-server · {tr('tippe', 'type')}{' '}
          <span className="text-[#8E2B2B]">help</span>
        </div>

        <div className="mt-2 space-y-1" role="log" aria-live="polite">
          {logs.map((entry) => {
            const displayText =
              entry.locale === 'emptyPlayers'
                ? tr('gerade niemand online', 'nobody online right now')
                : entry.locale === 'serverError'
                  ? `${tr('Server antwortet nicht', 'Server not responding')}: ${entry.text}`
                  : entry.text;
            if (entry.kind === 'command') {
              return (
                <div key={entry.id} className="flex gap-1.5 break-all">
                  {prompt}
                  <span className="text-[#D6D2C9]">{entry.text}</span>
                </div>
              );
            }
            if (entry.kind === 'status') {
              return (
                <div key={entry.id} className="flex items-center gap-1.5 text-[#D6D2C9]">
                  <span className="text-[#8E2B2B]">●</span>
                  <span>{entry.text}</span>
                </div>
              );
            }
            if (entry.kind === 'error') {
              return (
                <div key={entry.id} className="break-words text-[#A33636]">
                  {displayText}
                </div>
              );
            }
            if (entry.kind === 'system') {
              return (
                <div key={entry.id} className="break-words text-[#6E737B]">
                  {entry.text}
                </div>
              );
            }
            return (
              <div key={entry.id} className="break-words text-[#D6D2C9]">
                {displayText}
              </div>
            );
          })}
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