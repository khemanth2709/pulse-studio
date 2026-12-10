# ADR-001 — Reactive state and reversible patches

Status: Accepted

The browser application uses a small Proxy-backed store rather than a framework state package. User commits produce reversible path patches; range drags are grouped into one transaction and a full AI plan creates one history entry. Runtime-only facts such as active AudioBuffer references are not persisted. This keeps undo history serialisable and local.
