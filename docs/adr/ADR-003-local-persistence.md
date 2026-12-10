# ADR-003 — OPFS with IndexedDB fallback

Status: Accepted

Audio bytes are written to OPFS where available. If OPFS is unavailable or rejects the write, the audio Blob is stored in IndexedDB. Presets, sessions and settings always use IndexedDB. Persisted state stores file IDs, not live AudioBuffer objects. Browser eviction remains possible unless the user agent grants persistent storage.
