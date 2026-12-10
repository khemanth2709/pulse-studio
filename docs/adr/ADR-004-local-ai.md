# ADR-004 — On-device prompt API and rule-based fallback

Status: Accepted

The Prompt API is optional and used only if an already-available on-device model is reported. The application never sends audio or prompts to a remote service and does not automatically download model weights. The fallback parser covers the twelve supplied product fixtures and emits the same validated plan structure. The user reviews and explicitly applies every generated plan.
