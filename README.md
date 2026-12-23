# Nanotrail

Open intelligence. Verifiable evidence.

Nanotrail is an early prototype of a digital investigation tool for human rights defenders, journalists, activists and the people who support them. It checks links and Ethereum addresses and explains the results in plain language.

**Status:** prototype. Not yet security reviewed. Use public or test data only.

## 1. Project structure

```
nanotrail-web/
├── index.html            Page shell, title, fonts
├── package.json          Website dependencies and commands
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── render.yaml           Creates the two back-end services on Render
├── .gitignore
├── README.md
├── src/                  WEBSITE (React + TypeScript)
│   ├── main.tsx          Layout, navigation, home, results, footer
│   ├── features.tsx      Content of the inner pages (includes sample data)
│   ├── pages.ts          Menu items, footer links, page text
│   ├── check.ts          Calls the API, or runs a limited preview check
│   ├── styles.css        Design, screen sizes, light and dark
│   └── env.d.ts
├── api/                  PUBLIC API (NestJS)
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   └── src/main.ts       Input check, visitor limit, calls the Python service
└── intel/                INTELLIGENCE SERVICE (FastAPI, Python)
    ├── main.py           Sources, explanations, evidence hash
    └── requirements.txt
```

## 2. How it works

```
Visitor -> React website -> NestJS API -> FastAPI service -> outside sources
```

The submitted link is never opened. Nothing is saved in a database. Values entered are sent to the outside sources used for the check.

| Source | Used for | Key needed |
| --- | --- | --- |
| DNS | Server address | No |
| RDAP | Domain age | No |
| Ethereum RPC | Wallet balance | No |
| URLhaus | Reported malware links | `URLHAUS_AUTH_KEY` |
| Google Safe Browsing (non-commercial use) | Reported harmful links | `SAFE_BROWSING_KEY` |
| Etherscan | Last five transactions | `ETHERSCAN_API_KEY` |

A source that fails or has no key is shown as "not checked".

## 3. Environment variables

| Service | Variable | Value |
| --- | --- | --- |
| intel | `INTERNAL_KEY` | Long random secret, **required** |
| intel | `URLHAUS_AUTH_KEY`, `SAFE_BROWSING_KEY`, `ETHERSCAN_API_KEY` | Optional |
| intel | `ETH_RPC_URL` | Optional, replaces the default public RPC |
| api | `INTERNAL_KEY` | Same secret as intel |
| api | `INTEL_URL` | Address of the intel service |
| api | `WEB_ORIGIN` | Exact website address, no trailing slash |
| website | `VITE_API_URL` | Address of the api service, no trailing slash |

Without `VITE_API_URL` the website runs in preview mode and only examines the link text.

Never commit keys to GitHub.

## 4. Run on your computer

Install Node.js (current LTS), Python 3.10 or newer, and Git. Open three terminals in `nanotrail-web`.

### macOS, Linux or Git Bash

```bash
# Terminal 1: intelligence service (port 8000)
cd intel
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
INTERNAL_KEY=dev uvicorn main:app --reload

# Terminal 2: API (port 3000)
cd api
npm install
npm run build
INTERNAL_KEY=dev npm start

# Terminal 3: website (port 5173)
npm install
VITE_API_URL=http://localhost:3000 npm run dev
```

### Windows PowerShell

```powershell
# Terminal 1
cd intel
py -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
$env:INTERNAL_KEY="dev"
.venv\Scripts\python -m uvicorn main:app --reload

# Terminal 2
cd api
npm install
npm run build
$env:INTERNAL_KEY="dev"
npm start

# Terminal 3
npm install
$env:VITE_API_URL="http://localhost:3000"
npm run dev
```

Open http://localhost:5173. Press Ctrl+C to stop a service.

To add a source key, set it in Terminal 1 the same way as `INTERNAL_KEY`.

### Other commands

```bash
npm run build                        # build the website into dist/
npm run preview                      # view that build
npx tsc                              # check website types
curl http://localhost:3000/api/health
curl -X POST http://localhost:3000/api/check -H "content-type: application/json" -d '{"value":"example.org"}'
```

