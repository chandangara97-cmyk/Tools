// Local stand-in for firebase/database (see vite.config.ts). Data: public/data/hamirpur.json.
// Changes are kept in this browser only. For a live website, remove the alias and use a secured server.
type Obj = Record<string, any>;
const LOG = 'hamirpur_changes_v1';
let root: Obj = {};
const listeners = new Set<() => void>();
const parts = (p: string) => p.split('/').filter(Boolean);
const read = (p: string): any => parts(p).reduce((n: any, k) => n?.[k], root) ?? null;
function write(path: string, value: any) {
  const k = parts(path);
  const step = (node: any, i: number): any => {
    if (i === k.length) return value;
    const out: Obj = { ...(node || {}) };
    const next = step(out[k[i]], i + 1);
    if (next === null || next === undefined) delete out[k[i]]; else out[k[i]] = next;
    return Object.keys(out).length ? out : null;
  };
  root = step(root, 0) || {};
}
const stamp = (v: any): any => JSON.parse(JSON.stringify(v ?? null), (_k, x) => (x && x['.sv'] === 'timestamp' ? Date.now() : x));
function commit(changes: [string, any][]) {
  const done = changes.map(([p, v]) => [p, stamp(v)] as [string, any]);
  const log = JSON.parse(localStorage.getItem(LOG) || '[]');
  localStorage.setItem(LOG, JSON.stringify([...log, ...done])); // throws when storage is full, so nothing is half saved
  done.forEach(([p, v]) => write(p, v));
  setTimeout(() => listeners.forEach((f) => f()));
}
export async function loadLocalData() {
  const res = await fetch(`${import.meta.env.BASE_URL}data/hamirpur.json`);
  if (!res.ok) throw new Error('data');
  root = await res.json();
  for (const [p, v] of JSON.parse(localStorage.getItem(LOG) || '[]')) write(p, v);
}
const snap = (path: string, last?: number) => {
  let v = path === '.info/connected' ? true : read(path);
  if (v && last) v = Object.fromEntries(Object.keys(v).sort().slice(-last).map((k) => [k, v[k]]));
  return { key: parts(path).pop() ?? null, exists: () => v !== null, val: () => (v === null ? null : structuredClone(v)) };
};
export type Unsubscribe = () => void;
export const getDatabase = (_app?: unknown) => ({});
export const ref = (_db: unknown, path = '') => ({ path, key: parts(path).pop() ?? null, last: 0 });
export const orderByKey = () => ({});
export const limitToLast = (n: number) => ({ last: n });
export const query = (r: any, ...c: any[]) => ({ ...r, last: c.find((x) => x.last)?.last || 0 });
export const serverTimestamp = () => ({ '.sv': 'timestamp' });
export const get = async (r: any) => snap(r.path, r.last);
export function onValue(r: any, cb: (s: any) => void, _err?: unknown): Unsubscribe {
  let seen: any;
  const emit = () => { const now = r.path === '.info/connected' ? true : read(r.path); if (now !== seen) { seen = now; cb(snap(r.path, r.last)); } };
  listeners.add(emit);
  setTimeout(() => { if (listeners.has(emit)) emit(); });
  return () => { listeners.delete(emit); };
}
export const set = async (r: any, v: any) => commit([[r.path, v]]);
export const remove = async (r: any) => commit([[r.path, null]]);
export const update = async (r: any, values: Obj) => commit(Object.entries(values).map(([k, v]) => [`${r.path}/${k}`, v] as [string, any]));
let n = 0;
export const push = (r: any) => ref(null, `${r.path}/${Date.now().toString(36)}${String(n++).padStart(4, '0')}${Math.random().toString(36).slice(2, 6)}`);
export async function runTransaction(r: any, fn: (cur: any) => any) {
  const next = fn(snap(r.path).val());
  if (next !== undefined) commit([[r.path, next]]);
  return { committed: next !== undefined, snapshot: snap(r.path) };
}
