# portfolio

Public portfolio of **Mario Taurok** — Softwareentwickler in Ausbildung (HTL Wien West) — plus a
serverless Minecraft management API.

> The repository is **public**. Assume everything committed here is world-readable.
> Runtime secrets live in **Cloudflare Wrangler Secrets**, deployment credentials in
> **GitHub Actions Secrets**, and local infrastructure secrets in an **ansible-vault**
> encrypted file. Nothing sensitive is ever committed in plaintext.

---

## Repository layout

```
portfolio_aimaxxing/            (repo root — docs hub only)
├─ site/                        Static portfolio frontend (Vite + React + Three.js voxel library)
│  ├─ src/                      Components, data, Three.js scene, DE/EN i18n dictionary
│  ├─ public/                   Static assets (CV PDF, favicon, social preview)
│  ├─ .env.example              VITE_API_URL template (copy to .env.local)
│  ├─ index.html
│  ├─ vite.config.ts
│  └─ package-lock.json
├─ mc-pylon/                    Cloudflare Worker: Pylon GraphQL → Minecraft RCON
│  ├─ src/index.ts              GraphQL schema + resolvers + Bearer auth
│  ├─ src/cors.ts               Origin allowlist + Pages preview hostname check
│  ├─ src/rcon.ts               RCON protocol over TCP (transport-injectable)
│  ├─ wrangler.toml             [vars] MC_HOST, MC_RCON_PORT; nodejs_compat; vpc_networks
│  ├─ pylon.d.ts                Binding types
│  └─ .dev.vars.example         Local runtime secret template
├─ ansible/                     Local-only Oracle provisioning (never used by CI)
│  ├─ ansible.cfg
│  ├─ requirements.yml          community.docker + community.general
│  ├─ inventory/hosts.yml       Oracle host + ansible_user
│  ├─ group_vars/all/
│  │  ├─ vars.yml               Non-secret configuration
│  │  └─ vault.yml              ansible-vault encrypted secrets
│  ├─ playbooks/
│  │  ├─ minecraft.yml          Docker Compose: Minecraft + cloudflared
│  │  ├─ secrets.yml            Publishes Worker secrets over stdin (or prints commands)
│  │  └─ templates/docker-compose.yml.j2
├─ .github/workflows/
│  ├─ ci.yml                    Lint + build on every PR/push (no deploy)
│  ├─ deploy-site.yml           Cloudflare Pages deploy
│  └─ deploy-worker.yml         Cloudflare Worker deploy
├─ .gitattributes               LF line endings for the Windows/Oracle split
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
                                     │  fetch (Bearer token only for mutations)
                                     ▼
                         ┌───────────────────────────────┐
                         │  Cloudflare Worker  mc-pylon  │   api.taurok.com/graphql
                         │  (Pylon GraphQL)              │   runs on the edge, NOT on Oracle
                         └───────────────────────────────┘
                                     │  TCP via Workers VPC Service binding
                                     │  (env.MC_SERVICE.connect)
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

### Why a Workers VPC binding is required

`connect()` from `cloudflare:sockets` **refuses Cloudflare IPs, `localhost`, and private IPs**.
Because the Oracle host is behind the Cloudflare proxy (orange cloud), a Tunnel hostname
(`rcon.internal.taurok.com`, `*.cfargotunnel.com`) resolves to Cloudflare IPs — so a Worker
calling `connect("rcon.internal.taurok.com", 25575)` is rejected with *"cannot connect to the
specified address"*.

The supported path is **Workers VPC**. `mc-pylon/wrangler.toml` binds a scoped TCP VPC Service
for the tunneled RCON listener and keeps the broader `cf1:network` binding as a fallback:

```toml
[[vpc_services]]
binding = "MC_SERVICE"
service_id = "<mc-rcon-vpc-service-id>"
remote = true

