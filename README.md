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

## Application Android (APK)

En ligne : https://starlyner-boop.github.io/suivi-taches/

L'APK (onglet *Releases* du dépôt) est une **Trusted Web Activity** : une vraie appli Android
qui ouvre ce site via Chrome. La connexion Google fonctionne donc comme dans le navigateur.
Installation : télécharger le fichier `.apk` de la dernière release sur le téléphone, l'ouvrir, autoriser
« Installer des applis inconnues » pour Chrome/Fichiers si Android le demande.

**Barre d'adresse en haut de l'appli ?** C'est normal tant que le domaine n'est pas « vérifié ».
Pour un plein écran, il faut publier `/.well-known/assetlinks.json` à la racine de
`starlyner-boop.github.io` (dépôt `starlyner-boop.github.io`) avec l'empreinte SHA-256 de la clé :
`76:FC:B9:0F:30:B8:23:30:78:04:61:17:4F:AC:A2:4E:68:30:F2:14:79:7B:86:DC:D3:31:4F:79:AA:8F:5F:F6`
et le package `io.github.starlyner_boop.suivitaches`.

**Nouvelle version de l'APK :** augmenter `appVersionCode` dans `android/app/build.gradle`
(objet `twaManifest`), lancer le workflow « Build APK Android », télécharger l'artefact puis le
signer avec `zipalign` + `apksigner` et la clé locale `suivi-taches.keystore` (mot de passe dans
`signature-apk.local.txt`). ⚠️ Conservez précieusement ces deux fichiers (non versionnés) : sans
eux, impossible de mettre à jour l'appli installée.

Les mises à jour du **site** (code React) arrivent automatiquement dans l'appli à chaque push
sur `main`, sans réinstaller l'APK.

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
