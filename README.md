# portfolio

Public portfolio of **Mario Taurok** — Softwareentwickler in Ausbildung (HTL Wien West) — plus a
serverless Minecraft management API.

> The repository is **public**. Assume everything committed here is world-readable.
> Secrets live only in **Cloudflare Wrangler Secrets** (runtime) and **GitHub Actions Secrets**
> (deployment). Nothing sensitive is ever committed.

---

## Repository layout

```
portfolio_aimaxxing/            (repo root — docs hub only)
├─ site/                        Static portfolio frontend (Vite + React + Three.js voxel library)
│  ├─ src/                      Components, data, Three.js scene, DE/EN i18n dictionary
│  ├─ public/                   Static assets (CV PDF, etc.)
│  ├─ index.html
│  ├─ vite.config.ts
│  └─ package-lock.json
├─ mc-pylon/                    Cloudflare Worker: Pylon GraphQL → Minecraft RCON
│  ├─ src/index.ts              GraphQL schema + resolvers + Bearer auth + CORS
│  ├─ src/rcon.ts               RCON protocol over TCP (transport-injectable)
│  ├─ wrangler.toml             [vars] MC_HOST, MC_RCON_PORT; nodejs_compat; vpc_networks
│  ├─ pylon.d.ts                Binding types
│  └─ .dev.vars.example         Local runtime secret template
├─ .github/workflows/
│  ├─ deploy-site.yml           Cloudflare Pages deploy
│  └─ deploy-worker.yml         Cloudflare Worker deploy
├─ .gitignore
└─ README.md                    (this file)
```

Repo root is documentation only — no `index.html` redirect. The Pages project serves the built
output of `site/` (`site/dist`).

---

## Architecture

```
                         ┌───────────────────────────────┐
   Browser  ──HTTPS──▶   │  Cloudflare Pages             │   site/  (static, DE/EN i18n)
                         └───────────────────────────────┘
                                     │  fetch (Bearer token)
                                     ▼
                         ┌───────────────────────────────┐
                         │  Cloudflare Worker  mc-pylon  │   api.taurok.com/graphql
                         │  (Pylon GraphQL)              │   runs on the edge, NOT on Oracle
                         └───────────────────────────────┘
                                     │  TCP via Workers VPC Network binding
                                     │  (env.MC_NETWORK.connect)
                                     ▼
                         ┌───────────────────────────────┐
                         │  Cloudflare Tunnel            │   dedicated tunnel for the RCON host
                         └───────────────────────────────┘
                                     │
                                     ▼
                         ┌───────────────────────────────┐
                         │  Oracle Cloud host            │   Minecraft server + cloudflared
                         │  RCON 127.0.0.1:25575         │   RCON port NOT public
                         └───────────────────────────────┘
```

### Why a VPC Network binding (not plain `connect()`)

`connect()` from `cloudflare:sockets` **refuses Cloudflare IPs, `localhost`, and private IPs**.
Because the Oracle host is behind the Cloudflare proxy (orange cloud), a Tunnel hostname
(`api.taurok.com`, `*.cfargotunnel.com`) resolves to Cloudflare IPs — so a Worker calling
`connect("api.taurok.com", 25575)` is rejected with *"cannot connect to the specified address"*.

The supported path is a **Workers VPC Network binding**, which is built for
"Worker → Tunnel → private TCP service" and supports plaintext TCP (which RCON needs). The
code calls `env.MC_NETWORK.connect(...)` when the binding exists and otherwise falls back to
`cloudflare:sockets` (handy for local development).

### Runtime notes (Worker vs. the original Node worker)

The original `mc-pylon` ran **on the VM** and used `systemctl` / `ps` (uptime) and
`server.properties` (MOTD). A Cloudflare Worker cannot do OS-level reads, so:

- `uptime` is **not** exposed here.
- `motd` is served from the optional `MC_MOTD` var (`[vars]`).
- `version` is read from the RCON `version` command.

Read-only queries (`players`, `serverStatus`, `version`) are public; every command/mutation
requires `Authorization: Bearer <API_TOKEN>`.

---

## Prerequisites

