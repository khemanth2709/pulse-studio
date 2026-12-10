# Local data model and recovery

## Object stores

| Store | Key | Contents |
|---|---|---|
| `audio` | `id` | Name, MIME type, size, storage driver and Blob fallback when needed |
| `presets` | `id` | Name, serialisable mixer state and updated timestamp |
| `sessions` | `id` | Mixer/deck snapshot, audio file IDs, display names and creation timestamp |
| `settings` | `id` | Autosave snapshot and user preferences |

## Recovery sequence

On startup, the app reads the `autosave` record. Each deck's audio ID is resolved from OPFS first and IndexedDB second. If bytes are available, the app re-decodes the file, recreates the AudioBuffer, re-computes waveform peaks, restores the saved position and reapplies EQ/gain/rate/crossfade/master parameters. Playback is intentionally not started automatically.

## Quota and privacy

The Settings > Local Storage screen reports StorageManager estimates when the browser exposes them. Users can request persistent storage. Browser quota policy remains outside the application's control; the browser may evict non-persistent site data. Audio storage failure does not intentionally block in-tab playback; the UI reports when a track could not be retained for reload recovery.

## Clear local data

The clear-data action removes the Pulse Studio OPFS audio directory, IndexedDB database and Service Worker caches. This action is destructive and requires confirmation.
