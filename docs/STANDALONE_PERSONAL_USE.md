# HUSSHUSS personal web app

HUSSHUSS V2 is a standalone personal web fork of openGym. It has its own presentation and Reaction assessment. No legacy training engine, profile or database is imported.

## December web update

The [upstream 1.4.7 release](https://github.com/DuarteSantos8/openGym/releases/tag/v1.4.7) is pinned to `30ae44c570373143a8c774d5ed0b056cc6c71c7b`. See the [upstream changelog](../CHANGELOG.md) for all platforms. Version 1.4.6.1 was watch-only. This integration covers the frontend, catalogue, associated source and build tools and the revised upstream notice. Android, iOS binaries, watches, server and MCP releases are outside the Pages build.

- In exercise settings, choose training-max rules such as 5/3/1 per lift. Existing routines keep their current rules. Percentage back-off sets, selected failure sets and rep holds are optional.
- On the plan, schedule several routines on a date. Add missed workouts from a past date. Add routine notes and choose which deviations to keep at workout finish.
- In Stats, pin up to eight key lifts, arrange sections and review the estimated 1RM range. Rest-pause and cluster estimates use the appropriate sub-set.
- Share an all-sets picture. Progress photos gain an alignment overlay and timer. The catalogue and language updates include Hebrew, Finnish, Catalan and Japanese exercise details.
- The build excludes missing CSS facade files from service-worker precaching. The fork retains guest mode, its own branding, reaction summaries and backup handling. Christmas screens are excluded. No hosting or subscription change is needed.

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

The verified production tree, after the media staging step, contains **13,363 files** (including 13,109 exercise-media files) and is about **254 MB total**. Its largest file is **2,361,453 bytes** (about 2.3 MiB). This is below Cloudflare Pages Free's current limits of 20,000 files and 25 MiB per individual asset. Recheck the generated tree after changes to the catalogue or build output. See [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/) and [build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/).

Production uses the GitHub branch `codex/husshuss-opengym` on `thisissurreal2/HUSSHUSS-V2` and [the existing Pages site](https://husshuss-v2.pages.dev/). An approved push there triggers the connected build. The upstream seeded GitHub Pages demo workflow stays removed.

## iPhone PWA and data continuity

Once an approved deployment is available over HTTPS, use the final production domain in Safari, choose **Share → Add to Home Screen**, and enable **Open as Web App** if shown. The manifest references the included 180 px and 512 px icons; the HTML also includes an Apple touch icon. See [Apple's iPhone instructions](https://support.apple.com/en-mide/guide/iphone/iph42ab2f3a7/27/ios/27).

Set the final custom domain before recording personal workouts. The Pages preview host, `*.pages.dev`, and a later custom domain are different origins, so their browser records do not automatically move between them. Updates at the same origin leave `gym_state_v1` in browser storage; service-worker cache versioning replaces cached app files without intentionally clearing application data. Browser storage can still be cleared by the user or the operating system, so use the native backup export and verify restore. No HUSSHUSS backup is required or accessed for this setup.

On the production HTTPS site, verify in Safari: create a synthetic routine/program, browse and search exercises, log and finish a synthetic session, reload and confirm its history and program remain, export a backup, restore it in a fresh test profile, and then repeat launch/log/reopen with Safari offline after first visiting the relevant screens online. Also check the installed Home Screen web app and touch targets on the actual iPhone. Unit tests cover guest eligibility, library/program/workout flows, backup round trips and service-worker fallback, but they do not substitute for this live iPhone/offline check.

## Source and asset terms

Preserve upstream [LICENSE](../LICENSE), [NOTICE.md](../NOTICE.md), media and dependency notices. The [media conditions](../catalogue/media/NOTICE.md) remain unchanged for this noncommercial web fork. Keep the public source link and matching commits, including build and staging scripts. The mobile store exception in the upstream notice excludes forks. See [branding](BRANDING.md) for the separately authorized legacy icons.

Git ignores now cover local env files (while allowing `.env.example`), Cloudflare local vars, private keys, server `data/`, and exported openGym backups. Review `git status` before any future push; never add browser records, backup exports, account data or secrets.

## Remaining blockers and future migration

- No GitHub repository or Cloudflare Pages project has been created or connected, and nothing has been pushed or deployed.
- The build, asset paths, manifest icons, stamped service worker and Pages size limits were inspected locally. The local browser environment cannot reach its isolated Vite listener, and no HTTPS deployment is authorized yet; actual Safari installation, offline behavior, and backup/restore through the live UI remain to be verified on the iPhone.
- Keep account sync, Coach/API features and other server-backed options optional. A static guest build does not provide cross-device sync or server recovery.
- Later migration should be a user-selected, previewed import from a legacy backup: map compatible completed workouts, routines, program definitions and custom exercise identities while preserving timestamps and units; retain unsupported IsoTeFle, Calisthenics Journey, Jin Gu and recovery records in an exportable archive with source IDs. Do not open or import a personal backup without authorization. No migration work is part of this readiness pass.

The broader test suite has known upstream failures documented in [the Stage 2 audit](HUSSHUSS_INTEGRATION.md); those tests were not weakened. This pass ran 14 targeted suites covering the selected personal workflows.
