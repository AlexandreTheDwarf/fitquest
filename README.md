# FitQuest

PWA de suivi sportif gamifiée, en français. Première version MVP pensée pour un compte personnel.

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

## Fonctionnalités du MVP

- Tableau de bord, niveaux et expérience (XP).
- Catalogue initial de machines/exercices.
- Chronomètre de séance et validation d'activité.
- Boutique de récompenses et administration locale des récompenses.
- Historique et badges.
- Sauvegarde locale dans le navigateur.
- Manifeste PWA et service worker minimal.

## À savoir

- Les données sont stockées sur l'appareil via `localStorage`. Elles ne sont pas encore synchronisées entre appareils et il n'y a pas encore de compte sécurisé.
- Le mode administration est volontairement simple pour ce prototype : il n'est pas protégé par authentification.
- Le catalogue et les indications sont des exemples génériques, pas un programme médical. En cas de douleur au dos, faire valider les mouvements et les charges par un professionnel de santé ; arrêter tout mouvement qui déclenche ou augmente une douleur.

## Prochaines étapes

1. Ajouter une authentification et une base de données (par exemple Supabase).
2. Protéger l'administration par un rôle.
3. Enrichir les fiches machines avec consignes, médias et historique de charges.
4. Ajouter une vraie gestion des séances, des temps de repos et des récompenses validées.
5. Compléter les icônes PWA et les tests sur mobile.