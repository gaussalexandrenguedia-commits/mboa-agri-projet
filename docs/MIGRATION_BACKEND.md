# Remplacer le backend sans couper la recette

Cible : Vercel continue à servir `web/`. Le nouveau service doit être commun au web et à Android et conserver PostgreSQL, les comptes et les droits d'accès. La clé Gemini et le modèle restent des réglages globaux côté serveur, jamais dans le navigateur ni l'APK.

Le projet Supabase référencé dans `render.yaml` est `dkbaugvevfjcmhpqmosk`. Vérifier sa disponibilité et les données avant de le choisir comme cible. Ne pas utiliser un autre projet de l'organisation par défaut. Ne pas désactiver le backend actuel tant que le nouveau n'a pas passé la recette.

## Conditions de bascule

1. Vérifier la base et le bucket privé, sauvegarder les données si une migration est nécessaire, et vérifier la compatibilité des comptes existants.
2. Déployer le nouveau service sur une URL de test. Vérifier le contrat : `node scripts/check-backend-cutover.mjs https://URL-DE-TEST`.
3. Tester inscription, connexion d’un compte existant, communes et scan réel. Vérifier qu'une clé Gemini validée dans l'administration change le modèle utilisé pour tous, et qu'un utilisateur ne peut pas lire les scans d’un autre.
4. Vérifier les autres routes utilisées par l'APK avant de le basculer. Le script ne contrôle que le contrat minimum du web. Si le domaine FastAPI Cloud ne peut pas être conservé, publier un nouvel APK avec la nouvelle URL ; les anciens APK continuent d’utiliser l’ancienne tant qu’ils ne sont pas mis à jour.
5. Modifier les destinations de `web/vercel.json` et publier le site. Garder le déploiement précédent disponible pour un retour arrière.
