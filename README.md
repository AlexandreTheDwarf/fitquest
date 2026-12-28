# FitQuest

PWA de suivi sportif gamifiée, en français. MVP conçu pour un compte personnel.

## Démarrer en local

```bash
npm install
npm run dev
```

Puis ouvrir l'adresse affichée par Vite.

## Construire

```bash
npm run build
npm run preview
```

## Fonctionnalités actuelles

- Tableau de bord RPG, niveaux, XP et badges.
- Catalogue de machines/exercices modifiable depuis l'administration locale.
- Chronomètre de séance et minuteur de repos de 60 ou 90 secondes.
- Historique des activités avec date, durée, séries et répétitions.
- Boutique de récompenses avec une monnaie séparée de l'XP.
- Administration locale pour ajouter/supprimer des machines et récompenses.
- Sauvegarde automatique dans le navigateur.
- Manifeste PWA et service worker avec cache hors ligne de base.

## Publication

Le dépôt contient un workflow GitHub Pages dans `.github/workflows/deploy.yml`.
Après activation de **Settings → Pages → Build and deployment → GitHub Actions** dans le dépôt, chaque push sur `main` publiera automatiquement l'application. L'adresse attendue sera :

`https://alexandrethedwarf.github.io/fitquest/`

Le premier déploiement nécessite que GitHub Pages soit autorisé pour ce dépôt et que la source soit réglée sur GitHub Actions.

## Données et limites

- Les données sont stockées sur l'appareil via `localStorage`. Elles ne sont pas synchronisées entre appareils.
- L'administration est une interface locale, sans authentification : elle ne doit pas être considérée comme sécurisée.
- Le catalogue est un exemple technique, pas un programme médical. En cas de douleur au dos, faire valider les mouvements et les charges par un professionnel de santé et arrêter tout mouvement qui déclenche ou augmente une douleur.
- La compilation est contrôlée par GitHub Actions.

## Backend préparé

Le schéma Supabase et les règles de sécurité sont préparés dans `supabase/migrations/0001_initial_schema.sql`. La connexion n'est pas encore activée : voir [docs/BACKEND_SETUP.md](docs/BACKEND_SETUP.md). Les XP et pièces seront gérés par des fonctions SQL atomiques, avec isolation des données par utilisateur.

## Prochaines étapes

1. Activer GitHub Pages dans les paramètres du dépôt.
2. Créer le projet Supabase et fournir ses paramètres publics pour activer l'authentification et la synchronisation.
3. Protéger l'administration par un rôle.
4. Ajouter photos/fiches des machines et suivi des charges.
5. Compléter les tests d'installation PWA sur mobile.
