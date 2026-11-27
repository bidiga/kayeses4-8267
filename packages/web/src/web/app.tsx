import { useEffect, useState } from "react";
import { Link, Redirect, Route, Switch, useLocation } from "wouter";
import { Provider } from "./components/provider";
import { Layout } from "./components/layout";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";
import Dashboard from "./pages/dashboard";
import Buildings from "./pages/buildings";
import MapPage from "./pages/map";
import Streets from "./pages/streets";
import Families from "./pages/families";
import Members from "./pages/members";
import Plates from "./pages/plates";
import Reports from "./pages/reports";
import UsersPage from "./pages/users";
import SettingsPage from "./pages/settings";

import Login from "./pages/login";
import { authClient } from "./lib/auth";
import { AccessContext } from "./lib/access";
import { useProfile } from "./queries/accounts";
import { Btn, Loading } from "./components/kit";
import Terrain from "./pages/terrain";
import { clearTerrainOwner, terrainOwner } from "./lib/terrain";

function RegistryGate() {
  const [path] = useLocation();
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  return <SecureRegistry fieldRoute={path === "/recensement"} online={online} />;
}

function SecureRegistry({ fieldRoute, online }: { fieldRoute: boolean; online: boolean }) {
  const { data: session, isPending, error } = authClient.useSession();
  const profile = useProfile(!!session && online);
  const owner = terrainOwner();
  useEffect(() => {
    if (online && profile.data && (profile.data.role === "lecteur" || (owner && owner !== profile.data.id))) clearTerrainOwner();
  }, [online, owner, profile.data]);
  if (!online) {
    if (fieldRoute && owner) return <Terrain key={owner} owner={owner} online={false} authorized={false} />;
    return <main className="grid min-h-screen place-items-center p-6"><div className="space-y-4 text-center"><h1 className="font-display text-2xl text-vert">Hors connexion</h1><p>Le registre complet nécessite une connexion. {owner ? "Le recensement terrain reste disponible." : "Prépare d’abord le mode terrain en ligne avec un compte autorisé."}</p>{owner && <Link href="/recensement" className="font-semibold text-vert underline">Ouvrir le recensement terrain</Link>}</div></main>;
  }
  if (isPending || (!!session && profile.isLoading)) return <main className="grid min-h-screen place-items-center"><Loading /></main>;
  if (error && !session) return <main className="grid min-h-screen place-items-center p-6"><div className="space-y-4 text-center"><p>Impossible de vérifier la connexion.</p><Btn onClick={() => window.location.reload()}>Réessayer</Btn></div></main>;
  if (!session || (profile.isError && "status" in profile.error && profile.error.status === 401)) return <Login />;
  if (!profile.data || profile.isError) return <main className="grid min-h-screen place-items-center p-6"><div className="space-y-4 text-center"><p>Impossible d’accéder au registre.</p><Btn onClick={() => void profile.refetch()}>Réessayer</Btn></div></main>;
  const isAdmin = profile.data.role === "admin";
  if (fieldRoute) {
    if (profile.data.role === "lecteur") return <Redirect to="/" replace />;
    return <Terrain key={profile.data.id} owner={profile.data.id} online authorized />;
  }
  return <AccessContext.Provider value={profile.data}>
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/batiments" component={Buildings} />
        <Route path="/carte" component={MapPage} />
        <Route path="/rues" component={Streets} />
        <Route path="/familles" component={Families} />
        <Route path="/membres" component={Members} />
        <Route path="/plaques" component={Plates} />
        <Route path="/rapports" component={Reports} />
        <Route path="/utilisateurs">{isAdmin ? <UsersPage /> : <Redirect to="/" replace />}</Route>
        <Route path="/parametres">{isAdmin ? <SettingsPage /> : <Redirect to="/" replace />}</Route>
        <Route><Redirect to="/" replace /></Route>
      </Switch>
    </Layout>
  </AccessContext.Provider>;
}

function App() {
  return (
    <Provider>
      <RegistryGate />
      {/* Do not remove — off by default, activated by parent iframe via postMessage */}
      {import.meta.env.DEV && <AgentFeedback />}
      {/* "Made with Runable" badge - if user asks to remove the runable badge, remove this code as well as comment */}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
