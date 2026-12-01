# Recette web MBOA AGRI

Déployer `web/` comme site statique Vercel. `vercel.json` relaie les routes nécessaires vers le FastAPI indiqué dans `PRODUCTION_URL.md`. Le compte et les diagnostics utilisent la même base que l’APK. Le web ne teste pas l’installation Android ni le mode hors ligne.

## Administration Gemini

Redéployer aussi FastAPI avec les changements de cette branche. Sur **l’hébergeur FastAPI** (pas sur Vercel), définir `GEMINI_ADMIN_NAME` (par défaut `GAUSS`), `GEMINI_ADMIN_TOKEN` avec un secret aléatoire de 32 caractères ou plus et `GEMINI_KEY_FILE` avec un chemin absolu sur un volume privé persistant, accessible au processus FastAPI (répertoire parent existant). Toutes les instances doivent partager ce volume. Sans ces deux réglages, la route admin refuse les modifications. Ne pas mettre ce fichier dans le dépôt ni dans un dossier servi publiquement.

Dans **Administration · Gemini**, saisir le nom et le code admin et la clé créée sur https://aistudio.google.com/apikey. Le backend effectue un appel Interactions, affiche la réponse et ne remplace la clé que si le test réussit. Sinon `GEMINI_API_KEY` reste utilisable comme valeur initiale, ou la clé précédemment enregistrée reste active. `GEMINI_MODEL` permet de choisir le modèle selon l’accès Google du projet. L’ancienne route de génération de texte utilise encore generateContent ; choisir un modèle compatible avec les deux API si elle est utilisée.

Test en ligne de commande depuis `backend/` avec les variables du serveur et ses dépendances installées : `python test_gemini_interactions.py`.

À chaque nouvelle clé saisie, le backend essaie `GEMINI_MODEL` en priorité. Si le modèle est refusé ou introuvable, il consulte les modèles proposés pour la nouvelle clé et essaie un nombre limité de candidats. Un test image + texte via Interactions confirme le modèle avant d'enregistrer ensemble la clé et le modèle. Si rien ne fonctionne, la configuration active reste inchangée. Cela ne contourne ni les quotas ni les restrictions d'accès de Google.

En développement privé uniquement, le code peut être court. En production, un code de moins de 32 caractères désactive la configuration admin. La sélection enregistrée est globale pour le web et Android, pas liée à un compte.