## 5. Push to GitHub

First add these lines to `.gitignore`:

```
.venv
__pycache__
.env.*
```

Create an empty repository on GitHub, then, the first time:

```bash
git init
git add .
git commit -m "Nanotrail prototype"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/nanotrail-web.git
git push -u origin main
```

If you already have the repository:

```bash
git add .
git commit -m "Describe your change"
git push
```

## 6. Host on Render

### Step 1: back end

1. Render dashboard: **New > Blueprint**, then choose the repository.
2. Render reads `render.yaml` and creates `nanotrail-intel` and `nanotrail-api`.
3. Make a secret with `python3 -c "import secrets; print(secrets.token_hex(32))"` (Windows: `py -c ...`).
4. Set it as `INTERNAL_KEY` on **both** services.
5. On `nanotrail-api`, set `INTEL_URL` to the address Render shows for `nanotrail-intel`.

### Step 2: website

**New > Static Site**, same repository.

| Setting | Value |
| --- | --- |
| Branch | `main` |
| Root directory | leave empty |
| Build command | `npm ci && npm run build` |
| Publish directory | `dist` |
| Environment variable | `VITE_API_URL` = address of `nanotrail-api` |

### Step 3: connect them

Set `WEB_ORIGIN` on `nanotrail-api` to the website address, then redeploy the API.

`VITE_API_URL` is read when the website is built. Redeploy the website after changing it.

## 7. Use your own domain (nanotrail.com)

You must first own the domain. Buy it from a domain registrar if it is available. The project name is still awaiting trademark clearance, so check that before paying for branding.

| Address | Points to |
| --- | --- |
| `nanotrail.com` | Static site (website) |
| `www.nanotrail.com` | Redirects to `nanotrail.com` |
| `api.nanotrail.com` | `nanotrail-api` |

1. In the static site: **Settings > Custom Domains > Add**, enter `nanotrail.com`.
2. In `nanotrail-api`, add `api.nanotrail.com` the same way.
3. At your registrar, open DNS settings and add:

| Type | Host | Value |
| --- | --- | --- |
| ALIAS or ANAME if offered, otherwise A | `@` | ALIAS: your-site.onrender.com. A: `216.24.57.1` |
| CNAME | `www` | your-site.onrender.com |
| CNAME | `api` | your-api.onrender.com |

Replace the `onrender.com` names with the ones Render shows you. Remove old records for the same hosts and any AAAA records. If your DNS is on Cloudflare, use CNAME records, including for `@`.

4. Back in Render, click **Verify**. DNS changes can take a while. Render then issues HTTPS certificates.
5. Update `WEB_ORIGIN` to `https://nanotrail.com` and `VITE_API_URL` to `https://api.nanotrail.com`, then redeploy both.

Render guide: https://render.com/docs/configure-other-dns

## 8. Troubleshooting

| Problem | Check |
| --- | --- |
| "The check service did not respond" | All services running; `INTERNAL_KEY` matches; `INTEL_URL` correct; more than 10 checks in a minute also shows this |
| Works with curl, fails in the browser | `WEB_ORIGIN` must match the website address exactly |
| Page says "Preview" | `VITE_API_URL` missing; set it and redeploy the website |
| First check is very slow | Free services sleep when idle; try again |
| A source says "not checked" | Missing key, or that provider did not answer |

## 9. What is done and what remains

**Built:** responsive website, link and wallet checks, plain-language results, evidence hash, Obsidian note copy, NestJS and FastAPI services.

**Demonstration only:** OSINT sample case, collaboration board, contact form, careers and media entries.

**Unconfirmed:** online deployment, outside sources, browser-to-server connection.

**Remaining:** automated tests, source and time for every observation, evidence classes, accounts and saved cases, security and privacy review, file scanning, AI explanations, relationship graph, more networks, report export.

## Team

- Soji Waliu, Founder and Project Lead
- Bienvenu Gbeti, Co-founder and Research Director

Candidate licence: Apache 2.0, subject to review.