# FitQuest V1

[FitQuest sur GitHub Pages](https://alexandrethedwarf.github.io/fitquest/) est une application sportive en français, utilisable hors ligne après installation du cache. React, TypeScript et Vite produisent un site statique. Aucun compte, abonnement, serveur applicatif, secret ou service de synchronisation n’est nécessaire.

## Partir en séance

1. Dans **Séances**, choisis Fessiers, Jambes, Haut du corps ou Cardio. Déplie les fiches pour reconnaître le matériel, consulter les consignes, les alternatives et tes performances. Le catalogue permet aussi de commencer avec un seul exercice.
2. Démarre la séance. Pour les trois programmes de renforcement, la marche au début et à la fin est facultative. Toutes les étapes peuvent être passées.
3. Ajuste le nombre de séries avec les boutons − et +. Saisis les répétitions effectuées, la charge si tu veux, puis valide la série. Touche **Faite** pour corriger une saisie. Le repos peut démarrer automatiquement entre deux séries ou manuellement. Modifie sa durée en secondes.
4. Sur tapis ou vélo, laisse les minutes vides pour conserver le chronomètre ou saisis le temps du compteur. Les minutes décimales sont acceptées. Vitesse, distance et inclinaison sont facultatives.
5. Utilise **Pause** pour exclure une interruption de la durée. Le compteur de séance continue pendant le verrouillage, la fermeture ou le passage en arrière-plan si tu ne l’as pas suspendu. Le repos est une échéance réelle. Le temps restant est recalculé au retour, sans alarme système en arrière-plan.
6. Termine même si la séance est partielle. Seules les séries validées et les étapes cardio enregistrées comptent. Une séance vide peut être quittée sans gain ni ajout à l’historique.

**Précaution santé** — Les programmes sont des exemples modulables. Fais vérifier les réglages en salle. En cas de douleur au dos, demande l’avis d’un professionnel de santé avant de suivre un programme. Arrête tout mouvement qui déclenche ou augmente une douleur. La charge est toujours libre et reste vide au départ.

## Installer et utiliser hors ligne

- Ouvre l’application en HTTPS et attends **Prête hors ligne** en bas de page.
- Sur Android, utilise **Installer l’application** ou **Ajouter à l’écran d’accueil** dans le menu du navigateur.
- Sur iPhone, ouvre le site dans Safari, utilise **Partager** puis **Sur l’écran d’accueil**. Selon la version, active **Ouvrir comme app web**.
- Rouvre l’application installée en ligne une première fois et vérifie ta progression avant de couper le réseau. Les espaces de stockage du navigateur et d’une application installée peuvent être distincts. Transfère alors le JSON manuellement.
- Le stockage local peut être évincé par le système. Évite la navigation privée. Conserve une sauvegarde hors du navigateur.

## Mettre à jour sans perdre sa progression

### Sur le téléphone

1. Avant mise à jour, termine l’activité ouverte dans l’ancienne version. Elle conservait en mémoire les séries non enregistrées. Dans l’administration de l’ancienne version, choisis **Exporter ma sauvegarde** et conserve le fichier JSON.
2. Ferme les autres onglets FitQuest. Rouvre en ligne la même adresse, sur le même appareil et dans le même navigateur ou la même application installée. Ne désinstalle rien et ne vide aucune donnée du site.
3. Si **Mise à jour prête** apparaît, attends la fin de l’enregistrement puis touche **Actualiser**. Sinon, ferme et rouvre l’application pour laisser le nouveau service worker s’activer.
4. Au premier lancement sans état IndexedDB, FitQuest valide la clé locale `fitquest-state`, écrit le résultat dans IndexedDB, puis le relit et le compare. La clé d’origine est conservée. Après migration, les nouveaux enregistrements se font uniquement dans IndexedDB.
5. Vérifie les soldes, le catalogue, les achats et **Bilan → Tout → Anciennes activités**. Dans **Réglages → Sauvegardes**, exporte un nouveau fichier. Après **Prête hors ligne**, vérifie également la réouverture en mode avion.

### Restaurer une sauvegarde

- **Importer un fichier JSON** accepte le format actuel `FitQuest` de schéma 2, l’export de schéma 1 et les deux anciens états bruts connus du dépôt. Les versions inconnues, champs inattendus, identifiants en double, références de programme invalides et valeurs incohérentes sont refusés.
- L’import remplace le contenu local, séance ouverte comprise, après confirmation. La transaction IndexedDB place la version précédente dans une copie de secours avant le remplacement. **Restaurer la copie de secours** échange les deux versions. Une nouvelle restauration remplace la copie précédente.
- En cas d’erreur d’écriture, garde l’application ouverte, exporte immédiatement, vérifie l’espace libre puis réessaie. Une révision dépassée signale une modification dans un autre onglet et bloque l’écrasement. Exporte les données de l’onglet concerné avant de le recharger.
- Si le démarrage échoue, l’écran de récupération permet de télécharger le contenu brut accessible et de restaurer un fichier valide. Les fichiers contiennent l’historique et les éventuelles photos personnelles en clair. Garde-les dans un emplacement privé.

## Bilan et récompenses

**Bilan** présente le calendrier local, le nombre de séances, le temps total et un bilan du lundi au dimanche. Sélectionne une date pour consulter le détail et la semaine correspondante. Les graphiques montrent jusqu’à six mesures renseignées, avec les valeurs numériques. La charge affichée est la dernière saisie, jamais une recommandation.

Les anciennes versions consignaient des activités individuelles sans identifiant de séance. Elles restent consultables séparément. Leurs durées connues contribuent au temps total et leurs mesures explicites aux graphiques. Elles ne sont pas regroupées arbitrairement en séances. Seules les répétitions réelles connues sont comptées. Le tout premier format utilisait un seul solde et des identifiants d’achats sans date. La migration reprend ce solde pour les XP et les pièces et signale les anciens achats.

- Un niveau correspond à 250 XP. Le niveau de départ est 1.
- La première séance enregistrée du jour rapporte 75 XP et 40 pièces, dans la limite de quatre jours récompensés par semaine. Le troisième jour actif de la semaine apporte un bonus de 50 XP et 35 pièces.
- Une séance partielle donne les mêmes gains. Les charges, l’intensité, la durée et les séries supplémentaires n’augmentent pas les gains. Le repos ne fait perdre aucun acquis.
- Dans **Trophées**, personnalise le pseudo, l’avatar, le titre et les animations. Les titres se débloquent aux niveaux 1, 2, 3 et 5.
- Les échanges en **Boutique** dépensent uniquement les pièces et sont conservés dans l’historique. Les récompenses sont à organiser dans la vie réelle.

## Configuration et visuels

**Réglages → Administration** permet de modifier les exercices, leurs consignes, illustrations, séries, répétitions et temps de repos, de créer ou réordonner les programmes et de gérer les récompenses. Ces réglages sont locaux et accessibles à toute personne utilisant ce profil de navigateur. Modifier le catalogue laisse intacts l’historique et la séance en cours. Supprimer un exercice le retire des programmes concernés et supprime tout programme devenu vide, après confirmation.

Les schémas sont des repères pour identifier le matériel. Ils ne remplacent pas une démonstration par un professionnel. Les visuels, polices et crédits sont locaux. Voir [les crédits et licences](docs/CREDITS.md). Les exercices personnalisés importés des anciennes versions peuvent nécessiter de compléter le nom anglais, le réglage ou la photo.

## Développement

Utiliser Node.js 22 récent ou 24, avec npm.

```sh
npm ci
npm run dev
npm run typecheck
npm test
npm run build
npm run preview
```

Ouvrir le chemin `/fitquest/` sur le port indiqué. Le service worker est activé dans le build de production. Utiliser une origine distincte pour les tests afin de préserver les données personnelles.

Pour vérifier la version compilée dans Chromium, libérer le port 4173 puis lancer les commandes suivantes.

```sh
npx playwright install chromium
npm run test:mobile
```

Sur une machine avec Chromium installé, on peut utiliser `CHROMIUM_PATH=/usr/bin/chromium npm run test:mobile`. Les tests parcourent l’application à 360 × 800 et 390 × 844 et vérifient également la vue large. Chaque test dispose de son propre contexte de stockage. Les captures sont dans `test-results/` et restent hors du dépôt.

| Fichiers | Rôle |
| --- | --- |
| `src/App.tsx`, `src/components/`, `src/style.css` | Navigation, écrans mobiles, suivi et configuration |
| `src/domain/catalog.ts`, `model.ts` | Programmes de départ, types et validation Zod |
| `src/domain/workout.ts`, `progress.ts`, `stats.ts` | Séances, récompenses et statistiques |
| `src/services/storage.ts`, `useStorage.ts`, `backup.ts` | Migration, transactions IndexedDB, import et export |
| `scripts/cache.mjs`, `scripts/sw.js`, `src/services/useOffline.ts` | Cache de production versionné et activation des mises à jour |
| `tests/core.test.ts`, `tests/mobile.spec.ts` | Tests Vitest avec IndexedDB simulée et essais navigateur Playwright |

## Publication après validation

La branche de travail est `feat/fitquest-v1`. Une fois les tests et la revue validés, fusionner dans `main`. Le workflow GitHub Pages existant publie `dist/` sur un push vers `main`. Garder la base Vite `/fitquest/` et la même origine. Construire avec `npm run build` pour générer aussi `dist/sw.js`. Son cache contient tous les fichiers du build et change de nom lorsque leur contenu change. L’activation supprime uniquement les anciens caches de l’application et ne touche pas à IndexedDB.

Avant publication, compléter les essais sur appareils physiques Android et iOS, notamment l’installation, la reprise après verrouillage, la réouverture en mode avion et l’import depuis le sélecteur de fichiers.
