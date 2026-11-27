import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { Btn, Field, Input, Logo } from "../components/kit";
import { authClient } from "../lib/auth";

export default function Login() {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const { error } = await authClient.signIn.email({ email: String(data.get("email")).trim().toLowerCase(), password: String(data.get("password")), rememberMe: false });
      if (error) {
        setError(error.status === 429 ? "Trop de tentatives. Réessaie dans une minute." : error.status >= 500 ? "Le service de connexion est indisponible." : "E-mail ou mot de passe incorrect, ou compte désactivé.");
      } else {
        window.location.replace(window.location.pathname === "/recensement" ? "/recensement" : "/");
      }
    } catch {
      setError("Connexion au serveur impossible. Réessaie dans un instant.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[0.95fr_1.05fr]">
      <section className="relative flex min-h-[230px] flex-col justify-between overflow-hidden bg-vert px-7 py-8 text-blanc sm:px-12 lg:min-h-screen lg:px-[9%] lg:py-12">
        <div className="bogolan pointer-events-none absolute inset-0 opacity-45" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-vert-deep/90 via-transparent to-vert-deep/30" />
        <div className="relative flex items-center gap-3"><Logo light size={44} /><div><p className="font-display text-2xl leading-none">Somankidy</p><p className="mt-1 text-[10px] font-semibold uppercase tracking-[.2em] text-or-2">Gestion du village · Mali</p></div></div>
        <div className="relative mt-10 max-w-lg lg:mt-0">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.2em] text-or-2"><span className="h-px w-7 bg-or" /> Cercle de Kayes</div>
          <p className="font-display text-3xl leading-tight sm:text-5xl xl:text-6xl">Le registre de Somankidy</p>
          <p className="mt-3 hidden max-w-sm text-base text-blanc/80 lg:block">Bâtiments, rues et familles du village, réunis dans un espace de travail réservé aux personnes autorisées.</p>
        </div>
        <div className="relative hidden items-center gap-2 text-sm text-blanc/75 lg:flex"><ShieldCheck className="size-4 text-or-2" /> Accès réservé aux comptes autorisés</div>
        <div className="stripe-or absolute inset-x-0 bottom-0 h-1.5" />
      </section>
      <section className="flex items-center justify-center px-5 py-8 sm:p-12 lg:py-16">
        <div className="w-full max-w-md rounded-3xl border border-sable bg-blanc p-6 shadow-[0_18px_60px_#1438200d] sm:p-10">
          <div className="mb-5 grid size-12 place-items-center rounded-2xl border border-sable bg-beige text-vert"><LockKeyhole className="size-5" /></div>
          <h1 className="font-display text-3xl font-semibold text-vert sm:text-4xl">Connexion</h1>
          <p className="mt-2 text-sm text-gris">Identifie-toi pour accéder au tableau de bord.</p>
          <form className="mt-7 space-y-4" onSubmit={submit}>
            <Field label="Adresse e-mail"><Input name="email" type="email" autoComplete="username" placeholder="nom@exemple.fr" required /></Field>
            <div className="relative">
              <Field label="Mot de passe"><Input className="pr-12" name="password" type={show ? "text" : "password"} autoComplete="current-password" required /></Field>
              <button type="button" aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"} className="absolute bottom-0 right-1 grid size-10 place-items-center rounded-xl text-gris hover:text-vert" onClick={() => setShow(!show)}>{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
            </div>
            {error && <p role="alert" className="rounded-xl bg-terre/10 p-3 text-sm text-[#873a21]">{error}</p>}
            <Btn type="submit" className="w-full" loading={busy}>Se connecter <ArrowRight className="ml-auto size-4" /></Btn>
          </form>
          <p className="mt-6 border-t border-sable pt-4 text-sm text-gris">Un problème d’accès ? Contacte l’administrateur du registre.</p>
          {window.self !== window.top && <a className="mt-2 inline-block text-sm text-vert underline" href={window.location.origin} target="_blank" rel="noreferrer">Ouvrir dans un nouvel onglet</a>}
        </div>
      </section>
    </main>
  );
}
