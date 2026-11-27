import { createAccount } from "../src/api/account-service";

try {
  const result = await createAccount({ name: "Administration Somankidy", role: "admin", email: process.env.SOMANKIDY_ADMIN_EMAIL ?? "", password: process.env.SOMANKIDY_ADMIN_PASSWORD ?? "" }, true);
  console.log(result.created ? "Premier compte administrateur créé." : "Initialisation ignorée : des comptes existent déjà.");
} catch {
  console.error("Échec de l’initialisation. Vérifier l’e-mail, le mot de passe (12 à 128 caractères) et le schéma de la base.");
  process.exitCode = 1;
}
