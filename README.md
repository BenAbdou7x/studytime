# StudyTime

Appli pour étudiants : fiches de révision avec quiz (répétition espacée), emploi du temps, cours rangés par matière et liste de devoirs. C'est une application web installable (PWA) : elle s'ouvre dans le navigateur et s'installe sur Android et iPhone.

## Lancer en local

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # version finale dans dist/
```

## Deux modes

- **Mode local** (par défaut) : pas de compte, les données restent dans le navigateur de l'appareil.
- **Mode compte** : crée un projet gratuit sur supabase.com, exécute `supabase/schema.sql` dans le SQL Editor, puis copie `.env.example` en `.env` et remplis `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`. L'appli demande alors une connexion par e-mail et mot de passe (désactive « Confirm email » dans Supabase › Authentication pour éviter la limite d'e-mails du plan gratuit), sauvegarde tout en ligne, et permet de créer ou rejoindre une classe avec un code pour partager fiches, cours, horaires et devoirs.

## Organisation

- `src/screens/` : un fichier par écran (Accueil, Fiches, Quiz, Horaires, Cours, Connexion)
- `src/lib/store.js` : stockage (local ou Supabase)
- `src/lib/useDB.js` : lecture et écriture des données dans l'appli
