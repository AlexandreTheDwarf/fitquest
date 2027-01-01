# Vérifications de la version 1.0

## Revue de la candidate

- [ ] Dans [la PR à publier](https://github.com/AlexandreTheDwarf/fitquest/pulls), comparer le dernier commit de `feat/fitquest-v1` et le SHA des exécutions réussies. Les trois tâches attendues sont `build`, `mobile (chromium)` et `mobile (webkit)`. Si le code change, refaire les vérifications.
- [ ] Examiner les captures des deux moteurs, en particulier le petit écran, la presse, les cartes machines, la marche guidée, le bilan et la boutique. Les artefacts de CI expirent après sept jours.
- [ ] Vérifier que les fichiers à publier ne contiennent ni données réelles ni secret. Les jeux de tests restent dans `tests/`. Les cinq miniatures et les licences figurent dans les [crédits](CREDITS.md).
- [ ] Obtenir la validation du propriétaire et la revue demandée. Ne pas fusionner automatiquement.

Pour reproduire les tests, suivre le [README](../README.md#développement) dans une copie propre. Le workflow `ci.yml` s’exécute pour les PR vers `main`. Dans `deploy.yml`, la validation n’est éligible que sur `refs/heads/main`, le build attend cette validation et le déploiement attend le build. Cette dépendance contrôle GitHub Pages. Les règles de protection du dépôt sont gérées séparément.

## Téléphone utilisé en salle

Vérifier sur Android avec Chrome et sur iPhone avec Safari quand possible. Un test WebKit sous Linux ne valide pas les comportements système iOS.

- [ ] Sur une origine de test distincte, installer depuis le navigateur, lancer depuis l’icône, contrôler l’espace disponible et attendre « Prête hors ligne ».
- [ ] En mode avion, rouvrir FitQuest. Essayer de reconnaître les machines, ouvrir les photos et les quatre schémas de pieds. Faire vérifier le dossier, la course et les sécurités de la presse en salle. En cas de douleur au dos, obtenir un avis professionnel avant la pratique.
- [ ] Vérifier la lisibilité à une main, le clavier décimal, les zones de sécurité, le zoom, le contraste en salle et l’accessibilité avec TalkBack ou VoiceOver. Vérifier la préférence de réduction des animations.
- [ ] Vérifier les deux marches guidées avec un ancien profil en marche libre. Attendre avant de démarrer le tapis, vérifier le décompte, enregistrer une marche raccourcie et passer l’autre. Contrôler que les vitesses non saisies restent vides dans le bilan.
- [ ] Démarrer une série, passer en arrière-plan, verrouiller l’écran pendant le repos et vérifier le temps au retour. Tester la vibration si proposée. Faire de même avec un palier puis essayer le refus et l’autorisation des notifications et le maintien de l’écran allumé. Le système peut suspendre les alertes.
- [ ] Mettre en pause, attendre « Pause enregistrée », fermer, rouvrir hors ligne et reprendre. Vérifier les valeurs, le passage d’une étape et une fin partielle. Contrôler qu’une seconde séance du même jour ne double pas les gains.
- [ ] Avec des données fictives, ajouter une photo, exporter le JSON dans les fichiers du téléphone, modifier une valeur, annuler puis accepter un import et restaurer la copie de secours. Ne jamais joindre un export personnel à une issue ou à une PR.

## Changement de version autorisé ultérieurement

1. **Avant tout changement**, sur l’appareil d’origine, terminer ou consigner l’activité ouverte sur l’ancienne version, exporter le JSON et comparer XP, pièces, achats, exercices et activités. Conserver cette copie hors du navigateur.
2. Après approbation explicite uniquement, vérifier les contrôles du commit à fusionner, puis le déploiement Pages conditionné aux tests. Conserver la même origine et le chemin `/fitquest/`.
3. Fermer les autres onglets. Ouvrir en ligne, actualiser après confirmation d’enregistrement, contrôler les données puis créer un export de schéma 4. Ne pas importer automatiquement le vieux fichier par-dessus la migration.
4. Si les valeurs diffèrent, arrêter les saisies, exporter les deux états et consulter [la récupération](../README.md#restaurer-une-sauvegarde). Ne pas vider le site, désinstaller l’application ou utiliser des outils de nettoyage. Un retour à l’ancien code ne reconvertit pas IndexedDB en localStorage.
5. Contrôler la relance en mode avion depuis l’icône. Ne marquer la version publiée qu’après vérification.