[[vpc_networks]]
binding = "MC_NETWORK"
network_id = "cf1:network"   # the account's default virtual network
remote = true
```

The Worker prefers `env.MC_SERVICE.connect(...)`. The VPC Service is pinned to the tunnel,
host `127.0.0.1`, and port `25575`, so it cannot be used to reach arbitrary private addresses.
If `MC_SERVICE` is absent, the Worker uses `env.MC_NETWORK.connect(...)`; local development
falls back to `cloudflare:sockets`.

`npx wrangler deploy --dry-run` (Wrangler 4) must list `env.MC_SERVICE`, `env.MC_NETWORK`, and
the `MC_HOST`/`MC_RCON_PORT` vars; if the VPC binding is missing, production RCON calls fail.

### Runtime notes (Worker vs. the original Node worker)

The original `mc-pylon` ran **on the VM** and used `systemctl` / `ps` (uptime) and
`server.properties` (MOTD). A Cloudflare Worker cannot do OS-level reads, so:

- `uptime` is **bridged** from the original on-VM Node `mc-pylon` (`LEGACY_API_URL`
  `[vars]`, default `https://api.taurok.com/graphql`), because a Worker cannot read the
  host OS. The field is `null` — and the console prints `! keine Daten` — when the bridge
  is unreachable.
- `motd` is served from the optional `MC_MOTD` var (`[vars]`).
- `version` is read from the RCON `version` command and cached for 60 seconds.

Read-only queries (`players`, `serverStatus`, `version`) are public; every mutation
(`command`, `say`, `setWeather`, `kick`) requires `Authorization: Bearer <API_TOKEN>`.
Arguments to `command`, `say`, and `kick` reject CR/LF to prevent RCON command injection.

#### CORS allowlist

`mc-pylon/src/index.ts` allows these origins:

- `https://taurok.com` — production custom domain
- `https://www.taurok.com` — production `www`
- `https://staging.taurok.com` — staging custom domain
- `https://taurok.pages.dev` and `https://*.taurok.pages.dev` — Pages production and previews
  (the hostname is parsed and must end at the exact `taurok.pages.dev` label boundary)
- `http://localhost:3000`, `http://127.0.0.1:3000`, `http://localhost:5173`,
  `http://127.0.0.1:5173` — local development

Unknown origins get no `Access-Control-Allow-Origin` header.

---

## Prerequisites

- Node.js 20+ and npm
- A Cloudflare account with the `taurok.com` zone
- `wrangler` (invoked via `npx`, currently Wrangler 4)
- Access to the Oracle host running the Minecraft server and `cloudflared`
- For `ansible/`: a Linux/WSL/macOS control node (Ansible does not support Windows as a
  control node) and `ansible-core`

> On Windows, if PowerShell blocks `npm.ps1`, call `npm.cmd` / `npx.cmd` or run through `cmd /c`.

---

## Local development

### Frontend (`site/`)

```bash
cd site
npm install
cp .env.example .env.local    # optional: point at a staging Worker
npm run dev                   # Vite dev server on http://localhost:3000
```

`VITE_API_URL` is read at build time:

```ts
const API_URL = import.meta.env.VITE_API_URL || 'https://mc-pylon.ferryman6761.workers.dev/graphql';
```

If it is unset, the production Worker URL is used. The same value drives the console and the
`mc-pylon` project card (`site/src/data/projects.ts`). The visual design and DE/EN toggle are
unchanged.

### Worker (`mc-pylon/`)

```bash
cd mc-pylon
npm install
cp .dev.vars.example .dev.vars   # then fill in MC_RCON_PASSWORD and API_TOKEN
npm run dev                      # Pylon + `wrangler dev --local` (prints the local URL)
npm run lint                     # tsc --noEmit
```

`--local` disables remote VPC bindings locally, so `connector()` falls back to
`cloudflare:sockets` while developing. To exercise the real VPC path, run
`npx wrangler dev` with a `CLOUDFLARE_API_TOKEN`.

Non-secret values (`MC_HOST`, `MC_RCON_PORT`, `MC_MOTD`) live in
`mc-pylon/wrangler.toml` under `[vars]`.

---

## Performance & bundle budget

The frontend ships a dark-fantasy 3D library (Three.js) plus an animated book modal (`motion`),
so it is deliberately code-split to keep the first paint lean. Heavy, non-critical views are lazy
dynamic imports and are mounted only once they scroll near the viewport:

- `VoxelLibrary` (Three.js) and `ProjectGallery` are `IntersectionObserver`-deferred (`Deferred`
  in `site/src/App.tsx`), reserving a placeholder height so there is no layout shift.
- `BookModal` (which pulls in `motion`) loads on the **first** volume open and stays mounted
  afterwards so its exit animation still plays.
