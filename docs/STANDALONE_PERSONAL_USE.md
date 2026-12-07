# HUSSHUSS personal web app

This fork is the standalone openGym application with HUSSHUSS identity text. It does not include or merge the legacy HUSSHUSS application. Keep the native openGym interface and features intact. The earlier multi-application integration roadmap is superseded; this runbook describes the current product and deployment path.

## Local development

Use a fresh browser profile and synthetic records while evaluating:

```powershell
Set-Location C:\Users\daniel\Downloads\HUSSHUSSAPP\openGym\frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Open the Vite URL shown in the terminal (normally `http://127.0.0.1:5173/`). Do not set `VITE_DEMO=1`: that selects the example-history demo. Unset or set `VITE_DEMO=0` for an empty, genuine guest profile. Guest state is stored in browser `localStorage` under `gym_state_v1`; it is local to that browser origin and is not server-synced. Changing the port, scheme, hostname or domain creates a separate browser store. Export a backup from Settings → Data & backup before clearing browser data or changing the application domain.

The dev server uses HTTP, so it does not register the web service worker. Persistent browser storage and offline PWA behavior are separate checks; test offline behavior on the HTTPS Pages site.

## Cloudflare Pages configuration

Create a **new** Cloudflare Pages project connected to the new HUSSHUSS fork repository. Do not connect or change the original HUSSHUSS repository/project.

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Build command | `npm run build && node ../scripts/catalogue/stage-media.mjs dist` |
| Build output directory | `dist` (relative to `frontend`) |
| Node.js version | `22.23.2` (`frontend/.nvmrc`; set Pages `NODE_VERSION=22.23.2` as well) |
| Required build variables | `VITE_DEMO=0`; `VITE_UPDATE_REPO=<OWNER>/HUSSHUSS-V2` |
| Dependency install | Cloudflare detects `frontend/package-lock.json`; use `npm ci` for local builds |

No backend URL, API key, analytics ID, database binding or paid service is required for the core local guest workflows. `VITE_UPDATE_REPO` is a public `owner/repository` value, not a secret; it makes the existing Settings → About → Source code link point to this fork and routes existing issue/update links to the same repository. Create HUSSHUSS-V2 as a public repository so users can access the exact corresponding source. Leave `VITE_UMAMI_SRC` and `VITE_UMAMI_ID` unset so the optional analytics script is not injected. Leave `VITE_MOBILE`, `VITE_CLIP_EXT`, and `APP_MEDIA_DIR` unset for the web build. Do not expose secrets as `VITE_*` variables; Vite variables are compiled into public client files.

The extra `stage-media.mjs` step is required: it copies the permitted 180 px stills and animations from `catalogue/media` into `dist/exercise-media/`, and copies the media `NOTICE.md`. It intentionally does not use the maintainer's private, higher-resolution app media directory. The Vite config uses relative asset URLs (`base: './'`), the app uses `HashRouter`, and the manifest has relative `start_url`, `scope`, and icon paths, so a root Pages deployment needs no SPA rewrite rule.

The verified production tree, after the media staging step, contains **13,356 files** (including 13,109 exercise-media files) and is about **244 MB total**. Its largest file is **2,091,233 bytes** (about 2.0 MiB). This is below Cloudflare Pages Free's current limits of 20,000 files and 25 MiB per individual asset. Recheck the generated tree after changes to the catalogue or build output. See [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/) and [build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/).

The previous openGym `pages.yml` GitHub Actions workflow deployed a **seeded demo** to GitHub Pages on pushes to `main`. It is removed from this fork so a GitHub push cannot publish demo data or a second site. Cloudflare deployment must be deliberately configured and approved. This repo change does not connect accounts, push code, or deploy a site.

## iPhone PWA and data continuity

Once an approved deployment is available over HTTPS, use the final production domain in Safari, choose **Share → Add to Home Screen**, and enable **Open as Web App** if shown. The manifest references the included 180 px and 512 px icons; the HTML also includes an Apple touch icon. See [Apple's iPhone instructions](https://support.apple.com/en-mide/guide/iphone/iph42ab2f3a7/27/ios/27).

Set the final custom domain before recording personal workouts. The Pages preview host, `*.pages.dev`, and a later custom domain are different origins, so their browser records do not automatically move between them. Updates at the same origin leave `gym_state_v1` in browser storage; service-worker cache versioning replaces cached app files without intentionally clearing application data. Browser storage can still be cleared by the user or the operating system, so use the native backup export and verify restore. No HUSSHUSS backup is required or accessed for this setup.

On the production HTTPS site, verify in Safari: create a synthetic routine/program, browse and search exercises, log and finish a synthetic session, reload and confirm its history and program remain, export a backup, restore it in a fresh test profile, and then repeat launch/log/reopen with Safari offline after first visiting the relevant screens online. Also check the installed Home Screen web app and touch targets on the actual iPhone. Unit tests cover guest eligibility, library/program/workout flows, backup round trips and service-worker fallback, but they do not substitute for this live iPhone/offline check.

## Source and asset terms

Preserve the upstream `LICENSE`, `NOTICE.md`, catalogue/media notice, copyright lines and dependency notices. The v1.4.6 media notice permits only its stated unmodified 180 px media in a qualifying noncommercial openGym fork; do not add commercial use, resize it, or use private release media in this web build. The existing About → Source code link is the source offer: set `VITE_UPDATE_REPO` to the public HUSSHUSS-V2 repository so each deployed build points users to its corresponding source and build/staging scripts. Keep that repository public and retain the deployed commit/tag there. This supports the source availability obligation in AGPL-3.0 Section 13. See [GNU AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html#section13). No source or media from the legacy HUSSHUSS app is included.

Git ignores now cover local env files (while allowing `.env.example`), Cloudflare local vars, private keys, server `data/`, and exported openGym backups. Review `git status` before any future push; never add browser records, backup exports, account data or secrets.

## Remaining blockers and future migration

- No GitHub repository or Cloudflare Pages project has been created or connected, and nothing has been pushed or deployed.
- The build, asset paths, manifest icons, stamped service worker and Pages size limits were inspected locally. The local browser environment cannot reach its isolated Vite listener, and no HTTPS deployment is authorized yet; actual Safari installation, offline behavior, and backup/restore through the live UI remain to be verified on the iPhone.
- Keep account sync, Coach/API features and other server-backed options optional. A static guest build does not provide cross-device sync or server recovery.
- Later migration should be a user-selected, previewed import from a legacy backup: map compatible completed workouts, routines, program definitions and custom exercise identities while preserving timestamps and units; retain unsupported IsoTeFle, Calisthenics Journey, Jin Gu and recovery records in an exportable archive with source IDs. Do not open or import a personal backup without authorization. No migration work is part of this readiness pass.

The broader test suite has known upstream failures documented in [the Stage 2 audit](HUSSHUSS_INTEGRATION.md); those tests were not weakened. This pass ran 14 targeted suites covering the selected personal workflows.
