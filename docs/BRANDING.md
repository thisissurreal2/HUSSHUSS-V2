# HUSSHUSS branding

## Changes in this fork

- Browser title, page description, PWA name, and Home heading use **HUSSHUSS**.
- The login and Home screens share the HUSSHUSS badge and two-tone wordmark. On a guest-enabled build with no fetched server config, **Continue without account** is the primary login action; server sign-in options remain available.
- Settings version/update copy, install guidance, boot errors, the year summary, and its notification use HUSSHUSS. The About footer identifies this as a modified openGym fork and retains the upstream source and AGPL attribution.
- App-owned permission, reminder, routine-sharing, workout-image, month-recap, sound/icon picker, and offline-build copy now uses HUSSHUSS. Translation keys remain unchanged; `brandCopy` updates only displayed copy. Server/backend names, backup paths and formats, app-store/source links, package identifiers, and contractual media notices remain upstream identifiers.
- The web presentation in `frontend/src/husshuss.css` uses ink surfaces, a gold wordmark, stronger titles, a weekly strip and active tab markers. User accent choices and light mode remain available. Christmas artwork, settings and the Advent card are disabled even in December. Historical data and earned prizes stay in the profile.

## Icon artwork

The project owner confirmed permission to publish the original SpongeBob artwork with this fork. The original HUSSHUSS `public/apple-touch-icon.png` and `public/icon-512.png` are copied byte-for-byte to `frontend/public/husshuss-180.png` and `frontend/public/husshuss-512.png`. These third-party images are separate from the AGPL source. No additional artwork rights are granted here. The original openGym files remain available at their existing paths.

## Installed iPhone app

The production origin, manifest identity, start URL, worker scope and profile storage keys stay unchanged. Open the installed app online, then close and reopen it to load the update. The [Home Screen icon](https://developer.apple.com/videos/play/wwdc2022/10048/) is supplied through the manifest and Apple touch icon. Existing installations may retain a cached icon. Avoid clearing website data or uninstalling a guest app to force an icon refresh. Export a backup before making any Home Screen changes.

See [the Pages build settings](STANDALONE_PERSONAL_USE.md).
