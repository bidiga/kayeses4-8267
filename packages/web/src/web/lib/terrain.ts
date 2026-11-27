import { openDB, type DBSchema } from "idb";
import type { FieldInput } from "../../shared/field";

export type TerrainDraft = FieldInput & { savedAt: number };
interface TerrainDB extends DBSchema {
  pending: { key: string; value: TerrainDraft; indexes: { owner: string } };
}
const accessKey = "somankidy.terrain.owner";
let database: ReturnType<typeof openDB<TerrainDB>> | undefined;
const storage = () => database ??= openDB<TerrainDB>("somankidy-terrain", 1, {
  upgrade(db) { db.createObjectStore("pending", { keyPath: "requestId" }).createIndex("owner", "ownerId"); },
});
export async function pending(owner: string) {
  const items = await (await storage()).getAllFromIndex("pending", "owner", owner);
  return items.sort((a, b) => a.savedAt - b.savedAt);
}
export async function saveDraft(draft: TerrainDraft) { await (await storage()).add("pending", draft); }
export async function dropDraft(draft: TerrainDraft) {
  const db = await storage();
  const tx = db.transaction("pending", "readwrite");
  if ((await tx.store.get(draft.requestId))?.ownerId === draft.ownerId) await tx.store.delete(draft.requestId);
  await tx.done;
}
export function terrainOwner() { try { return localStorage.getItem(accessKey); } catch { return null; } }
export function clearTerrainOwner() { try { localStorage.removeItem(accessKey); } catch { /* storage blocked */ } }
let preparing: Promise<void> | undefined;
export async function prepareTerrain(owner: string) {
  if (!preparing) preparing = cacheTerrain().finally(() => { preparing = undefined; });
  await preparing;
  localStorage.setItem(accessKey, owner);
}
async function cacheTerrain() {
  if (!("serviceWorker" in navigator)) throw new Error("Mode hors ligne non pris en charge");
  await storage();
  await navigator.serviceWorker.register("/terrain-sw.js");
  const reg = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error("Worker indisponible")), 12_000)),
  ]);
  const assets = performance.getEntriesByType("resource").filter((entry) => {
    const item = entry as PerformanceResourceTiming;
    return new URL(item.name).origin === location.origin && ["script", "link", "css", "other"].includes(item.initiatorType);
  }).map((entry) => entry.name);
  await new Promise<void>((resolve, reject) => {
    if (!reg.active) { reject(new Error("Worker indisponible")); return; }
    const channel = new MessageChannel();
    const end = (success: boolean) => { window.clearTimeout(timer); channel.port1.close(); if (success) resolve(); else reject(new Error("Préparation incomplète")); };
    const timer = window.setTimeout(() => end(false), 22_000);
    channel.port1.onmessage = (event) => end(event.data?.ready === true);
    reg.active.postMessage({ kind: "PREPARE_TERRAIN", assets }, [channel.port2]);
  });
  void navigator.storage?.persist?.().catch(() => false);
}