- Node.js 20+ and npm
- A Cloudflare account with the `taurok.com` zone
- `wrangler` (invoked via `npx`)
- Access to the Oracle host running the Minecraft server and `cloudflared`

> On Windows, if PowerShell blocks `npm.ps1`, call `npm.cmd` / `npx.cmd` or run through `cmd /c`.

---

## Local development

### Frontend (`site/`)

```bash
cd site
npm install
npm run dev          # Vite dev server
```

### Worker (`mc-pylon/`)

```bash
cd mc-pylon
npm install
cp .dev.vars.example .dev.vars   # then fill in MC_RCON_PASSWORD and API_TOKEN
npm run dev                      # Pylon + wrangler dev (prints the local URL)
```

Non-secret values (`MC_HOST`, `MC_RCON_PORT`) live in `mc-pylon/wrangler.toml` under `[vars]`.

---

## Secrets

### Runtime secrets (Cloudflare Wrangler Secrets)

Set once per environment; never written to `wrangler.toml` or source.

```bash
cd mc-pylon
npx wrangler secret put MC_RCON_PASSWORD
npx wrangler secret put API_TOKEN
```

### Deployment credentials (GitHub Actions Secrets)

Create **two least-privilege tokens** in the Cloudflare dashboard (do not reuse any old root token):

| Secret name                 | Scope                          | Used by             |
| --------------------------- | ------------------------------ | ------------------- |
| `CLOUDFLARE_PAGES_TOKEN`    | Account → Pages:Edit           | `deploy-site.yml`   |
| `CLOUDFLARE_WORKERS_TOKEN`  | Account → Workers Scripts:Edit | `deploy-worker.yml` |
| `CLOUDFLARE_ACCOUNT_ID`     | (account id, not a secret)     | both                |

Add them under **Repo → Settings → Secrets and variables → Actions**. Workflows fail fast if a
required secret is missing.

---

## Cloudflare Tunnel + Workers VPC setup

### 1. Tunnel on the Oracle host

```bash
cloudflared tunnel login
cloudflared tunnel create mc-rcon
```

Configure ingress (`~/.cloudflared/config.yml`) to reach the local RCON port:

```yaml
tunnel: <TUNNEL_ID>
credentials-file: /root/.cloudflared/<TUNNEL_ID>.json
ingress:
  - hostname: rcon.internal.taurok.com
    service: tcp://127.0.0.1:25575
  - service: http_status:404
```

```bash
cloudflared tunnel route dns mc-rcon rcon.internal.taurok.com
sudo cloudflared service install
sudo systemctl enable --now cloudflared
```

### 2. Workers VPC Network

In the Cloudflare dashboard, create a **Workers VPC Network** bound to the tunnel above, then add
its binding to `mc-pylon/wrangler.toml`:

```toml
[[vpc_networks]]
binding = "MC_NETWORK"
network_id = "cf1:network"   # replace with the id shown in the dashboard
remote = true
```

Set `MC_HOST` in `[vars]` to the tunnel hostname the network can reach (e.g.
`rcon.internal.taurok.com`) and `MC_RCON_PORT` to `25575`.

> **cloudflared version:** ensure `cloudflared` is **>= 2026.10.2** (2026.10.3 on macOS
> non-Homebrew). Older versions trust compromised eMudhra certificates.

---

## CI/CD

| Workflow            | Trigger                     | Steps                                                             |
| ------------------- | --------------------------- | ---------------------------------------------------------------- |
| `deploy-site.yml`   | push to `main` (`site/**`)  | `npm ci` → `npm run build` → `wrangler pages deploy dist` (`taurok`) |
| `deploy-worker.yml` | push to `main` (`mc-pylon/**`) | `npm ci` → `npm run build` → `wrangler deploy`                |

No long-lived tokens are stored in the repo; both workflows read GitHub Actions Secrets.

---

## Staging → production cutover

1. Deploy the new site to a preview (`*.pages.dev`) or `staging.taurok.com` first.
2. Validate the voxel library, the DE/EN toggle, and the live API integration on staging.
3. Only after sign-off, point `taurok.com` at the new Pages project via DNS.
4. Keep the old site reachable during the migration window, then decommission it.

---

## License

Personal portfolio — content © Mario Taurok. Code provided as-is.
