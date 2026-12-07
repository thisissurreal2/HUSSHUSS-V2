# HUSSHUSS branding

## Changes in this fork

- Browser title, page description, PWA name, and Home heading use **HUSSHUSS**.
- The existing HUSSHUSS wordmark and login layout remain. On a guest-enabled build with no fetched server config, **Continue without account** is the primary login action; server sign-in options remain available.
- Settings version/update copy, install guidance, boot errors, the year summary, and its notification use HUSSHUSS. The About footer identifies this as a modified openGym fork and retains the upstream source and AGPL attribution.
- App-owned permission, reminder, routine-sharing, workout-image, month-recap, sound/icon picker, and offline-build copy now uses HUSSHUSS. Translation keys remain unchanged; `brandCopy` updates only displayed copy. Server/backend names, backup paths and formats, app-store/source links, package identifiers, and contractual media notices remain upstream identifiers.
- Storage keys, manifest paths/scope, icons, theme, routes, and service-worker logic are unchanged.

## Original HUSSHUSS artwork

The original app's public manifest references `public/icon-192.png` (192×192) and `public/icon-512.png` (512×512); both contain SpongeBob artwork. Its web clip icon is `public/apple-touch-icon.png` (180×180). The source artwork includes `design/icon-source.png` (498×380) and `design/imagespongebob.png` (1080×1048). The repository has no license or permission record authorizing redistribution of this artwork. Viacom holds SpongeBob copyrights; because this fork and site are public, the artwork stays in the parent repo pending permission or an approved private-use delivery method ([U.S. Copyright Office case summary](https://www.copyright.gov/fair-use/summaries/Viacom-Intl-v-Pixi-Universal-Civ-Action-No-H-21-2612-S-D-Tex-2022.pdf), [permission guidance](https://copyright.gov/circs/m10.pdf)). The existing openGym icon remains in use.

The original repository also contains `public/apple-touch-icon.png`; the web manifest is the source of the 192 px and 512 px icons. Original mascot files are `design/mascot-main.{png,webp}`, `design/mascot-workout.{png,webp}`, `design/mascot-pr.{png,webp}`, and `design/mascot-recovery.{png,webp}`. These remain only in the parent repository.

The original HUSSHUSS wordmark is text. This fork already presents HUSSHUSS in its existing lockup; no screen or design-system changes were needed. The openGym AGPL notices, upstream attribution, media notices, and source link remain intact.

## Installed iPhone app safety

This update does not change the app origin, storage key (`gym_state_v1`), manifest scope, or service-worker data behavior. The worker replaces build caches during an update; workout records remain in browser storage. Do not uninstall the Home Screen app or clear Safari website data to refresh its title: either action can put local-only records at risk.

After a future approved deployment, open HUSSHUSS while online and let it load the updated page, then close and reopen the installed app. Export a native openGym backup first if you plan to make any Home Screen changes. The artwork/icon is unchanged in this build, so no icon refresh is required. Apple documents adding a website app from Safari's Share menu; removing the existing app is not part of the update procedure.

An image selected from the device can be shown inside a web page, but it cannot reliably replace the installed iPhone web app icon: iOS gets that icon from the website's static manifest or `apple-touch-icon` URL when the Home Screen web app is added. Apple documents both the [manifest icon](https://developer.apple.com/videos/play/wwdc2022/10048/) and [Add to Home Screen flow](https://support.apple.com/guide/iphone/iph42ab2f3a7/27/ios). A locally selected file is not a stable URL available to iOS during installation or later icon refreshes. No local mascot picker was added, because it would not deliver the requested Home Screen result and would add device-only image storage and UI to the app.

Cloudflare Pages settings remain those in `docs/STANDALONE_PERSONAL_USE.md`. No push, deployment, or production URL change was made for this branding update.
