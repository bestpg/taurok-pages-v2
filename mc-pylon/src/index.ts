// src/index.ts — Pylon GraphQL API (Cloudflare Workers runtime).
//
// Read-only queries (players, serverStatus, version) are public. Every
// command/mutation requires `Authorization: Bearer <API_TOKEN>`.
//
// Note on the runtime: this Worker runs on Cloudflare's edge, NOT on the
// Minecraft host, so OS-level reads (systemd uptime, server.properties) that the
// original Node build used are unavailable here. See README.md.

import { app, getContext, ServiceError } from "@getcronit/pylon";
import { cors } from "hono/cors";
import { rconCommand, RconOptions, Connector } from "./rcon";

const CORS_ORIGINS = [
  "https://taurok.com",
  "https://www.taurok.com",
  "https://staging.taurok.com",
  // local development
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

app.use(
  "*",
  cors({
    origin: CORS_ORIGINS,
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
  }),
);

/**
 * Prefer a Workers VPC Network binding when present. Workers cannot `connect()`
 * to Cloudflare-proxied addresses, so reaching RCON through a Tunnel from the
 * edge requires `env.MC_NETWORK.connect(...)` rather than `cloudflare:sockets`.
 */
function connector(): Connector | undefined {
  const network = (getContext().env as Record<string, any>).MC_NETWORK;
  if (!network || typeof network.connect !== "function") return undefined;
  return (address) => network.connect(address);
}

function rconOptions(): RconOptions {
  const env = getContext().env;
  return {
    host: env.MC_HOST,
    port: Number(env.MC_RCON_PORT ?? 25575),
    password: env.MC_RCON_PASSWORD,
    connector: connector(),
  };
}

function requireAuth(): void {
  const ctx = getContext();
  const expected = ctx.env.API_TOKEN;
  const header = ctx.req.header("Authorization");
  if (!expected || header !== `Bearer ${expected}`) {
    throw new ServiceError("Unauthorized", {
      statusCode: 401,
      code: "UNAUTHORIZED",
    });
  }
}

/** Remove Minecraft formatting codes (§a, §l, …). */
function stripCodes(value: string): string {
  return value.replace(/§./g, "");
}

// Names + online/max parsed from `/list` (strips EssentialsX group prefixes).
function parseNames(raw: string): { online: number; max: number; names: string[] } {
  const clean = stripCodes(raw);
  const match = clean.match(
    /There are (\d+)\s+(?:of a max of|out of maximum)\s+(\d+)\s+players online[:.]?\s*([\s\S]*)$/i,
  );
  if (!match) return { online: 0, max: 0, names: [] };
  const rest = match[3].trim();
  const names = rest
    ? rest.split(/\n/).flatMap((line) => {
        const segment = line.includes(":") ? line.slice(line.indexOf(":") + 1) : line;
        return segment.split(",").map((part) => part.trim()).filter(Boolean);
      })
    : [];
  return { online: Number(match[1]), max: Number(match[2]), names };
}

function parsePosition(raw: string): { x: number | null; y: number | null; z: number | null } {
  const match = stripCodes(raw).match(
    /\[\s*(-?[\d.]+)d?\s*,\s*(-?[\d.]+)d?\s*,\s*(-?[\d.]+)d?\s*\]/,
  );
  if (!match) return { x: null, y: null, z: null };
  const round = (n: string) => Math.round(parseFloat(n) * 100) / 100;
  return { x: round(match[1]), y: round(match[2]), z: round(match[3]) };
}

function parseDimension(raw: string): string | null {
  const match = stripCodes(raw).match(/"([^"]+)"/);
  return match ? match[1] : null;
}

interface PlayerInfo {
  name: string;
  x: number | null;
  y: number | null;
  z: number | null;
  dimension: string | null;
}

interface PlayersResult {
  online: number;
  max: number;
  players: PlayerInfo[];
}

async function getPlayerInfo(name: string): Promise<PlayerInfo> {
  const opts = rconOptions();
  try {
    const [positionRaw, dimensionRaw] = await Promise.all([
      rconCommand(opts, `data get entity ${name} Pos`),
      rconCommand(opts, `data get entity ${name} Dimension`),
    ]);
    return { name, ...parsePosition(positionRaw), dimension: parseDimension(dimensionRaw) };
  } catch {
    return { name, x: null, y: null, z: null, dimension: null };
  }
}

async function playersDetailed(): Promise<PlayersResult> {
  const { online, max, names } = parseNames(await rconCommand(rconOptions(), "list"));
  const players = await Promise.all(names.map(getPlayerInfo));
  return { online, max, players };
}

function parseVersion(raw: string): string | null {
  const first = stripCodes(raw).split("\n")[0].trim();
  if (!first) return null;
  const mc = first.match(/version\s+([0-9]+(?:\.[0-9]+)+[0-9A-Za-z.\-]*)/i);
  const neo = first.match(/NeoForge version\s+([0-9.]+)/i);
  if (mc && neo) return `${mc[1]} (NeoForge ${neo[1]})`;
  if (mc) return mc[1];
  return first;
}

let versionCache: string | null = null;
async function fetchVersion(): Promise<string | null> {
  if (versionCache) return versionCache;
  try {
    versionCache = parseVersion(
      await rconCommand({ ...rconOptions(), timeoutMs: 9000 }, "version"),
    );
    return versionCache;
  } catch {
    return null;
  }
}

interface ServerStatus {
  online: number;
  max: number;
  players: string[];
  version: string | null;
  motd: string | null;
}

async function serverStatus(): Promise<ServerStatus> {
  const env = getContext().env;
  const motd = env.MC_MOTD ?? null;
  let online = 0;
  let max = 0;
  let players: string[] = [];
  try {
    const parsed = parseNames(await rconCommand(rconOptions(), "list"));
    online = parsed.online;
    max = parsed.max;
    players = parsed.names;
  } catch {
    // Server unreachable — report empty rather than throwing.
  }
  const version = await fetchVersion();
  return { online, max, players, version, motd };
}

export const graphql = {
  Query: {
    // Public
    players: () => playersDetailed(),
    serverStatus: () => serverStatus(),
    version: () => fetchVersion(),
    // Authenticated
    command: (cmd: string) => {
      requireAuth();
      return rconCommand(rconOptions(), cmd).then(stripCodes);
    },
  },
  Mutation: {
    say: (message: string) => {
      requireAuth();
      return rconCommand(rconOptions(), `say ${message}`).then(stripCodes);
    },
    setWeather: (type: "clear" | "rain" | "thunder") => {
      requireAuth();
      return rconCommand(rconOptions(), `weather ${type}`).then(stripCodes);
    },
    kick: (player: string, reason?: string) => {
      requireAuth();
      return rconCommand(rconOptions(), `kick ${player}${reason ? " " + reason : ""}`).then(
        stripCodes,
      );
    },
  },
};

export default app;
