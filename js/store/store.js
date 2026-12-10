import { createPatches, applyPatches } from "./patches.js";
const initial = () => ({
  decks: {
    A: { name: "", duration: 0, position: 0, bpm: null, playing: false, gain: 0.85, eq: { low: 0, mid: 0, high: 0 }, filter: 18000, rate: 1, loop: { enabled: false, start: 0, end: 0 }, hotCues: [null, null, null, null], fileId: null },
    B: { name: "", duration: 0, position: 0, bpm: null, playing: false, gain: 0.85, eq: { low: 0, mid: 0, high: 0 }, filter: 18000, rate: 1, loop: { enabled: false, start: 0, end: 0 }, hotCues: [null, null, null, null], fileId: null }
  },
  crossfade: 0.5, master: 0.8, focus: "A", theme: "dark"
});

/** Reactive local state with grouped undo/redo snapshots. */
export class Store {
  constructor() {
    this._raw = initial();
    this.listeners = new Set();
    this.undoStack = [];
    this.redoStack = [];
    this.pending = null;
    this.suppress = false;
    this.state = this._proxy(this._raw);
    this._lastSnapshot = structuredClone(this._raw);
  }

  _proxy(value) {
    if (!value || typeof value !== "object") return value;
    const cache = new WeakMap();
    const wrap = target => {
      if (!target || typeof target !== "object") return target;
      if (cache.has(target)) return cache.get(target);
      const proxy = new Proxy(target, {
        get: (obj, key, receiver) => wrap(Reflect.get(obj, key, receiver)),
        set: (obj, key, next, receiver) => {
          const old = obj[key];
          const ok = Reflect.set(obj, key, next, receiver);
          if (ok && !Object.is(old, next) && !this.suppress && !this.pending) {
            this._pushHistory("Direct state change", this._lastSnapshot ?? structuredClone(this._raw), structuredClone(this._raw));
            this._lastSnapshot = structuredClone(this._raw);
            this.emit();
          }
          return ok;
        },
        deleteProperty: (obj, key) => {
          const before = structuredClone(this._raw);
          const ok = Reflect.deleteProperty(obj, key);
          if (ok && !this.suppress && !this.pending) {
            this._pushHistory("Delete state", before, structuredClone(this._raw));
            this._lastSnapshot = structuredClone(this._raw);
            this.emit();
          }
          return ok;
        }
      });
      cache.set(target, proxy);
      return proxy;
    };
    return wrap(value);
  }

  snapshot() { return structuredClone(this._raw); }
  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit() { queueMicrotask(() => this.listeners.forEach(fn => fn(this.state))); }

  _pushHistory(label, before, after) {
    const patches = createPatches(before, after);
    if (!patches.length) return;
    this.undoStack.push({ label, patches, timestamp: Date.now() });
    if (this.undoStack.length > 100) this.undoStack.shift();
    this.redoStack.length = 0;
  }

  commit(label, mutator) {
    const before = this.snapshot();
    this.suppress = true;
    try { mutator(this.state); }
    finally { this.suppress = false; }
    const after = this.snapshot();
    this._pushHistory(label, before, after);
    this._lastSnapshot = after;
    this.emit();
  }

  set(path, value, label = "Change") {
    if (this.pending) {
      this._assign(path, value);
      this.emit();
    } else this.commit(label, () => this._assign(path, value));
  }

  _assign(path, value) {
    let target = this.state;
    for (let i = 0; i < path.length - 1; i++) target = target[path[i]];
    target[path.at(-1)] = value;
  }

  runtime(mutator) { this.suppress = true; try { mutator(this.state); } finally { this.suppress = false; } this._lastSnapshot = this.snapshot(); this.emit(); }

  beginTransaction(label) {
    if (!this.pending) this.pending = { label, before: this.snapshot() };
  }
  endTransaction() {
    if (!this.pending) return;
    const tx = this.pending; this.pending = null;
    this._pushHistory(tx.label, tx.before, this.snapshot());
    this._lastSnapshot = this.snapshot();
    this.emit();
  }

  applyPlan(plan) {
    this.commit("AI mix plan", s => {
      for (const action of plan.actions) {
        if (action.type === "eq") s.decks[action.deck].eq[action.band] = action.gainDb;
        else if (action.type === "gain") s.decks[action.deck].gain = action.value;
        else if (action.type === "crossfade") s.crossfade = action.position ?? (action.to === "B" ? 1 : 0);
        else if (action.type === "tempo") {
          s.decks[action.deck].rate = action.rate ?? (s.decks[action.deck].bpm ? action.bpm / s.decks[action.deck].bpm : 1);
          s.decks[action.deck].targetBpm = action.bpm;
        }
      }
    });
  }

  _replace(snapshot) {
    this._raw = structuredClone(snapshot);
    this.state = this._proxy(this._raw);
    this._lastSnapshot = this.snapshot();
    this.emit();
  }
  undo() {
    const entry = this.undoStack.pop(); if (!entry) return false;
    this.redoStack.push(entry);
    this._replace(applyPatches(this.snapshot(), entry.patches, "backward"));
    return true;
  }
  redo() {
    const entry = this.redoStack.pop(); if (!entry) return false;
    this.undoStack.push(entry);
    this._replace(applyPatches(this.snapshot(), entry.patches, "forward"));
    return true;
  }
  canUndo() { return this.undoStack.length > 0; }
  canRedo() { return this.redoStack.length > 0; }
  restore(snapshot) { this.undoStack.length = 0; this.redoStack.length = 0; this.pending = null; this._replace({ ...initial(), ...structuredClone(snapshot) }); }
}
