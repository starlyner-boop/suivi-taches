# Mes tâches — application de suivi (React + Tailwind + Lucide)

Application web installable sur Android (PWA) : calendrier mois/semaine avec glisser-déposer,
statuts « Non traité / En cours / Traité », rapports graphiques, export/import JSON & CSV,
synchronisation bidirectionnelle avec Google Agenda. Fonctionne hors ligne ; les données restent
sur le téléphone (pensez à exporter régulièrement).

## Lancer sur le PC

```powershell
npm install
npm run dev
```
Puis ouvrir http://localhost:5173

## Installer sur votre téléphone Android

Une PWA s'installe depuis une adresse **HTTPS**. Le plus simple (gratuit) :

### Option A — Netlify Drop (2 minutes, sans compte Git)
1. `npm run build` → crée le dossier `dist`.
2. Ouvrir https://app.netlify.com/drop et y glisser le dossier `dist`.
3. Vous obtenez une adresse du type `https://xxxx.netlify.app`.

### Option B — GitHub Pages
Pousser le projet sur GitHub, puis publier le contenu de `dist` (ex. avec l'action
« Deploy static content to Pages »). `base: './'` est déjà configuré dans `vite.config.js`.

### Sur le téléphone
1. Ouvrir l'adresse HTTPS dans **Chrome**.
2. Menu ⋮ → **Ajouter à l'écran d'accueil** / **Installer l'application**.
3. L'icône « Tâches » apparaît : l'application s'ouvre en plein écran, même hors connexion.

## Activer la synchronisation Google Agenda (une seule fois)

1. https://console.cloud.google.com → créer un projet.
2. Activer **Google Calendar API**.
3. **Écran de consentement OAuth** → Externe → ajouter votre Gmail dans *Utilisateurs test*.
4. **Identifiants → Créer → ID client OAuth → Application Web**.
5. *Origines JavaScript autorisées* : l'adresse de votre site (ex. `https://xxxx.netlify.app`)
   et, pour tester sur PC, `http://localhost:5173`.
6. Dans l'appli : onglet **Données** → coller l'ID client → **Synchroniser maintenant**.

Fonctionnement : chaque tâche devient un événement de votre agenda principal (✅ traité,
⏳ en cours, couleur selon le statut). Les changements faits dans Google Agenda (titre, date,
heure, suppression) reviennent dans l'appli ; en cas de conflit, la modification la plus récente
l'emporte. Option : importer aussi vos autres événements Google comme tâches.

## Structure
- `src/components/CalendarView.jsx` — vues mois/semaine, glisser-déposer (souris + tactile)
- `src/components/TaskModal.jsx` — création / modification
- `src/components/Reports.jsx` — camembert, barres, évolution semaine/mois
- `src/components/DataView.jsx` — export/import, Google
- `src/lib/google.js` — synchronisation Google Agenda
- `src/lib/io.js` — JSON / CSV (séparateur « ; », compatible Excel FR)
