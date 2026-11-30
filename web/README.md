# Recette web MBOA AGRI

Déployer `web/` comme site statique Vercel. `vercel.json` relaie les routes nécessaires vers le FastAPI indiqué dans `PRODUCTION_URL.md`. Le compte et les diagnostics utilisent la même base que l’APK. Le web ne teste pas l’installation Android ni le mode hors ligne.

## Administration Gemini

Redéployer aussi FastAPI avec les changements de cette branche. Sur **l’hébergeur FastAPI** (pas sur Vercel), définir `GEMINI_ADMIN_TOKEN` avec un secret aléatoire de 32 caractères ou plus et `GEMINI_KEY_FILE` avec un chemin absolu sur un volume privé persistant, accessible au processus FastAPI (répertoire parent existant). Toutes les instances doivent partager ce volume. Sans ces deux réglages, la route admin refuse les modifications. Ne pas mettre ce fichier dans le dépôt ni dans un dossier servi publiquement.

Dans **Administration · Gemini**, saisir le code admin et la clé créée sur https://aistudio.google.com/apikey. Le backend effectue un appel Interactions, affiche la réponse et ne remplace la clé que si le test réussit. Sinon `GEMINI_API_KEY` reste utilisable comme valeur initiale, ou la clé précédemment enregistrée reste active. `GEMINI_MODEL` permet de choisir le modèle selon l’accès Google du projet. L’ancienne route de génération de texte utilise encore generateContent ; choisir un modèle compatible avec les deux API si elle est utilisée.

Test en ligne de commande depuis `backend/` avec les variables du serveur et ses dépendances installées : `python test_gemini_interactions.py`.
