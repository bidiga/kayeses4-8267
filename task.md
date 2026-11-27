# Somankidy — accès au registre
- Plan validé : e-mail et mot de passe uniquement, aucune inscription publique.
- Rôles : admin gère comptes, réglages et suppressions ; agent crée et modifie les fiches ; lecteur consulte.
- Ne pas toucher aux fiches existantes. Les anciennes fiches agents ne donnent pas de droits.
- Étapes : Better Auth et garde API ; installation du premier compte via commande privée ; interface adaptée aux rôles ; tests des refus et connexions ; livraison.
- Validé : 25 routes privées renvoient 401 sans session, permissions des trois rôles, désactivation des sessions, changement de mot de passe et déconnexion sur base de test isolée.
- Premier compte créé et testé dans le navigateur sur l’aperçu HTTPS. Les identifiants temporaires de provisionnement ont été retirés du fichier d’environnement après vérification.
- Pour une nouvelle base uniquement : `bun --env-file=../../.env tools/bootstrap-admin.ts` depuis `packages/web`, avec les deux variables de provisionnement définies de manière sécurisée. La commande ne crée rien si la base possède déjà des comptes.

# Recensement terrain
- Plan validé : site existant, préparation en ligne, GPS sans carte, équipement déjà autorisé, fiches persistantes par compte, transmission idempotente au retour du réseau avec l’écran ouvert.
- À vérifier : rechargement à froid hors ligne dans Chromium, GPS, synchronisation, unicité, séparation des comptes, production et aperçu HTTPS.
- Vérifié dans Chromium en format téléphone sur base de test isolée, avec position GPS simulée : saisie hors connexion, fermeture/réouverture, synchronisation automatique, rejeu sans doublon, refus d’un autre compte ou d’un lecteur. L’aperçu HTTPS recharge aussi la page hors réseau.