- `VoxelLibrary`, `BookModal`, `ProjectGallery`, `ProjectPlate` and `ContactSection` are wrapped
  in `React.memo`, and the parent passes stable `useCallback` handlers, so menu/theme/modal state
  changes do not re-render them.

Rendering is also throttled for low-end/mobile GPUs: the WebGL loop is paused whenever the
library is off-screen or the tab is hidden (`IntersectionObserver` + `visibilitychange`), the
device pixel ratio is capped (1.5 on coarse-pointer devices) and shadow maps drop to 1024² there.
All motion honours `prefers-reduced-motion`.

Measured gzipped budget (current state, `npm run build`):

| Chunk | gzip | When |
| --- | --- | --- |
| `index` (initial, critical path) | ~90 kB | first paint |
| CSS | ~10 kB | first paint |
| `VoxelLibrary` (Three.js) | ~159 kB | scroll near library |
| `BookModal` (motion) | ~45 kB | first book open |
| `ProjectGallery` + `ProjectPlate` | ~7 kB | scroll near gallery |

The largest image (`minecraft.webp`, ~343 kB) is a project plate loaded lazily below the fold
(`loading="lazy"`, `decoding="async"`).

Verify and profile locally:

```bash
cd site
npm run build      # prints gzip sizes; fails cleanly on oversized chunks
npm run preview    # serve the production build for manual/Lighthouse runs
```

Lighthouse on the production build: Accessibility 96, Best Practices 100, SEO 100. The remaining
contrast flags are the terminal's intentional dark-theme palette (`#6E737B` / wax-crimson on the
CRT black), which is kept to match taurok.com's terminal look.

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

Add them under **Repo → Settings → Secrets and variables → Actions → Secrets**. Workflows fail
fast if a required secret is missing.

The Pages build also reads a **repository variable** (not a secret), under
**Settings → Secrets and variables → Actions → Variables**:

| Variable name   | Purpose                                       |
| --------------- | --------------------------------------------- |
| `VITE_API_URL`  | Point preview/staging builds at a staging API |

Unset `VITE_API_URL` falls back to the production `mc-pylon` Worker
(`https://mc-pylon.ferryman6761.workers.dev/graphql`).

### Local infrastructure secrets (Ansible Vault decision)

This repo deliberately uses **Ansible Vault** as the local source of truth for the four
infrastructure secrets:

- `vault_rcon_password`
- `vault_rcon_admin_token`
- `vault_cloudflare_tunnel_token`
- `vault_worker_api_token`

`ansible/group_vars/all/vars.yml` references them as `rcon_password`,
`rcon_admin_token`, `cloudflare_tunnel_token`, and `worker_api_token`.
Wrangler Secrets are the **runtime delivery target** (not a second source of truth), and
GitHub Actions Secrets hold only the deploy tokens. There is no plaintext duplicate in git.

`ansible/group_vars/all/vault.yml` is **AES256 ciphertext** and is safe to commit. The vault
password is never committed: use a local `ansible/.vault_pass` (git-ignored) or enter it at the
prompt. CI never decrypts or runs the vault.

```bash
cd ansible

# Read / edit the committed ciphertext without writing plaintext to the repo:
ansible-vault view group_vars/all/vault.yml
ansible-vault edit group_vars/all/vault.yml

# If you ever recreate the file from plaintext, encrypt it once:
ansible-vault encrypt group_vars/all/vault.yml

# Optional convenience (the file is git-ignored):
export ANSIBLE_VAULT_PASSWORD_FILE=./.vault_pass
```

`ansible.cfg` intentionally does **not** set `vault_password_file`, so `ansible-vault view`
prompts unless you export the variable above. On a Windows/WSL bind mount, files may appear
executable; if Ansible complains that the password file is a script, copy it into the Linux
filesystem and `chmod 600` it (or just use the interactive prompt).

---

## Cloudflare Tunnel + Workers VPC setup

### 1. Create the tunnel (token-based, used by Ansible)

In the Cloudflare dashboard: **Zero Trust → Networks → Tunnels → Create a tunnel → Cloudflared**.
Name it `mc-rcon` and copy the connector token shown once.

Store the token only in the encrypted vault:

```bash
cd ansible
ansible-vault edit group_vars/all/vault.yml
# set vault_cloudflare_tunnel_token to the connector token
```

`ansible/playbooks/minecraft.yml` runs the token connector in Docker with host networking:

```yaml
network_mode: host
command: tunnel --no-autoupdate run --token "$${CLOUDFLARE_TUNNEL_TOKEN}"
```

Do **not** also install a host-level `cloudflared` service while this container is running; use
one connector per tunnel. Host networking lets the container reach `127.0.0.1:25575`, so RCON
never needs a public listener.

### 2. Create the scoped RCON VPC Service (no public hostname)

Do **not** expose RCON through a public TCP hostname. In **Workers VPC → Services → Create**:

| Field    | Value        |
| -------- | ------------ |
| Type     | `TCP`        |
| Name     | `mc-rcon`    |
| Tunnel   | `taurok-api` |
| Host     | `127.0.0.1`  |
| TCP port | `25575`      |

Put the returned service ID into `mc-pylon/wrangler.toml`:

```toml
[[vpc_services]]
binding = "MC_SERVICE"
service_id = "<mc-rcon-vpc-service-id>"
remote = true
```

The Worker connects through `env.MC_SERVICE`. The service configuration supplies the target
host and port, so RCON stays on the host loopback. The broader `cf1:network` binding remains as
a fallback for other private-network services. A public TCP hostname/DNS record is **not**
required for Workers VPC and should not be added for RCON.

### 3. Deploy and verify the connector

```bash
cd ansible
export ORACLE_SSH_HOST=<oracle-ip-or-dns>
export ORACLE_SSH_USER=ubuntu
ansible-playbook playbooks/minecraft.yml -K
```

On the host:

```bash
docker compose -f /opt/minecraft/docker-compose.yml ps
docker logs cloudflared
```

`cloudflared` should log a registered tunnel connection. If the ingress hostname or DNS record
is wrong, Worker RCON calls time out even though the Minecraft container is healthy.

### 4. Workers VPC Network

The binding is already enabled in `mc-pylon/wrangler.toml` with `network_id = "cf1:network"`.
For a dedicated virtual network, replace it with `cf1:vnet:<VIRTUAL_NETWORK_UUID>` from the
Cloudflare dashboard.

Set `MC_HOST` in `[vars]` to the tunnel hostname (`rcon.internal.taurok.com`) and
`MC_RCON_PORT` to `25575`.

> **cloudflared version:** ensure `cloudflared` is **>= 2026.10.2** (2026.10.3 on macOS
> non-Homebrew). Older versions trust compromised eMudhra certificates. The compose template
> pins `cloudflare/cloudflared:2026.10.3`.

### Alternative: locally managed `config.yml`

Only if you deliberately choose local ingress instead of the dashboard token. Mount a config
and credentials file into the cloudflared service, replace the token command with
`tunnel --no-autoupdate --config /etc/cloudflared/config.yml run`, and create the tunnel with:

```bash
cloudflared tunnel login
cloudflared tunnel create mc-rcon
cloudflared tunnel route dns mc-rcon rcon.internal.taurok.com
```

```yaml
tunnel: <TUNNEL_ID>
credentials-file: /etc/cloudflared/<TUNNEL_ID>.json
ingress:
  - hostname: rcon.internal.taurok.com
    service: tcp://127.0.0.1:25575
  - service: http_status:404
```

Do not run both the token container and a host-level config-file service for the same tunnel.

---

## Oracle provisioning (local-only Ansible)

`ansible/` is never referenced by CI. It provisions Docker, the Minecraft container, and
`cloudflared` on a fresh Oracle host.

> The current Better MC host already runs natively under systemd in `~/bettermc` with a
> systemd-managed `cloudflared`. The Compose playbook is for a fresh host or a deliberate
> container migration, not required to manage the existing systemd service.

```bash
cd ansible
ansible-galaxy collection install -r requirements.yml

# Let lint/syntax-check decrypt the vault non-interactively (file is git-ignored):
export ANSIBLE_VAULT_PASSWORD_FILE=./.vault_pass

# Lint + parse the playbooks locally:
ansible-lint
ansible-playbook --syntax-check playbooks/minecraft.yml
ansible-playbook --syntax-check playbooks/secrets.yml

# Provision (Ansible must run on Linux/WSL/macOS):
export ORACLE_SSH_HOST=<oracle-ip-or-dns>
export ORACLE_SSH_USER=ubuntu
ansible-playbook playbooks/minecraft.yml -K
```

