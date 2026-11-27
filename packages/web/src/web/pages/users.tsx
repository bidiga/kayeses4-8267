import { useState, type FormEvent } from "react";
import { Plus, Pencil, ShieldCheck } from "lucide-react";
import { PageHeader, Card, Btn, IconBtn, Drawer, Field, Input, Select, Table, Td, Loading, Empty, Badge } from "../components/kit";
import { useI18n } from "../lib/i18n";
import { useAccess, type Profile } from "../lib/access";
import { useAccounts, useAccountChanges } from "../queries/accounts";

type Form = { id?: string; name: string; role: Profile["role"]; email: string; active: boolean };
const roles = ["admin", "agent", "lecteur"] as const;
const blank: Form = { name: "", role: "agent", email: "", active: true };

export default function UsersPage() {
  const { t, l } = useI18n();
  const { profile } = useAccess();
  const list = useAccounts();
  const { create, update } = useAccountChanges();
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState("");
  const own = form?.id === profile.id;
  const show = (value: Form | null) => { setError(""); setForm(value); };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setError("");
    try {
      if (form.id) await update.mutateAsync({ id: form.id, name: form.name, role: form.role, active: form.active });
      else await create.mutateAsync({ name: form.name, email: form.email.trim().toLowerCase(), role: form.role, password: String(new FormData(event.currentTarget).get("password")) });
      show(null);
    } catch (err) {
      setError(err instanceof Error && "code" in err && err.code === "CONFLICT" ? "Cette adresse e-mail est déjà utilisée." : "Impossible d’enregistrer le compte. Vérifie les champs et tes droits.");
    }
  }
  return <div>
    <PageHeader title={t("users")} sub="Comptes et droits d’accès au registre" actions={<Btn onClick={() => show(blank)}><Plus className="size-4" /> Créer un compte</Btn>} />
    <Card>
      {list.isLoading ? <Loading /> : list.isError ? <p role="alert" className="p-5 text-terre">Impossible de charger les comptes.</p> : !list.data?.length ? <Empty text={t("noData")} /> : <Table head={[t("name"), "E-mail", t("role"), "État", ""]}>
        {list.data.map((a) => <tr key={a.id} className="hover:bg-beige/40">
          <Td><div className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-vert font-semibold text-or-2">{a.name[0]?.toUpperCase()}</span><div><p className="font-medium">{a.name}</p>{a.id === profile.id && <p className="text-xs text-gris">Ton compte</p>}</div></div></Td>
          <Td>{a.email}</Td><Td><Badge tone={a.role === "admin" ? "or" : a.role === "agent" ? "vert" : "gris"}>{a.role === "admin" && <ShieldCheck className="mr-1 size-3" />}{l("role", a.role)}</Badge></Td>
          <Td><Badge tone={a.active ? "vert" : "gris"}>{a.active ? "Actif" : "Désactivé"}</Badge></Td>
          <Td><IconBtn aria-label={`Modifier ${a.name}`} onClick={() => show({ ...a, role: roles.find((role) => role === a.role) ?? "lecteur" })}><Pencil className="size-4" /></IconBtn></Td>
        </tr>)}
      </Table>}
    </Card>
    <Drawer open={!!form} onClose={() => show(null)} title={form?.id ? "Modifier le compte" : "Créer un compte"}>
      {form && <form className="space-y-4" onSubmit={submit}>
        <Field label="Nom"><Input required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Adresse e-mail"><Input disabled={!!form.id} required type="email" maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label="Rôle"><Select disabled={own} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Profile["role"] })}>{roles.map((role) => <option key={role} value={role}>{l("role", role)}</option>)}</Select></Field>
        {form.id ? <Field label="État du compte"><Select disabled={own} value={form.active ? "active" : "inactive"} onChange={(e) => setForm({ ...form, active: e.target.value === "active" })}><option value="active">Actif</option><option value="inactive">Désactivé</option></Select></Field> : <>
          <Field label="Mot de passe initial (12 caractères min.)"><Input type="password" name="password" autoComplete="new-password" required minLength={12} maxLength={128} /></Field>
          <p className="text-sm text-gris">Transmets le mot de passe initial de façon sécurisée. La personne peut le changer depuis son profil.</p>
        </>}
        {own && <p className="text-sm text-gris">Ton rôle administrateur et ton accès ne peuvent pas être retirés depuis ton propre compte.</p>}
        {error && <p role="alert" className="text-sm text-terre">{error}</p>}
        <div className="flex justify-end gap-2"><Btn type="button" variant="ghost" onClick={() => show(null)}>Annuler</Btn><Btn type="submit" loading={create.isPending || update.isPending}>Enregistrer</Btn></div>
      </form>}
    </Drawer>
  </div>;
}
