# Legacy HUSSHUSS backup import

The importer adds legacy HUSSHUSS backup files to the native openGym guest profile. It runs in the browser and does not send the selected file or passphrase to a server.

## Import a backup

1. Open **Settings → Data & backup → Import backup → Legacy HUSSHUSS backup**.
2. Select a plaintext or encrypted `.json` backup. Encrypted backups use the passphrase field in the review sheet.
3. Review the counts and custom exercise names, then choose **Merge**. Canceling or closing the sheet does not write anything.
4. Export a normal openGym backup after the import. The imported records and legacy archive are included in that backup.

Import accepts plaintext HUSSHUSS backup versions 1 and 2 and encrypted envelope version 1 (AES-256-GCM with PBKDF2-SHA-256, 100,000–1,000,000 iterations). Files are limited to 50 MB. Decryption uses Web Crypto in the browser.

## Mapping

| Legacy data | Native destination |
| --- | --- |
| Completed workout history | openGym workout history; original start/end timestamps and notes are retained |
| Known exercise IDs and unique normalized exact names/aliases | Matching openGym exercise ID |
| Unknown or ambiguous exercise names | Stable custom exercise ID; names appear in the preview list |
| Set weight, reps, completion, timed targets, unilateral values | Native set values where supported, with legacy source fields retained on the row |
| Existing routines | Native routines |
| User-created program week workouts | Native routine templates; built-in source definitions stay archived, and no schedule or progression is started |
| Body measurements | Native measurement history; unsupported measurement dimensions use centimeter custom fields |
| Body weight | Native weigh-in history, converted for the profile display unit while retaining the original kg value |
| IsoTeFle, Calisthenics Journey, Jin Gu, readiness/recovery, athletic assessments, active session, original program definitions, source measurements | Namespaced recoverable archive, exportable from Settings and included in openGym backups |

No imported record is assigned to the current schedule, and no new session is created or progression advanced.

## Merge and recovery

Record IDs are deterministic. Existing matching IDs are counted as duplicates and skipped; existing routines and exercises are never overwritten. Measurements with an already populated date are skipped to respect openGym's one-entry-per-date model; their full original source records remain in the archive. Re-importing the same file does not duplicate workouts, routines, bodyweight entries, or archive payloads.

Before writing, the importer saves a local `husshuss.legacy-import-snapshot.v1` copy. **Settings → Data & backup → Restore pre-import snapshot** restores that copy. If the snapshot cannot be saved, the import is stopped. If the native state write cannot be verified, the importer restores the in-memory state and reports that no import was saved. The import uses the existing native persistence path and does not request a server sync.

The archive and snapshot stay in local browser storage until removed or restored. They are not credentials, and no imported personal backup or fixture belongs in source control. Tests use synthetic data only.

## Known limits

- The importer's matching rule is intentionally conservative: it uses a small set of known legacy IDs and exact normalized catalog names/aliases. It does not infer matches from similar names or equipment. Uncertain exercises are preserved as custom exercises for review.
- OpenGym has no identical storage model for every specialized legacy field. Those raw records stay in the archive rather than being converted to standard workout statistics.
- The workout timestamp is preserved exactly. The native calendar date is derived in the importing device's current local timezone.
- The pre-import snapshot uses browser local storage. If there is not enough space for it, the import stops without changing the profile.
