# FitQuest — Feuille de route de livraison 1.0

Objectif : une application sportive utilisable seule en salle, installable et hors ligne, sans compte ni frais récurrents. Date cible : lundi 4 janvier 2027. La branche candidate reste distincte de main jusqu'à validation. Les fonctionnalités ci-dessous sont considérées livrées uniquement lorsque les critères correspondants sont vérifiés.

## P0 — Bloquants de livraison

- [x] Quatre programmes guidés, tapis par défaut, alternatives, séances partielles, suivi des séries et du cardio.
- [x] Catalogue local de 20 fiches avec dessins et possibilité d'ajouter des photos privées.
- [x] Reprise de séance, timers basés sur le temps réel, IndexedDB, migration et import/export avec copie de secours.
- [x] RPG, boutique, bilan et administration locale.
- [x] CI reproductible : npm ci, build, Vitest, Playwright Chromium et WebKit aux deux tailles mobiles.
- [ ] Dernier commit : tous les tests verts (y compris recherche, choix réinitialisés et reprise après pause sauvegardée).
- [ ] Valider la reconnaissance des machines par l'utilisatrice. Remplacer les dessins insuffisants par des photos autorisées et stockées localement. Les dessins ne constituent pas une démonstration médicale.
- [ ] Vérifier les réglages et exercices avec un professionnel de santé en cas de douleur au dos ; aucune charge ni durée imposée.
- [ ] Test physique sur le téléphone utilisé : installation, navigation tactile, verrouillage, retour au premier plan, pause sauvegardée, fermeture et réouverture en mode avion.
- [ ] Export de la version actuelle, contrôle de migration (XP, pièces, historique, récompenses), export du nouveau format et restauration de secours.
- [ ] Revue et validation de la PR ; fusion autorisée seulement après contrôle des points ci-dessus.

## P1 — Finitions avant 1.0 si le temps le permet

- [ ] Clarifier le parcours d'installation et l'état de sauvegarde sur petit écran.
- [ ] Revoir les écrans en conditions de salle : accès rapide aux séries, repos, étape suivante, historique.
- [ ] Vérifier les états vides, les messages d'erreur, les contrastes et la navigation clavier.
- [ ] Vérifier le rythme des récompenses et la lisibilité des graphiques avec des données fictives.
- [ ] Vérifier la taille du cache, les crédits et l'absence de requêtes externes nécessaires à une séance.
- [ ] Documenter les limites du stockage local et la récupération.

## P2 — Après 1.0

Animations supplémentaires, nouveaux programmes validés, photos supplémentaires, personnalisation RPG plus poussée. Pas de synchronisation distante ni de service payant dans cette version.

## Publication

1. Vérifier la PR et ses tests sur le SHA exact à fusionner.
2. Exporter la sauvegarde existante avant changement de version.
3. Fusionner seulement avec accord explicite. Le déploiement doit attendre la réussite des tests.
4. Contrôler le déploiement, ouvrir la PWA sur le même appareil, vérifier la migration, exporter et tester hors ligne.
5. Marquer la version 1.0.0 seulement après ces vérifications.

En cas d'échec de migration, ne pas effacer le stockage : utiliser l'écran de récupération et le fichier exporté. Un retour à l'ancien code n'est pas une procédure de rétro-migration IndexedDB ; conserver les deux formats de sauvegarde.
