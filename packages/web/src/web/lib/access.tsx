import { createContext, useContext } from "react";

export type Profile = { id: string; name: string; role: "admin" | "agent" | "lecteur" };
export const AccessContext = createContext<Profile | null>(null);
export function useAccess() {
  const profile = useContext(AccessContext);
  if (!profile) throw new Error("Profil indisponible");
  return { profile, isAdmin: profile.role === "admin", canEdit: profile.role !== "lecteur" };
}
