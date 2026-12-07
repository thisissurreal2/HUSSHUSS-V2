# HUSSHUSS branding

## Changes in this fork

- Browser title, page description, PWA name, and Home heading use **HUSSHUSS**.
- The existing HUSSHUSS wordmark and login layout remain. On a guest-enabled build with no fetched server config, **Continue without account** is the primary login action; server sign-in options remain available.
- Settings version/update copy, install guidance, boot errors, the year summary, and its notification use HUSSHUSS. The About footer identifies this as a modified openGym fork and retains the upstream source and AGPL attribution.
- Storage keys, manifest paths/scope, icons, theme, routes, and service-worker logic are unchanged.

## Original HUSSHUSS artwork

The original app's public manifest references `public/icon-192.png` and `public/icon-512.png`; both contain SpongeBob artwork. The design assets also include `design/icon-source.png`, `design/imagespongebob.png`, and the main/workout/PR/recovery mascot images. The repository has no license or permission record authorizing redistribution of this artwork. Paramount/Viacom-owned SpongeBob material is therefore not copied into this public fork. The existing openGym icon remains in use until redistribution permission or an approved private-use delivery method is established.

The original HUSSHUSS wordmark is text. This fork already presents HUSSHUSS in its existing lockup; no screen or design-system changes were needed. The openGym AGPL notices, upstream attribution, media notices, and source link remain intact.

## Installed iPhone app safety

This update does not change the app origin, storage key (`gym_state_v1`), manifest scope, or service-worker data behavior. The worker replaces build caches during an update; workout records remain in browser storage. Do not uninstall the Home Screen app or clear Safari website data to refresh its title: either action can put local-only records at risk.

After a future approved deployment, open HUSSHUSS while online and let it load the updated page, then close and reopen the installed app. Export a native openGym backup first if you plan to make any Home Screen changes. The artwork/icon is unchanged in this build, so no icon refresh is required. Apple documents adding a website app from Safari's Share menu; removing the existing app is not part of the update procedure.

Cloudflare Pages settings remain those in `docs/STANDALONE_PERSONAL_USE.md`. No push, deployment, or production URL change was made for this branding update.
