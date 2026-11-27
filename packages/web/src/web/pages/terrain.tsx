import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "wouter";
import { ArrowLeft, CheckCircle2, ClipboardList, CloudUpload, Crosshair, MapPin, Smartphone, Wifi, WifiOff } from "lucide-react";
import { FIELD_STATUSES, FIELD_TYPES, fieldInput, type FieldInput } from "../../shared/field";
import { Btn, Card, Field, Logo, Select, Textarea } from "../components/kit";
import { client } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { dropDraft, pending, prepareTerrain, saveDraft, terrainOwner, type TerrainDraft } from "../lib/terrain";

type Fix = Pick<FieldInput, "lat" | "lng" | "accuracy">;
type SyncState = "idle" | "sending" | "error" | "login" | "forbidden";

export default function Terrain({ owner, online, authorized }: { owner: string; online: boolean; authorized: boolean }) {
  const { l } = useI18n();
  const [ready, setReady] = useState(() => terrainOwner() === owner);
  const [prep, setPrep] = useState<"idle" | "busy" | "error">("idle");
  const [items, setItems] = useState<TerrainDraft[]>([]);
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const [lastNumber, setLastNumber] = useState("");
  const [fix, setFix] = useState<Fix | null>(null);
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const running = useRef(false);
  const saveLock = useRef(false);
  const state = useRef({ online, authorized });
  state.current = { online, authorized };

  const reload = useCallback(async () => {
    try { setItems(await pending(owner)); }
    catch { setMessage("Stockage local inaccessible. Vérifie les réglages de ce navigateur."); }
  }, [owner]);

  const prepDevice = useCallback(async () => {
    setPrep("busy");
    try { await prepareTerrain(owner); setReady(true); setPrep("idle"); }
    catch { setPrep("error"); }
  }, [owner]);

  const sync = useCallback(async () => {
    if (running.current || !state.current.online || !state.current.authorized) return;
    running.current = true;
    try {
      const batch = await pending(owner);
      if (!batch.length) { setSyncState("idle"); return; }
      setSyncState("sending");
      for (const { savedAt: _savedAt, ...input } of batch) {
        if (!state.current.online || !state.current.authorized) break;
        const receipt = await client.field.submit(input, { signal: AbortSignal.timeout(15_000) });
        await dropDraft({ ...input, savedAt: _savedAt });
        setLastNumber(receipt.number);
      }
      setSyncState("idle");
    } catch (err) {
      const code = err instanceof Error && "code" in err ? err.code : undefined;
      setSyncState(code === "UNAUTHORIZED" ? "login" : code === "FORBIDDEN" ? "forbidden" : "error");
    } finally { running.current = false; await reload(); }
  }, [owner, reload]);

  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => { if (online && authorized) void prepDevice(); }, [online, authorized, prepDevice]);
  useEffect(() => {
    if (!online || !authorized) return;
    void sync();
    const retry = window.setInterval(() => { if (document.visibilityState === "visible") void sync(); }, 20_000);
    const resume = () => { if (document.visibilityState === "visible") void sync(); };
    document.addEventListener("visibilitychange", resume);
    return () => { window.clearInterval(retry); document.removeEventListener("visibilitychange", resume); };
  }, [online, authorized, sync]);

  function locate() {
    setGpsError("");
    if (!navigator.geolocation) { setGpsError("GPS indisponible sur ce navigateur."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setFix({ lat: coords.latitude, lng: coords.longitude, accuracy: Number.isFinite(coords.accuracy) ? coords.accuracy : null });
      setLocating(false);
    }, (error) => {
      setGpsError(error.code === 1 ? "Autorise la localisation dans le navigateur, puis réessaie. Si tu es dans l’aperçu intégré, ouvre la page dans un onglet." : "Aucune position obtenue. Mets-toi à l’extérieur, puis réessaie.");
      setLocating(false);
    }, { enableHighAccuracy: true, timeout: 25_000, maximumAge: 0 });
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!fix || saveLock.current) return;
    const form = e.currentTarget;
    const values = new FormData(form);
    const parsed = fieldInput.safeParse({ ...fix, ownerId: owner, requestId: crypto.randomUUID(), type: values.get("type"), status: values.get("status"), notes: String(values.get("notes") ?? "") });
    if (!parsed.success) { setMessage("Vérifie les champs de la fiche."); return; }
    saveLock.current = true;
    setSaving(true);
    setMessage("");
    try {
      await saveDraft({ ...parsed.data, savedAt: Date.now() });
      form.reset(); setFix(null);
      setMessage("Fiche enregistrée sur ce téléphone.");
      await reload();
      void sync();
    } catch { setMessage("Impossible d’enregistrer la fiche sur ce téléphone. Elle n’a pas été ajoutée à la file."); }
    finally { setSaving(false); saveLock.current = false; }
  }

  async function discard(item: TerrainDraft) {
    if (!confirm("Supprimer cette fiche de la file locale ? Elle ne sera plus envoyée.")) return;
    try { await dropDraft(item); await reload(); }
    catch { setMessage("Impossible de supprimer la fiche locale."); }
  }

  return <main className="min-h-screen bg-beige pb-12">
    <header className="relative overflow-hidden bg-vert text-blanc">
      <div className="bogolan pointer-events-none absolute inset-0 opacity-30" />
      <div className="relative mx-auto max-w-3xl px-5 pb-7 pt-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><Logo light size={34} /><span className="font-display text-lg">Somankidy</span></div>{online && <Link href="/" className="flex items-center gap-1.5 text-sm text-blanc/90 hover:underline"><ArrowLeft className="size-4" /> Tableau de bord</Link>}</div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[.18em] text-or-2">Collecte sur téléphone</p>
        <h1 className="mt-1 font-display text-3xl font-semibold sm:text-4xl">Recensement terrain</h1>
        <p className="mt-2 text-sm text-blanc/80">Relève la position du bâtiment puis enregistre sa fiche, même sans réseau.</p>
      </div><div className="stripe-or absolute inset-x-0 bottom-0 h-1" />
    </header>
    <div className="mx-auto max-w-3xl space-y-4 px-4 pt-5 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sable bg-blanc p-3.5 text-sm">
        <span className={`flex items-center gap-2 font-semibold ${online ? "text-vert" : "text-terre"}`}>{online ? <Wifi className="size-4" /> : <WifiOff className="size-4" />}{online ? "En ligne" : "Hors connexion"}</span>
        <span className="flex items-center gap-1.5 text-gris"><Smartphone className="size-4" />{prep === "busy" ? "Préparation hors ligne…" : ready ? "Téléphone prêt pour le terrain" : "Mode hors ligne non préparé"}</span>
        {online && ready && prep !== "error" && <p className="w-full border-t border-sable pt-2 text-xs text-gris">Ajoute cette page à tes favoris pour la rouvrir sans réseau. Utilise le même navigateur, hors navigation privée.</p>}
        {prep === "error" && <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t pt-2"><span>{ready ? "Impossible d’actualiser le mode hors ligne." : "La préparation a échoué. Réessaie avant de partir."}</span><Btn variant="outline" onClick={() => void prepDevice()}>Réessayer</Btn></div>}
      </div>
      <form className="space-y-4" onSubmit={submit}>
        <Card className="p-4 sm:p-6"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-vert/10 text-vert"><MapPin className="size-5" /></span><div><h2 className="font-display text-xl font-semibold text-vert">1. Position GPS</h2><p className="text-sm text-gris">Place-toi près de l’entrée du bâtiment.</p></div></div>
          <Btn variant="outline" type="button" className="mt-4 w-full sm:w-auto" loading={locating} onClick={locate}><Crosshair className="size-4" />{fix ? "Relever à nouveau" : "Relever ma position"}</Btn>
          {gpsError && <p role="alert" className="mt-2 text-sm text-terre">{gpsError}</p>}
          {fix && <div className="mt-3 rounded-xl bg-beige p-3 text-sm"><p className="font-mono text-vert">{fix.lat.toFixed(6)}, {fix.lng.toFixed(6)}</p><p className="mt-1 text-gris">{fix.accuracy === null ? "Précision indisponible" : `Précision estimée : ± ${Math.ceil(fix.accuracy)} m`}</p>{fix.accuracy !== null && fix.accuracy > 35 && <p className="mt-1 text-terre">Position peu précise. Essaie de la relever à nouveau à l’extérieur.</p>}</div>}
        </Card>
        <Card className="p-4 sm:p-6"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-or/15 text-vert"><ClipboardList className="size-5" /></span><h2 className="font-display text-xl font-semibold text-vert">2. Fiche bâtiment</h2></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2"><Field label="Type de bâtiment"><Select name="type" defaultValue="habitation">{FIELD_TYPES.map((type) => <option key={type} value={type}>{l("type", type)}</option>)}</Select></Field><Field label="Statut"><Select name="status" defaultValue="occupe">{FIELD_STATUSES.map((status) => <option key={status} value={status}>{l("status", status)}</option>)}</Select></Field><Field label="Repère ou nom de rue (facultatif)" className="sm:col-span-2"><Textarea name="notes" maxLength={400} placeholder="Ex. près du puits, entrée côté nord" /></Field></div>
          <p className="mt-2 text-xs text-gris">N’indique pas de nom d’habitant ni de numéro de téléphone. La rue est à rattacher plus tard dans le registre.</p>
          <Btn type="submit" className="mt-4 w-full sm:w-auto" disabled={!fix || locating} loading={saving}>Enregistrer la fiche</Btn>
          {message && <output className="mt-3 block text-sm text-vert">{message}</output>}
        </Card>
      </form>
      <Card className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 font-display text-xl font-semibold text-vert"><CloudUpload className="size-5" /> Fiches en attente <span className="rounded-full bg-beige px-2 py-0.5 font-sans text-sm">{items.length}</span></h2>{items.length > 0 && <Btn variant="outline" disabled={!online || !authorized} loading={syncState === "sending"} onClick={() => void sync()}>Synchroniser</Btn>}</div>
        <p className="mt-2 text-sm text-gris">Rouvre cet écran au retour du réseau. Seul le compte qui a saisi une fiche peut l’envoyer. N’efface pas les données du navigateur avant l’envoi.</p>
        {lastNumber && <output className="mt-3 flex items-center gap-2 rounded-xl bg-vert/10 p-3 text-sm text-vert"><CheckCircle2 className="size-4" /> Fiche transmise : {lastNumber}</output>}
        {syncState === "error" && <p role="alert" className="mt-3 text-sm text-terre">L’envoi a échoué. Les fiches sont conservées sur ce téléphone.</p>}
        {syncState === "login" && <p role="alert" className="mt-3 text-sm text-terre">Session expirée. <a href="/recensement" className="underline">Reconnecte-toi avec le même compte.</a></p>}
        {syncState === "forbidden" && <p role="alert" className="mt-3 text-sm text-terre">L’envoi est refusé. Vérifie que tu utilises le bon compte et qu’il a le droit de recenser.</p>}
        {!!items.length && <ul className="mt-3 divide-y divide-sable">{items.map((item) => <li key={item.requestId} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"><div><p className="font-semibold text-vert">{l("type", item.type)} · {item.lat.toFixed(5)}, {item.lng.toFixed(5)}</p><time className="text-xs text-gris" dateTime={new Date(item.savedAt).toISOString()}>{new Date(item.savedAt).toLocaleString("fr-FR")}</time></div>{!online && <Btn type="button" variant="danger" onClick={() => void discard(item)}>Retirer</Btn>}</li>)}</ul>}
        {!items.length && <p className="mt-3 text-sm text-gris">Aucune fiche en attente.</p>}
      </Card>
    </div>
  </main>;
}
