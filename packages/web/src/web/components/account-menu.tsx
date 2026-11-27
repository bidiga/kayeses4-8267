import { clearTerrainOwner } from "../lib/terrain";
import { useState, type FormEvent } from "react";
import { LogOut, KeyRound } from "lucide-react";
import { Btn, Field, Input } from "./kit";
import { useAccess } from "../lib/access";
import { authClient } from "../lib/auth";
import { useI18n } from "../lib/i18n";

export function AccountMenu() {
  const { profile } = useAccess();
  const { l } = useI18n();
  const [open, setOpen] = useState(false);
  const [change, setChange] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function signOut() {
    setBusy(true);
    try {
      const { error } = await authClient.signOut();
      if (error) throw error;
      clearTerrainOwner();
      window.location.replace("/");
    } catch { setMessage("Déconnexion impossible. Réessaie."); }
    finally { setBusy(false); }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const currentPassword = String(form.get("old"));
    const newPassword = String(form.get("new"));
    if (newPassword !== form.get("repeat")) { setMessage("Les nouveaux mots de passe ne correspondent pas."); return; }
    if (newPassword === currentPassword) { setMessage("Choisis un mot de passe différent."); return; }
    setBusy(true);
    setMessage("");
    try {
      const { error } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
      if (error) setMessage("Impossible de changer le mot de passe. Vérifie le mot de passe actuel.");
      else { setChange(false); setMessage("Mot de passe modifié."); }
    } catch { setMessage("Connexion au serveur impossible."); }
    finally { setBusy(false); }
  }

  return <div className="relative">
    <button type="button" aria-label="Mon compte" aria-expanded={open} onClick={() => { setOpen(!open); setChange(false); setMessage(""); }} className="flex items-center gap-2 rounded-full text-left text-vert sm:bg-blanc sm:pr-3">
      <span className="grid size-9 place-items-center rounded-full bg-or font-semibold text-vert-deep">{profile.name.slice(0, 1).toUpperCase()}</span><span className="hidden max-w-40 truncate text-xs font-semibold sm:block">{l("role", profile.role)}</span>
    </button>
    {open && <section aria-label="Mon compte" className="absolute right-0 top-full mt-3 w-[min(310px,calc(100vw-32px))] rounded-2xl border border-sable bg-blanc p-4 shadow-xl">
      <div className="border-b border-sable pb-3"><p className="break-words font-semibold text-vert">{profile.name}</p><p className="text-xs text-gris">{l("role", profile.role)}</p></div>
      {change ? <form className="mt-3 space-y-3" onSubmit={changePassword}>
        <Field label="Mot de passe actuel"><Input type="password" name="old" autoComplete="current-password" required /></Field>
        <Field label="Nouveau mot de passe (12 caractères min.)"><Input type="password" name="new" minLength={12} maxLength={128} autoComplete="new-password" required /></Field>
        <Field label="Confirmer le nouveau mot de passe"><Input type="password" name="repeat" minLength={12} maxLength={128} autoComplete="new-password" required /></Field>
        <Btn type="button" variant="ghost" onClick={() => { setChange(false); setMessage(""); }}>Annuler</Btn><Btn type="submit" loading={busy}>Enregistrer</Btn>
      </form> : <div className="mt-2 grid gap-1">
        <Btn variant="ghost" className="justify-start" onClick={() => { setChange(true); setMessage(""); }}><KeyRound className="size-4" /> Changer le mot de passe</Btn>
        <Btn variant="ghost" className="justify-start" loading={busy} onClick={signOut}><LogOut className="size-4" /> Se déconnecter</Btn>
      </div>}
      {message && <output className="mt-3 block text-sm text-gris">{message}</output>}
    </section>}
  </div>;
}
