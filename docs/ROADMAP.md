# FitQuest 1.0 — feuille de route

La [V1](https://github.com/AlexandreTheDwarf/fitquest/pull/1) a été [publiée sur GitHub Pages](https://github.com/AlexandreTheDwarf/fitquest/actions/runs/53112633432) le 1er janvier 2027. Les évolutions de la branche `feat/fitquest-v1` sont soumises à une nouvelle validation.

## P0 — Séances, sauvegardes et accès hors ligne

- [x] Quatre programmes, variantes de presse dans l’ordre choisi, tapis par défaut, marche libre ou par paliers, vélo, réglages facultatifs et séances partielles.
- [x] Échauffement et retour au calme guidés sur tapis, consignes réglables dans l’administration, départ du chrono sur la machine, interruption volontaire et saisie des mesures réelles.
- [x] 20 fiches de départ avec visuels visibles sans ouverture, recherche en français, en anglais ou par zone, réglages, précautions, alternatives, performances. Cinq photos vérifiées et [créditées](CREDITS.md). Les anciennes fiches et les ajouts personnels peuvent augmenter ce nombre.
- [x] Série à une main, charge libre, étape suivante, repos, pause confirmée et reprise. Alertes visuelles, notifications du tapis et vibration de repos selon les capacités de l’appareil.
- [x] Migration locale et sauvegardes de schémas 1 à 4, rejet d’entrées invalides, copie de secours, photos, test d’écriture bloquée ou en échec, conflit entre onglets et avertissement de fermeture.
- [x] Installation guidée, cache vérifiable et réparable, reprise après mise à jour et séance sans réseau. Les 25 fichiers préchargés représentent environ 1,68 Mo avant compression, données personnelles exclues.
- [x] Transition en local depuis le build de `main` au commit `784de90`, dans Chromium et WebKit. Vérification avec un profil fictif de la conservation de la clé d’origine, des soldes, des achats, des activités et d’un exercice personnalisé, puis export hors ligne.
- [x] Contrôles locaux de la V1 publiée avec npm ci, TypeScript, build Vite, 38 tests unitaires, 38 tests Chromium et 38 tests WebKit. Essais mobiles à 320 × 640, 360 × 800, 390 × 844 et 430 × 932. Vue large à 1366 × 900. Aucun changement de dépendance majeure. Deux avertissements Rollup concernent les commentaires de Zod.
- [x] Contrôle de l’enchaînement des workflows. Le build Pages dépend de la validation avec les deux moteurs, puis le déploiement dépend du build. Voir les [contrôles avant publication](RELEASE_CHECKLIST.md).

## P1 — Progression, historique et réglages

- [x] Avatar, cinq cadres, titres, six trophées, retour de fin de séance et prochains déblocages. Animations désactivables. [Simulation des prix](../README.md#combien-de-temps-pour-une-récompense) à trois et quatre jours par semaine.
- [x] Calendrier, bilans semaine et mois, mesures cardio, séries et répétitions, anciennes activités distinctes. Contrôle avec neuf séances fictives, données manquantes et anciennes activités.
- [x] Administration mobile et locale, filtres, réorganisation, ajouts, modifications et suppressions avec confirmation. Vérification des achats, photos, coûts et historiques.
- [x] Relecture des écrans principaux, contrôle des débordements horizontaux dans les parcours testés, navigation au clavier et réduction des animations. [Guide utilisateur](GUIDE.md) et procédure de récupération.

## À vérifier avant chaque mise à jour

- [ ] Vérifier les trois résultats GitHub Actions du SHA finalement retenu et la revue de la PR. Refaire le contrôle après toute modification.
- [ ] Faire reconnaître les machines à l’utilisatrice en salle et vérifier les consignes avec du personnel qualifié. En cas de douleur au dos, obtenir un avis professionnel avant de pratiquer.
- [ ] Tester sur téléphone réel l’installation, la saisie, le verrouillage, les alertes, la pause, la fermeture et la reprise en mode avion. Vérifier les comportements Android et iOS, les lecteurs d’écran et le sélecteur de fichiers.
- [ ] Sauvegarder la version en usage sur le téléphone. Contrôler après mise à jour la migration des données personnelles et la conservation des deux exports en lieu sûr.
- [ ] Obtenir l’accord explicite avant fusion et publication. Après publication autorisée, vérifier la PWA sur sa véritable origine avant d’annoncer la mise à jour.

## P2 — Suite possible

Compléter les photos selon les machines réellement utilisées, ajouter des programmes validés et de nouvelles options cosmétiques. Conserver le fonctionnement local et gratuit.
