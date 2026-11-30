# Remplacer le backend sans couper la recette

Cible : Vercel continue à servir `web/`. Le nouveau service est destiné au **web uniquement pour cette phase**. Il doit conserver PostgreSQL, les comptes et les droits d'accès. Ne modifier ni l’APK ni son URL, et conserver son backend actuel en service. Si les deux services partagent la base, vérifier que les schémas restent compatibles avec Android. La clé Gemini et le modèle restent des réglages globaux côté serveur, jamais dans le navigateur ni l'APK.

Le projet Supabase référencé dans `render.yaml` est `dkbaugvevfjcmhpqmosk`. Vérifier sa disponibilité et les données avant de le choisir comme cible. Ne pas utiliser un autre projet de l'organisation par défaut. Ne pas désactiver le backend actuel tant que le nouveau n'a pas passé la recette.

## Conditions de bascule

1. Vérifier la base et le bucket privé, sauvegarder les données si une migration est nécessaire, et vérifier la compatibilité des comptes existants.
2. Déployer le nouveau service sur une URL de test. Vérifier le contrat : `node scripts/check-backend-cutover.mjs https://URL-DE-TEST`.
3. Tester inscription, connexion d’un compte existant, communes et scan réel. Vérifier qu'une clé Gemini validée dans l'administration change le modèle utilisé pour tous, et qu'un utilisateur ne peut pas lire les scans d’un autre.
4. Vérifier que le backend actuel de l’APK répond toujours. Ne pas rediriger ses routes ni remplacer sa configuration Gemini pendant cette phase.
5. Modifier les destinations de `web/vercel.json` et publier le site. Garder le déploiement précédent disponible pour un retour arrière.

## Étape livrée : Gemini web indépendant

La fonction `supabase/functions/web-gemini/index.ts` lit à chaque scan la ligne globale `web_gemini_settings`. La migration dédiée ne touche ni aux comptes ni aux réglages Android. Les scans de cette première étape renvoient un résultat immédiat mais ne sont pas enregistrés dans l’historique. L’inscription, la connexion et la liste des communes continuent d’utiliser le backend existant ; sa validation de session est aussi utilisée par la fonction.

1. Dans les secrets des Edge Functions, définir `WEB_GEMINI_ADMIN_NAME` (`GAUSS` par défaut) et `WEB_GEMINI_ADMIN_TOKEN` (secret d’au moins 32 caractères).
2. Depuis un environnement authentifié, exécuter `supabase functions deploy web-gemini --project-ref dkbaugvevfjcmhpqmosk --no-verify-jwt`. La fonction admin vérifie le nom et le code, la fonction diagnostic valide le JWT FastAPI auprès du service existant ; le JWT Supabase de la passerelle n’est pas utilisé.
3. Dans un déploiement web de test, modifier uniquement les destinations `/api/admin/gemini` et `/api/scans/diagnose` de `web/vercel.json` vers `https://dkbaugvevfjcmhpqmosk.supabase.co/functions/v1/web-gemini/admin` et `https://dkbaugvevfjcmhpqmosk.supabase.co/functions/v1/web-gemini/diagnose`.
4. Enregistrer une clé valide via l’administration, puis faire un scan depuis deux comptes distincts avant de promouvoir ce déploiement. Ne pas modifier la configuration Android.
