# Remplacer le backend sans couper la recette

Cible : Vercel continue à servir `web/`. Le nouveau service est destiné au **web uniquement pour cette phase**. Il doit conserver PostgreSQL, les comptes et les droits d'accès. Ne modifier ni l’APK ni son URL, et conserver son backend actuel en service. Si les deux services partagent la base, vérifier que les schémas restent compatibles avec Android. La clé Gemini et le modèle restent des réglages globaux côté serveur, jamais dans le navigateur ni l'APK.

Le projet Supabase référencé dans `render.yaml` est `dkbaugvevfjcmhpqmosk`. Vérifier sa disponibilité et les données avant de le choisir comme cible. Ne pas utiliser un autre projet de l'organisation par défaut. Ne pas désactiver le backend actuel tant que le nouveau n'a pas passé la recette.

## Conditions de bascule

1. Vérifier la base et le bucket privé, sauvegarder les données si une migration est nécessaire, et vérifier la compatibilité des comptes existants.
2. Déployer le nouveau service sur une URL de test. Vérifier le contrat : `node scripts/check-backend-cutover.mjs https://URL-DE-TEST`.
3. Tester inscription, connexion d’un compte existant, communes et scan réel. Vérifier qu'une clé Gemini validée dans l'administration change le modèle utilisé pour tous, et qu'un utilisateur ne peut pas lire les scans d’un autre.
4. Vérifier que le backend actuel de l’APK répond toujours. Ne pas rediriger ses routes ni remplacer sa configuration Gemini pendant cette phase.
5. Modifier les destinations de `web/vercel.json` et publier le site. Garder le déploiement précédent disponible pour un retour arrière.