`playbooks/secrets.yml` publishes the Worker runtime secrets with `wrangler secret put` over
stdin (never as a command-line argument and never echoed). By default it only prints the exact
manual commands:

```bash
ansible-playbook playbooks/secrets.yml
# or, with CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID exported:
ansible-playbook playbooks/secrets.yml -e publish_worker_secrets=true
```

The Minecraft compose file maps RCON to `127.0.0.1:25575` only, and the playbook explicitly
denies public TCP/25575 in UFW. Keep Oracle Security Lists / iptables aligned with that.

---

## CI/CD

| Workflow            | Trigger                       | Steps                                                              |
| ------------------- | ----------------------------- | ------------------------------------------------------------------ |
| `ci.yml`            | pull_request + push `main`    | `npm ci` → `npm run lint` → `npm run build` for both packages       |
| `deploy-site.yml`   | push to `main` (`site/**`)    | `npm ci` → `npm run build` → `wrangler pages deploy dist` (`taurok`) |
| `deploy-worker.yml` | push to `main` (`mc-pylon/**`) | `npm ci` → `npm run build` → `wrangler deploy`                     |

Both deploy workflows are path-filtered, expose `workflow_dispatch`, and use a per-workflow
`concurrency` group with `cancel-in-progress: true`. No long-lived tokens are stored in the
repo; the deploy workflows read GitHub Actions Secrets. `ci.yml` uses no secrets and never
deploys.

---

## Staging → production cutover

The existing Pages project is `taurok` with production branch `main`. Keep previews off `main`.

Deploy a separate, non-production Worker and a Pages preview branch:

```bash
# 1. staging Worker (do not use the production name mc-pylon)
cd mc-pylon
npm run build
npx wrangler deploy --name mc-pylon-staging

# 2. build the site against the staging Worker
cd ../site
VITE_API_URL="https://mc-pylon-staging.<workers-subdomain>.workers.dev/graphql" npm run build
npx wrangler pages deploy dist --project-name=taurok --branch=staging
```

On PowerShell:

```powershell
$env:VITE_API_URL = "https://mc-pylon-staging.<workers-subdomain>.workers.dev/graphql"
npm.cmd run build
```

The preview is served at `https://staging.taurok.pages.dev`; `taurok.com` remains on the
existing `main` deployment. The staging Worker has its own secrets. Without them the public
schema still works (`serverStatus` reports `online 0/0`) and mutations return HTTP 401. To make
the staging Worker live against RCON:

```bash
npx wrangler secret put MC_RCON_PASSWORD --name mc-pylon-staging
npx wrangler secret put API_TOKEN --name mc-pylon-staging
```

Validate the 3D library, DE/EN toggle, console, CORS, and API responses on the preview. Only
after sign-off:

1. Set the GitHub `VITE_API_URL` repository variable if staging should be the default.
2. Deploy the production Worker (`npx wrangler deploy` for `mc-pylon`).
3. Publish the `main` branch to Pages and point `taurok.com`/`api.taurok.com` at the new
   deployment via DNS.
4. Keep the old API reachable during the migration window, then decommission it.

---

## Public-repo hygiene

- `.gitattributes` uses `* text=auto eol=lf` so Windows checkouts and the Oracle host agree.
- `site/src/assets/images/real/Christmaspage.webp` is the compressed (WebP) replacement for the
  old 1.5 MB PNG.
- `site/index.html` includes a favicon, canonical URL, `og:url`, `og:image`, and a pre-paint
  script that applies the persisted `taurok.lang` locale to `<html lang>`.
- The published CV is intentionally a static download and contains no phone number or street
  address.
- Never commit `.env`, `.dev.vars`, `secrets.env`, `*.vault_pass`, `.vault_pass`, private keys,
  or any plaintext secret.

---

## Git identity & signing

Repo-local only (never `--global`):

```bash
git config --local user.name  "Mario Taurok"
git config --local user.email "247408959+bestpg@users.noreply.github.com"
```

Optional SSH commit signing (upload the public key to GitHub as a **Signing Key** and add it to
your `allowed_signers` file):

```bash
git config --local gpg.format ssh
git config --local user.signingkey ~/.ssh/id_ed25519.pub
git config --local commit.gpgsign true
```

If CI ever creates commits, use
`github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>`.
Existing history is not rewritten.

---

## License

Personal portfolio — content © Mario Taurok. Code provided as-is.