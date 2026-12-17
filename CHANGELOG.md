# Changelog
Tous les changements notables apportés à ce projet seront documentés dans ce fichier.

Le format est basé sur [Keep a Changelog](https://keepachangelog.com/fr/1.0.0/),
et ce projet adhère au [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

- **Onglets de chapitres colorés (`ApprentissageCoursListPage.vue`, `_learning-components.scss`)** : attribution de la couleur Ionic de chaque chapitre (`chapitre_couleur`, repli sur `primary`) aux onglets de la section *Méthode EEF* dans *Cours & Parcours* via classes `.chapter-color-*` (fond teinté et bordure colorée au repos, couleur pleine à l'état actif, compatible clair/sombre et iOS/MD).
- **Icônes PWA EEA (`pwa/eea.html`)** : préfixage par `/` des balises `<link rel="icon">` et `<link rel="apple-touch-icon">` (`/assets/icon/icon-eea-192.png`, `/assets/icon/apple-touch-icon-eea.png`) afin que Vite préfixe `base: '/__EEA_ASSETS_BASE__/'` et que `Plugin::serve_eea_shell()` résolve leurs URLs sur `/eea/` (correction des 404).
- **Navigation par onglets EEA persistante & refonte des tuiles Profil (`router/eea.ts`, `EeaTabsPage.vue`, `EeaProfilesPage.vue`, `EeaSyncPage.vue`, `eeaProfileUtils.ts`, `_eea-components.scss`)** :
  - Rattachement de `/profiles` et `/sync` sous `EeaTabsPage.vue` (route parente `/`) afin de maintenir la barre d'onglets visible sur les 3 onglets (*Apprentissage*, *Profil*, *Synchro*), conservation du profil actif au clic sur l'onglet Profil (retour instantané en cas de missclick), suppression du bouton retour de `EeaSyncPage.vue` et des contrôles redondants dans `EeaProfilesPage.vue`.
  - Refonte de `EeaProfilesPage.vue` en grille responsive 2/3/4 colonnes (`max-width: 1040px`) avec recherche insensible aux accents (`includesNormalized`), tri alphabétique « Prénom, NOM », tuiles verticales enfant (médaillon pièce d'échecs, Prénom, initiales du nom avec repli sur le nom complet tronqué uniquement en cas d'homonymie `(prénom, initiales)`, pastille de progression discrète et mise en évidence du profil actif).
- **Avatars pièce d'échecs personnalisables & synchronisation PWA ↔ EEA (`MemberAvatarBadge.vue`, `MemberAvatarModal.vue`, `EeaAvatarModal.vue`, `memberAvatar.ts`, `db.ts`, `eeaSession.ts`, `SyncEngine.ts`, `auth.ts`, `ProfilePage.vue`, `SelectPersonPage.vue`, `TabsPage.vue`, `ApprentissageHubPage.vue`, `_public-components.scss`, `eeaProfileUtils.spec.ts`, `memberAvatarStore.spec.ts`)** :
  - Composants partagés `MemberAvatarBadge` et `MemberAvatarModal` (6 pièces × blanc/noir, 10 couleurs de pastille, 10 styles `eg-chessboard`, repli déterministe par `memberId`).
  - Personnalisation depuis le Hub Apprentissage en EEA (stockage Dexie + push/pull rétro-compatible via `POST /roi/v1/profiles/avatar` et `GET /roi/v1/progression?scope=device`) et depuis le médaillon cliquable de `ProfilePage.vue` en PWA principale (`useMemberAvatarStore` sur `GET`/`POST /roi/v1/profiles/avatar` en JWT), avec affichage par adhérent sur `ProfilePage.vue` (en-tête + Membres associés), `SelectPersonPage.vue`, `TabsPage.vue` et l'onglet Profil de `EeaTabsPage.vue`.
- **PWA Autonome Hors-Ligne `EEA` (École d'Échecs Autonome) — Architecture Multi-build, IndexedDB & Synchronisation Manuelle** :
  - **Abstraction `LearningDataProvider` (`LearningDataProvider.ts`, `OnlineRestProvider.ts`, `OfflineIndexedDbProvider.ts`, `apprentissage.ts`, `chess.ts`, `useLearningNavigation.ts`)** : découplage complet de l'accès aux données d'apprentissage et de parties hors des vues partagées (`ApprentissageHubPage.vue`, `ApprentissageCoursListPage.vue`, `CoursPage.vue`, `ContenuPage.vue`, `PlayPage.vue`, `AnalysisPage.vue`, `usePlayGame.ts`), sans régression sur `dame-pwa`. Contournement local non-bloquant des vidéos hors-ligne (`skipVideoLocally`).
  - **Base Locale & Sécurité (`db.ts`, `pinCrypto.ts`, `eeaSession.ts`)** : intégration de `dexie` (`roi_learning_offline_db` : `device_meta`, `profiles`, `courses`, `contents`, `sync_outbox_progress`, `local_games`), hachage du code PIN entraîneur via Web Crypto `PBKDF2-SHA256` (100 000 itérations, avec repli HTTP local de dev), auto-verrouillage d'inactivité en Mode Club, diagnostic `StorageManager` et garde iOS `standalone`.
  - **Synchronisation Manuelle en 2 Phases (`SyncEngine.ts`, `mediaCache.ts`)** : activation via identifiants WP (`encodeBase64Utf8`) ou code d'appairage Club, prévisualisation manifeste dry-run (`GET /roi/v1/devices/manifest`), envoi batch (`POST /progression`, `POST /games`), bascule Service Worker avec reprise post-reload (`roi_learn_resume_sync`), pull delta, cache images dédié `roi-lesson-media-v1` avec garbage collection, gestion des révocations `403`, tri hiérarchique strict (`sortIndex` / `Niveau → Chapitre → Ordre`) et filtrage local des cours restreints.
  - **Interface & Navigation `EEA` (`EeaApp.vue`, `eea-main.ts`, `router/eea.ts`, `EeaTabsPage.vue`, `EeaActivationPage.vue`, `EeaProfilesPage.vue`, `EeaSyncPage.vue`, `EeaPinModal.vue`, `_eea-components.scss`)** : barre d'onglets dédiée à 3 boutons (*Apprentissage*, *Élève*, *Synchro*) masquée sur `/apprendre/contenu/`.
  - **Multi-build Vite, Routage WordPress & Packaging (`eea.html`, `vite.eea.config.ts`, `authEeaStub.ts`, `stockfish.ts`, `Plugin.php`, `package.json`, `scripts/package.cjs`, `scripts/version-sync.cjs`, `.gitignore`, `.distignore`, `eslint.config.js`)** : build dédié `pwa/dist-eea/` avec précaching Stockfish WASM, `registerType: 'prompt'`, `renderBuiltUrl` + `window.__EEA_ASSETS_BASE__`, icônes EEA transparentes, routage PHP `/eea/` (filtrable via `dame_pwa_eea_slug`) et double build dans l'archive ZIP.
  - **Tests & Documentation (`pinCrypto.spec.ts`, `OfflineIndexedDbProvider.spec.ts`, `SyncEngine.spec.ts`, `README.md`, `USING.md`, `docs/design-learning-offline-pwa.md`)** : couverture unitaire complète avec `fake-indexeddb`.
- **Contrôle d'Accès Apprentissage par Profil Actif & Mode Accès Libre Admin (`auth.ts`, `identitiesService.ts`, `apprentissage.ts`, `ApprentissageCoursListPage.vue`, `_learning-components.scss`)** :
  - **Réconciliation & Gardes par Profil (`identitiesService.ts`, `auth.ts`, `apprentissage.ts`)** : réconciliation automatique de `selectedIdentity` au rafraîchissement de `/dame/v1/my-identities` (bascule d'un `wp_virtual` obsolète vers le profil `member_*` actif), ajout de `isFreeAccessAdmin`, `isSelectedIdentityActiveMember`, `canAccessApprentissageExercises`, `activeMemberIdentities` et `isFreeAccessMode` (déverrouillage complet en mémoire sans appels `GET`/`POST /roi/v1/progression` pour les admins non rattachés, blocage des requêtes pour `rep_*` et adhérents inactifs).
  - **Interface, Tests & Documentation (`ApprentissageCoursListPage.vue`, `_learning-components.scss`, `authStore.spec.ts`, `apprentissageStore.spec.ts`, `AGENTS.md`, `README.md`, `USING.md`, `docs/design-learning-offline-pwa.md`)** : bannière informative de mode accès libre, carte de blocage avec bascule 1-clic vers les profils actifs, et couverture unitaire Vitest complète.

## [1.14.8] - 2026-11-29

- **Déconnexion PWA (`auth.ts`, `authStore.spec.ts`) — Suppression des erreurs `401` et réactivité de `isAuthenticated`** :
  - Retrait du repli non réactif `|| jwtSdk.isAuthenticated()` dans le `computed` `isAuthenticated` d'`auth.ts`, qui maintenait l'état connecté bloqué à `true` en mémoire après la suppression du jeton dans `localStorage` (empêchant l'affichage du bouton *Se connecter* sur `ProfilePage.vue`).
  - Coupure immédiate de `isAuthState.value = false` et `token.value = ''` avant `queryClient.clear()` dans `clearLocalSessionState()` et avant `await jwtSdk.logout()` dans `logout()`, avec nettoyage garanti du cache et du stockage (`dame:jwt`, `dame:refresh_token`) dans `finally` avant `router.push('/tabs/home')`.

## [1.14.7] - 2026-11-29

- **Accueil Public — Ouverture en vue 1/3–2/3 sur ordinateur (`PublicHomePage.vue`, `LeClubPage.vue`, `ActualitesSegmentView.vue`, `AgendaSegmentView.vue`, `BenevolatSegmentView.vue`)** :
  - Redirection depuis `PublicHomePage.vue` vers `/tabs/agenda?tab=...&id=...` lorsque `isTabletLandscape` est actif (actualités, événements de l'agenda et appels à bénévoles hors mode admin).
  - Lecture des paramètres `tab` et `id` dans `LeClubPage.vue` avec bascule automatique de l'agenda en mode liste, transmission de `initialSelectedId` aux segments et réinitialisation dans `onIonViewDidLeave`.
  - Pré-sélection de l'élément ciblé dans `ActualitesSegmentView.vue`, `AgendaSegmentView.vue` (avec défilement sur l'item) et `BenevolatSegmentView.vue` dès que les données sont disponibles.

- **Navigation par onglets (`TabsPage.vue`) — Correction erreur `Tab with id: "undefined"`** :
  - Restauration de l'attribut `href` sur les `<ion-tab-button>` et passage de `handleTabClick` en phase de capture (`@click.capture`) afin d'éviter le déclenchement interne d'`ionTabButtonClick` avant `ionRouter.navigate(..., 'root', 'replace')`.

- **Onglet Tournois (`LeClub`) & colonnes Gutenberg (`TournoisSegmentView.vue`, `_shared.scss`)** :
  - Ajout de `:detail="false"` sur les éléments `<ion-item button>` de la liste des tournois dans `TournoisSegmentView.vue` afin de supprimer le double chevron `>` généré par Ionic.
  - Masquage des colonnes Gutenberg vides ou ne contenant qu'un spacer (`.wp-block-stackable-spacer:only-child`, `.wp-block-spacer:only-child`) dans `_shared.scss` afin d'éviter une zone vide sur la droite et d'étendre la colonne principale sur toute la largeur.

- **Type 9 (Parkour) — Interdiction des cases déjà occupées (`parcoursVariants.ts`, `ParcoursViewer.vue`, `TypeParcours.spec.ts`, `README.md`, `USING.md`)** :
  - Ajout de `validateOccupiedSquare()` dans `parcoursVariants.ts` (via `parseFenPieces` et `fenBeforeMove`) pour interdire de déplacer une pièce sur une case déjà occupée (alliée ou adverse) dans les variantes `standard`, `stealth` et `developpement`, tout en préservant la capture de pièces adverses dans `pacman`.
  - Suivi de la position courante `currentFen` dans `ParcoursViewer.vue` avant chaque coup afin de valider les déplacements multi-coups (y compris le retour à la case de départ en mode boucle).

- **Type 6 (Associ'Plan) — Passage obligatoire par le PGN du dernier plan (`TypeAssociPlan.vue`, `TypeAssociPlan.spec.ts`)** :
  - Remplacement de `:isSolved="phase === 'preview'"` par `:isSolved="false"` + `:showActionButtonWhenUnsolved="phase === 'preview'"` et `@action="startPgnPhase"` sur `SeriesCardFooter` afin d'empêcher `isFinalCompleted` de valider prématurément l'exercice sur le dernier plan avant le visionnage complet de son PGN.

## [1.14.6] - 2026-11-29

- **Types 7 (La Marche du Héros) & 11 (Class'échecs) — Glisser-déposer visuel avec tuile flottante et réorganisation en direct (`useBoardDragReorder.ts`, `OrderViewer.vue`, `TypeMarcheHeros.vue`, `_learning-components.scss`, `README.md`, `USING.md`)** :
  - Détection géométrique des emplacements initiaux de la grille (`slotRects`, avec repli `document.elementFromPoint` sous JSDOM) permettant d'insérer à n'importe quelle position (y compris avant la première tuile) sans oscillation pendant les transitions.
  - Ajout d'une tuile flottante téléportée sur `body` (`.learning-board-card--floating`) suivant le pointeur en temps réel et affichant son numéro cible dynamique dans le badge.
  - Réorganisation fluide en direct des autres cartes via `<TransitionGroup name="board-reorder">` autour d'un emplacement fantôme en pointillés (`.is-drag-placeholder`), sans déclencher la validation avant le relâchement.

- **Page Profil & Personnalisation de l'échiquier sur ordinateur (`ProfilePage.vue`, `ChessThemeCustomizer.vue`, `_public-components.scss`)** :
  - Passage en grille 2 colonnes sur ordinateur (`>= 992px`, `max-width: 1120px`) avec en-tête compact horizontal, panneaux d'identité/administration/système à gauche et panneau de personnalisation sticky à droite ; centrage de l'état non connecté (`max-width: 500px`).
  - Dépliage automatique de `ChessThemeCustomizer.vue` sur ordinateur (`>= 992px`), prévisualisation de l'échiquier plafonnée à `max-width: 340px`, et affichage de 5 lignes visibles (`180px`) dans les rouleaux sans modifier la vue mobile.
  - Correction de la molette souris (`@wheel.prevent` par pas unitaire `±1` avec accumulation) et du clic direct sur les éléments des rouleaux (`selectWheelIndex` protégé contre l'interruption du défilement fluide).

- **Navigation Apprentissage & Pile Back (`router/index.ts`, `TabsPage.vue`, `CoursPage.vue`, `ContenuPage.vue`, `ApprentissageCoursListPage.vue`)** :
  - Rattachement des contenus pédagogiques (`ContenuPage.vue`) sous `/tabs/apprentissage/contenu/:id` (avec redirection rétrocompatible depuis `/contenu/:id`) afin d'unifier toute la navigation Apprentissage dans un seul `IonRouterOutlet`.
  - Réinitialisation de la pile de navigation (`ionRouter.navigate(targetPath, 'root', 'replace')`) sans attribut `href` sur les `<ion-tab-button>` dans `TabsPage.vue`, supprimant le flash visuel lors du retour sur l'onglet Apprentissage et garantissant l'absence de bouton Back sur les écrans racines des onglets.
  - Masquage automatique de `<ion-tab-bar>` sur `/tabs/apprentissage/contenu/:id` (`v-show="!isContenuPage"`) pour préserver l'espace vertical plein écran des exercices, leçons et vidéos.
  - Ajout d'un bouton `libraryOutline` (*Cours & Parcours*) en haut à droite de `CoursPage.vue`, réassignation des boutons d'en-tête de `ContenuPage.vue` (`listOutline` → *Liste du cours* à gauche de `libraryOutline` → *Cours & Parcours*) avec navigation `replace` (`ionRouter.navigate(..., 'back', 'replace')`) sur les retours hiérarchiques, et suppression des `<ion-back-button>` redondants sur `ApprentissageCoursListPage.vue`, `CoursPage.vue` et `ContenuPage.vue`.

- **Footer des séries (`SeriesCardFooter.vue`, `_shared.scss`, `TypeParcours.vue`, `OrderViewer.vue`, `CapOuPasCapViewer.vue`, `SeriesCardFooter.spec.ts`) — Texte d'attente centré & bouton `RAZ` de réinitialisation d'étape** :
  - Centrage de l'indication d'attente (`.pending-hint-centered`) entre le badge d'étape et la zone d'action tant que la carte courante n'est pas résolue.
  - Ajout de la prop `showReset` et de l'événement `@reset` affichant un bouton contour neutre `RAZ` (`color="medium"`, icône `refresh`) à droite du footer pour remettre à zéro l'étape courante sans perdre la progression de la série.
  - Activation sur le Type 9 (*Parkour*, hors variante `traces`), le Type 11 (*Class'échecs* / `OrderViewer`) et les variantes interactives sur échiquier du Type 14 (*Cap ou pas Cap ?* : `clic`, `move`, `setup`).

- **Type 14 (Cap ou pas Cap) — Dédoublonnage du commentaire PGN du premier coup (`CapOuPasCapViewer.vue`, `TypeCapOuPasCap.spec.ts`)** :
  - Exclusion du coup principal (`idx === 0`) lors de la collecte des commentaires sur les variantes du premier coup (`game.moves.children`) afin d'éviter qu'un commentaire attaché au premier coup (ex. `1... d4 { ... }`) soit ajouté une seconde fois lors du parcours de la ligne principale.

## [1.14.5] - 2026-11-28

- **Type 7 (La Marche du Héros) — Conteneur échiquier du replay post-résolution (`TypeMarcheHeros.vue`)** :
  - Encapsulation du composant `<Chessboard>` affiché lors de l'animation de replay (`showResolutionReplay`) dans un conteneur `.chessboard-container` afin de restaurer son dimensionnement et son centrage sur ordinateur.

## [1.14.4] - 2026-11-28

- **Type 15 (Le Jugement Final) — Visualisation obligatoire du PGN avant validation (`JugementFinalViewer.vue`, `JugementFinalViewer.spec.ts`)** :
  - Désactivation du bouton de fin/validation dans `SeriesCardFooter` tant que l'élève n'a pas déroulé le PGN d'explication jusqu'au bout (`@finished` sur `PgnViewer`), différant ainsi la validation de l'exercice, les confettis/fireworks et le passage à l'exercice suivant après la lecture du PGN.

- **Type 15 (Le Jugement Final) — Visualisation obligatoire du PGN avant validation (`JugementFinalViewer.vue`, `JugementFinalViewer.spec.ts`)** :
  - Désactivation du bouton de fin/validation dans `SeriesCardFooter` tant que l'élève n'a pas déroulé le PGN d'explication jusqu'au bout (`@finished` sur `PgnViewer`), différant ainsi la validation de l'exercice, les confettis/fireworks et le passage à l'exercice suivant après la lecture du PGN.

- **Leçons (`roi_lecon`) & Échiquier (`Chessboard.vue`, `LeconReader.vue`, `sanitize.ts`, `README.md`, `USING.md`) — Affichage initial des `shapes` et alignement contrat `roi/diagramme`** :
  - Application des `shapes` (`api.setShapes(props.shapes)`) dans `handleBoardCreated` et après `setPosition()` dans le `watch` sur `props.fen` de `Chessboard.vue` afin d'afficher flèches et cercles dès le montage initial.
  - Mise en conformité de `LeconReader.vue` et `sanitize.ts` avec le contrat HTML `roi/diagramme` : ajout des sélecteurs `.wp-block-roi-diagramme` et `.chessboard-block`, autorisation de l'attribut `data-wp-context` dans DOMPurify et repli sur `data-wp-context` / FEN initial par défaut.

- **Type 5 (Posi'Plan) — Jeu direct sur l'échiquier sur les phases QCM (`TypePosiPlan.vue`, `TypePosiPlan.spec.ts`, `USING.md`, `TDD-exercices-et-formats-fen-pgn.md`)** :
  - Suppression des panneaux de 3 boutons de choix sur le choix initial (`initial_choice`) et sur les sous-étapes `qcm` de la branche principale afin de jouer le coup directement sur l'échiquier (`@move`), avec bascule automatique en exploration de variante si une variante alternative est jouée au départ et réinitialisation de la position sur erreur ou coup hors propositions, aligné sur les Types 4 et 13.
  - Préservation et redessin explicite des flèches/formes (`initialShapes` avec repli sur `cfg.shapes` et `stage.shapes`) via `setPreserveShapesOnPositionChange(true)` et `redraw(true)` à l'initialisation des échiquiers `initial_choice` et `qcm`.

- **Type 9 (Parkour) — Renommage des libellés et de la documentation (`TypeParcours.vue`, `ParcoursViewer.vue`, `parcoursVariants.ts`, `TypeParcours.spec.ts`, `README.md`, `USING.md`, `TDD-exercices-et-formats-fen-pgn.md`)** :
  - Renommage des libellés utilisateur de « Parcours » vers « Parkour » (`Parkour X / Y`, `Parkour suivant`, `Parkour réussi !`, `Parkour classique`, `Parkour Pacman réussi !`) et mise à jour de la documentation et des assertions de tests unitaires.

- **Type 8 (Vision'checs) — Consigne par défaut (`VisionViewer.vue`, `TDD-exercices-et-formats-fen-pgn.md`)** :
  - Mise à jour de la consigne par défaut en `"Visualise et joue le meilleur coup !"` (en remplacement de `"Observe les 4 diagrammes ci-dessous."`).

- **Restauration de la surbrillance `lastMove` après un mauvais coup (`PuzzleViewer.vue`, `ABCDaireTactiqueViewer.vue`, `README.md`, `TDD-exercices-et-formats-fen-pgn.md`)** :
  - Mémorisation du dernier coup valide (`props.lastMoveHighlight` initial ou dernier coup joué par l'ordinateur) et réapplication après `undoLastMove()` lors d'un mauvais coup pour préserver la surbrillance visuelle sur l'échiquier.

## [1.14.3] - 2026-11-28

- **Types 7 (La Marche du Héros) & 11 (Class'échecs) — Réordonnancement par glisser-déposer (`useBoardDragReorder.ts`, `TypeMarcheHeros.vue`, `OrderViewer.vue`, `_learning-components.scss`, `TypeMarcheHeros.spec.ts`, `TypeClassEchecs.spec.ts`, `README.md`, `USING.md`, `TDD-exercices-et-formats-fen-pgn.md`)** :
  - Extraction du composable `useBoardDragReorder` (basé sur les *Pointer Events* souris et tactile, avec `touch-action: none` et réinsertion par `splice`) pour remplacer le mécanisme *Tap & Swap* sur l'étape 2 du Type 7 et sur le tri du Type 11.
  - Ajout des styles `.learning-board-card--draggable`, `.is-dragging` et `.is-drag-over` dans `_learning-components.scss`, création de `TypeMarcheHeros.spec.ts` et mise à jour de `TypeClassEchecs.spec.ts`.

- **Type 6 (Associ'Plan) — Déroulé séquentiel par élimination & Plans A à D (`TypeAssociPlan.vue`, `associPlanParser.ts`, `_learning-layout.scss`, `_learning-components.scss`, `associPlanParser.spec.ts`, `TypeAssociPlan.spec.ts`, `USING.md`, `TDD-exercices-et-formats-fen-pgn.md`)** :
  - Remplacement de la phase de matching globale (`MatchingViewer`) par un parcours séquentiel par élimination sur les **Plans A, B, C et D** (au lieu de 1 à 4) : description du plan courant à gauche et pile verticale des diagrammes restants à droite (4, puis 3, puis 2).
  - En cas de mauvais clic, feedback invitant à réessayer avec mise en évidence rouge du diagramme ; en cas de bon choix, passage immédiat au visionnage du `PgnViewer` correspondant avant de passer au plan suivant.
  - Pour le 4ᵉ plan (**Plan D**), affichage direct de sa description et de son échiquier en aperçu de prise de connaissance avant de dérouler son PGN jusqu'à la validation finale.

- **Type 4 (La Partie dont tu es le Héros) — Choix sur l'échiquier, hauteur adaptative des commentaires & consigne par défaut (`TypePartieHeros.vue`, `partieHerosParser.ts`, `_learning-components.scss`, `_learning-layout.scss`, `TypePartieHeros.spec.ts`, `README.md`, `USING.md`, `TDD-exercices-et-formats-fen-pgn.md`)** :
  - Remplacement des 3 boutons de choix à l'étape `qcm` par une sélection directe du coup sur l'échiquier (`:view-only="isQcmSolved"`, validation via `@move` avec réinitialisation de la position sur erreur).
  - Suppression du défilement interne (`max-height` et `overflow-y: auto`) des zones de commentaires `.learning-comment-box` et `.comment-container` afin qu'elles s'adaptent automatiquement à la longueur du texte (défilement global de l'écran sur mobile).
  - Mise à jour de la consigne par défaut en `"Joue comme un champion !"`.

- **Type 13 (Ouvre'boîte) — Interaction exclusive sur l'échiquier & consigne par défaut (`OuvreBoiteViewer.vue`, `README.md`, `USING.md`, `TDD-exercices-et-formats-fen-pgn.md`)** :
  - Suppression de l'affichage des 3 boutons de propositions QCM sous l'échiquier afin de conserver uniquement la sélection directe du coup sur l'échiquier (tout en maintenant l'encart `LearningFeedbackCallout` pour les explications de succès ou d'erreur).
  - Mise à jour de la consigne par défaut en `"Trouve le bon coup !"`.

- **Généralisation du tutoiement dans les exercices, leçons et vidéos (`LeconReader.vue`, `VideoReader.vue`, `SeriesCardFooter.vue`, `ContenuPage.vue`, `viewers/`, `views/learning/types/`, `parcoursVariants.ts`, `partieHerosParser.ts`, `posiPlanParser.ts`, `README.md`, `USING.md`, `TDD-exercices-et-formats-fen-pgn.md`, `AGENTS.md`)** :
  - Passage systématique de la 2ᵉ personne du pluriel (« vous ») à la 2ᵉ personne du singulier (« tu ») pour l'ensemble des consignes par défaut, aides de pied de carte (`pendingHint` / `disabledHint`), questions et messages de feedback (succès/erreur) dans les 12 viewers d'exercices, les 4 vues `types/`, les 3 parseurs (`parcoursVariants.ts`, `partieHerosParser.ts`, `posiPlanParser.ts`), les lecteurs de leçons/vidéos et l'écran de validation `ContenuPage.vue`.
  - Mise à jour des assertions des tests unitaires impactés (`QcmViewer.spec.ts`, `TypeCapOuPasCap.spec.ts`, `TypeParcours.spec.ts`) et des exemples/messages cités dans la documentation technique.

## [1.14.2] - 2026-11-26

- **Unification des seuils responsive Apprentissage, Jeu & Analyse (`_learning-layout.scss`, `_learning-components.scss`, `useBoardOrientation.ts`, `AnalysisPage.vue`, `PgnViewer.vue`, `TypePartieHeros.vue`, `TypePosiPlan.vue`, `README.md`, `USING.md`)** :
  - Introduction des mixins unifiés `@mixin learning-tablet-portrait` (`min-width: 768px` et `min-height: 560px` en portrait, `max-width: 720px`) et `@mixin learning-landscape` (`min-width: 992px` ou `(min-width: 768px) and (orientation: landscape)` avec `min-height: 560px`, `max-width: 1040px`) afin d'ignorer le basculement paysage sur smartphone (`height < 560px`), y compris sur `PlayPage` et `AnalysisPage` (`isLearningLandscapeViewport()`).
  - Suppression du plafond fixe `600px` sur `.exercice-container` et `.exercise-stage` pour exploiter toute la largeur disponible sur mobile (`100%`), tablette portrait (`720px`) et paysage/desktop (`1040px`).
  - **Type 15 (Jugement Final)** : affichage permanent en 2 colonnes sur tous les appareils (échiquier de départ centré verticalement à gauche, 3 scénarios à droite).
  - **Types 7 & 11 (grilles multi-échiquiers)** : passage à 3–4 colonnes (`auto-fit`, `minmax(210px, 1fr)`) en mode Paysage.
  - **Lecteur PGN & étapes QCM/PGN** : regroupement dans `.pgn-side-panel` et `.learning-side-panel` pour le split 2 colonnes en mode Paysage (`PgnViewer`, `TypePartieHeros`, `TypePosiPlan`, `CapOuPasCapViewer`, `QuiSuisJeViewer`, `ParcoursViewer`), puis maintien des lecteurs PGN en 1 colonne centrée (flèches et commentaire sous l'échiquier) afin d'éviter tout saut latéral entre question et réponse (ex. Type 3 *ABC-Daire*).
  - **Uniformisation Header / Contenu / Footer (`_shared.scss`, `_learning-layout.scss`, `_learning-components.scss`)** : suppression de l'ancien sélecteur `.consigne-card` (`max-width: 900px`) qui décalait le 2ᵉ panneau du `ContentHeader`, alignement de `.series-card-footer-container` et `.exercise-ion-footer` sur les mêmes seuils (`100%` / `720px` / `1040px`), et uniformisation de la taille des échiquiers 1 colonne (`.chessboard-container` et `.diagram-viewer-container` à `min(100%, max(280px, calc(100dvh - 445px)), 540px)` en paysage/desktop) pour garantir une taille identique entre diagrammes (Type 2 *Pop'Échecs*, Type 3, Type 9 *Parcours*) et lecteurs PGN.
  - **Type 15 (*Jugement final*, `JugementFinalViewer.vue`, `JugementFinalViewer.spec.ts`, `_learning-layout.scss`)** : calibrage zéro-scroll sur mobile (4 échiquiers de taille strictement identique `--jf-mobile-board`, libellé `"Position de départ"` placé au-dessus de l'échiquier en `flex-direction: column-reverse` pour l'aligner au pixel près avec le 2ᵉ plan, en-tête compact `Plan X` / `Choisir`) et sur tablette/ordinateur (en-tête `Plan X` / `Choisir` déplacé à gauche des mini-échiquiers pour maximiser leur taille, 3 plans répartis sur la hauteur utile à droite, position de départ centrée à gauche), et synchronisation des 3 animations sur une horloge maître unique (`startSynchronizedPlayback`) afin que tous les échiquiers jouent leur 1er coup simultanément à chaque itération (les séquences courtes attendant la plus longue avant la pause de `2500ms` et la réinitialisation simultanée).
  - **En-tête fusionné et compact (`ContentHeader.vue`, `LeconReader.vue`, `VideoReader.vue`, `stringUtils.ts`, `_shared.scss`, `ContentHeader.spec.ts`, `stringUtils.spec.ts`)** : fusion des deux cartes en une carte unique séparée par un filet, retrait de la répétition du titre sur les exercices (`showTitle: false` par défaut, conservé à `true` pour les leçons et vidéos), raccourcissement du libellé Chapitre/Niveau (`formatChapitreNiveauLabel` → 1er mot du chapitre + `N<x>`, ex. `Activité · N1`), et réinvestissement des `~50px` gagnés sur la hauteur des échiquiers (`calc(100dvh - 395px)` en 1 colonne, `calc(100dvh - 300px)` en 2 colonnes).
  - **Lecteurs PGN adaptatifs (`PgnViewer.vue`, `TypePartieHeros.vue`, `TypePosiPlan.vue`, `stringUtils.ts`, `_learning-layout.scss`, `_learning-components.scss`, `PgnViewer.spec.ts`)** : détection des commentaires textuels (`hasPgnTextComments`, ignorant les simples annotations `[%cal]`/`[%csl]`) ; flèches toujours attachées sous l'échiquier (`.pgn-board-column`), avec passage en 2 colonnes sur ordinateur/tablette paysage (commentaire à droite dans `.pgn-comment-panel`) dès qu'il y a des commentaires textuels, et maintien en 1 colonne centrée sinon (ex. Type 3 *ABC-Daire*).
  - **Anti-double-tap zoom iOS (`_base.scss`, `_learning-components.scss`, `_learning-layout.scss`)** : ajout de `touch-action: manipulation;` sur les contrôles interactifs (`button`, `a`, `ion-button`, `ion-button::part(native)`, `ion-segment-button`, `ion-tab-button`, `[role="button"]`) et sur les barres de navigation PGN / historique (`.navigation-controls`, `.learning-pgn-bar`, `.history-controls`) pour empêcher le zoom involontaire lors de clics rapides tout en préservant le *pinch-to-zoom*.

## [1.14.1] - 2026-11-24

- **Alignement SDK `simple-jwt-login` `1.2.0` (plugin WP `4.2.1`) & support conditionnel 2FA (`auth.ts`, `jwtService.ts`, `LoginPage.vue`, `safeFetch.ts`, `wpApi.ts`, `authStore.spec.ts`, `safeFetch.spec.ts`, `wpApi.spec.ts`, `README.md`, `USING.md`)** :
  - Migration one-shot de l'ancienne clé `dame_jwt_token` vers `LocalStorageTokenStorage('dame')` comme source unique de vérité (et omission de `token` / `twoFactorChallenge` dans la persistance Pinia).
  - Gestion structurée des erreurs via `SimpleJwtLoginApiError` et `ERROR_CODES` (`formatJwtErrorMessage()` dans `jwtService.ts`, nettoyage du parsing legacy et du code numérique en dur dans `validateSession()` et `login()`), avec modernisation de l'encodage Base64 UTF-8 (`encodeBase64Utf8()` via `TextEncoder`).
  - Support conditionnel du flux 2FA (`two_factor_required` -> `verifyTwoFactor()` dans `auth.ts`, étape de saisie dédiée dans `LoginPage.vue` invisible tant que la 2FA n'est pas activée sur le compte côté WordPress, gestion des erreurs `401`/`429` et réinitialisation automatique sur `TWO_FACTOR_INVALID_NONCE`).
  - Suppression du double rafraîchissement sur `401` dans `safeFetch.ts` (déjà pris en charge par `sdk.fetchWithAuth()`, protégeant les *refresh tokens* rotatifs à usage unique) et résolution des URLs relatives de retry via `getApiOrigin()`.
  - Ajout de la suite `authStore.spec.ts` et extension de `safeFetch.spec.ts` (migration legacy, non-double-refresh `401`, parcours complet `authenticate -> 401 -> silentRefresh -> onSessionExpired`, résilience `500` `REFRESH_TOKEN_STORE_FAILED`, parcours 2FA et `validateSession()`).

## [1.14.0] - 2026-11-22

- **Type 9 (`stealth` & `developpement`) — Masquage initial et désactivation du piège sur les cercles rouges (`parcoursVariants.ts`, `ParcoursViewer.vue`, `TypeParcours.spec.ts`, `README.md`, `USING.md`, `TDD-exercices-et-formats-fen-pgn.md`)** :
  - Suppression de la vérification `isRedSquare()` dans `validateStealthConstraints()` afin que les cercles rouges ne soient pas considérés comme des cases piégées pour les variantes `stealth` et `developpement` (uniquement les cases attaquées par l'adversaire).
  - Masquage des cercles rouges (`red`/`r`) dans `effectiveShapes` de `ParcoursViewer.vue` avant résolution pour `stealth` et `developpement`, puis révélation complète de toutes les `shapes` une fois l'exercice résolu.

- **Surbrillance du dernier coup (`lastMove` / `highlightLastMove`) sur les exercices (`Chessboard.vue`, `DiagramViewer.vue`, `chessNotation.ts`, `TypeMarcheHeros.vue`, `TypePartieHeros.vue`, `partieHerosParser.ts`, `TypePosiPlan.vue`, `posiPlanParser.ts`, `README.md`, `USING.md`, `TDD-exercices-et-formats-fen-pgn.md`)** :
  - Activation par défaut de `highlightLastMove: true` dans le wrapper `Chessboard.vue` (aligné sur `eg-chessboard` 1.8.7), transmission de `props.lastMove` dans `setPosition(fen, lastMove)`, `normalizedDiagram` et `zoomBoardConfig` afin de préserver la surbrillance sur les positions statiques.
  - Ajout de la prop `lastMove` (et `highlightLastMove`) sur `DiagramViewer.vue`.
  - **La Marche du Héros (Type 7)** : calcul et affichage de `lastMoveHighlight` sur les mini-échiquiers générés (`diag0`..`diagN`) dès les étapes `selection` et `ordonnancement`, en complément de l'étape `resolution` (`PuzzleViewer`) et du replay post-résolution.
  - **La Partie du Héros (Type 4) & Posi'Plan (Type 5)** : ajout de `playSanAndGetLastMove()` dans `chessNotation.ts`, extraction de `lastMove` / `startingLastMove` dans `partieHerosParser.ts` et `posiPlanParser.ts`, et affichage de la surbrillance du coup précédent en navigation PGN / variante ainsi qu'à l'entrée des étapes QCM.

- **Correction du formatage des coups de Tour & masquage du symbole de mat (`#`) dans les QCM (`chessNotation.ts`, `chessNotation.spec.ts`, `README.md`, `USING.md`, `TDD-exercices-et-formats-fen-pgn.md`)** :
  - Priorisation de `parseSan()` en notation internationale avant le repli `toInternationalNotation()` dans `formatMoveInFrench()`, évitant qu'un coup de Tour (`Rfe1+`) ne soit converti en coup de Roi invalide (`Kfe1+`) et affiché brut (`Rfe1+ (Tfe1+)`) au lieu de `Tour f1 en e1 (Tfe1+)`. Gestion également des roques avec échec/mat (`O-O+`, `O-O#`).
  - Suppression du symbole de mat (`#`) dans le rappel SAN français entre parenthèses généré par `formatMoveWithFrenchSan()` (ex. `Fou g7 en f6 (Ff6)` au lieu de `(Ff6#)`), afin de ne pas divulguer la bonne réponse dans les QCM (*La Partie dont tu es le Héros* et *Posi'Plan*).

- **Affichage des appels à bénévoles dans Le Club & vue mobile (`BenevolatSegmentView.vue`, `BenevolatPage.vue`, `_base.scss`, `README.md`, `USING.md`)** :
  - Ajout du modificateur `.dame-badge-group--wrap` (`flex-wrap: wrap`, `margin-top: 6px`) dans `_base.scss`.
  - Déplacement du groupe de badges (`📅 Événement associé`, `Inscrit`, `Nouveau`, compteur de réponses) à l'intérieur de `<ion-label>` sous la date (avec `ion-text-wrap` sur les titres) dans `BenevolatSegmentView.vue` (appels en cours et terminés) et dans le slot `#mobile-item` de `BenevolatPage.vue`, évitant l'écrasement horizontal du titre sur mobile et dans la colonne maître.

- **Lisibilité des badges d'onglets & bouton « Tout lu » sur Le Club (`LeClubPage.vue`, `_club-badges.scss`, `USING.md`)** :
  - Passage de la barre de segments en mode `scrollable` (`.club-segment`) avec largeur naturelle des boutons (`flex: 0 0 auto`, `min-width: auto`, centrage automatique lorsqu'ils tiennent à l'écran) et badges non compressibles (`.segment-badge`, `white-space: nowrap`, `flex-shrink: 0`) afin d'éviter toute troncature sur mobile.
  - Remplacement de l'icône seule `checkmarkDoneOutline` par un bouton explicite `checkboxOutline` + libellé **« Tout lu »** (`.mark-read-btn`).

- **Refonte de la navigation Apprentissage (`ApprentissageHubPage.vue`, `ApprentissageCoursListPage.vue`, `CoursPage.vue`, `ContenuPage.vue`, `PlayPage.vue`, `AnalysisPage.vue`, `TabsPage.vue`, `router/index.ts`, `apprentissage.ts`, `_learning-components.scss`, `apprentissageStore.spec.ts`, `README.md`, `USING.md`)** :
  - **Hub Apprentissage à 3 panneaux** : titre simplifié en « Apprentissage », retrait du ruban « En dev » sur *Cours, Leçons & Exercices*, suppression des sous-titres et chips superflus, et ajout du 3ᵉ panneau *Analyse de partie* (en développement).
  - **Parcours par niveaux & onglets chapitres** : ajout des getters `niveauxDisponibles`, `prochainContenuAReprendre` et `getProchainCours` dans `useApprentissageStore`, carte d'accès direct « Reprendre » colorée selon le chapitre (`N1 · Chapitre · Cours`), sélecteur de niveau dynamique (affiché dès que $\ge 2$ niveaux existent en base) et onglets par chapitre (`<ion-segment scrollable>`) pré-sélectionnés automatiquement sur la progression en cours.
  - **Sommaire d'un cours (`CoursPage.vue`)** : remplacement du grand titre et de `.cours-meta-card` par un bandeau pleine largeur `<ion-toolbar :color="...">` aux couleurs du chapitre affichant le titre complet (`1.05rem`), le badge `X/Y` et le bouton *Continuer / Commencer*.
  - **Barre d'onglets & vues plein écran** : intégration de `/tabs/apprentissage/cours` et `/tabs/apprentissage/cours/:id` sous `/tabs/` (avec redirections rétrocompatibles), fiabilisation du changement d'onglet dans `TabsPage.vue`, `router.replace()` dans `allerAuSuivant()` pour que `<ion-back-button>` ramène directement au cours, boutons `listOutline` (chapitres/cours) et `homeOutline` (Hub Apprentissage) dans `ContenuPage.vue`, confirmation *Reprendre plus tard / Abandonner* (`resignGame()`) au retour d'une partie en cours sur `PlayPage.vue`, et `default-href="/tabs/apprentissage"` sur `AnalysisPage.vue`.

## [1.13.13] - 2026-11-22

- **Correction des shapes sur erreur & replay automatique post-résolution pour La Marche du Héros / Type 7 (`TypeMarcheHeros.vue`, `README.md`, `USING.md`, `TDD-exercices-et-formats-fen-pgn.md`)** :
  - Suppression de l'injection de `serie.shapes` dans `<PuzzleViewer>` (`:shapes="[]"`) afin qu'aucune shape ne soit affichée au départ ni réinjectée lors d'un mauvais coup.
  - Extraction des shapes de chaque ply du mini-PGN complet via `extractShapesAndComment()` (`game.comments` / `child.data?.comments`, avec repli sur `serie.shapes` au ply 0).
  - Bascule automatique en mode lecture seule `600 ms` après la trouvaille du coup décisif pour rejouer le mini-PGN complet à raison d'un ply par seconde (`1000 ms`) avec les shapes de chaque ply (boucle avec pause de `2500 ms` en fin de séquence).
  - Maintien du verrouillage de `isCurrentStepSolved` jusqu'à la fin du premier passage complet de l'animation, empêchant le passage anticipé à la série suivante et retardant les confettis sur la dernière série jusqu'à la fin du premier visionnage.

## [1.13.12] - 2026-11-21

- **Refonte Type 11 (`Class'échecs`) & commentaires post-validation (`TypeClassEchecs.vue`, `OrderViewer.vue`, `TypeClassEchecs.spec.ts`, `_learning-layout.scss`, `_learning-components.scss`)** :
  - Alignement de `OrderViewer.vue` sur le mode **Tap & Swap** en grille 2 colonnes (`.learning-board-grid-2col`) utilisé dans `TypeMarcheHeros.vue`, avec validation temps-réel, orientation pilotée par `couleur_joueur` et transmission des `shapes` à `<DiagramViewer>`.
  - Consommation directe des types `ClassEchecsPositionItem` et `ExerciceType11Config` depuis `roi-types` dans `TypeClassEchecs.vue`.
  - Masquage de `position.commentaire` pendant le tri, puis affichage en regard de chaque diagramme correspondant (`.order-validated-list` / `.order-validated-row` / `.order-comment-box`) une fois l'ordre validé.
  - Ajout de la suite de tests unitaires `TypeClassEchecs.spec.ts`.

- **Mélange non déjà trié & barre d'en-tête sur les cartes d'échiquier (`chessNotation.ts`, `TypeMarcheHeros.vue`, `OrderViewer.vue`, `_learning-components.scss`, `chessNotation.spec.ts`)** :
  - Ajout de `shuffleNonSorted()` dans `chessNotation.ts` (utilisé par `TypeMarcheHeros.vue` et `OrderViewer.vue`) pour garantir qu'un mélange aléatoire ne retourne jamais la position déjà ordonnée.
  - Ajout de `.learning-board-card__header` au-dessus de `.chessboard-container--mini` (suppression du `position: absolute` sur `.learning-board-card__badge` et `.learning-board-card__indicator`) afin d'éviter le masquage des cases d'angle (`a8`/`h8`) sur les exercices de type 7 et type 11.

- **Nouvelle variante `developpement` pour les exercices Parcours / Type 9 (`parcoursVariants.ts`, `TypeParcours.vue`, `ParcoursViewer.vue`, `TypeParcours.spec.ts`)** :
  - Ajout de la variante `developpement` (dérivée de `stealth` à destination cachée) : interdiction de s'arrêter sur une case rouge ou attaquée par l'adversaire (`validateStealthConstraints`), et validation dès l'atteinte de la case cible par n'importe quel chemin légal sûr.
  - Double prise en charge des annotations PGN via `extractDeveloppementTargetSquare()` : format standard Type 9 (cercle bleu de départ + cercle vert d'arrivée / `case_arrivee`) et format alternatif (cercle bleu cible seul, ex. `[%csl Bc6][%cal Be1d3,Bd3b4,Bb4c6]`).
  - Masquage initial de la case cible et des flèches avant résolution, puis révélation complète des `shapes` à la réussite.
  - Mise à jour de la documentation (`README.md`, `USING.md` et `docs/TDD-exercices-et-formats-fen-pgn.md` v1.1.0).

## [1.13.11] - 2026-11-21

- **Adaptation automatique en hauteur des boutons QCM multi-lignes (`_learning-components.scss`)** :
  - Remplacement de `height: 38px` par `height: auto` (avec `min-height: 38px`, `padding: 8px 12px` et `line-height: 1.35`) sur `.choice-btn` et `&::part(native)` afin d'éviter la troncature verticale des libellés dépassant 2 lignes (notamment dans les exercices de Type 1 / `QcmViewer.vue`).

- **Validation stricte des embranchements QCM du Type 4 (`partieHerosParser.ts`, `partieHerosParser.spec.ts`, `TypePartieHeros.spec.ts`)** :
  - Ajout de `hasValidQcmArrows()` afin de n'ouvrir une étape QCM que lorsque le nœud possède à la fois plusieurs variantes (`node.children.length > 1`) et au moins 3 flèches `[%cal ...]` de couleurs distinctes partant chacune d'une case occupée par une pièce.
  - Évite le basculement intempestif en QCM sur les variantes explicatives sans flèches (ex. coup 16 de Morphy–De Rivière 1863) ou les flèches illustratives ne respectant pas ces critères (ex. coup 20).

## [1.13.10] - 2026-11-20

- **Rafraîchissement forcé de la liste des exercices d'un cours (`apprentissage.ts`, `CoursPage.vue`, `ApprentissageCoursListPage.vue`)** :
  - Ajout du paramètre `force = false` à `fetchParcours(force)` et `fetchProgression(force)` dans le store `apprentissage` afin d'invalider le cache TanStack Query (`queryClient.invalidateQueries`) lors d'un tirage vers le bas (*pull-to-refresh*) dans `CoursPage.vue` et `ApprentissageCoursListPage.vue`.
  - Ajout de `cache: 'no-store'` sur les requêtes `GET` `/roi/v1/parcours`, `/roi/v1/progression` et `/roi/v1/contenu/{id}` afin d'éviter la réutilisation d'une réponse HTTP mise en cache par le navigateur ou la WebView.
  - Ajout d'un test unitaire dans `apprentissageStore.spec.ts` couvrant l'invalidation et le rechargement sans cache HTTP.

## [1.13.9] - 2026-11-19

- **Unification complète du `ContentHeader` et `SeriesCardFooter` sur les 16 types d'exercices (Phases 2 & 3)** :
  - **Migration des 4 types restants vers `SeriesCardFooter` et `useExerciseHeader`** : `EvalViewer.vue` (Type 10), `OrderViewer.vue` (Type 11), `JugementFinalViewer.vue` (Type 15) et `TextOrderViewer.vue` (Type 16) pilotent désormais l'en-tête via `useExerciseHeader()` et utilisent le footer unifié `<SeriesCardFooter>` (suppression des boutons inline et des `<ion-card>` de consigne redondants).
  - **Déduplication complète de `<ContentHeader>`** : Migration des 12 autres types/viewers (`Type100Commandements`, `TypeParcours`, `TypePartieHeros`, `TypeMarcheHeros`, `TypeAssociPlan`, `TypePosiPlan`, `PlacementViewer`, `VisionViewer`, `ABCDaireTactiqueViewer`, `QuiSuisJeViewer`, `OuvreBoiteViewer`, `CapOuPasCapViewer`) vers `useExerciseHeader()`.
  - **Nettoyage de `ContenuPage.vue` & Code mort** : Suppression de `TYPES_AVEC_SERIES_FOOTER`, suppression de l'injection `metaTitre`/`metaTypeLabel`/`metaChapitreNiveauLabel` (et du cast `as any`), et suppression de `ExerciseHeader.vue` (et `ExerciseHeader.spec.ts`) devenu obsolète.
  - **Tests & Documentation** : Mise à jour des 8 suites de tests unitaires pour vérifier `EXERCISE_HEADER_KEY` (289/289 tests passants) et mise à jour de `README.md`.

- **Alignement des largeurs d'échiquiers et viewers (`_learning-layout.scss`, `_learning-components.scss`)** :
  - Alignement de `.diagram-viewer-container` sur `max-width: min(100%, 38dvh, 440px)` (identique à `.chessboard-container`) pour uniformiser l'affichage des diagrammes FEN et PGN dans les leçons.
  - Ajout de `width: 100%` sur `.placement-viewer-wrapper` et `.abcdaire-viewer-wrapper` afin d'éviter leur contraction dans `.exercise-stage`.

- **Nettoyage du balisage SSR WordPress dans `LeconReader.vue`** :
  - Appel à `htmlEl.replaceChildren()` avant `render(vnode, htmlEl)` lors de l'hydratation des blocs `.roi-bloc-fen` et `.roi-bloc-pgn` afin de supprimer le squelette SSR WordPress (`.main-wrap` / `.main-board` / `.pgn-navigation-bar`) qui provoquait un grand espace vide et des contrôles en double au-dessus du `PgnViewer`.

- **Correctif d'affichage des mini-échiquiers (`_learning-components.scss`)** :
  - Ajout des dimensions `width: 100%; height: 100%; max-width: none; margin: 0;` sur `.diagram-viewer-container` à l'intérieur de `.chessboard-container--mini` afin d'éviter l'effondrement à `0px` de hauteur des diagrammes dans les grilles multi-échiquiers (`TypeMarcheHeros.vue`, `OrderViewer.vue`).

- **Socle Unifié des Exercices : En-tête, Feedback à 2 niveaux & Nettoyage `PgnViewer` (`ContenuPage.vue`, `useExerciseHeader.ts`, `useExerciseFeedback.ts`, `PgnViewer.vue`, tests & `README.md`)** :
  - **Centralisation de `<ContentHeader>` (`useExerciseHeader.ts`, `ContenuPage.vue`)** : Ajout du composable `provideExerciseHeader()` / `useExerciseHeader()` permettant de piloter dynamiquement `consigne`, `stepBadgeText` et `hideSubPanel` depuis les exercices sans dupliquer `<ContentHeader>`, avec activation progressive via `isManagedByShell`.
  - **Feedback Pédagogique à 2 Niveaux (`useExerciseFeedback.ts`, `ContenuPage.vue`)** : Ajout du composable `provideExerciseFeedback()` / `useExerciseFeedback()` pour afficher les explications détaillées de l'entraîneur dans un `<LearningFeedbackCallout>` unique sous l'exercice (zone scrollable), tout en gardant `SeriesCardFooter` sur une ligne fixe.
  - **Simplification de `ContenuPage.vue` & `PgnViewer.vue`** : Remplacement des 16 `if` de sélection d'exercice par le dictionnaire typé `EXERCISE_COMPONENTS: Record<number, Component>`, réinitialisation automatique du header et du feedback dans `loadContenu()`, et suppression du `<SeriesCardFooter>` interne inutilisé dans `PgnViewer.vue` (ainsi que des props `currentCard` / `totalCards`).
  - **Tests & Documentation** : Ajout de tests unitaires (`useExerciseHeader.spec.ts`, `useExerciseFeedback.spec.ts`), mise à jour de `PgnViewer.spec.ts` et de `README.md`.

## [1.13.8] - 2026-11-17

- **Intégration `eg-chessboard` v1.8.5 (`stockfish.ts`, `Chessboard/types.ts`, `Chessboard.vue`, `usePlayGame.ts`, `PlayPage.vue`, tests & documentation)** :
  - **Démarrage Automatique Stockfish sans `diagram` (`usePlayGame.ts`, `PlayPage.vue`)** :
    - Suppression des appels redondants à `api.newGame()` au montage initial d'une nouvelle partie (`setBoardApi`) et avant remontage du composant (`startNewGame`), exploitant l'initialisation et le déclenchement natifs de Stockfish par `BoardCore` 1.8.5 dès sa construction.
    - Maintien de la relance ciblée `updateStockfishConfig({})` uniquement lors de la reprise d'une partie sauvegardée après `loadPgn()` + `stopViewingHistory()`.
  - **Normalisation UCI des Roques via `normalizeCastlingUci` (`stockfish.ts`, `Chessboard/types.ts`)** :
    - Import et ré-export de l'utilitaire natif `normalizeCastlingUci` depuis `eg-chessboard` dans `pwa/src/utils/chess/stockfish.ts` et `pwa/src/components/shared/Chessboard/types.ts`.
    - Refactorisation de `normalizeCastlingMoves(api)` pour déléguer la conversion `chessops`/Chessground (`e1h1`, `e1a1`, `e8h8`, `e8a8`) vers le standard UCI (`e1g1`, `e1c1`, `e8g8`, `e8c8`) à `normalizeCastlingUci`.
  - **Exposition de `drawCircle` sur `<Chessboard>` (`Chessboard.vue`)** :
    - Ajout de `drawCircle(square, brush)` dans `defineExpose` du wrapper maître `<Chessboard>`, désormais compatible avec les glyphes actifs (`customSvg` filtrés par `getShapes()` dans `eg-chessboard` 1.8.5).
  - **Tests Unitaires & Documentation (`stockfish.spec.ts`, `usePlayGame.spec.ts`, `ChessboardGlyphs.spec.ts`, `README.md`, `USING.md`)** :
    - Ajout de tests couvrant `normalizeCastlingUci`, l'absence d'appels redondants à `newGame()` / `updateStockfishConfig()` au démarrage d'une nouvelle partie, et la délégation de `drawCircle()` sur `<Chessboard>`.
    - Mise à jour des dépendances (`package-lock.json`) et de la documentation (`README.md`, `USING.md`).

## [1.13.7] - 2026-11-11

- **Restauration Fidèle de la Position Active en Partie d'Échecs (`usePlayGame.ts`, `PlayPage.vue`, `usePlayGame.spec.ts`, `USING.md`)** :
  - **Correction du Rétablissement de l'Échiquier lors d'un Changement d'Écran (`usePlayGame.ts`)** :
    - Résolution du problème où le rechargement d'une partie en cours (`loadPgn`) basculait l'échiquier en mode historique au premier coup (`viewStart`, ply 0), affichant l'échiquier de départ alors que la partie était active.
    - Appel immédiat de `boardApi.stopViewingHistory()` dès le chargement du PGN sauvegardé pour quitter le mode historique et restaurer la position exacte au dernier coup joué avec ses surbrillances.
    - Initialisation synchrone des configurations du plateau (`orientation`, `playerColor`, `level`, `viewOnly`, compteurs `helpCount` / `oupsCount`) à partir du state persisté `chessStore`, assurant un affichage instantané et conforme avant même la création de l'API d'échiquier.
    - Relance automatique du moteur Stockfish (`updateStockfishConfig({})`) lors de la reprise si la partie était en attente du coup de l'ordinateur.
  - **Cycle de Vie Ionic & Rendu Visuel Robuste (`PlayPage.vue`)** :
    - Ajout du hook `onIonViewDidEnter` pour s'assurer que si la vue est restaurée depuis le cache d'historique Ionic, l'échiquier quitte systématiquement la vue historique et recalcule son agencement DOM (`boardApi.redraw()`).
    - Préservation du niveau Elo de la partie en cours sans écrasement par les préférences par défaut lors du rechargement.
  - **Couverture de Tests (`usePlayGame.spec.ts`)** :
    - Ajout de tests unitaires Vitest vérifiant le rétablissement de la position en cours lors de la reprise (sortie d'historique `stopViewingHistory`, déclenchement de Stockfish si tour IA, maintien en attente si tour joueur).

## [1.13.6] - 2026-11-11

- **Surbrillance Visuelle du Dernier Coup en Partie & Alignement `eg-chessboard` 1.8.4 (`PlayPage.vue`, `usePlayGame.ts`, `README.md`, `USING.md`)** :
  - **Persistance de la Surbrillance du Coup Joué (`PlayPage.vue`, `usePlayGame.ts`)** :
    - Activation explicite de la prop `:highlight-last-move="true"` sur le composant `<Chessboard>` et déclaration de `highlight: { lastMove: true }` dans `boardConfig` au sein du composable `usePlayGame`.
    - Assure le maintien visuel des cases de départ et d'arrivée en surbrillance (.`last-move`) aussi bien pour les répliques du moteur Stockfish que pour les coups du joueur.
  - **Compatibilité & Alignement Bibliothèque (`eg-chessboard` v1.8.4)** :
    - Exploitation des améliorations de synchronisation et de gestion des options de surbrillance introduites dans `eg-chessboard` v1.8.4.

## [1.13.5] - 2026-11-08

- **Légende des Glyphes en Mode Coach & Analyse (`CoachLegendModal.vue`, `PlayInfoBar.vue`, `PlayPage.vue`, `_learning-components.scss`, `CoachLegendModal.spec.ts`, `PlayInfoBar.spec.ts`, `README.md`, `USING.md`)** :
  - **Modale Didactique « Légende du Coach » (`CoachLegendModal.vue`)** :
    - Nouvelle modale Ionic responsive (`breakpoints="[0, 0.75, 1.0]"`) chargée en différé via `defineAsyncComponent` dans `PlayPage.vue` afin de préserver l'intégrité et la légèreté du bundle initial.
    - **Section 1 : Évaluation des coups** : Documentation complète des 7 niveaux d'appréciation avec pastilles vectorielles SVG authentiques (`Chessground` / `eg-chessboard`) : `!!` (Coup brillant, `#168226`), `!` (Bon coup / Coup validé, `#22ac38`), `!?` (Coup intéressant, `#ea45d8`), `?!` (Imprécision, `#56b4e9`), `?` (Erreur, `#e69f00`), `??` (Gaffe / Coup risqué, `#df5353`), et `□` (Coup forcé, `#a04048`).
    - **Section 2 : Alertes & Motifs tactiques** : Explications détaillées des repères tactiques affichés en direct sur l'échiquier : `pin` (Clouage, `#333333`), `undefended` (Pièce non défendue / En prise, `#df5353`), `checkable` (Menace d'échec, `#2660a4`), et `trapped` (Pièce piégée, `#df5353`).
  - **Déclencheur Interactif dans la Barre d'Information (`PlayInfoBar.vue`)** :
    - Transformation du badge `🎓 Coach` en bouton interactif (`coach-badge--interactive`) avec icône d'information `informationCircleOutline` (`🎓 Coach ℹ️`), confort tactile mobile (effet ripple / hover / active) et émission de l'événement `@open-coach-legend`.
  - **Styles SCSS Centralisés (`_learning-components.scss`)** :
    - Centralisation rigoureuse de l'ensemble des règles de style dans le pilier SCSS `theme/learning/`, conformément aux normes d'architecture du projet (zéro balise `<style>` locale, zéro style inline).
  - **Tests Unitaires & QA** :
    - Création de la suite de tests unitaires Vitest dédiée `CoachLegendModal.spec.ts` et `PlayInfoBar.spec.ts` validant le rendu de la modale, l'interaction du bouton et l'émission des événements.

## [1.13.4] - 2026-11-08

- **Ergonomie du Tiroir « Nouvelle Partie », Contrôles de Jeu Immédiats & Étanchéité du Mode Coach (`PlaySettingsModal.vue`, `PlayActionsPanel.vue`, `usePlayGame.ts`, `PlayPage.vue`, `PlayActionsPanel.spec.ts`, `usePlayGame.spec.ts`, `USING.md`)** :
  - **Tiroir Nouvelle Partie Optimisé (`PlaySettingsModal.vue`)** :
    - Déplacement de l'action principale **Jouer** dans la barre d'outils supérieure en haut à droite (`slot="end"`, `:strong="true"`, `color="primary"`) et bouton **Annuler** à gauche (`slot="start"`), conforme aux standards d'ergonomie iOS/Ionic.
    - Hauteur d'ouverture adaptée (`breakpoint: 0.6`) et suppression du bouton pleine largeur inférieur redondant, affichant l'intégralité du formulaire dès l'ouverture sans nécessiter de défilement ou d'étirement du tiroir.
  - **Contrôles de Jeu Immédiats & Respect de l'Arbitrage de Fin de Partie (`PlayActionsPanel.vue`)** :
    - Suppression du blocage artificiel `currentPly === 0` qui affichait à tort un unique bouton « Nouvelle partie / Réglages » masquant les actions de jeu au lancement d'une partie.
    - Disponibilité immédiate des boutons d'actions en cours de jeu dès l'engagement : **Oups** (désactivé au coup initial `currentPly === 0 || viewOnly`, puis actif dès le premier coup), **Aide** (si mode Coach actif), **Nulle** et **Abandon**.
    - Interdiction de lancer une nouvelle partie à la volée tant que la partie active n'a pas été formellement conclue par mat, nulle ou abandon, garantissant le respect de l'arbitrage officiel.
  - **Étanchéité du Mode Coach & Purge des Suggestions d'Aide (`usePlayGame.ts`, `PlayPage.vue`)** :
    - Contrôle strict de `gameSettings.coachMode` dans `requestHintForPlayer`, `handleStockfishHint` et `toggleHint`, empêchant toute fuite de requêtes Stockfish ou de flèches résiduelles lorsque le mode Coach est inactif.
    - Réinitialisation systématique de `isHintEnabled` à `false` et masquage immédiat des formes (`boardApi.hideMoves()`) lors de la désactivation du mode Coach, dans `resetHelpState()` et lors de la fin de partie (`handleGameOver`).
    - Suppression de la relance automatique d'aide au démarrage d'une nouvelle partie dans `PlayPage.vue`.
  - **Tests Unitaires & QA** :
    - Mise à jour des tests dans `PlayActionsPanel.spec.ts` pour valider l'état actif des boutons en cours de partie et l'état désactivé de *Oups* à `currentPly === 0`.
    - Ajout de 3 tests unitaires dans `usePlayGame.spec.ts` validant le blocage de l'aide en mode standard, la réinitialisation automatique lors du passage de Coach à Normal, et le nettoyage dans `resetHelpState()`.

## [1.13.3] - 2026-11-08

- **Résilience de Synchronisation des Parties & Gestion des Erreurs 4xx (`chess.ts`, `chessStore.spec.ts`, `AnalysisPage.vue`)** :
  - **Purge Automatique des Rejets Serveur 4xx** : Détection des erreurs client définitives (codes HTTP 400 à 499 hors 408 Timeout et 429 Rate Limit) lors de `syncPendingGames()`, purgeant les parties rejetées de la file locale `dame_pending_games` pour éliminer toute boucle d'erreur lors du montage de `PlayPage`.
  - **Prévention de l'Empilement Hors Ligne** : `saveCompletedGame()` n'insère plus dans la file d'attente hors ligne les requêtes ayant reçu un rejet client structurel.
  - **Sécurisation du Défilement Automatique en Analyse (`AnalysisPage.vue`)** : Contrôle défensif de disponibilité sur `container.scrollTo` garantissant la robustesse du centrage automatique du coup actif en environnement headless ou sous navigateur restreint.

## [1.13.2] - 2026-11-08

- **Support Multi-Coups MultiPV, Filtrage par Écart de Score & Délégation des Flèches (`eg-chessboard` 1.8.3) (`types.ts`, `Chessboard.vue`, `PlayPage.vue`, `usePlayGame.ts`, `AnalysisPage.vue`, `ChessboardStockfish.spec.ts`, `usePlayGame.spec.ts`, `AnalysisReview.spec.ts`, `README.md`, `USING.md`)** :
  - **Suggestions Multi-Coups (`StockfishHint[]`) & Couleurs par Rang** :
    - Réception et transmission des suggestions MultiPV complètes (`hints: StockfishHint[]`) dans le wrapper `<Chessboard>` via l'événement `@stockfish-hint="(move, hints) => ..."`.
    - Ré-export des types `StockfishHint`, `HintBrush` et `HintRequestOptions` dans `types.ts`, et exposition de `drawMoves`, `getLastHints` et `getLastEvaluations` sur `defineExpose`.
    - Attribution des couleurs de flèches selon le rang de suggestion (`1 -> 'green'`, `2 -> 'blue'`, `3 -> 'yellow'`).
  - **Filtrage Intelligent & Délégation Native (`drawArrows` / `drawHintArrows`)** :
    - Activation de `drawHintArrows: true` dans `stockfishConfig` en mode Partie/Coach (`PlayPage.vue`) et Analyse (`AnalysisPage.vue`).
    - Demande de conseils jusqu'à 3 coups (`multiPv: 3`, `movetime: 1500`, `maxScoreDiffCp: 50`) en Partie comme en Analyse pour écarter automatiquement les variantes secondaires trop inférieures au meilleur coup.
    - Maintien natif des formes et glyphes assuré à 100% par `eg-chessboard` 1.8.3 (`AnnotationService.currentProgrammaticShapes`) lors de la sélection/désélection d'une pièce sans aucun code de contournement applicatif dans `dame-pwa`.
    - Tracé et affichage classé avec notation SAN et cases dans le bandeau de conseil en Analyse (`Conseil Stockfish : 1. e4 (E2 ➔ E4) • 2. d4 (D2 ➔ D4)`).
  - **Immunité Étendue en Mode Coach** :
    - Jouer n'importe lequel des coups suggérés (1er, 2e ou 3e choix retenu) accorde l'immunité Coach et le glyphe `'!'` sans déclencher d'alerte de gaffe (`core.lastSuggestedMoves`).

## [1.13.1] - 2026-11-08

- **Mode Coach Bienveillant Natif (`eg-chessboard` 1.8.2), Préservation de la Mainline PGN & Signalement des Coups Repris en Analyse (`types.ts`, `Chessboard.vue`, `PlayPage.vue`, `usePlayGame.ts`, `PlayActionsPanel.vue`, `PlaySettingsModal.vue`, `PlayInfoBar.vue`, `AnalysisPage.vue`, `_learning-components.scss`, `PlayCoachMode.spec.ts`, `PlayActionsPanel.spec.ts`, `AnalysisReview.spec.ts`, `pgnExport.spec.ts`, `README.md`, `USING.md`)** :
  - **Délégation Native à `eg-chessboard` 1.8.2** :
    - Activation déclarative via `coachMode: gameSettings.coachMode` dans `StockfishConfig`, supprimant la logique dupliquée côté PWA (`tacticalGlyphs.ts`) et évitant toute destruction/recréation du Web Worker Stockfish lors des mises en pause.
    - Ré-export des types `CoachAlertDetail`, `CoachAlertReason` et `TacticalAnalysisResult` et relais de l'événement `@coach-alert` dans `<Chessboard>`.
    - Immunité native garantie sur les coups suggérés par le bouton Aide (`lastSuggestedMove`) et sur les coups de fin de partie (mat/pat/nulle), éliminant tout faux positif de gaffe (`??`).
    - Préservation de la ligne principale (mainline) après annulation (`undoLastMove()` / `coachUndo()`) : le nouveau coup joué remplace le coup annulé en tête (`unshift`) tandis que le coup repris est conservé en sous-variante PGN (`( 2. Qh5 )`).
    - Signalement visuel des coups repris dans `AnalysisPage.vue` via `boardApi.getVariationsAtPly(ply)` : badge `↺` dans la grille d'historique, ligne dédiée `Coup(s) repris` dans la fiche de coup en mode Bilan et bandeau contextuel hors mode Bilan.
  - **Interruption Douce Conditionnelle & Contrôle Direct** :
    - Réception de `@coach-alert` dans `handleCoachAlert(detail)` avec message différencié selon `detail.reason` (`'bad_trade'` vs `'hanging_piece'`).
    - Bandeau d'action à 2 boutons rapides : `[ 🔄 Reprendre ]` (délégué à `boardApi.coachUndo()`) ou `[ ⏩ Continuer ]` (délégué à `boardApi.coachProceed()`).
    - Priorité d'affichage accordée à l'état de fin de partie (`v-if="isGameOver"`) avant `v-else-if="isAwaitingCoachConfirmation"` dans `PlayActionsPanel.vue`.
  - **Paramétrage & Ergonomie** :
    - Option activable/désactivable dans la modale de réglages (`PlaySettingsModal.vue`) mémorisée dans le `localStorage`.
    - Indicateur visuel `🎓 Coach` dans la barre d'information du joueur (`PlayInfoBar.vue`).
    - Persistance visuelle des glyphes pendant et après le coup adverse jusqu'au coup suivant de l'adhérent.

## [1.13.0] - 2026-11-07

- **Refonte des Boutons d'Action, Arbitrage eg-chessboard 1.8.0, Mode Coach & PGN (`PlayActionsPanel.vue`, `PlayPage.vue`, `usePlayGame.ts`, `chess.ts`, `Chessboard.vue`, `AnalysisPage.vue`, `pgnExport.ts`, `PlayActionsPanel.spec.ts`, `pgnExport.spec.ts`, `usePlayGame.spec.ts`, `chessStore.spec.ts`, `README.md`, `USING.md`)** :
  - **Cycle de Vie Dynamique des Boutons (`PlayActionsPanel.vue`)** :
    - *Avant engagement (`ply === 0 && !isGameOver`)* : Bouton unique pleine largeur `[ Nouvelle partie / Réglages ]` (`size="12"`).
    - *En cours de partie (`ply > 0 && !isGameOver`)* : Suppression du bouton `[Nouv.]` (empêche l'abandon accidentel et oblige à terminer ou abandonner formellement) et masquage du bouton `[Analyse]`. Rendu compact sur 1 ligne : `[Oups]` (parer au missclick, tous modes), `[Aide]` (uniquement en mode Coach), `[Nulle]` (icône `scaleOutline`), et `[Abandon]` (icône `flagOutline`, couleur `danger`).
    - *En fin de partie (`isGameOver`)* : Seuls deux boutons sont conservés à 50% (`size="6"`) : `[Nouveau]` (pour relancer) et `[Analyse]`.
  - **Intégration d'arbitrage `eg-chessboard` 1.8.0** :
    - Bouton **`[Nulle]`** : Appel de `core.offerDraw()`, gestion automatique du refus/accord Stockfish en mode 1 joueur (règle des 20 coups et seuil d'égalité $\le +0.30$ pion) avec notification toast explicative sur refus, et dialogue d'acceptation/refus en mode 2 joueurs (`core.agreeDraw()`, `core.declineDraw()`).
    - Bouton **`[Abandon]`** : Boîte de dialogue de confirmation native avant déclenchement de `core.resign()`, et suppression du bouton drapeau devenu redondant dans la barre d'en-tête de `PlayPage.vue`.
    - Relais des événements `@resign`, `@draw-declined` et `@draw-offer` dans `Chessboard.vue` et `ChessboardEmits`.
  - **Exclusion REST Stricte en Mode Coach** :
    - Les parties disputées avec `coachMode: true` ne sont jamais transmises à `POST /roi/v1/games` ni stockées dans la file d'attente hors-ligne `dame_pending_games`, afin de préserver l'intégrité des statistiques et classements officiels.
  - **Copie PGN Enrichie en Mode Analyse (`AnalysisPage.vue`)** :
    - Bouton d'action avec icône `copyOutline` dans l'en-tête pour copier instantanément le PGN dans le presse-papier avec toast de confirmation.
  - **Enrichissement Maximal des En-têtes PGN (`pwa/src/utils/chess/pgnExport.ts`)** :
    - Module dédié générant le Seven Tag Roster standard complet (`Event`, `Site`, `Date`, `Round`, `White`, `Black`, `Result`) ainsi que les métadonnées étendues d'entraînement (`WhiteElo`, `BlackElo`, `Variant`, `Termination`, `Annotator`, `Takebacks`, `Hints`).
  - **Reprise Résiliente de Partie** :
    - Mémorisation de l'état de fin de partie (`isGameOver`, raison, résultat) dans `chessStore` ; lors du retour sur `/play`, une partie finie verrouille immédiatement le plateau (`viewOnly = true`) et affiche uniquement `[Nouveau]` et `[Analyse]`.

- **Intégration d'`eg-chessboard` v1.7.5 (embarquant `@lichess-org/chessground@^10.5.0`) & Badges Visuels (`Chessboard.vue`, `types.ts`, `AnalysisPage.vue`, `stockfish.ts`, `ChessboardGlyphs.spec.ts`, `AnalysisReview.spec.ts`, `README.md`, `USING.md`)** :
  - **Couche Visuelle de Badges & Glyphes sur `<Chessboard>`** :
    - Élévation native (`z-index: 25`, `overflow: visible`) du calque vectoriel dans `eg-chessboard` 1.7.5 pour empêcher tout masquage par les pièces ou rognage par les cases adjacentes.
    - Exposition des types `BoardGlyph`, `TacticalGlyph`, `AssessmentGlyph` depuis `pwa/src/components/shared/Chessboard/types.ts`.
    - Prise en charge réactive de la prop `glyphs` (`Map<Key, BoardGlyph>` ou `Record<string, BoardGlyph | null>`) dans `Chessboard.vue`, synchronisée sur le plateau principal et sur la modale zoom plein écran.
    - Exposition des méthodes publiques `setGlyph()`, `clearGlyphs()`, `getGlyph()`, `getGlyphs()` via `defineExpose`.
  - **Affichage Automatique en Revue de Partie Stockfish (`AnalysisPage.vue`)** :
    - Exploitation native des badges de jugement (`!!`, `??`, `!`, `?`, `?!`, `★`, `✓`, `•`) sur la case de destination lors de la navigation dans l'historique analysé (`viewNext()`, `viewPrevious()`, `viewHistory(ply)`).
    - Nettoyage rigoureux des glyphes (`clearGlyphs()`) lors de la fermeture du bilan, de l'annulation ou de l'affichage de la position « Avant le coup ».
  - **Sécurité Stockfish & Prise en Passant** :
    - Animation native fluide en un seul cycle des captures en passant.
    - Contrôle et validation stricte des URLs des workers (`isValidStockfishUrl`), interdisant les protocoles `data:` et `javascript:`.

## [1.12.4] - 2026-11-05

- **Liaison Bidirectionnelle Agenda ⟷ Bénévolat (`AgendaSegmentView.vue`, `AgendaCalendarView.vue`, `AgendaDetailContent.vue`, `BenevolatSegmentView.vue`, `BenevolatDetailContent.vue`, `BenevolatPage.vue`, `types/api/agenda.ts`, `types/api/benevolat.ts`, `_public-components.scss`, `agendaBenevolatLinking.spec.ts`, `README.md`, `USING.md`)** :
  - **Passage de l'Agenda vers le Bénévolat** :
    - Badge interactif `[ 🤝 Bénévoles demandés ]` affiché dans les vues Liste et Calendrier lorsqu'un appel à bénévoles est actif (`linked_benevolat.is_active`), avec redirection in-app directe.
    - Carte dédiée `.card-linked-benevolat` insérée dans la fiche détail de l'événement avec description et bouton d'action principal CTA *« 🤝 Participer comme bénévole → »*.
  - **Passage du Bénévolat vers l'Agenda** :
    - Pastille `[ 📅 Événement associé ]` présente sur les items de la liste des appels (en cours, terminés et table desktop) renvoyant directement vers la fiche de l'événement lié.
    - Bannière informative interactive `.banner-linked-agenda` positionnée en tête de formulaire de vote renvoyant vers `/agenda/:id`.
  - **Typage Strict & Contrats de Données Partagés** : Ajout de `src/types/api/agenda.ts` et `src/types/api/benevolat.ts` (`LinkedBenevolatSummary`, `LinkedAgendaSummary`, enrichissement des modèles `AgendaEvent` et `Benevolat`).
  - **Styles SCSS Centralisés** : Définition des classes canoniques dans `pwa/src/theme/public/_public-components.scss` dans le strict respect de l'architecture KISS (zéro style inline, zéro balise `<style>`).
  - **Assurance Qualité & TDD** : Suite de tests `agendaBenevolatLinking.spec.ts` validant les navigations, le rendu conditionnel et la résilience hors-ligne.

- **Correction du Routage des Boutons d'Appel à Bénévoles dans les Articles (`wpContentParser.ts`, `useInternalLinks.ts`, `router/index.ts`, `benevolatShortcodeRouting.spec.ts`, `wpContentParser.spec.ts`)** :
  - **Alignement de la Route Canonique** : Correction du chemin généré par `parseWpContent` pour pointer vers `/benevolat/participation/:id` au lieu de `/tabs/benevolat/participation/:id`.
  - **Redirections Défensives du Routeur** : Ajout de redirections `/tabs/benevolat/participation/:id`, `/tabs/benevolat/:id` et `/tabs/benevolat` vers les routes canoniques, éliminant l'anomalie « Actualité introuvable ».
  - **Prise en Charge du Shadow DOM** : Utilisation de `event.composedPath()` dans `useInternalLinks.ts` pour capturer correctement l'attribut `data-path` au travers des Web Components Ionic (`<ion-button>`).


## [1.12.3] - 2026-11-04

- **Gestion du Nombre de Bénévoles Souhaités par Créneau Horaire (`BenevolatDetailContent.vue`, `BenevolatPage.vue`, `BenevolatDetailPage.vue`, `benevolat.ts`, `benevolatNeeded.spec.ts`, `README.md`, `USING.md`)** :
  - **Affichage Dynamique Public** : Restitution du ratio `(X inscrit(s) / Y souhaité(s))` ou `(X inscrit(s))` pour chaque créneau horaire sans restriction de quota à la soumission.
  - **Tableau de Bord & Vue Admin Enrichie** :
    - Bandeau récapitulatif présentant le nombre de participants uniques (`total_distinct_voters`) et la synthèse des créneaux pourvus (`X / Y créneaux pourvus`).
    - Jauges d'avancement par tranche horaire avec badges colorés réactifs (bleu `primary` si l'objectif est atteint, rouge `danger` si incomplet).
    - Ajout de la colonne « Besoins » dans la `DataTable` et intégration dans l'export CSV des appels à bénévolat.
  - **Couche Réseau & Données Consolidées** : Intégration de l'action `fetchBenevolatStats` (`/dame/v1/benevolats/{id}/stats`), exploitation du dictionnaire `dame_benevolat_counts` et alignement avec les types partagés `dame-types`.
  - **Tests Unitaires & Assurance Qualité** : Ajout de la suite `benevolatNeeded.spec.ts` validant les libellés publics, le singulier/pluriel et la colorimétrie des badges en mode administration.
  - **Documentation Vivante** : Actualisation des sections API REST et Bénévolat dans `README.md` et `USING.md`.

## [1.12.2] - 2026-10-29

- **Centralisation & Finalisation du Formatage des Horaires et Détection des Saisons HelloAsso (`seasonUtils.ts`, `HelloAssoPage.vue`, `HelloAssoDetailPage.vue`, `seasonUtils.spec.ts`, `README.md`, `USING.md`)** :
  - **Modularisation & Centralisation (`seasonUtils.ts`)** : Extraction et partage des utilitaires `extractTimeFormatted`, `formatCampaignSchedule` et `getCampaignSeason` réutilisés par l'ensemble des composants d'administration et publics.
  - **Prise en charge des Datetimes MySQL avec espace** : Élimination de l'anomalie de découpage produisant des dates corrompues (ex: `25 23:00:00/10/2026`) lors de la conversion de chaînes issues de MySQL (`YYYY-MM-DD HH:MM:SS`), garantissant un affichage `DD/MM/YYYY`.
  - **Formatage des Horaires pour Événements Monojours** : Affichage enrichi des plages horaires pour les événements sur une seule journée (ex. `25/10/2026 (14h00 à 17h00)` ou `25/10/2026 (à 14h00)`), préservation de la mention `Du ... au ...` pour les événements multi-jours et `Formulaire permanent` pour les collectes sans date.
  - **Priorisation de la Date de Fin pour la Saison Sportive** : Détermination de la saison sportive basée en priorité sur `end_date` (ex: une adhésion ouverte fin juin 2026 mais s'étendant jusqu'en août 2027 est désormais attribuée à la saison `2026-2027` et non `2025-2026`).
  - **Collectes Permanentes Trans-Saisonnières** : Les formulaires permanents ou sans date définie restent désormais visibles quel que soit le filtre de saison sportive sélectionné et arborent le badge dédié « Permanente ».
  - **Couverture de Tests Unitaires (`seasonUtils.spec.ts`)** : 28 tests validant l'extraction d'horaires, l'exclusion des marqueurs `00:00:00`/`23:59:59`, les différents scénarios de plages calendaires et l'attribution de saison.
  - **Mise à Jour de la Documentation** : Actualisation de `README.md` et `USING.md` reflétant les règles de gestion des horaires et des saisons.

## [1.12.1] - 2026-10-29

- **Ajustement des Catégories de Filtre HelloAsso (`HelloAssoPage.vue`, `HelloAssoDetailPage.vue`, `USING.md`)** :
  - Alignement des options de filtrage et d'affichage sur le champ `form_type` de HelloAsso : *Tous (avec le total)*, *Événements (Event)*, *Adhésions (Membership)*, *Dons (Donation)*, *Boutique (Shop)*, et *Paiement direct (Checkout)* conditionnel si présent dans les collectes.
  - Harmonisation des badges visuels et de l'export CSV pour refléter les libellés traduits en français.

## [1.12.0] - 2026-10-27

- **Nouveau Module d'Administration HelloAsso — Billetterie & Émargement (`views/admin/HelloAssoPage.vue`, `views/admin/HelloAssoDetailPage.vue`, `stores/ticketing.ts`, `types/api/ticketing.ts`, `router/index.ts`, `AdminLayout.vue`, `_admin-components.scss`, `ticketingStore.spec.ts`, `README.md`, `USING.md`)** :
  - **Entrée Menu & Routage Dédié** : Intégration d'une nouvelle entrée « HelloAsso » dans le menu latéral d'administration (`AdminLayout.vue`, icône `ticketOutline`) pointant vers `/admin/helloasso` et `/admin/helloasso/:id` (avec alias de redirection transparente `/admin/ticketing`).
  - **Tableau de Bord des Collectes (`HelloAssoPage.vue`)** :
    - Rendu responsive dual-mode via `DataTable` (grille tabulaire desktop avec colonnes triables et vue cartes optimisée mobile via le slot `#mobile-item`).
    - Filtre par saison sportive (détection automatique de la saison de chaque collecte via `seasonUtils.ts`, sélection par défaut de la saison courante et option *Toutes les saisons*).
    - Filtre par catégorie de collecte (*Tournois*, *Adhésions*, *Stages*, *Dons & Autres*).
    - Recherche globale instantanée, jauge visuelle de pointage et total collecté en euros formaté.
    - Export CSV des campagnes avec encodage UTF-8 BOM (`\uFEFF`) pour Excel.
  - **Pointage & Émargement en Temps Réel (`HelloAssoDetailPage.vue`)** :
    - Synthèse haute avec barre de progression de présence en temps réel (`checked_in_count / total_items`), pourcentage d'émargement et ventilation par formule tarifaire (`tiers`).
    - Bouton d'action de **pointage 1-clic** sur chaque participant avec mise à jour optimiste immédiate (`checkinMutation`) et retour visuel (vert « Présent » / contour « Pointer »).
    - Fiche détail modale complète au clic sur un participant : identité, date de naissance, téléphone, email, licence FFE, code FIDE, Elo, club, payeur, tarif et date d'enregistrement.
    - Badges d'appartenance : `[ ★ Adhérent ]` (vert) si rattaché au club, `[ Externe / Ligue ]` (bleu/gris) et badge de source (`HelloAsso` en ligne vs `Sur place`).
    - Recherche textuelle locale instantanée sur nom, prénom, licence, club, email et payeur.
    - Filtres rapides par statut (*Tous*, *Présents*, *En attente*) et segmentation par tarif.
    - Inscription sur place intégrée : modale avec sélection du tarif HelloAsso (ou saisie libre), montant ajustable, choix du moyen de paiement (Espèces, Chèque, Autre) et pointage automatique (`addOnSiteMutation`).
    - Double export : export CSV standard complet et export spécifique arbitre au format Sharly Chess (`boule_inscrits.csv`) avec encodage UTF-8 BOM.
  - **Couche Réseau, Typage & Store Pinia (`stores/ticketing.ts`, `types/api/ticketing.ts`)** :
    - Typage strict TypeScript : `TicketingCampaignDTO`, `TicketingItemDTO`, `AddOnSiteParticipantRequest`, `CampaignCategory` et `CampaignQueryFilters`.
    - Requêtes authentifiées sécurisées via `safeFetch` avec injection automatique du token JWT et support des paramètres optionnels `form_type`, `orderby` (défaut `start_date`) et `order` (défaut `desc`).
    - Mutations TanStack Query avec annulation proactive des requêtes en vol (`cancelQueries`), mise à jour optimiste du cache local et invalidation synchrone.
  - **Couverture de Tests Unitaires (`ticketingStore.spec.ts`)** :
    - Suite complète de tests validant la récupération des campagnes avec filtres/tri, la récupération des participants avec filtres, la mutation de pointage 1-clic et l'ajout d'inscrits sur place.

## [1.11.0] - 2026-10-26

- **Optimisation et Filtrage Strict de l'Agenda en Mode Liste (`AgendaSegmentView.vue`, `stores/agenda.ts`, `LeClubPage.vue`, `AgendaSegmentView.spec.ts`, `agendaStore.spec.ts`, `USING.md`)** :
  - **Exclusion Définitive des Événements Antérieurs** : La vue Liste affiche désormais strictement et exclusivement les événements en cours ou à venir. Aucun événement passé ne peut apparaître dans cette liste, même si l'historique a été chargé au préalable via le calendrier.
  - **Chargement Direct et Exhaustif Sans Palier** : Remplacement du chargement par paliers (pages de 20 avec scroll infini) par un chargement direct et intégral de tous les événements à venir dès l'accès à l'agenda (`fetchAllUpcoming`), supprimant les composants `ion-infinite-scroll` (haut et bas) de la vue liste.
  - **Préservation Intégrale de la Vue Calendrier** : La vue Calendrier conserve son fonctionnement complet et permet de continuer à naviguer dans le passé (mois par mois via `fetchMonthEvents`) pour consulter les archives d'événements.
  - **Couverture de Tests Unitaires** : Ajout de suites de tests dédiées validant l'exclusion stricte des événements passés en vue liste, l'absence de pagination infinie et la récupération multi-pages immédiate dans le store.

- **Correction et Fiabilisation de la Transmission des Parties vers ROI (`PlayPage.vue`, `usePlayGame.ts`, `chess.ts`, `USING.md`)** :
  - **Prise en Charge des Identités Mixtes & Administrateurs** : Correction du filtre de transmission dans `chessStore.saveCompletedGame` pour autoriser les administrateurs/entraîneurs (`wp_virtual`, `member_id = 0`) en plus des adhérents (`member_id > 0`), tout en excluant rigoureusement les utilisateurs non authentifiés et les responsables légaux (`representative`).
  - **En-tête de Sélection d'Identité `X-Selected-Identity`** : Transmission systématique de l'identifiant d'identité active (`identity.id`) lors des requêtes REST vers `POST /roi/v1/games` et lors de la synchronisation hors ligne, assurant l'attribution exacte de la partie dans ROI.
  - **Règle Métier des Abandons (Seuil de 30 demi-coups / 15 coups complets)** :
    - Les parties terminées (échec et mat, nulle, pat) sont transmises sans condition de longueur.
    - Les abandons de partie (via le nouveau bouton drapeau dans la barre d'outils, la réinitialisation de l'échiquier ou la bascule vers l'analyse) ne sont enregistrés et transmis que s'ils atteignent au moins **30 demi-coups (15 coups complets)** (`ply >= 30`), éliminant la pollution de la base par des parties abandonnées prématurément.
  - **Ergonomie & Abandon Explicite** : Ajout d'un bouton d'abandon avec icône drapeau (`flagOutline`) et modale de confirmation native Ionic (`confirmResign`) dans la barre d'outils de `PlayPage`.
  - **Chronométrage Réel de Partie** : Rétablissement du calcul précis du temps de jeu effectif (`getGameDurationSeconds()`) transmis dans le champ `duration`.
  - **Synchronisation Hors Ligne Fiabilisée** : Dépilement automatique de la file d'attente locale `dame_pending_games` au montage de `PlayPage` et avant chaque nouvel enregistrement de partie.
  - **Couverture de Tests Unitaires** : Ajout d'une suite complète de tests dans `chessStore.spec.ts` et `usePlayGame.spec.ts` validant le filtrage des identités, le seuil des 30 demi-coups, la mise en file d'attente hors ligne et les en-têtes réseau.

- **Refonte Responsive & Optimisation du Module d'Analyse (`AnalysisPage.vue`, `_learning-layout.scss`, `_learning-components.scss`, `README.md`, `USING.md`)** :
  - **Affichage Responsive Dual-Mode (Mobile vs Tablette / Ordinateur)** :
    - Sur mobile portrait (`< 768px`) : Agencement en colonne unique avec échiquier en tête et corps de page scrollable (`:scroll-y="true"`), permettant de faire défiler naturellement les actions, la carte de bilan et l'historique complet des coups.
    - Sur tablette et ordinateur (`≥ 768px` ou paysage) : Disposition ergonomique en 2 colonnes côte-à-côte (échiquier carré `1:1` et barre d'évaluation à gauche, commandes, carte de bilan et historique des coups à droite).
  - **Correction de la Géométrie et de la Stabilité de l'Échiquier** :
    - Suppression de la règle intrusive `.main-board { height: 100% !important; }` en mode paysage et assouplissement de l'alignement (`align-items: center`) dans `.board-wrapper-with-eval`, rétablissant le calcul intrinsèque 1:1 de `eg-chessboard` (`padding-bottom: 100%`) et éliminant définitivement l'étirement des cases en rectangles verticaux sur écran large ou lors du redimensionnement.
    - Synchronisation rigoureuse de l'état de visualisation (`getHistoryViewerState()`) : résout la discordance où le dernier coup était surligné dans l'historique alors que l'échiquier affichait la position initiale.
    - Ajout d'un bouton d'accès rapide « Position initiale » en tête de la table d'historique, actif dès l'arrivée sur l'écran d'analyse et permettant de naviguer instantanément à la position de départ.
    - Persistance du conteneur de la barre d'évaluation dès l'activation du mode direct, évitant tout décalage d'agencement (layout shift) et assurant le tracé immédiat et exact des flèches vectorielles de conseil.
    - Correction de la réactivité de `totalPlyCount` (passage en `ref` réactive synchronisée dans `refreshDisplay()`) résolvant l'anomalie d'affichage `Coup 35 / 0`.
  - **Navigation Didactique du Bilan & Double Flèche Visuelle (`AnalysisPage.vue`, `AnalysisReview.spec.ts`)** :
    - *Positionnement Automatique Avant-Coup ($N-1$)* : Dès la sélection d'un coup dans l'historique ou à l'issue de la génération du bilan (sélection automatique du premier coup imprécis ou erreur), l'échiquier se positionne sur la position de départ précédant l'exécution du coup ($N-1$).
    - *Double Flèche Visuelle Simultanée* : Tracé vectoriel simultané du coup joué (coloré selon l'appréciation : rouge pour gaffe, jaune pour imprécision/erreur, bleue pour bon coup) et de la flèche verte du meilleur coup alternatif recommandé par Stockfish.
    - *Fiche Didactique du Coup (`analysis-move-card`)* : Carte contextuelle détaillée affichant le coup joué, le meilleur coup, les annotations SAN, les flèches directionnelles et un sélecteur à deux positions (« Avant le coup » / « Après le coup ») pour comparer visuellement la position de départ et la position résultante.
    - *Cohérence « Conseil » & « Éval direct »* : En mode Bilan, le bouton Conseil restitue directement la recommandation du bilan pour le coup analysé, et l'Éval direct évalue la position au trait du joueur qui doit exécuter ce coup.
  - **Correction et Optimisation Complète du Mode Sombre (Dark Mode)** :
    - *Pont de Compatibilité Variables Step (`variables.css`)* : Définition d'un mappage `@media (prefers-color-scheme: dark)` redirigeant les anciennes variables `--ion-color-step-50..900` vers les variables de fond sombre natives d'Ionic 8/9 (`--ion-background-color-step-*`), éliminant les fallbacks clairs inopinés en mode sombre.
    - *Contraste Garanti de la Carte de Bilan (`accuracy-box`)* : Adaptation des blocs Blancs (`white-box` sur fond ardoise sombre contrasté `#334155`) et Noirs (`black-box` sur fond noir bleuté `#0f172a`), garantissant une lisibilité parfaite des scores de précision.
    - *Contraste de la Fiche de Coup & Bouton Position Initiale* : Stylisation explicite en mode sombre pour `move-details-grid`, les indicateurs de flèches saturées, les symboles de pièces et le bouton « Position initiale ».
  - **Mise à Niveau du Moteur d'Échiquier (`eg-chessboard` 1.7.2)** :
    - Intégration de la version 1.7.2 d'`eg-chessboard` embarquant la correction native des coups UCI de roque (`e1c1`/`e8c8`), l'auto-recyclage transparent du worker Stockfish en cas d'erreur de calcul, la gestion des scores de mat terminal (`mate 0`) dans la barre d'évaluation, ainsi que l'utilitaire `normalizePgn()` pour la conversion automatique des notations avec zéros (`0-0-0`) et figurines Unicode (`♔...♟`).
    - Ré-export de `normalizePgn()` dans `pwa/src/utils/chess/stockfish.ts` avec tests unitaires de validation.


## [1.10.1] - 2026-10-13

- **Optimisation Granulaire des Styles d'Échiquier `eg-chessboard` & Découpage CSS Dynamique (`Chessboard.vue`, `useChessThemeLoader.ts`, `chessPreferences.ts`, `ChessThemeCustomizer.vue`)** :
  - **Élagage Massif du CSS Global de l'Échiquier** : Remplacement de l'import statique de `eg-chessboard/style.css` (374 Ko avec l'ensemble des 10 jeux de pièces vectoriels SVG encodés) par `eg-chessboard/base.css` (13.1 Ko), générant un gain de plus de **96.5%** sur la feuille de style centrale de l'échiquier.
  - **Nouveau Composable `useChessThemeLoader` (`useChessThemeLoader.ts`)** : Chargement paresseux dynamique du style CSS correspondant exclusivement au jeu de pièces sélectionné par l'utilisateur (ex. `cburnett.css` : 11.9 Ko), avec mémorisation des styles déjà chargés pour éviter toute requête redondante.
  - **Synchronisation Réactive du Store (`chessPreferences.ts`)** : Injection automatique du style de pièces actif lors de l'initialisation, de la mise à jour des préférences ou du rétablissement des valeurs par défaut.
  - **Préchargement Intelligent dans le Profil (`ChessThemeCustomizer.vue`)** : Déclenchement de `preloadAllPieceSets()` uniquement lorsque l'utilisateur déplie l'accordéon de personnalisation, garantissant un défilement 100% fluide sans micro-coupure sur les deux rouleaux (pièces et fond).

- **Optimisation des Performances Frontend PWA & Réduction Drastique du Bundle Initial (`ContenuPage.vue`, `PlayPage.vue`, `router/index.ts`, `main.ts`, `vite.config.ts`, `AGENTS.md`)** :
  - **Éclatement du Chunk d'Exercices (`ContenuPage.vue`)** :
    - Remplacement de l'import statique des 16 types d'exercices et des lecteurs (`LeconReader`, `VideoReader`) par `defineAsyncComponent(() => import(...))`.
    - Réduction de la taille du chunk de `159.73 kB` (42.98 kB gzip) à **`9.87 kB`** (3.56 kB gzip), soit une **baisse de 93.8%** du JavaScript évalué au chargement d'une page de contenu.
    - Chaque type d'exercice est désormais isolé dans un micro-chunk indépendant chargé exclusivement à la demande.
  - **Chargement Asynchrone des Modales (`PlayPage.vue`)** :
    - Conversion de `PlaySettingsModal` en `defineAsyncComponent(() => import(...))`, allégeant le chargement initial de la vue de jeu d'échecs (passage de `13.28 kB` à `11.03 kB`).
  - **Découpage Dynamique Strict de Vue Router (`router/index.ts`)** :
    - Unification de toutes les routes sous le pattern déclaratif direct `component: () => import(...)`, éliminant les imports statiques intermédiaires et renforçant l'étanchéité des graphes de dépendances Rollup/Vite.
  - **Élagage des Feuilles de Styles Globales Ionic (`main.ts`)** :
    - Suppression des 4 feuilles de style utilitaires inutilisées (`float-elements.css`, `text-transformation.css`, `flex-utils.css`, `display.css`).
    - Élimination des avertissements de minification émis par LightningCSS concernant la pseudo-classe non reconnue `host-context`.
    - Conservation exclusive des utilitaires réellement employés dans les templates (`padding.css`, `text-alignment.css`).
  - **Intégration d'un Visualiseur de Bundle (`vite.config.ts`, `package.json`)** :
    - Intégration de `rollup-plugin-visualizer` générant une cartographie interactive HTML (`pwa/dist/stats.html`) lors de chaque compilation de production.
  - **Consolidation des Directives Projet (`AGENTS.md`)** :
    - Inscription de l'obligation d'opérer sur une branche git dédiée pour tout chantier de refactorisation ou d'optimisation transverse.
    - Inscription des règles impératives de code-splitting et de limitation des styles utilitaires Ionic.
  - **Séparation Stricte Enregistrement vs Mise en File (Register vs Enqueue)** : Les styles et scripts de la bannière d'installation PWA (`dame-pwa-public-installer`) sont désormais enregistrés de façon précoce sur `wp_enqueue_scripts` à priorité `5` via `wp_register_style()` et `wp_register_script()`, puis mis en file contextuellement à priorité `10`.
  - **Stratégie de Chargement Différé WP 6.3+ (`defer`)** : Utilisation du tableau d'arguments `array( 'strategy' => 'defer', 'in_footer' => true )` pour éliminer le blocage du rendu DOM et optimiser le First Contentful Paint (FCP) et les scores PageSpeed / Site Kit.
  - **Conditionnement Contextuel & Exclusion des Requêtes Sans Interface** : Neutralisation automatique du chargement lors des flux RSS (`is_feed()`), aperçus (`is_preview()`), embeds (`is_embed()`) et requêtes REST/AJAX (`wp_is_json_request()`).
  - **Filtre de Contrôle Déclaratif** : Ajout du filtre `apply_filters( 'dame_pwa_should_enqueue_installer', true )` permettant aux thèmes ou plugins tiers de restreindre ou désactiver l'affichage de la bannière d'installation.
  - **Shortcode à la Demande (`[dame_pwa_installer]`)** : Ajout d'un shortcode pour déclencher le chargement des scripts/styles et injecter le conteneur d'installation PWA exclusivement sur les pages ciblées ou blocs Gutenberg.
  - **Couverture de Code (DevTools Coverage)** : Élimination de 100% du CSS et JS inutilisé sur les vues non ciblées ou désactivées par filtre.

## [1.10.0] - 2026-10-11

- **Intégration Native de la Visionneuse Photos `eg-media` dans la PWA (`EgMediaViewer.vue`, `WpContentRenderer.vue`, `wpContentParser.ts`, `egMedia.ts`, `_public-components.scss`, `EgMediaViewer.spec.ts`, `wpContentParser.spec.ts`, `README.md`, `USING.md`)** :
  - **Prise en charge Multi-Sources & Décodage Déclaratif (`wpContentParser.ts`)** :
    - Détection automatique des blocs WordPress `wp-block-eg-media-viewer` et `.eg-viewer` insérés dans les actualités, tournois et événements d'agenda.
    - Double compatibilité transparente : support du format moderne Interactivity API (`data-wp-context`) et du format local/classique (`data-images-json`, `data-layout`, `data-tempo`, `data-limit`, `data-slideshow`).
    - Prise en charge native des galeries hébergées localement sur WordPress ainsi que des serveurs distants Piwigo (`photos.echiquier-ledonien.fr`).
  - **Grille Justifiée Responsive & Performance Web Vitals (`EgMediaViewer.vue`)** :
    - Calcul dynamique des ratios d'aspect et bases flex (`flex-grow`, `flex-basis`) pour composer une mosaïque fluide de photos.
    - Affichage exhaustif direct de l'ensemble des photos (sans seuil de pagination limitatif) couplé aux attributs natifs `loading="lazy"` et `decoding="async"` pour garantir des performances optimales et une consommation réseau minimale.
  - **Visionneuse Plein Écran (Lightbox) Multi-Appareils** :
    - **Téléportation DOM** : Conteneur de plein écran téléporté sur le `body` (`<Teleport to="body">`) pour s'affranchir des débordements et contraintes de scroll des conteneurs parents.
    - **Interactions Mobiles & Tactiles** : Navigation par gestes de balayage swipe tactile (`@touchstart`, `@touchend`) avec détection de seuil fluide (45px).
    - **Interactions Ordinateur & Clavier** : Navigation au clavier par touches Flèche Gauche, Flèche Droite et fermeture via Échap (`Escape`), complétée par des boutons de navigation flottants.
    - **Bandeau de Défilement Inférieur Intelligent** : Bande de miniatures synchronisée défilant automatiquement (`scrollIntoView({ inline: 'center' })`) pour toujours maintenir la vignette active centrée à l'écran.
  - **Composant Partagé Réutilisable `<WpContentRenderer>`** :
    - Analyse et rendu hybride des contenus WordPress alternant blocs HTML sécurisés (`v-safe-html`) et blocs interactifs `eg-media`.
    - Déploiement homogène dans `NewsDetailContent.vue`, `TournamentDetailContent.vue` et `AgendaDetailContent.vue`.
  - **Charte Graphique Centralisée & Conformité AGENTS.md** :
    - Zéro style inline statique et zéro balise `<style>` dans les composants Vue.
    - Centralisation exclusive dans `pwa/src/theme/public/_public-components.scss` (`.eg-viewer`, `.eg-viewer__justified-grid`, `.eg-lightbox`).
    - Aucune utilisation de `backdrop-filter: blur` pour préserver la fluidité Safari iOS.
  - **Couverture de Tests Unitaires Complète** : Tests unitaires dédiés pour le parseur (`wpContentParser.spec.ts`) et le composant visionneuse (`EgMediaViewer.spec.ts`).

- **Revue, Optimisation des Styles & Durcissement Thèmes Clair/Sombre (3 Thèmes + CORE) (`_base.scss`, `_chessboard.scss`, `_learning-components.scss`, `_learning-layout.scss`, `_public-components.scss`, `_public-layout.scss`, `PublicHomePage.vue`, `BenevolatPage.vue`, `PreInscriptionPage.vue`, `OrderViewer.vue`, `QuiSuisJeViewer.vue`, etc.)** :
  - **Éradication Complète des Styles Inline Statiques** : Suppression de plus de 50 occurrences de `style="..."` résiduelles dans les composants et vues (`PublicHomePage`, `BenevolatPage`, `PreInscriptionPage`, sous-sections de pré-inscription, viewers d'apprentissage `OrderViewer`, `QuiSuisJeViewer`, `TypeMarcheHeros`, pages d'authentification et administration). Seules les liaisons dynamiques JS calculées (couleurs de catégories et appariements d'exercices) sont désormais conservées.
  - **Classes Canoniques Transverses Enrichies (`theme/core/_base.scss`)** : Ajout de `.dame-brand-header` (en-tête de marque standardisé avec logo et nom du club), `.dame-badge-group` (cluster d'alignement flex pour badges d'état et actions), `.dame-list-chevron` (chevron d'item de liste normalisé), `.badge--dimmed`, `.icon--dimmed` et `.full-width`.
  - **Mutualisation par Domaine Métier dans `theme/`** :
    - *Public* (`_public-components.scss`, `_public-layout.scss`) : Classes dédiées pour les formulaires de pré-inscription (`.pre-inscription-title`, `.identity-select-card`, `.optin-item`, `.optin-checkbox`, `.optin-text`, `.postal-code-input`, `.consent-checkbox`, `.foyer-up-to-date`), l'agenda (`.slot-time-block`, `.slot-count`, `.survey-action-container`) et l'authentification (`.auth-logo`, `.banner-huge-icon`, `.header-large-icon`, `.system-panel`).
    - *Learning* (`_learning-components.scss`, `_learning-layout.scss`) : Normalisation des conteneurs de résolution et d'interaction (`.learning-full-width`, `.learning-step-resolution`, `.exercise-action-wrapper`, `.empty-placeholder`, `.empty-icon`, `.learning-interaction-column`, `.learning-interaction-instruction`).
  - **Sécurisation de la Lisibilité Thème Clair / Sombre (Journée / Soir)** :
    - Correction du champ de saisie de notation (`.notation-input`) qui forçait un fond blanc pur `#ffffff` combiné à `--ion-color-step-900` (rendant le texte blanc invisible sur fond blanc en mode sombre). Remplacement par les variables adaptatives Ionic (`--ion-item-background`, `--ion-card-background`, `--ion-text-color`).
    - Adaptation du conteneur d'historique de coups (`.move-history-container`) avec fond et bordure adaptatifs.
    - Contraste renforcé des bannières d'alerte (`.dame-banner--success`, `.dame-banner--danger`) via media query `prefers-color-scheme: dark` appliquant les nuances tint pour fond sombre.
    - Adaptation des indicateurs de variantes (`.variant-indicator-bar`) avec fond translucide RGBA et texte adaptatif.
    - Harmonisation systématique des couleurs de libellés et titres sur `--ion-text-color`.
  - **Conformité Stricte AGENTS.md** : Suppression des filtres `backdrop-filter: blur(8px)` sur `.floating-exit-fullscreen-btn` pour garantir des performances optimales et l'absence d'artefacts graphiques sur WebKit / Safari iOS.

- **Prise en charge et Transcription Robuste des Widgets et Liens HelloAsso (`helloAsso.ts`, `TournamentDetailContent.vue`, `AgendaDetailContent.vue`, `NewsDetailContent.vue`, `helloAsso.spec.ts`, `README.md`, `USING.md`)** :
  - **Interception des Widgets Iframe HelloAsso (`helloAsso.ts`)** : Détection et transcription automatique des balises `<iframe>` injectées côté serveur par l'extension WordPress HelloAsso (`type="widget-bouton"` / `widget-vignette`) avant leur suppression par DOMPurify. Extraction sécurisée de la source (`src`) et nettoyage du suffixe technique (`/widget-bouton`, `/widget-vignette`, `/widget`) pour rediriger directement vers la page complète de l'événement.
  - **Tolérance Étendue des Shortcodes HelloAsso** : Prise en charge des shortcodes textuels `[helloasso ...]` incluant les entités HTML (`&quot;`), les guillemets typographiques (`“`, `”`, `«`, `»`), et la flexibilité sur les noms d'attributs (`campaign=`, `url=`, `link=`, ou URL directe).
  - **Bouton d'Action Natif Ionic** : Conversion standardisée de tout appel HelloAsso en composant d'action `<ion-button expand="block" ...>` avec libellé clair *« S'inscrire à l'événement »* ouvrant le formulaire sécurisé dans le navigateur.
  - **Harmonisation Multi-Composants & Tests Unitaires** : Remplacement des expressions régulières locales dans `TournamentDetailContent.vue`, `AgendaDetailContent.vue` et `NewsDetailContent.vue` par l'utilitaire centralisé et validation par une suite complète de tests unitaires (`helloAsso.spec.ts`).

- **Ajout du Module d'Administration « Événements » (`EventsPage.vue`, `AdminAgendaDetailPage.vue`, `AdminLayout.vue`, `router/index.ts`, `stores/agenda.ts`, `seasonUtils.ts`, `_admin-components.scss`, `seasonUtils.spec.ts`, `README.md`, `USING.md`)** :
  - **Menu d'administration & Routage** : Ajout de l'entrée « Événements » dans le menu latéral d'administration entre « Contacts » et « Appels à bénévoles » (`/admin/agenda`), avec routes protégées et vue détaillée (`/admin/agenda/:id`) équivalente à l'affichage public.
  - **Grille de données réactive (`DataTable`)** : Liste des événements ordonnée par défaut par ordre chronologique croissant (date de début puis heure de début) avec colonnes de date, plage/horaires, titre, badge de catégorie coloré et lieu.
  - **Filtre par Saison Sportive** : Calcul automatique des saisons (du 1er septembre de l'année X au 31 août de l'année X+1). Le filtre déroulant propose *Toutes les saisons*, la *Saison courante* (sélectionnée par défaut) puis les *Saisons antérieures* par ordre décroissant.
  - **Export Excel / CSV Enrichi** : Export selon la saison active avec l'intégralité des métadonnées disponibles (ID, titre, dates début/fin, horaires/plage, journée entière, catégories avec codes couleurs, saison, lieu, adresse postale, code postal, ville, type/niveau de compétition et description).
  - **Utilitaires et Tests Unitaires Dédiés** : Création de `seasonUtils.ts` pour le calcul et formatage des saisons/horaires avec couverture complète de tests unitaires (`seasonUtils.spec.ts`).

- **Correction du Filtrage Multi-Saisons dans l'Administration des Adhérents (`DataTable.vue`, `DataTableToolbar.vue`, `types.ts`, `MembersPage.vue`, `ContactsPage.vue`, `DataTable.spec.ts`)** :
  - **Correction du Fallback de Filtre (`DataTableToolbar.vue`)** : Remplacement du repli systématique sur `defaultValue` par la valeur neutre `'all'` lorsque le filtre de colonne TanStack Table est réinitialisé (`undefined`), résolvant le dysfonctionnement où la sélection de « Toutes les saisons » réappliquait automatiquement la saison active courante.
  - **Initialisation Déclarative des Filtres (`DataTable.vue`)** : Application unique et isolée de la valeur par défaut (`defaultValue`) lors du montage initial de la table sans écraser les changements de sélection ultérieurs de l'utilisateur.
  - **Nettoyage & Synchronisation Réactive (`MembersPage.vue`, `ContactsPage.vue`)** : Suppression de l'assignation forcée résiduelle dans le cycle de vue de `MembersPage.vue` et ajout du callback `onChange` sur `DataTableFilterConfig` pour les filtres dépendants.
  - **Couverture de Tests Unitaires (`DataTable.spec.ts`)** : Ajout d'une suite de tests automatisés vérifiant l'application de la valeur par défaut et le basculement fluide et persistant sur « Toutes les saisons ».

- **Adaptation & Harmonisation du Mode Sombre (Dark Mode) pour les Thèmes Public & Core (`pwa/src/theme/`, `CHANGELOG.md`)** :
  - **Calendrier & Vue Agenda (`_public-components.scss`, `_public-layout.scss`)** :
    - Remplacement des variables de repli statiques blanches (`--ion-color-step-50: #f9f9f9`) dans les cellules avec événements (`.day-cell.has-events:not(.is-selected)`) par des variables adaptatives (`--ion-background-color-step-100`, `--ion-color-step-100`) pour éviter les cellules blanches en mode sombre.
    - Application de la couleur de texte adaptative `--ion-text-color` sur les numéros de jours (`.day-number`), les titres de mois (`.month-title`), les en-têtes de jour sélectionné (`.selected-day-header h3`) et les jours de semaine (`.weekday-cell`).
    - Adaptation du badge de date d'agenda (`.agenda-date-badge`) via le canal RGBA `--ion-color-primary-rgb` avec opacité douce.
  - **Profil, Personnalisateur d'Échiquier & Éléments Publics (`_public-components.scss`, `_public-layout.scss`)** :
    - Correction des contrastes du sélecteur de thèmes d'échiquier (`.wheel-picker-wrapper`, `.wheel-header-item`, `.wheel-highlight-lens`, `.wheel-divider`, `.wheel-item`).
    - Remplacement des couleurs fixes sur `.system-title`, `.system-version`, `.avatar-icon`, `.admin-access-content` et le conteneur d'invitation de connexion (`.prompt-header p`).
  - **Tokens & Classes Canoniques Core (`_base.scss`, `_club-badges.scss`, `_shared.scss`)** :
    - Adaptation des bordures universelles `--dame-card-border` avec `--ion-background-color-step-150` et canal alpha textuel pour un fondu subtil en dark mode.
    - Remplacement des fonds de badges `.dame-badge` (`--admin`, `--rep`, `--member`) par des opacités RGBA s'adaptant automatiquement au thème clair/sombre.
    - Normalisation des contrastes pour `.dame-stat-box`, `.dame-banner`, `.meta-title`, `.consigne-text`, `.signature-label`, `.detail-lead` et les tableaux `.detail-body table`.

- **Structuration du Thème Administration, Harmonisation Canonique & Compatibilité Dark Mode (`pwa/src/theme/`, `views/`, `components/`, `README.md`, `USING.md`)** :
  - **Correction du Contraste en Mode Sombre (`_datatable.scss`)** : Remplacement des variables de repli statiques blanches par les variables dynamiques Ionic (`--ion-card-background`, `--ion-item-background`, `--ion-background-color-step-*`, `--ion-text-color`) pour assurer une lisibilité parfaite des tableaux de données (`DataTable`), de la barre de recherche (`.custom-searchbar`) et des sélecteurs de filtre (`.filter-item`) en mode sombre automatique / nocturne.
  - **Structuration du Pilier Administration (`theme/admin/`)** :
    - `_admin-layout.scss` : Menu latéral Ionic `ion-menu` (largeur standard 280px), états actifs des items de navigation (`.menu-item.active`), pied de menu fixe (`.menu-footer`) et section tableau de bord (`.dashboard-section`).
    - `_admin-components.scss` : Fiches de contact et gestion (`.organization-name`, `.contact-gender`, `.contact-name`, `.role-name`), formulaires de pré-inscription et santé (`.form-container`, `.section-title`, `.health-info-box`, `.radio-group-container`, `.radio-options`, `.consent-item`, `.signature-section`, `.identity-select-card`, `.copy-adh-container`, `.legal-rep-prevention-note`), autocomplétion d'adresses BAN (`.suggestions-outer-container`, `.suggestions-list`) et actions de téléchargement (`.pdf-buttons`, `.success-icon`).
  - **Rapprochement et Unification avec le Modèle Canonique Core** :
    - Déplacement de la classe transverse `.multiline-large-title` dans `core/_base.scss` pour un partage universel entre Public, Learning et Admin.
    - Utilisation des bannières canoniques `.dame-banner` (`--info`, `--danger`) dans `PreInscriptionPage.vue` en lieu et place des styles dupliqués `.info-banner` et `.error-banner`.
    - Alignement de `MessageDetailPage.vue` sur le corps de texte enrichi `.detail-body` et les grilles de statistiques `.dame-stat-grid` / `.dame-stat-box`.
    - Uniformisation des cartes de confirmation avec `.dame-panel` dans `PreInscriptionSuccessCard.vue`.

- **Refactorisation de l'Architecture SCSS & Standardisation par Classes Canoniques (`pwa/src/theme/`, `views/`, `components/`, `README.md`, `USING.md`)** :
  - **Reclassement Logique en Piliers Métier** : Transfert de l'ensemble des règles de style du module de jeu (`PlayPage`) et d'analyse interactive (`AnalysisPage`) depuis `theme/public/` vers `theme/learning/` (`_learning-layout.scss`, `_learning-components.scss`).
  - **Système de Design & Classes Canoniques Explicites (`theme/core/`)** :
    - Définition des tokens universels (`--dame-card-radius`, `--dame-item-radius`, `--dame-card-border`, `--dame-card-shadow`) dans `_base.scss`.
    - Création des classes canoniques partagées : `.dame-panel` (cartes/panneaux standard), `.dame-list-item` (items interactifs avec hover doux), `.dame-btn-large` (boutons d'action 48px), `.dame-empty-state` (états vides ou introuvables), `.dame-meta-card` (en-têtes de match/analyse), `.dame-badge` (badges de rôle `--admin`, `--rep`, `--member`), `.dame-stat-grid` / `.dame-stat-box` (grilles de métriques, classements ELO et licences FFE), `.dame-banner` (bannières contextuelles et état hors-ligne), et `.detail-header` (en-tête de vues de détail).
  - **Dédoublonnage & Remplacement par Classes Canoniques Uniques (Option 1)** :
    - Élimination des doublons et règles obsolètes dans `_public-components.scss` (`.badge`, `.badge-admin/rep/member`, `.elo-grid`, `.elo-item`, `.elo-label`, `.elo-val`, `.tournament-info-grid`, `.info-item`, `.info-label`, `.info-value`, `.detail-card`, `.admin-access-card`, `.redirect-banner`, `.success-message`, `.offline-banner`, `.event-main-title`).
    - Mise à jour et alignement direct des templates Vue (`ProfilePage.vue`, `TournamentDetailContent.vue`, `AgendaDetailContent.vue`, `BenevolatDetailContent.vue`, `LoginPage.vue`, `RegisterPage.vue`, `TournamentPage.vue`, `TournoisSegmentView.vue`, `NewsPage.vue`, `MemberDetailPage.vue`, `ChessThemeCustomizer.vue`, `PlayInfoBar.vue`, `AnalysisPage.vue`).
  - **Correction Affichage Indicateur de Catégorie Agenda (`AgendaSegmentView.vue`, `_public-components.scss`, `_base.scss`)** : Rétablissement de la barre latérale de couleur de catégorie (`.category-color-bar`) et de la position relative sur `.dame-list-item`, ainsi que des styles de statut d'événement (`.past-event`, `.upcoming-title`).
  - **Correction Largeur SplitMasterDetail Tablette / Ordinateur (`_learning-layout.scss`)** : Isolation de la restriction `max-width: 800px` aux seuls conteneurs d'apprentissage pour permettre aux grilles 1/3 - 2/3 (`SplitMasterDetail`) de la section Club d'occuper harmonieusement toute la largeur disponible sur grand écran.
  - **Documentation Vivante** : Mise à jour synchrone du catalogue des classes et conventions de style dans `README.md` et `USING.md`.

## [1.9.0] - 2026-10-04

- **Modernisation WordPress 7.1, Directives Globales & QA Pré-Packaging (`AGENTS.md`, `scripts/package.cjs`, `pwa/src/stores/auth.ts`, `package.json`)** :
  - **Contrôle Qualité Pré-Packaging Automatisé** : Intégration de la validation systématique de la suite QA (`type-check`, `lint`, `test:unit`, `phpstan`) avant génération de l'archive de production dans `scripts/package.cjs`.
  - **Nettoyage & Synchronisation du Cache TanStack Query** : Purge systématique et complète des requêtes en cache (`queryClient.clear()`) lors de la déconnexion utilisateur (`logout()`) dans le store `auth`.
  - **Directives de Développement & Options API** : Déclaration formelle des règles WP 7.1 (`autoload => false` sur les options volumineuses), PSR-4 / PHP 8.4 strict et harmonisation des scripts npm pour les exécutions CI/CD (`vitest run`).

- **Harmonisation et Typage Strict avec le package partagé `dame-types` (`stores/`, `composables/`, `views/`, `package.json`)** :
  - **Stores Pinia & Contrats de Données** : Alignement de `benevolat.ts` (`Benevolat`, `BenevolatDay`, `BenevolatTimeSlot`, `BenevolatReponse`), `agenda.ts` (`AgendaEvent`, `AgendaEventCategory`) et `auth/types.ts` (`MemberIdentity as Identity`, `AssociatedMember`) pour consommer directement les types exposés par `dame-types`.
  - **Composables & Formulaires de Préinscription** : Typage strict de `usePreInscriptionForm.ts` et `usePreInscriptionApi.ts` avec `PreInscriptionFormData`, `PreInscriptionDTOData` et substitution des chaînes magiques par les énumérations partagées (`Gender`, `GenderType`).
  - **Vues & Composants** : Alignement des composants d'agenda, bénévolat et vue adhérent (`MemberDetailPage.vue`) sur les types stricts partagés sans `any` ni interfaces locales dupliquées.

- **Intégration du bundle de styles standardisé de `eg-chessboard` (`Chessboard.vue`, `CHANGELOG.md`)** :
  - **Adoption du bundle CSS unifié** : Remplacement des imports modulaires fragmentés par l'import standardisé `import 'eg-chessboard/style.css'`, intégrant nativement la structure de base, les thèmes et les 10 jeux de pièces avec SVGs inlinés en Data-URIs base64.
  - **Maintenance et simplification** : Centralisation des styles de l'échiquier dans le wrapper maître `<Chessboard>` et élimination des multiples imports CSS redondants.

- **Intégration du flux de confirmation par courriel en Préinscription (`PreInscriptionPage.vue`, `usePreInscriptionApi.ts`, `USING.md`)** :
  - **Prise en charge du courriel de confirmation** : Les soumissions de préinscription depuis la PWA (nouvelle demande ou modification) déclenchent désormais l'envoi d'un courriel d'accusé de réception automatique à l'adhérent et à ses représentants légaux, intégrant le rappel des modalités de paiement (HelloAsso) et les documents PDF complétés et signés électroniquement.

## [1.8.0] - 2026-09-27

- **Mutualisation des Encarts Pédagogiques & Substitution d'Affichage Zero-Scroll en Types 13 et 14 (`LearningFeedbackCallout.vue`, `CapOuPasCapViewer.vue`, `OuvreBoiteViewer.vue`, `_learning-components.scss`, `TypeCapOuPasCap.spec.ts`, `README.md`, `USING.md`)** :
  - **Création du composant partagé `LearningFeedbackCallout.vue`** : Encapsulation unifiée des encarts pédagogiques riches (`.learning-callout` avec types `success`, `error`, `info`, `tip`, `quote`, `warning`) avec titre, icône contextuelle et texte descriptif multi-lignes.
  - **Affichage des Commentaires & Explications en Type 14 (Cap ou pas cap ?)** :
    - Extraction automatique des commentaires textuels attachés à la position finale du mini-PGN (nettoyés des balises `[%cal]` / `[%csl]`) ou de `move_explication`.
    - En cas de bonne réponse en variante QCM Oui/Non ou QCM Multiple, l'encart d'explication pédagogique s'affiche simultanément avec la révélation des formes graphiques (flèches/cercles) sur l'échiquier.
  - **Substitution Mobile First (Zero-Scroll) pour Types 13 (Ouvre'boîte) et 14 (Cap ou pas cap ?)** : Lorsque la carte est résolue, la zone d'options/choix QCM (carte de questions et boutons) s'efface au profit du composant `LearningFeedbackCallout`, garantissant un affichage d'explication parfaitement calé dans le viewport mobile sans aucun défilement vertical sous le pied de page fixe.

- **Interactivité, Adaptation Dynamique et Lisibilité de l'Exercice Type 13 (Ouvre'boîte) (`OuvreBoiteViewer.vue`, `TypeOuvreBoite.vue`, `_learning-components.scss`, `ouvreBoiteParser.spec.ts`, `README.md`, `USING.md`)** :
  - **Double Mode d'Interaction Joueur** : Remplacement de l'échiquier passif (`view-only: true`) par un échiquier interactif permettant de jouer directement le coup d'ouverture sur l'échiquier (tactile ou glisser-déposer) en plus des boutons textuels sous l'échiquier. En cas de mauvais coup joué, l'explication est affichée et l'échiquier se réinitialise automatiquement après temporisation pour permettre de retenter.
  - **Filtrage Dynamique des Cartes Vides** : Détection et exclusion automatique des slots PGN non renseignés. Le compteur de cartes s'ajuste désormais fidèlement au nombre réel de mini-PGNs configurés par l'entraîneur (ex: `Carte 1 / 1` au lieu de `1 / 6` quand 1 seul mini-PGN est renseigné). Prise en charge transparente des formats tableau `exercices: [...]` et objet racine `pgn: "..."`.
  - **Harmonisation Visuelle & Lisibilité Optimale de l'Encart Pédagogique** : Refonte de `.learning-callout` pour adopter un fond neutre clair identique à la zone de commentaire PGN (`var(--ion-color-step-100, #f4f5f8)`), avec un texte sombre à fort contraste et coloration appliquée exclusivement sur la bordure latérale gauche (`--success` en vert `#00a32a`, `--error` en rouge `#d63638`).
  - **Élimination des Redondances Visuelles & Centralisation SCSS** : Suppression du bandeau intermédiaire redondant (« ✓ Bonne réponse ! » / « ✗ Mauvais choix ») dans l'explication pour laisser place au texte pédagogique épuré, suppression de styles inline résiduels (`choice-text`, `TypeClassEchecs.vue`) et centralisation des règles dans `_learning-components.scss`.

- **Passage aux Prérequis WordPress 7.1 & PHP 8.4 Strict (`dame-pwa.php`, `phpcs.xml`, `phpstan.neon`)** :
  - Rehaussement du prérequis WordPress à la version 7.1 (`Requires at least: 7.1` et `minimum_wp_version: 7.1`).
  - Déclaration stricte `declare(strict_types=1);` appliquée systématiquement sur 100% des fichiers PHP.
  - Niveau d'analyse statique PHPStan rehaussé au niveau 7 (`level: 7`) avec zéro erreur.
  - Conformité PHPCS totale validée sur l'ensemble du projet.

## [1.7.0] - 2026-09-20

- **Rétablissement de l'Animation Différée du Coup Initial en QCM (Type 14 Cap ou pas cap ?) (`CapOuPasCapViewer.vue`, `TypeCapOuPasCap.spec.ts`, `USING.md`)** :
  - Rétablissement de l'exécution animée du premier coup PGN (`boardApi.value.move(moveSan)`) après un court délai (300ms) dans `initCardState()` pour les variantes QCM lorsque le mini-PGN comporte un déplacement à observer par l'élève, tout en conservant l'affichage statique pur lorsque le mini-PGN ne contient qu'une position FEN sans coup joué.

- **Harmonisation et Unification des Feuilles de Styles de l'Apprentissage (Principe KISS) (`pwa/src/theme/learning/`, `TypeMarcheHeros.vue`, `OrderViewer.vue`, `PgnViewer.vue`, `CapOuPasCapViewer.vue`, `TypePartieHeros.vue`, `TypePosiPlan.vue`, `README.md`, `USING.md`)** :
  - **Architecture Modulaire Partagée** : Centralisation complète de l'ensemble des règles visuelles de l'Apprentissage dans `pwa/src/theme/learning/` (`_learning-layout.scss` et `_learning-components.scss`) et interdiction absolue d'ajouter des balises `<style>` locales dans les 16 types d'exercices.
  - **Ergonomie Mobile First & Zéro-Scroll** : Budget vertical optimisé (`38dvh`), échiquiers carrés stricts (1:1) sans arrondis pour un alignement parfait des pièces, et bascule automatique en 2 colonnes (`split-view`) pour tablettes paysage et ordinateurs.
  - **Standardisation des Briques Communes** :
    - *Encart pédagogique* `.learning-callout` avec 5 déclinaisons sémantiques (`--info`, `--tip`, `--quote`, `--success`, `--error`).
    - *Bandeau d'action sous l'échiquier* `.learning-instruction-bar` (style neutre sans barre latérale).
    - *Boutons de choix QCM* `.choice-btn` compacts (38px de hauteur, padding 6px 12px) et toggles OUI/NON `.neutral-toggle` (32px/36px).
    - *Cartes d'interaction* `.interaction-card` et `.exercise-card` harmonisées avec le `ContentHeader` (fond blanc, sans bordure, ombre douce 1px 3px).
    - *Palettes tactiles* `.learning-piece-palette` (6 colonnes) et `.setup-palette-grid` (7 colonnes x 2 lignes pour 12 pièces + gomme).
    - *Lecteur PGN* unifié avec neutralisation propre des boîtes de commentaires vides via `.comment-empty`.
  - **Réduction de la Dette Technique** : Élimination de plus de 400 lignes de CSS dupliquées et réduction de 28% de la taille du bundle CSS compilé sur `ContenuPage`.

- **Refonte Complète du Type 5 (Posi'Plan) basée sur Étude PGN avec Embranchements et Variantes (`TypePosiPlan.vue`, `posiPlanParser.ts`, `posiPlanParser.spec.ts`, `TypePosiPlan.spec.ts`, `README.md`, `USING.md`)** :
  - **Saisie PGN Unique & Découpage Automatique** : Parsing automatique d'une étude PGN complète (ex: export Lichess) avec détection du choix initial à 3 branches et des moments de choix QCM sur la ligne principale.
  - **Choix Initial & Exploration des Variantes** :
    - Dès la position de départ, affichage de l'échiquier avec formes initiales (`[%cal]`, `[%csl]`), instruction claire et 3 boutons de choix (labels français + SAN).
    - Exploration interactive des variantes alternatives avec contrôles de navigation PGN (`Début`, `Précédent`, `Suivant`), bulles de commentaires et formes dynamiques.
    - Bouton d'action proéminent **« ⬅️ Retourner au choix initial »** pour réexaminer la position de départ à tout moment.
  - **Progression sur la Branche Principale** :
    - Enchaînement fluide des étapes de défilement PGN et des QCM de choix tactiques/stratégiques avec explications détaillées pour chaque coup.
  - **Harmonisation Visuelle et Ergonomique** : Intégration complète de `ContentHeader` (métadonnées, consigne dynamique, badge d'étape) et `SeriesCardFooter` (feedback vert/rouge, transition d'étape fluide et célébration finale).

  - **Constantes & Libellés Centralisés** : `ROLE_NAMES_FR`, `ROLE_LETTERS_FR`, `ROLE_FEMININE`, `CHAR_TO_ROLE`, `getPieceLabel`, `getPieceDisplayName` (gestion automatique des accords en genre/couleur) et `cleanNotation`.
  - **Notation & Verbalisation** : `toFrenchNotation`, `toInternationalNotation`, `squareIndexToString`, `formatMoveInFrench`, `formatMoveWithFrenchSan`.
  - **Parsing des Formes PGN** : `extractShapesAndComment` et `extractShapesAndText` pour dédupliquer l'analyse des annotations `[%csl]`, `[%cal]`, `[%cpl]` à travers tous les parsers et viewers (`partieHerosParser`, `ouvreBoiteParser`, `associPlanParser`, `ABCDaireTactiqueViewer`, `CapOuPasCapViewer`).
  - **Algorithme de Mélange** : `shuffleArray` (Fisher-Yates immuable) unifié pour tous les exercices (`partieHerosParser`, `ouvreBoiteParser`, `OrderViewer`, `TextOrderViewer`, `MatchingViewer`, `TypeMarcheHeros`).
  - **Tests Unitaires Vitest** : Ajout de la suite de tests dédiée `chessNotation.spec.ts` (100% passante).

- **Automatisation Intégrale des Mises à Jour & Système Anti-Cache PWA (`pwa/vite.config.ts`, `pwa/src/main.ts`, `pwa/src/composables/usePwaUpdate.ts`, `pwa/src/views/ProfilePage.vue`, `pwa/public/.htaccess`, `README.md`, `USING.md`)** :
  - **Génération Dynamique de `version.json`** : Plugin Vite personnalisé générant automatiquement `version.json` dans `pwa/dist/` à chaque build (avec version de `package.json` et horodatage `buildTime`), exclu du pré-cache Service Worker (`globIgnores: ['**/version.json']`).
  - **Enregistrement Service Worker avec `updateViaCache: 'none'`** : Remplacement de l'enregistrement générique par un enregistrement natif forçant le navigateur à ignorer le cache HTTP pour les vérifications de `sw.js` (crucial sous iOS Safari WebClip et Android).
  - **Contrôle Actif avec Cache-Buster** : Requêtes directes `fetch('./version.json?_t=' + Date.now(), { cache: 'no-store' })` exécutées au lancement, au réveil de l'écran (`visibilitychange`, `pageshow`, reprise Capacitor `appStateChange`), toutes les 15 minutes et sur le bouton du profil.
  - **Auto-Purge & Actualisation Transparente** : Dès qu'une nouvelle version serveur est détectée (`versionServeur !== versionLocale`), purge immédiate du `CacheStorage` (`window.caches`) et de `DAME_QUERY_CACHE` (TanStack) puis rechargement de la page avec préservation intégrale de la session utilisateur.
  - **En-têtes HTTP Anti-Cache (`pwa/public/.htaccess`)** : Directives ciblées `mod_headers` (`no-cache, no-store, must-revalidate`) sur `sw.js`, `index.html`, `version.json` et les manifestes sans aucune règle de réécriture d'URL (`RewriteRule`).

- **Options de Réponses Dynamiques & Rétrocompatibilité QCM pour le Type 14 (Cap ou pas cap ?) (`CapOuPasCapViewer.vue`, `TypeCapOuPasCap.vue`, `TypeCapOuPasCap.spec.ts`, `README.md`, `USING.md`)** :
  - **Moteur QCM Dynamique** : Support d'une liste configurable d'options de réponses (`options_reponse`) aussi bien pour le QCM Simple (1 question, ex: 3 choix *« BLANC / NOIR / ÉGALE »*) que pour le QCM Multiple (N propositions, ex: 4 choix numériques *« 0 / 1 / 2 / 3 »*).
  - **Rétrocompatibilité Totale** : Rétention et interprétation transparente de l'ensemble des 50+ exercices existants sans `options_reponse` (repli automatique sur *« OUI / NON »*, support des booléens `true`/`false` et index `qcm_bonne_reponse`).
  - **Styles Adaptatifs** : Rendu visuel soigné avec pastilles colorées standardisées pour OUI (vert) / NON (rouge) et style neutre/actif pour les choix personnalisés.
  - **Couverture de Tests Unitaires Vitest** : Ajout de tests unitaires validant le QCM Simple 3 choix et le QCM Multiple à choix numériques.

- **Refonte UX Mobile de l'Étape 2 pour la Marche du Héros (Type 7) (`TypeMarcheHeros.vue`, `README.md`, `USING.md`)** :
  - **Grille Compacte à 2 Colonnes** : Remplacement de l'affichage vertical 1 colonne par une grille à 2 colonnes (`cards-grid-2col`) identique à l'Étape 1, permettant d'afficher simultanément l'ensemble des 5 (ou 3) diagrammes sur un seul écran de smartphone en mode portrait sans aucun défilement.
  - **Réordonnancement par *Tap & Swap* Tactile** : Échange fluide et instantané des positions par simple toucher successif de deux cartes avec mise en surbrillance bleue (`is-swap-selected`), éliminant les frottements et imprécisions du glisser-déposer Ionic (`<ion-reorder-group>`) sur mobile.
  - **Centrage Visuel de la Carte Impaire** : Alignement centré automatique de la 5e position sur la rangée finale pour un équilibre visuel optimal.
  - **Nettoyage Architectural** : Suppression des dépendances et imports Ionic superflus (`IonReorderGroup`, `IonReorder`, `IonIcon`, `reorderTwoOutline`) dans le composant.

- **Standardisation Intégrale des Appels HTTP vers `safeFetch` (`usePreInscriptionApi.ts`, `BenevolatDetailContent.vue`, `TournamentDetailContent.vue`, `auth.ts`, `RegisterPage.vue`, `geoApi.ts`)** :
  - **Pré-inscription (`usePreInscriptionApi.ts`)** : Remplacement des `fetch` natifs par `safeFetch` pour le pré-remplissage adhérent, la soumission du formulaire et le téléchargement des attestations/autorisations PDF. Suppression du retry 401 artisanal au profit du rafraîchissement transparent du jeton JWT natif à `safeFetch`.
  - **Bénévolat & Tournois (`BenevolatDetailContent.vue`, `TournamentDetailContent.vue`)** : Migration de la récupération des votes, de la soumission de proposition d'aide bénévole et du chargement des fiches tournois vers `safeFetch` avec protection par timeout d'invalidation (4s).
  - **Auth & Inscription (`auth.ts`, `RegisterPage.vue`)** : Sécurisation de la récupération du profil utilisateur et de l'inscription avec les délais de timeout réseau appropriés.
  - **API Gouv (`geoApi.ts`)** : Ajout d'un garde-fou `AbortController` (3s) sur les suggestions d'adresses et de communes pour éviter tout gel d'interface en cas d'indisponibilité des services de l'État.

- **Harmonisation des Stores Pinia & Modularisation de l'Authentification (`auth.ts`, `news.ts`, `tournament.ts`, `NewsPage.vue`, `types.ts`, `jwtService.ts`, `appConfig.ts`, `identitiesService.ts`)** :
  - **Modularisation de `auth.ts`** : Découpage du méga-store monolithique de 780 lignes en sous-modules spécialisés dans `pwa/src/stores/auth/` (`types.ts`, `jwtService.ts`, `appConfig.ts`, `identitiesService.ts`) tout en conservant une façade `useAuthStore` unifiée garantissant 100% de rétrocompatibilité pour tous les composants.
  - **Harmonisation TanStack Query dans `news.ts`** : Suppression du double état (*Dual State* avec `customPosts` et `isCustomLoading`) au profit du cache TanStack Query réactif direct (`queryClient.setQueryData`), avec gestion locale du chargement de recherche/pagination dans `NewsPage.vue`.
  - **Nettoyage de `tournament.ts`** : Suppression de la référence morte `cachedPages` non utilisée.
  - **Alignement Architectural** : Séparation claire et cohérente entre le *Client State* persistant (Pinia avec `pinia-plugin-persistedstate`) et le *Server State* asynchrone mis en cache (TanStack Query `useQuery`).

- **Unification du Wrapper `<Chessboard>` et Centralisation du Lifecycle (`Chessboard.vue`, `types.ts`, `PlayPage.vue`, `AnalysisPage.vue`, `ChessThemeCustomizer.vue`)** :
  - **Migration complète vers `<Chessboard>`** : Remplacement des imports directs de `TheChessboard` dans `PlayPage.vue`, `AnalysisPage.vue` et `ChessThemeCustomizer.vue` par le composant maître unifié `src/components/shared/Chessboard/Chessboard.vue`.
  - **Suppression des duplications** : Élimination des imports redondants de `eg-chessboard/style.css` et du binding manuel des préférences `piece-set`/`board-theme` (gérés de manière transparente par le wrapper).
  - **Support du conteneur flexible (`fitContainer`)** : Ajout de la prop `fitContainer?: boolean` sur `<Chessboard>` pour la gestion dynamique des dimensions sans ratio fixe.
  - **Nettoyage et Lifecycle étanche** : Renforcement du hook `onUnmounted` dans `Chessboard.vue` pour détruire systématiquement à la fois l'échiquier principal (`boardApi`) et l'échiquier modal de zoom (`zoomBoardApi`), prévenant toute fuite de ressources ou de Web Workers Stockfish.

- **Optimisation du Bundle PWA & Gestion de Cache Service Worker (`pwa/vite.config.ts`, `CHANGELOG.md`)** :
  - **Isolation des Dépendances Lourdes (Manual Chunks)** : Découpage de `chess-vendor` (`eg-chessboard`, `chessops`) et `confetti-vendor` (`canvas-confetti`) dans des chunks séparés pour différer leur téléchargement aux seules routes d'échecs (`/play`, `/analysis`).
  - **Allègement du Pré-cache Service Worker (Stockfish)** : Retrait du fichier Stockfish WASM (7.3 Mo) du pré-cache initial (`globPatterns`) au profit d'un téléchargement et d'une mise en cache à la demande (`runtimeCaching` en `CacheFirst`), réduisant le poids d'installation initial de la PWA de plus de 7 Mo.
  - **Nettoyage Automatique des Traces de Debug en Production** : Configuration d'`esbuild` pour purger automatiquement les appels `console.log` et `debugger` lors des builds de production.

## [1.6.9] - 2026-09-17

- **Maintien des Cercles Jaunes d'Observation sur Toutes les Variantes (Type 14 Cap ou pas cap ?) (`CapOuPasCapViewer.vue`, `TypeCapOuPasCap.spec.ts`, `README.md`, `USING.md`)** :
  - Généralisation de l'affichage des repères visuels d'observation (cercles jaunes `[%csl Y...]`) dès la phase de recherche pour l'ensemble des variantes du Type 14 (`qcm_multiple`, `qcm_oui_non`, `move`, `notation`, `setup` en phase mémoire et `clic`).
  - Permet de mettre immédiatement en évidence la pièce d'étude dont il est question dans l'énoncé ou les propositions QCM (ex: Cavalier en e5 entouré en jaune), tout en maintenant masquées les flèches tactiques (`[%cal]`) qui ne sont révélées qu'à la validation de la carte.

## [1.6.8] - 2026-09-17

- **Repère d'Observation Restreint aux Cercles Jaunes (Type 14 Cap ou pas cap ? Variante Clic) (`CapOuPasCapViewer.vue`, `TypeCapOuPasCap.spec.ts`, `USING.md`)** :
  - Limitation des repères visuels d'observation affichés dès le départ aux seuls cercles jaunes/oranges (`[%csl Y...]` via `filterYellowShapes`).
  - Traitement de toutes les autres couleurs de cercles (`R` rouge, `G` vert, `B` bleu...) comme des cibles masquées à découvrir par l'élève, permettant aux entraîneurs de différencier visuellement les camps ou les types d'attaques/défenses dans leurs études sans révéler la solution à l'écran.

- **Affichage Strict de la FEN Initiale en QCM Oui/Non (Type 14 Cap ou pas cap ?) (`CapOuPasCapViewer.vue`, `TypeCapOuPasCap.spec.ts`, `USING.md`)** :
  - Suppression de l'animation automatique du coup PGN à l'affichage de l'échiquier, garantissant la présentation exclusive de la position FEN de départ pour l'exercice sans dévoiler la solution.

- **Préservation des Pièces Posées après « Revoir la position » (Type 14 Setup Mémoire) (`CapOuPasCapViewer.vue`, `TypeCapOuPasCap.spec.ts`, `USING.md`)** :
  - Différenciation de la première consultation de la position (où la bascule initialise un échiquier vierge) des consultations suivantes via le bouton *« 👁️ Revoir la position »*.
  - Maintien et restauration intégrale des pièces déjà reconstituées sur l'échiquier lors du retour à la reconstitution (bouton *« Reprendre la reconstitution »*), évitant la perte du travail déjà accompli par l'apprenant.

## [1.6.7] - 2026-09-17

- **Refonte et Alignement Architectural de l'Exercice Type 13 (Ouvre'boîte) (`OuvreBoiteViewer.vue`, `TypeOuvreBoite.vue`, `ouvreBoiteParser.ts`, `ContenuPage.vue`, `README.md`, `USING.md`, `roi`)** :
  - **Série de 6 Mini-PGN** : Déroulement séquentiel en 6 cartes sous consigne générale avec en-tête unifié `ContentHeader` (badge `Carte X / 6`) et pied fixe `SeriesCardFooter` (`TYPES_AVEC_SERIES_FOOTER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 13, 14]`).
  - **Déduction & Traduction Automatique des Déplacements** : Extraction automatique depuis le PGN de la position de départ (FEN), des flèches indicatrices `[%cal]`, de la bonne réponse (branche principale avec commentaire) et des mauvais choix (variantes alternatives avec commentaires d'explications). Traduction des coups en notation française naturelle (*Pion e2 en e4*, *Fou f1 en b5*, *Cavalier g1 en f3*, *Petit roque (O-O)*...).
  - **Mélange Aléatoire des Choix (Fisher-Yates)** : Présentation des 3 choix dans un ordre aléatoire à chaque carte pour éviter que la bonne réponse ne soit toujours la première.
  - **Panneau Pédagogique Détaillé & Rythme de Lecture** : Affichage d'un panneau d'explication dédié (vert pour la bonne réponse avec animation du coup sur l'échiquier, rouge pour l'erreur avec possibilité de réessayer) permettant à l'élève de lire l'explication complète sans restriction de hauteur ni contrainte de temps, et d'avancer à son rythme vers la carte suivante via `SeriesCardFooter`.
  - **Constructeur WordPress ROI** : Interface d'administration pour Type 13 refondue avec saisie des 6 Mini-PGN (`PgnInput`) et aperçus interactifs en temps réel.

- **Navigation, Fin de Cours & Persistance de Progression (`ContenuPage.vue`, `apprentissage.ts`, `CoursPage.vue`)** :
  - **Redirection vers la Liste des Cours** : Correction de la navigation lors de la complétion du dernier élément d'un cours (bouton *« Terminer le cours »* et transition automatique), renvoyant désormais directement vers la liste des cours (`/apprentissage/cours`) au lieu du hub d'apprentissage (`/tabs/apprentissage`).
  - **Mise à Jour Optimiste Instantanée de la Progression** : Ajout de la mise à jour synchrone du cache TanStack Query (`queryProgression`) dès la réussite d'un exercice/leçon, rendant l'état validé immédiatement disponible en mémoire sans latence réseau.
  - **Attente des Requêtes en Vol lors du Départ de Page (`onBeforeRouteLeave`)** : Sécurisation de la navigation via le hook de routeur garantissant que tout départ (boutons header, retour arrière, navigation fluide) attend la validation de progression réseau avant de changer de page.
  - **Re-synchronisation Automatique au Montage du Cours (`CoursPage.vue`)** : Chargement systématique de la progression lors de l'accès à un cours pour garantir un statut d'éléments toujours conforme au serveur.

- **Notation Française pour les Coups Trouvés en Multi-coups (Type 14 Cap ou pas cap ?) (`CapOuPasCapViewer.vue`, `TypeCapOuPasCap.spec.ts`)** :
  - Conversion et affichage des pastilles de coups trouvés en notation française (R, D, T, F, C au lieu de K, Q, R, B, N) sous le message de complétion/succès (`toFrenchNotation`).

- **Affichage du Conseil pendant la Phase de Mémorisation (Type 14 Setup Mémoire) (`CapOuPasCapViewer.vue`)** :
  - Déplacement de l'encart *Conseil de l'entraîneur* directement dans le panneau de mémorisation sous l'échiquier complet (phase 1) pour guider l'élève pendant l'observation avant la phase de reconstitution de mémoire (phase 2).

## [1.6.6] - 2026-09-16

- **Extension des Variantes du Type 14 (Cap ou pas cap ?) (`CapOuPasCapViewer.vue`, `TypeCapOuPasCap.vue`, `README.md`, `USING.md`)** :
  - **Variante Clic / Sélection (`clic`)** : Sélection interactive au toucher sur l'échiquier avec ajout/suppression de cercles rouges.
    - *Sous-mode Cibles (`cibles`)* : Validation instantanée des cases et pièces cibles définies par les annotations `[%csl ...]` (pièces non protégées, attaques ou défenses du coup joué).
    - *Repères Visuels d'Observation (`clic`)* : Maintien visible du cercle jaune/orange (`[%csl Y...]`) sur la pièce jouée à observer pendant toute la recherche de l'élève sans le compter parmi les cibles, et révélation automatique de toutes les flèches d'attaque (rouges) et de défense (vertes) dès la validation.
    - *Sous-mode Prises possibles & Meilleur coup (`prises_meilleur_coup`)* : Enchaînement en 2 étapes (identification au clic de toutes les prises possibles des deux camps avec cercles de sélection, puis bascule en échiquier actif pour jouer la meilleure prise cible indiquée en vert).
    - *Sous-mode Différentiel de matériel (`materiel`)* : Identification libre de n'importe quelle pièce excédentaire par rapport à l'inventaire matériel FEN adverse, et bouton « ⚖️ Pas de différence de matériel » en cas d'égalité.
  - **Variante Reconstitution / Setup (`setup`)** : Reconstitution de la position sur échiquier vierge depuis une palette complète de 12 pièces (blanches et noires) et outil gomme :
    - *Sous-mode Mémorisation (`memoire`)* : Affichage initial pour observation, bascule par « J'ai mémorisé ! », possibilité de revoir la position sans pénalité et affichage du conseil/indice de l'entraîneur.
    - *Sous-mode Description textuelle (`texte`)* : Présentation de la position sous forme de texte descriptif à reproduire sur l'échiquier.
    - *Affichage & Rendu Tactile de la Palette (`setup`)* : Normalisation du rendu des icônes de pièces (`position: relative !important`, `aspect-ratio: 1/1`) avec disposition responsive en grille 6 et 7 colonnes, garantissant la visibilité permanente et tactile des 12 pièces blanches/noires et de la gomme sans dépendre du survol souris.
  - **Multi-coups pour la Variante Move (`move`)** : Détection automatique des variantes PGN multi-solutions (`1. Nd5+ (1. Bh4+)`) avec compteur de progression (`Trouvés : X/Total`), remise en position automatique après chaque coup trouvé et validation dès que l'ensemble des coups a été joué.
  - **Animation Préalable du Dernier Coup** : Exécution automatique de l'animation du coup joué avant la phase d'interaction élève pour les positions axées sur le dernier coup.

- **Rétablissement de l'Échiquier de Départ après Erreur de Placement (Type 2 Pop'Echecs) (`PlacementViewer.vue`, `TypePopEchecs.spec.ts`)** :
  - **Réinitialisation Complète de la Position** : Correction d'un problème où un clic erroné sur une case déjà occupée supprimait la pièce existante lors du retrait. L'échiquier rétablit désormais rigoureusement la FEN de départ (`setPosition(fenDepart)`) et les formes associées (cercle jaune d'étude) à la fin du délai d'erreur ou dès une nouvelle tentative.


## [1.6.5] - 2026-09-15

- **Nouvelle Variante « Notation » pour les Exercices Type 14 (Cap ou pas cap ?) (`CapOuPasCapViewer.vue`, `TypeCapOuPasCap.vue`, `TypeCapOuPasCap.spec.ts`, `README.md`, `USING.md`)** :
  - **Apprentissage du Repérage & Notation Française** : Présentation de l'échiquier en lecture seule avec détection automatique de chaque pièce présente à partir de la position FEN (`King/R`, `Queen/D`, `Rook/T`, `Bishop/F`, `Knight/C`, `Pawn/case`).
  - **Zone de Saisie Compacte & Ergonomique** : Affichage d'une ligne par pièce avec son icône graphique thématisée selon la couleur blanche/noire, son nom (`Tour blanche`, `Dame noire`, etc.) et un champ de saisie vierge (sans indice textuel superflu ni placeholder).
  - **Validation Intelligente avec Casse Stricte** : Exigence d'une notation rigoureuse (initiale majuscule pour les pièces ex: `Tc2`, minuscules pour les cases et pions ex: `c3`), validation instantanée (coche verte / croix rouge) et prise en charge des pièces multiples identiques (ex: deux cavaliers dont les coordonnées peuvent être saisies dans n'importe quel ordre).
  - **Couverture de Tests Unitaires Vitest** : Ajout de tests unitaires dédiés dans `TypeCapOuPasCap.spec.ts` validant l'extraction de pièces, le rejet des mauvaises casses, la validation stricte, les pièces multiples et le succès de l'exercice.

- **Refonte des Exercices Type 12 (Qui-suis-je ?) en Série de 6 Cartes avec Variantes (`QuiSuisJeViewer.vue`, `TypeQuiSuisJe.vue`, `ContenuPage.vue`, `TypeQuiSuisJe.spec.ts`, `USING.md`)** :
  - **Structure en Série de 6 Cartes** : Gestion séquentielle des 6 cartes d'indices avec en-tête unifié `ContentHeader` (badge `Carte X / 6`), affichage soigné du texte multiligne d'affirmations (`pre-line`) et pied de page fixe `SeriesCardFooter` (activé dans `ContenuPage.vue`).
  - **Variante Pièces (`pieces`)** : Intégration d'une palette tactile des 6 pièces blanches en notation française (`R`, `D`, `T`, `F`, `C`, `P`), prise en charge des notations complètes avec case (`Da1`, `TF4`), détection du bon choix, feedback instantané et déblocage de la carte suivante.
  - **Variante Cases (`cases`)** : Échiquier interactif vide permettant de toucher la case mystère, révélation d'un cercle vert sur la case cible en cas de réussite et progression fluide.
  - **Couverture de Tests Unitaires** : Ajout de la suite de tests complète `TypeQuiSuisJe.spec.ts` validant le bon fonctionnement des deux variantes, les notations françaises, les feedbacks et l'enchaînement des 6 cartes jusqu'au succès.

## [1.6.4] - 2026-09-14

- **Ajustement Responsive & Uniformisation de la Palette de Pièces Type 9 Variante Traces (`ParcoursViewer.vue`, `shared-components.scss`)** :
  - **Harmonisation Mobile avec `ContentHeader`** : Ajustement de la classe canonique `.piece-palette` en `width: 100%`, `box-sizing: border-box`, `border-radius: 8px` et `box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05)` pour aligner parfaitement la largeur du panneau sur celle des cartes d'en-tête `ContentHeader` sur smartphone.
  - **Taille Uniforme des 6 Pièces sans Débordement** : Configuration de la grille en `repeat(6, minmax(0, 1fr))` avec `min-width: 0`, `width: 100%`, `box-sizing: border-box` sur `.piece-btn`, assurant la visibilité intégrale et la taille strictement identique des 6 boutons (Roi, Dame, Tour, Fou, Cavalier, Pion) sur tous les modèles d'iPhone.

- **Dégagement Inférieur de Défilement sous le Footer Fixe & Ajustement QCM Multiple Type 14 (`ContenuPage.vue`, `CapOuPasCapViewer.vue`, `README.md`, `USING.md`)** :
  - **Dégagement Universel de Défilement (`ContenuPage.vue`)** : Application dynamique de la classe `.has-series-footer` avec `padding-bottom: calc(120px + env(safe-area-inset-bottom, 0px) + var(--ion-safe-area-bottom, 0px))` sur `.exercice-container` pour l'ensemble des exercices, leçons et vidéos téléportés dans `ion-footer`. Permet au défilement vertical d'amener facilement toutes les questions et cibles tactiles bien au-dessus du footer fixe sous iOS et Android sans risque de masquage résiduel.
  - **Compacité & Ergonomie des Lignes QCM (`CapOuPasCapViewer.vue`)** : Préservation intégrale des dimensions réglementaires de l'échiquier (`.chessboard-container`, `max-width: min(100%, 38dvh, 440px)`) conformément à `AGENTS.md`, associée à un resserrement propre des marges et des gaps (`gap: 6px`, `padding: 6px 10px`) et `touch-action: manipulation` sur les boutons OUI/NON pour une navigation fluide et compacte sur mobile.

## [1.6.3] - 2026-09-14

- **Synchronisation Sélective par Horodatage (`modified`) & Invalidation Intelligente du Cache d'Apprentissage (`apprentissage.ts`, `apprentissageStore.spec.ts`)** :
  - **Comparaison Différentielle Légère & Économie Réseau Mobile** : Utilisation du champ `modified` présent dans la playlist `/roi/v1/parcours` pour inspecter les entrées du cache local TanStack Query. Seuls les exercices dont l'horodatage a changé côté serveur sont invalidés et re-téléchargés, évitant ainsi toute consommation inutile de données en 4G/5G.
  - **Préchargement et Consultation Ciblés** : `prefetchCoursContenus()` et `fetchContenu()` ignorent les téléchargements pour les contenus déjà en cache avec la même date `modified` et forcent le rechargement immédiat si la version locale est obsolète.
  - **Pull-to-Refresh sur les Écrans d'Apprentissage (`ApprentissageCoursListPage.vue`, `CoursPage.vue`)** :
    - Intégration du composant `<ion-refresher>` sur la liste des cours et sur le détail d'un cours pour permettre à l'utilisateur de forcer l'actualisation à la demande par simple geste de glissement vers le bas.

- **Résolution de la Persistance de Cache & Gestion des Mises à Jour PWA sous iOS Standalone (`main.ts`, `usePwaUpdate.ts`, `ProfilePage.vue`, `Plugin.php`)** :
  - **Surveillance Active du Cycle de Vie du Service Worker (`main.ts`)** : Déclenchement systématique de `registration.update()` à chaque retour au premier plan de l'application (`visibilitychange`, `pageshow`, et reprise Capacitor `appStateChange`) ainsi qu'un intervalle régulier toutes les 30 minutes.
  - **Rechargement Instantané sur `controllerchange` (`main.ts`)** : Écoute de l'événement `controllerchange` sur `navigator.serviceWorker` pour actualiser immédiatement et de façon transparente l'application dès l'activation d'une nouvelle version du Service Worker.
  - **Cache-Busting d'URL Dynamique (`Plugin.php`)** : Injection du paramètre `?v=` synchronisé avec la version du plugin dans `get_pwa_url()` lors de la redirection `/pwa` pour forcer WebKit à contourner le cache local sur les WebClips iOS.
  - **Routage Prioritaire WordPress (`Plugin.php`)** : Interception de `/pwa` sur le hook `init` (priorité 1) avec `wp_redirect( $pwa_url, 302 )` pour garantir l'interception avant les 404 du thème.
  - **Carte Système & Mises à Jour dans le Profil (`ProfilePage.vue`, `usePwaUpdate.ts`)** :
    - Affichage de la version synchronisée de l'application (basée sur `__APP_VERSION__`).
    - Bouton d'actualisation manuelle (*« Rechercher les mises à jour »*) avec notifications de retour (Toasts Ionic).
    - Bouton de purge d'urgence (*« Vider le cache & actualiser »*) nettoyant le `CacheStorage` et le cache de requêtes TanStack tout en préservant scrupuleusement la session et les jetons d'authentification utilisateur.

## [1.6.1] - 2026-09-13

- **Parcours en Boucle Fermée & Détection de Tour Complet Type 9 (Variante Stealth) (`LoopTracker.ts`, `parcoursVariants.ts`, `ParcoursViewer.vue`, `TypeParcours.vue`, `TypeParcours.spec.ts`)** :
  - **Algorithme d'Enroulement Angulaire (*Winding Number*) & 4 Quadrants** : Suivi vectoriel polaire en temps réel par rapport à la pièce adverse centrale avec normalisation $[-\pi, \pi]$ du $\Delta \theta$ et contrôle d'entrée dans les 4 quadrants pour valider les tours complets ($\ge 360^\circ$) et rejeter les allers-retours frauduleux.
  - **Prise en charge de la boucle fermée (Départ = Arrivée)** : Détection automatique des parcours en boucle (`isLoop`), préservation de la pièce du joueur sur la case de départ sans conflit d'écrasement de cercle vert/bleu, et consignes contextuelles adaptées.
  - **Tests Unitaires Vitest** : Validation complète du cycle de 8 coups de Cavalier autour de la Dame en Stealth, de l'élimination des allers-retours frauduleux et du calcul angulaire.


## [1.6.0] - 2026-09-13

- **Refonte des Exercices Type 14 (Cap ou pas Cap ?) en Série de 5 Mini-PGN, Variantes QCM Multiple / Oui-Non / Move & Toggles Neutres (`TypeCapOuPasCap.vue`, `CapOuPasCapViewer.vue`, `ContenuPage.vue`, `TypeCapOuPasCap.spec.ts`, `README.md`, `USING.md`)** :
  - **Série de 5 Mini-PGN avec Scaffold `ContentHeader` & `SeriesCardFooter`** : Déroulement séquentiel des 5 situations sous consigne générale commune avec navigation sécurisée, retours d'erreur/succès intégrés et téléportation fixe dans `ion-footer` (`TYPES_AVEC_SERIES_FOOTER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 14]`).
  - **Toggle Tactile Neutre (3 états : Neutre -> OUI / NON)** : Composant de sélection démarrant sans parti pris (`null`), permettant de basculer tactilement entre OUI (vert émeraude) et NON (rouge rubis).
  - **Variante QCM Multiple (`qcm_multiple`)** : Liste d'affirmations définies pour la série avec toggle neutre individuel pour chaque proposition sur chacun des 5 diagrammes. Révélation complète des shapes au succès de toutes les propositions.
  - **Variante QCM Oui/Non (`qcm_oui_non`)** : Question commune sur les 5 mini-PGN avec grand toggle tactile neutre OUI / NON et révélation des shapes à la bonne réponse.
  - **Variante Move (`move`)** : Déplacement interactif attendu joué directement sur l'échiquier.
  - **Couverture de tests unitaires Vitest** : Création de `TypeCapOuPasCap.spec.ts` validant les 3 variantes, le comportement du toggle neutre et l'avancement de série.

- **Refonte des Exercices Type 9 (Parcours) en Série de 3, Variante Traces & Moteur Extensible (`TypeParcours.vue`, `ParcoursViewer.vue`, `parcoursVariants.ts`, `ContenuPage.vue`, `TypeParcours.spec.ts`, `README.md`, `USING.md`)** :
  - **Déroulement en Série de 3 Parcours** : Transition d'un format mono-parcours vers une séquence de 3 parcours progressifs par exercice avec `ContentHeader` (consigne dynamique, badge `Parcours X / 3`) et `SeriesCardFooter` (feedbacks direct succès/erreur, indications contextuelles selon la variante, avancement sécurisé).
  - **Moteur et Registre Extensible de Variantes (`parcoursVariants.ts`)** :
    - Variantes intégrées : `standard` (respect des obstacles rouges et arrivée), `pacman` (obligation de capturer toutes les pièces adverses avant l'arrivée), `stealth` (interdiction des cases surveillées par les pièces adverses et des cases rouges) et `traces` (*« Mais qui a bien pu laisser ces traces ? »*).
    - Architecture modulaire permettant l'ajout immédiat de nouvelles variantes de règles sans modification du visualiseur d'échiquier.
    - Ajout de la fonction utilitaire `removePieceFromSquareInFen` pour manipuler et vider proprement des cases cibles dans les FEN standard.
  - **Variante Traces & Palette de Sélection des Pièces** : Présentation d'un échiquier sans pièce avec uniquement les cercles de traces (`shapes`) et intégration d'une palette des 6 pièces blanches (Roi, Dame, Tour, Fou, Cavalier, Pion). Révélation de la position complète avec la pièce dès validation du bon choix.
  - **Masquage Initial des Flèches et Pièce d'Arrivée (Variantes `standard` et `stealth`)** : Masquage des flèches (`shapes` avec destination) et de la pièce présente sur le cercle vert (`caseArrivee`) lors de l'affichage initial (`!isSolved`), avec affichage complet du diagramme d'origine dès la réussite du parcours.
  - **Intégration Footer Fixe (`TYPES_AVEC_SERIES_FOOTER`)** : Ajout du type `9` dans `TYPES_AVEC_SERIES_FOOTER = [1, 2, 3, 4, 5, 6, 7, 8, 9]` dans `ContenuPage.vue`, suppression des anciens toasts `useFeedback` au profit du panneau persistant.
  - **Couverture de Tests Unitaires** : Création de la suite complète `TypeParcours.spec.ts` (95 tests) validant l'ensemble des règles de déplacement, le masquage/restauration du diagramme initial, le fonctionnement de la palette de traces et l'enchaînement des 3 parcours.

- **Zoom Universel Plein Écran par Appui Prolongé / Clic Droit (`Chessboard.vue`, `DiagramViewer.vue`, `MatchingViewer.vue`, `TypeMarcheHeros.vue`, `OrderViewer.vue`, `JugementFinalViewer.vue`, `ChessboardZoom.spec.ts`, `README.md`, `USING.md`)** :
  - **Intégration Native dans `Chessboard.vue` & `DiagramViewer.vue`** : Ajout de la prop `zoomable?: boolean` directement sur le composant socle `Chessboard.vue` (et activée par défaut à `true` sur `DiagramViewer.vue`).
  - **Interaction Tactile & Desktop Ergonomique** : Prise en charge de l'appui prolongé (touch 500ms avec tolérance de glissement anti-scroll de 10px), du clic prolongé souris et du clic droit (`contextmenu`). Neutralisation automatique du clic parent lors du relâchement post-zoom pour éviter les fausses sélections de cartes.
  - **Modale Agrandie Téléportée (`<Teleport to="body">`)** : Affichage d'un aperçu grand format net et immersif avec coordonnées algébriques, préservation des thèmes et des flèches/formes d'analyse (`shapes`), avec fermeture par clic overlay, bouton croix ou touche `Échap`.
  - **Généralisation à tous les Échiquiers Multi-Colonnes / Compacts de l'Apprentissage** :
    - **Type 6 (Associ'Plan / `MatchingViewer.vue`)** : Possibilité d'agrandir en plein écran chacun des 4 mini-échiquiers d'association sans perturber la sélection des cartes.
    - **Type 7 (Marche du Héros / `TypeMarcheHeros.vue`)** : Factorisation et suppression du code doublon au profit du composant partagé.
    - **Type 1 & Class'Échecs (`OrderViewer.vue`)** : Factorisation et suppression du code doublon au profit du composant partagé.
    - **Type 15 (Jugement Final / `JugementFinalViewer.vue`)** : Activation du zoom sur les 3 scénarios miniatures d'observation.
    - **Lecteur de Leçons (`LeconReader.vue`)** : Support automatique du zoom sur les diagrammes intégrés.

- **Correction de la Navigation Contenu vers Cours (`ContenuPage.vue`)** :
  - **Filtrage du Watcher de Route** : Ajout de la condition `route.path.startsWith('/contenu/')` dans le watcher de `route.params.id`. Empêche le composant `ContenuPage` (maintenu en cache par Ionic/Vue Router) de tenter de charger l'identifiant du cours (`roi_cours`) via l'endpoint `/wp-json/roi/v1/contenu/<id>` lors du retour vers `/cours/:id`, ce qui provoquait une erreur 404 et un message d'échec dans la console.

- **Refonte et Alignement Architectural de l'Exercice Type 7 (Marche du Héros) (`TypeMarcheHeros.vue`, `ContenuPage.vue`, `ContentHeader.vue`, `PuzzleViewer.vue`, `README.md`, `USING.md`)** :
  - **Parcours Itératif Décomposé par Série** : Remplacement du regroupement global préalable par un traitement étape par étape, série après série (modes 3x5 ou 5x3).
  - **Étape 1 (Sélection en Grille 2 Colonnes)** : Présentation des positions dans une grille fluide à 2 colonnes réduisant par deux la longueur de défilement, avec cartes diagrammes compactes et toggle de sélection tactile (`✓`). Suivi dynamique du décompte des positions sélectionnées et restantes directement intégré au `SeriesCardFooter` fixe et immobile.
  - **Étape 2 (Ordonnancement Chronologique Combiné Glisser-Déposer & Permutation)** : Classement des cartes de la série en colonne unique avec grands échiquiers confortables, poignée de glisser-déposer native Ionic (`<ion-reorder-group>`, `<ion-reorder>`) et interaction tactile alternative *Tap & Swap* (clic sur une carte source puis sur une cible pour les permuter instantanément). Pour la dernière série, passage automatique direct à cette étape avec les cartes restantes.
  - **Étape 3 (Coup Décisif)** : Échiquier de puzzle interactif (`PuzzleViewer`) pour trouver le coup suivant et valider la série. Validation instantanée du coup gagnant (suppression de la latence artificielle d'une seconde).
  - **Intégration Unifiée `ContentHeader` & `SeriesCardFooter`** : Ajout du Type 7 à `TYPES_AVEC_SERIES_FOOTER = [1, 2, 3, 4, 5, 6, 7, 8]` dans `ContenuPage.vue` pour le portail téléporté. Centralisation de tous les retours (succès, erreurs, compteurs de sélection et indications d'attente) dans le footer fixe. Suppression totale de `toastController`.
  - **Badge Multi-Lignes dans `ContentHeader`** : Prise en charge des retours à la ligne (`\n` avec `white-space: pre-line` et centrage) dans `.step-badge` pour découper proprement `Série X / Y` et `Étape Z : Libellé`, libérant l'espace horizontal pour la consigne textuelle.
  - **Fiabilisation de la Célébration Finale** : Ajustement du seuil de dernière carte dans le footer (`totalCards`) pour garantir que la sous-étape 3 (coup décisif) de la dernière série est impérativement jouée avant le déclenchement de la célébration confettis et la fin de l'exercice.

## [1.5.0] - 2026-09-12

- **Dématérialisation & Signature Électronique Manuscrite (`SignaturePad.vue`, `PreInscriptionHealthSection.vue`, `usePreInscriptionForm.ts`, `PreInscriptionPage.vue`, `README.md`, `USING.md`)** :
  - **Composant Réutilisable `SignaturePad.vue`** : Saisie tactile et souris sur canvas HTML5 haute résolution avec support tactile fluide (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `touch-action: none`), bouton d'effacement et export PNG base64 transparent.
  - **Intégration au Formulaire de Préinscription PWA** :
    - Déploiement conditionnel automatique dès que l'utilisateur coche « NON » à l'ensemble du questionnaire de santé.
    - Consentements obligatoires : attestation sur l'honneur pour majeur, accord conjoint du responsable légal (santé + autorisation parentale) pour mineur.
    - Transmission de la signature au format base64 via `POST /wp-json/dame-pwa/v1/pre-inscriptions` (`signature_image`).
    - Verrouillage réactif du bouton de soumission jusqu'à apposition d'une signature valide et validation des consentements requis.

- **Mise en Évidence des Pièces d'Étude par Cercle Jaune (Types 2 Pop'Echecs & 3 ABCDaire Tactique) (`fenUtils.ts`, `PlacementViewer.vue`, `ABCDaireTactiqueViewer.vue`, `TypePopEchecs.spec.ts`)** :
  - **Maintien Visible du Cercle Jaune en Phase de Recherche** : Ajout de la fonction `filterYellowShapes` dans `fenUtils.ts`. Les cercles jaunes (`brush: 'yellow'` ou `'y'`) restent affichés dès le chargement sur l'échiquier interactif pour guider l'élève sur la pièce d'étude (menacée, clouée...), tout en conservant le masquage des flèches et formes de solution jusqu'à la réussite de l'exercice.
  - **Application Harmonique aux Types 2 et 3** : Prise en charge dans `PlacementViewer.vue` (Pop'Echecs) et `ABCDaireTactiqueViewer.vue` (ABCDaire Tactique) avec persistance après coups faux ou lors des réinitialisations de cartes.

- **Mise à jour des dépendances & Verrouillage TanStack Table (`package.json`, `package-lock.json`)** :
  - **Montée de version des dépendances frontend et tooling** : Mise à niveau d'Ionic (`@ionic/vue` et `@ionic/vue-router` en `^9.0.3`), TanStack Query (`^5.102.8`), Pinia (`^4.0.3`), DOMPurify (`^3.4.15`), Vue (`^3.5.42`), Vue Router (`^5.3.1`), Vite (`^8.3.0`), WordPress Scripts (`^35.0.0`), Cypress (`^16.0.0`), Playwright (`^1.63.0`) et Sass (`^1.104.0`).
  - **Maintien et verrouillage de `@tanstack/vue-table` en v8 (`^8.21.3`)** : Conservation de la version majeure v8 dans `dependencies` afin de garantir la stabilité de l'API standard (`useVueTable`, `getCoreRowModel`, etc.) exploitée par le composant `DataTable.vue`.

- **Mode Plein Écran Universel & Bascule Automatique en Paysage (`VideoReader.vue`, `README.md`, `USING.md`)** :
  - **Support Universel iOS (iPhone / Safari) & Android** : Résolution de l'absence de l'API Fullscreen DOM sur les conteneurs `<div>` sous iOS Safari / WebKit grâce à un mode immersif *Pseudo-Fullscreen* en CSS pur (`fixed`, $100\text{vw} \times 100\text{vh}$, fond noir et `z-index: 999999`). Sur Android et Desktop, le lecteur exploite l'API standard `requestFullscreen` avec verrouillage d'orientation si disponible.
  - **Bascule Automatique en Mode Paysage** : Détection en temps réel des changements d'orientation via `window.matchMedia('(orientation: landscape)')`. Dès que le smartphone est tourné à l'horizontale, le lecteur active immédiatement l'immersion complète sans nécessiter d'action sur le bouton.
  - **Masquage Contextuel de l'Interface & Dégagement du Footer** : Masquage automatique de `ContentHeader` et du footer fixe `SeriesCardFooter` pendant l'immersion plein écran, éliminant tout masquage ou obstruction des boutons en mode paysage.
  - **Bouton Flottant de Sortie Sécurisé** : Ajout d'un bouton flottant semi-transparent « Quitter » positionné dans la zone de sécurité (`env(safe-area-inset-top)`) en haut à droite pour quitter l'immersion en un clic sans perte d'état.
  - **Conservation du Suivi & Progression** : Préservation intégrale du suivi de lecture et de complétion YouTube (seuil à 95%) pendant et après les transitions plein écran et rotations d'écran.

## [1.4.1] - 2026-09-09

- **Refonte et Alignement Architectural de l'Exercice Type 6 (Associ'Plan) (`TypeAssociPlan.vue`, `MatchingViewer.vue`, `associPlanParser.ts`, `associPlanParser.spec.ts`, `ContenuPage.vue`)** :
  - **Parseur PGN Dédié (`associPlanParser.ts`)** : Extraction automatique depuis les 4 PGNs purs de la FEN initiale (`[FEN "..."]`), de l'orientation dynamique selon le trait (`getActiveColorFromFen`), des formes graphiques initiales (`[%csl]`, `[%cal]`) et du commentaire d'introduction `{ ... }` nettoyé comme description pédagogique.
  - **Déroulement en 5 Cartes Séquentielles (`TypeAssociPlan.vue`)** :
    - Carte 1 : Phase d'association (`MatchingViewer`) présentant les 4 diagrammes mélangés et les 4 descriptions, avec feedback intégré dans `SeriesCardFooter` et déblocage au succès des 4 correspondances.
    - Cartes 2 à 5 : Visualisation pas-à-pas ordonnancée des PGNs 1 à 4 via `PgnViewer`, imposant le visionnage de tous les coups avant d'autoriser le passage à la carte suivante.
    - En-tête `ContentHeader` épuré affichant sobrement `Plan 1`, `Plan 2`, `Plan 3`, `Plan 4` pour laisser la lecture complète du commentaire au visualiseur PGN.
  - **Ergonomie et Robustesse Graphique de `MatchingViewer.vue`** :
    - Échiquiers compacts sans étirement vertical (`align-items: flex-start`, hauteur naturelle `auto`) éliminant le grand espace blanc lorsque la carte descriptive voisine est volumineuse.
    - Remplacement du toast flottant superposé (`useFeedback`) par l'émission d'un événement `@feedback` transmis directement dans la zone de feedback intégrée de `SeriesCardFooter`.
    - Marge basse augmentée (`padding-bottom: 120px`) permettant au défilement naturel de la page d'amener l'ensemble des descriptions et le bouton de validation au-dessus du footer fixe sans ascenseur interne.
    - **Sélection Haute Visibilité & Stabilité Géométrique** :
      - Stabilisation absolue de l'échiquier miniature (`pointer-events: none`, bordure constante à 3px, `width: 100% !important; height: 100% !important;` sur `:deep(.main-wrap)` et `:deep(.main-board)`, suppression des transitions dimensionnelles), éliminant tout rétrécissement ou perturbation du runtime Chessground.
      - Double bordure ultra contrastée (bordure noire 3px et anneau extérieur blanc lumineux `box-shadow`) avec titre « Échiquier X » noir foncé (`#111827`, graisse 900) et point sombre de sélection, assurant une parfaite lisibilité en mode clair comme en mode sombre.
  - **Enregistrement dans `ContenuPage.vue`** : Ajout du type `6` dans `TYPES_AVEC_SERIES_FOOTER = [1, 2, 3, 4, 5, 6, 8]`.
  - **Tests Unitaires & QA** : Ajout de la suite de tests `associPlanParser.spec.ts` validant le découpage des tags FEN, déduction du trait, extraction des annotations graphiques et nettoyage des commentaires textuels.

## [1.4.0] - 2026-09-07

- **En-tête Générique et Harmonisation des Contenus (`ContentHeader.vue`, `ExerciseHeader.vue`, `SeriesCardFooter.vue`, `LeconReader.vue`, `VideoReader.vue`, `ContenuPage.vue`)** :
  - **Renommage Sémantique `ContentHeader.vue`** : Remplacement du composant spécifique `ExerciseHeader` par `ContentHeader`, reflétant son utilisation transversale pour les trois types de contenus pédagogiques (Exercices, Vidéos et Leçons). Maintien d'un wrapper typé `ExerciseHeader.vue` pour la rétrocompatibilité.
  - **Masquage Conditionnel du Panel 2 (`hideSubPanel`)** : Pour les Vidéos et les Leçons, le deuxième panneau (consigne et badge d'étape) est masqué automatiquement ou via la prop `hideSubPanel: true`, éliminant tout encombrement visuel inutile.
  - **Zone de Feedback Masquable (`hideFeedback`) dans `SeriesCardFooter.vue`** : Ajout de la prop `hideFeedback: boolean`. Pour les Vidéos et Leçons, la zone de feedback est retirée du DOM, évitant de réserver un espace vide sur des contenus ne comportant pas de choix bon/mauvais.
  - **Intégration et Validation des Leçons (Seuil de Défilement à 95%)** : `LeconReader.vue` adopte désormais `ContentHeader` et le footer fixe `SeriesCardFooter` (carte 1/1). Le bouton de validation reste inactif tant que l'utilisateur n'a pas fait défiler 95% du document (ou débloqué immédiatement si le contenu tient sans scroll vertical).
- **Prise en Charge des Vidéos Pédagogiques & Ergonomie Unifiée (`VideoReader.vue`, `useYouTubePlayer.ts`, `ContenuPage.vue`, `SeriesCardFooter.vue`, `stringUtils.ts`, `apprentissage.ts`)** :
  - **Suivi Dynamique de Progression YouTube (Seuil à 95%)** : Intégration de l'API YouTube IFrame Player (`window.YT.Player`) et du canal `postMessage` (`enablejsapi=1`) via le composable réutilisable `useYouTubePlayer.ts` mesurant la lecture en temps réel. Le bouton de validation dans le footer fixe reste verrouillé avec l'indication dynamique du pourcentage (`Valider (X% / 95%)`) jusqu'à ce que 95% de la vidéo soient visionnés ou que la lecture prenne fin (`ENDED`), sans barre de progression redondante sous le lecteur YouTube.
  - **Présentation Unifiée (`ExerciseHeader` + `SeriesCardFooter`)** : Intégration de l'en-tête standard (`ExerciseHeader`) avec titre, chapitre, niveau et consigne (« Visionnez attentivement... ») et badge d'étape `1 / 1`.
  - **Scaffold Mobile & Footer Fixe (`SeriesCardFooter`)** : Traitement de la vidéo comme une carte unique (`currentCard: 1`, `totalCards: 1`) téléportée dans le footer fixe au bas de l'écran, éliminant tout panneau de succès résiduel sous la vidéo.
  - **Correction du Déclenchement Intempestif des Confettis (`isAlreadyCompleted`)** : Ajout de la prop `isAlreadyCompleted` dans `SeriesCardFooter.vue`. Lorsqu'une vidéo ou un exercice déjà validé est réouvert, aucun confetti n'est tiré et les boutons de navigation (« Cours » et « Terminer le cours » / « Suivant ») sont affichés immédiatement sans temporisation.
  - **Transition et Validation Automatisée** : Dès le clic sur « Valider la vidéo », le footer affiche la mention `🎉 Vidéo validée !`, déclenche la célébration festive (`fireExerciseCelebration`) et bascule directement sur les boutons d'action unifiés (« Cours » et « Vidéo suivante / Exercice suivant » ou « Terminer le cours »).
  - **Bascule Plein Écran & Mode Paysage Mobile** : Bouton tactile dédié « Plein écran / Paysage » exploitant l'API Fullscreen et le verrouillage d'orientation `screen.orientation.lock('landscape')` sur mobile/PWA pour un confort de visionnage horizontal sans contrainte.
  - **Tolérance aux Pannes & Mode Hors-ligne** : Fallback automatique autorisant la validation directe si le chargement de l'API YouTube est restreint ou indisponible.
- **Détection Universelle du Type de Contenu (`stringUtils.ts`, `ContenuPage.vue`, `VideoReader.vue`, `stringUtils.spec.ts`)** :
  - **Prise en charge de `item.post_type`** : `getContenuTypeLabel` inspecte désormais `item.post_type` (`'roi_video'`, `'roi_lecon'`) en plus de `item.type` (réservé aux éléments de playlist de cours), résolvant l'affichage persistant du badge « Exercice » lors du chargement individuel d'une vidéo ou d'une leçon.
  - **Sécurisation des libellés de secours** : Ajout de fallbacks explicites (`|| 'Leçon'`, `|| 'Vidéo'`) dans `ContenuPage.vue`.
  - **Harmonisation du footer vidéo** : Configuration de `badgePrefix="Vidéo"` sur le `SeriesCardFooter` de `VideoReader.vue` (affichant « Vidéo 1/1 » au lieu de « Étape 1/1 »).
- **Conformité & Robustesse du Lecteur Vidéo YouTube (`VideoReader.vue`, `useYouTubePlayer.ts`)** :
  - **Origine dynamique & Sécurité IFrame API** : Ajout dynamique du paramètre `&origin=${encodeURIComponent(window.location.origin)}` dans l'URL d'intégration YouTube, éliminant l'erreur de sécurité cross-origin `postMessage` avec `www-widgetapi.js`.
  - **Nettoyage des attributs HTML** : Suppression de l'attribut redondant `allowfullscreen` sur l'iframe au profit de la directive standard moderne `allow="... fullscreen"`.
  - **Idempotence du Player** : Sécurisation de `bindIframe` dans `useYouTubePlayer.ts` via un verrou d'initialisation et destruction propre de l'instance précédente pour éliminer tout risque de double instanciation de `window.YT.Player`.
- **Conformité Hiérarchique Ionic Framework (`ContenuPage.vue`)** :
  - **Suppression du header condensé résiduel** : Éradication de la balise `<ion-header collapse="condense">` imbriquée dans `<div class="safe-area-wrapper">`, supprimant l'avertissement console `<ion-header> must be used inside ion-content.` lors de la navigation entre leçons et exercices.
- **Section « Cours assignés » et Déblocage Direct (`apprentissage.ts`, `ApprentissageCoursListPage.vue`, `ApprentissageHubPage.vue`)** :
  - **Section dédiée aux cours prescrits** : Présentation en tête de liste des cours assignés par les entraîneurs sous la section « 📌 Cours assignés » avec la mention explicative « Prescrits par vos entraîneurs » et badge distinctif `📌 Assigné`.
  - **Déverrouillage immédiat sans prérequis séquentiel** : Tout cours assigné à l'adhérent (directement ou via son groupe d'entraînement) est déverrouillé immédiatement (`unlocked_by_assignment: true`), sans être bloqué par la progression linéaire du parcours du club.
  - **Indicateur dynamique sur le Hub d'Apprentissage** : Affichage d'un badge contextuel `📌 X assigné(s)` sur la carte des cours théoriques lorsque l'adhérent bénéficie de cours ciblés prescrits par ses coachs.
  - **Identité de Section « Méthode EEF » (`ApprentissageCoursListPage.vue`)** : Renommage de la section générale en « Méthode EEF » avec sous-titre « École d'Échecs à la Française » (référence fédérale FFE https://eef.ffechecs.fr), assurant une distinction claire et pédagogique entre le parcours d'apprentissage national et les cours assignés par les entraîneurs.
  
## [1.3.3] - 2026-09-06

### Corrigé
- **Validation Immédiate de la Progression et Déblocage de l'Exercice Suivant (`SeriesCardFooter.vue`, `useExerciseNavigation.ts`, `ContenuPage.vue`, `TypePartieHeros.vue`, `SeriesCardFooter.spec.ts`)** :
  - **Déclenchement synchrone lors de la célébration** : L'enregistrement de la validation en base de données (`validerElement`) est désormais déclenché immédiatement dès que la dernière étape de l'exercice est résolue (`isFinalCompleted`) et que la pluie de confettis s'anime, sans attendre que l'utilisateur clique sur « Exercice suivant » après la temporisation de 2,2 secondes.
  - **Élimination de la condition de course à la navigation** : Mise en attente de la promesse de validation (`currentValidationPromise`) dans `allerAuSuivant`, `retourAuCours` et `handleFinalNext`, garantissant l'invalidation du cache de progression et la synchronisation avec le serveur avant toute redirection de route.
  - **Correction du Type 4 (Partie du Héros)** : Suppression du toast bloquant de 3 secondes (`showSuccess`) dans `passerEtapeSuivante` qui retardait l'émission de `@success` et provoquait l'abandon de la requête lors du démontage du composant au profit de l'exercice suivant (Type 8).
  - **Résolution du verrouillage prématuré dans la liste de cours** : Lorsque l'apprenant termine un exercice de type 4 et retourne à la liste de cours, l'exercice suivant (type 8) apparaît désormais immédiatement débloqué avec l'exercice de type 4 coché en vert.
  - **Prise en charge universelle des 16 types d'exercice (`ContenuPage.vue`)** : Déclenchement automatique des confettis festifs (`fireExerciseCelebration`) et validation instantanée pour l'ensemble des types d'exercice dès l'émission de `@success`, avec affichage conditionnel de la carte de succès pour les types n'utilisant pas encore `SeriesCardFooter` et masquage de la barre blanche résiduelle de pied de page.
  - **Couverture de tests unitaires** : Actualisation de `SeriesCardFooter.spec.ts` pour valider l'appel automatique de `exerciseNav.onSuccess` dès l'activation de `isFinalCompleted`.

## [1.3.2] - 2026-09-06

- **Défilement et Formatage des Commentaires PGN (`TypePartieHeros.vue`, `PgnViewer.vue`)** :
  - **Correction du rognage initial en flexbox (`align-items: flex-start`)** : Remplacement de `align-items: center` par `align-items: flex-start` sur `.comment-container`. L'alignement centré provoquait, sur les commentaires longs excédant la hauteur maximale (120px), un décalage vertical vers le haut en coordonnées négatives non atteignables par le défilement navigateur (`scrollTop = 0`), tronquant systématiquement les premières lignes du texte explicatif.
  - **Préservation des sauts de ligne (`white-space: pre-line`)** : Application de `white-space: pre-line` sur `.comment-text` afin de respecter les retours à la ligne et les listes numérotées des annotations pédagogiques rédigées dans les études PGN.
  - **Réinitialisation automatique du défilement au coup suivant** : Ajout d'une surveillance réactive réinitialisant automatiquement `scrollTop = 0` lors de chaque changement de coup ou de commentaire.
- **Stabilisation du Footer Fixe et Surélévation Safe Area Mobile (`ContenuPage.vue`, `SeriesCardFooter.vue`, `variables.css`, `SeriesCardFooter.spec.ts`, `README.md`, `USING.md`)** :
  - **Portail DOM persistant (`v-show` sur `<ion-footer>`)** : Remplacement du `v-if` par un `v-show` sur le conteneur `<ion-footer>` de `ContenuPage.vue`. Le conteneur du portail (`footerPortalRef`) reste désormais présent en permanence dans le DOM au lieu d'être détruit et recréé à chaque chargement d'exercice (`isPageLoading`), éliminant ainsi la condition de course initiale où le `SeriesCardFooter` de la première carte s'affichait en ligne au fond du contenu défilable avant de ne se replacer qu'à la deuxième carte.
  - **Téléportation différée sécurisée (`<Teleport defer>`)** : Ajout de la directive `defer` sur `<Teleport>` dans `SeriesCardFooter.vue` pour garantir la résolution de la cible après le cycle de rendu initial de la page.
  - **Gestion résiliente des marges de sécurité mobiles (Safe Areas iOS / Android)** : Remplacement de l'ancien padding fixe par une formule `max()` garantissant une surélévation confortable (`max(16px, calc(12px + env(safe-area-inset-bottom, 0px)), calc(12px + var(--ion-safe-area-bottom, 0px)))`). Le footer n'est plus incrusté au bord de l'écran lorsque la safe area est à 0px (navigateur Safari ou Android avec 16px minimum garanti), et s'élève à 46px sur les iPhone équipés d'une encoche ou du Home Indicator (34px de safe area + 12px de marge de confort tactile sous les boutons). Sécurisation des variables d'environnement dans `variables.css` avec fallbacks explicites à `0px`.
  - **Couverture de tests unitaires** : Enrichissement de la suite `SeriesCardFooter.spec.ts` avec la validation de la téléportation asynchrone et du portail persistant sous `v-show`.

## [1.3.1] - 2026-09-05

### Corrigé
- **Mélange Aléatoire des Choix QCM du Type 4 (`partieHerosParser.ts`, `TypePartieHeros.vue`, `partieHerosParser.spec.ts`, `TypePartieHeros.spec.ts`, `USING.md`)** :
  - **Mélange de Fisher-Yates (`shuffleChoices`)** : Les options de réponse lors des embranchements QCM de la Partie du Héros sont désormais mélangées aléatoirement à l'issue de l'analyse du PGN. Le coup de la branche principale (bonne réponse) n'apparaît plus systématiquement en premier choix, supprimant le biais de prévisibilité.
  - **Couverture de tests unitaires** : Création de la suite de tests `partieHerosParser.spec.ts` validant le mélange Fisher-Yates (avec RNG déterministe) et mise à jour de `TypePartieHeros.spec.ts` pour cibler dynamiquement le bon choix par son coup sans dépendre d'un index fixe.
- **Suppression de la Double Célébration & Report de la Victoire au Terme du PGN (`TypePartieHeros.vue`, `PgnViewer.vue`, `ABCDaireTactiqueViewer.vue`, `SeriesCardFooter.vue`, `TypePartieHeros.spec.ts`, `TypeABCDaire.spec.ts`, `SeriesCardFooter.spec.ts`)** :
  - **Type 4 (Partie du Héros) - Footer unique et fin de partie** : Remplacement des deux instances distinctes de `SeriesCardFooter` (auparavant conditionnées par `v-if="etapeActuelle.type === 'pgn'"` et `v-else-if="etapeActuelle.type === 'qcm'"`) par un footer unique et persistant piloté par des propriétés calculées réactives (`isCurrentStageSolved`, `currentStageFeedback`, `currentStagePendingHint`). Cela élimine le cycle de destruction/remontage du footer lors du passage du dernier QCM au PGN final qui déclenchait une célébration parasite à l'affichage du dernier PGN. La célébration unique et le message `🎉 Exercice réussi !` sont désormais déclenchés exclusivement lorsque tous les coups du PGN final ont été déroulés.
  - **Type 3 (ABCDaire Tactique) - Éradication du `@finished` prématuré** : Correction dans `PgnViewer.vue` du test de complétion au chargement (`loadPgnData`), en supprimant la condition sur `!historyState?.isEnabled`. Le composant échiquier initialisant son historique de manière asynchrone, ce test provoquait l'émission immédiate de l'événement `@finished` dès l'apparition du PGN d'explication, causant une première célébration prématurée dès le coup joué puis une seconde à la fin du PGN.
  - **Conditionnement strict du footer de série (`SeriesCardFooter.vue`)** : Verrouillage de la métamorphose de fin d'exercice (`isFinalCompleted`) à `!props.disabled`. Tant que les explications PGN ne sont pas intégralement consultées, le bouton reste désactivé (`disabled: !isPgnFinished`) avec le feedback intermédiaire `« Bravo ! Coup correct. »`.
  - **Couverture de tests unitaires** : Enrichissement des suites `TypePartieHeros.spec.ts`, `TypeABCDaire.spec.ts` et `SeriesCardFooter.spec.ts` avec mock de `fireExerciseCelebration` (`useCelebration`), garantissant 0 appel intermédiaire et un appel unique et final au terme de l'exercice.

### Ajouté & Amélioré
- **Désactivation Contextuelle des Contrôles de Navigation PGN (`PgnViewer.vue`, `PgnViewer.spec.ts`, `USING.md`, `README.md`)** :
  - **Désactivation au début du PGN** : Les boutons « Début » et « Précédent » sont automatiquement désactivés (`disabled`) tant que l'utilisateur est sur la position initiale (`ply 0`) ou qu'aucun coup précédent n'est disponible.
  - **Désactivation à la fin du PGN** : Les boutons « Suivant » et « Fin » sont automatiquement désactivés (`disabled`) dès que le dernier coup de la séquence est atteint (`currentPly >= totalPly`), ou si le PGN ne comporte aucun coup.
  - **Réactivité bidirectionnelle** : Reculer depuis le dernier coup réactive instantanément le bouton « Suivant », tout comme avancer depuis le début réactive « Début » et « Précédent ».
  - **Suite de tests unitaires dédiée (`PgnViewer.spec.ts`)** : Validation automatisée des états `disabled` sur la position initiale, lors des coups intermédiaires, au dernier coup, après recul, et sur un PGN vide sans coups.
- **Architecture Scaffold d'Exercice & Footer Fixe Universel (`SeriesCardFooter.vue`, `ContenuPage.vue`, `shared-components.scss`, `TypePartieHeros.vue`, `PgnViewer.vue`, `QcmViewer.vue`, `ExerciseHeader.vue`, `README.md`)** :
  - **Footer fixe ancré au bas d'écran (`<ion-footer>` & Vue 3 `<Teleport>`)** : Le `SeriesCardFooter` et son bandeau de feedback sont téléportés dans le conteneur natif `<ion-footer>` de `ContenuPage.vue` via une référence DOM réactive scopée (`provide('exerciseFooterPortal', footerPortalRef)`). Cela élimine les conflits de sélecteurs statiques causés par le cache de vues d'`@ionic/vue-router` et garantit l'affichage immédiat du footer lors des transitions entre exercices sans nécessiter de rafraîchissement d'écran.
  - **Support unifié des exercices à carte unique (`QcmViewer.vue`, `PgnViewer.vue`)** : Levée de la condition restrictive `totalCards > 1`, permettant aux exercices composés d'un seul QCM ou d'une seule étape de disposer immédiatement du footer universel, de sa temporisation de célébration et de son bouton d'accès à l'exercice suivant.
  - **Réinitialisation automatique du scroll (`ion-content`)** : Appel systématique de `scrollToTop(0)` lors du chargement de chaque nouvel exercice pour garantir un affichage dès le sommet de la page.
  - **Zone centrale scrollable (`<ion-content>`)** : L'en-tête d'exercice, l'échiquier et les interactions (coups, boutons QCM, commentaires) résident dans la zone centrale qui active un ascenseur fluide uniquement en cas de dépassement, sans jamais repousser le footer hors de l'écran.
  - **Confort de lecture et stabilisation de la bulle de commentaires PGN** : Extension adaptative de la zone de commentaires (`min-height: 42px; max-height: 120px;`) avec défilement fluide `overflow-y: auto`, permettant d'afficher confortablement jusqu'à 5 lignes de texte pédagogique sans être tronqué, combinée à une réservation minimale (`.comment-empty`, 42px) pour éliminer les sauts d'interface lors des coups sans commentaire.
  - **Harmonisation et compacité QCM (Type 1 et Type 4)** : Échiquier canonique calibré à `max-width: min(100%, 38dvh, 440px)`, boutons de choix compacts (38px, gap 6px) et padding de carte allégé (8px 10px) pour un look & feel parfaitement uniforme.
- **Célébration Visuelle & Sensorielle de Fin d'Exercice (`useCelebration.ts`, `canvas-confetti`, `@capacitor/haptics`, `ContenuPage.vue`, `SeriesCardFooter.vue`, `useCelebration.spec.ts`)** :
  - **Pluie de confettis festifs (`canvas-confetti`)** : Déclenchement automatique d'un feu d'artifice de confettis en double gerbe latérale dès la résolution complète de l'exercice (avec `zIndex: 99999` et dispersion renforcée pour ordinateur).
  - **Temporisation étendue (2,2s) & Persistance du feedback (`SeriesCardFooter.vue`)** : Le bandeau de victoire vert `🎉 Exercice réussi !` s'affiche immédiatement et reste affiché en permanence, tandis que le badge de victoire est maintenu 2,2 secondes avant l'apparition en douceur des boutons d'action (« Cours » et « Exercice suivant »), laissant pleinement le temps de savourer la réussite.
  - **Bouton d'avancement pulsant visible (`pulseScale`)** : Animation `transform: scale(1.08)` et `filter: brightness(1.2)` sur le bouton vert « Exercice suivant » garantissant une pulsation spectaculaire et immanquable sur écran d'ordinateur comme sur mobile.
  - **Retour tactile haptique (`@capacitor/haptics`)** : Vibration courte de succès sur smartphone confirmant physiquement la victoire dans la main de l'utilisateur.
  - **Couverture de tests unitaires (`useCelebration.spec.ts`, `SeriesCardFooter.spec.ts`)** : Validation des déclenchements de confettis, de l'haptique et de la temporisation.
- **Unification de la Fin d'Exercice dans le Pied de Série (`SeriesCardFooter.vue`, `useExerciseNavigation.ts`, `ContenuPage.vue`, `SeriesCardFooter.spec.ts`, `README.md`, `USING.md`)** :
  - **Suppression du panneau inférieur redondant (`ContenuPage.vue`)** : Retrait de la `success-card` sous les exercices (`roi_exercice`), évitant tout allongement vertical ou défilement (scroll) forcé sur petit écran mobile.
  - **Métamorphose du pied de série (`SeriesCardFooter.vue`)** : Dès que la dernière étape/carte d'un exercice est résolue, le badge d'étape fait place à un bouton compact *« Cours »* et le bouton d'avancement devient directement *« Exercice suivant »* (ou *« Terminer le cours »*) en couleur de succès, avec feedback immédiat `🎉 Exercice réussi !`.
  - **Contexte d'injection sans prop-drilling (`useExerciseNavigation.ts`)** : Mise à disposition de `useExerciseNavigation` et de la clé `EXERCISE_NAVIGATION_KEY` pour orchestrer les transitions de cours de manière transparente pour les 16 types d'exercices en cours d'harmonisation.
  - **Couverture de tests unitaires (`SeriesCardFooter.spec.ts`)** : Ajout des tests vérifiant le basculement en mode fin d'exercice injecté et la rétrocompatibilité en mode autonome.
- **Verrouillage Pédagogique de la Navigation PGN (`SeriesCardFooter.vue`, `ABCDaireTactiqueViewer.vue`, `PgnViewer.vue`, `USING.md`, `README.md`)** :
  - **Désactivation conditionnelle du bouton d'avancement (`SeriesCardFooter.vue`)** : Introduction des props `disabled` et `disabledHint` permettant de maintenir le bouton « Carte suivante » ou « Terminer l'exercice » grisé (`opacity: 0.5`, `cursor: not-allowed`) avec infobulle explicative tant que l'action requise n'est pas complétée.
  - **Parcours obligatoire des explications du PGN (`ABCDaireTactiqueViewer.vue`)** : Dans les exercices de type ABCDaire Tactique (Type 3), après avoir joué le coup ou la séquence tactique gagnante, le bouton d'avancement de carte reste inactif tant que l'apprenant n'a pas fait défiler le PGN d'explication jusqu'à son dernier coup, garantissant la lecture pas-à-pas des commentaires et annotations pédagogiques.
  - **Détection robuste de fin de PGN (`PgnViewer.vue`)** : Prise en compte du total de demi-coups (`getCurrentPlyNumber()`) dans `viewNext()` et `viewEnd()`, émettant l'événement `@finished` dès que le dernier coup est atteint (ou immédiatement si le PGN ne comporte aucun coup).
  - **Couverture de tests unitaires** : Ajout de la suite `SeriesCardFooter.spec.ts` et enrichissement de `TypeABCDaire.spec.ts`.

## [1.3.0] - 2026-09-04

### Ajouté & Amélioré
- **Reprise et mise à jour des préinscriptions existantes (Anti-doublons & Familles)** (`PreInscriptionPage.vue`, `usePreInscriptionApi.ts`, `PreInscriptionIdentitySelector.vue`, `PublicHomePage.vue`) :
  - **Rechargement prioritaire des préinscriptions en attente** : Lorsque l'adhérent sélectionné possède déjà une préinscription soumise, le formulaire recharge directement ses données récentes au lieu de la fiche de l'année précédente.
  - **Mise à jour sans doublons** : L'API REST met à jour le dossier en cours (`wp_update_post`) lors d'une nouvelle soumission, évitant les créations multiples pour un même individu.
  - **Support avancé des responsables légaux (Fratries)** : Chaque enfant est suivi de manière distincte même s'ils partagent la même adresse e-mail familiale. Les nouvelles inscriptions d'enfants en attente apparaissent également dans le sélecteur.
  - **Indicateurs visuels et libellés dynamiques** :
    - Badge `📝 Nom (Relation - Préinscription déjà saisie)` dans la liste déroulante du sélecteur.
    - Bannière informative `ℹ️ Préinscription en cours` signalant que le dossier est en mode modification.
    - Libellé de validation adapté : « Mettre à jour la préinscription » au lieu de « Valider ma préinscription ».
  - **Accueil rassurant (`PublicHomePage.vue`)** : Lorsque tous les membres du foyer non inscrits ont déjà une préinscription transmise, la carte d'accueil affiche un message de suivi clair (« Votre dossier de préinscription a bien été transmis et est en cours de traitement ») avec bouton d'accès « Consulter / Modifier ma préinscription ».

## [1.2.9] - 2026-09-01

### Corrigé & Amélioré
- **Affichage Synthétique 1-Page de la Page d'Accueil (`PublicHomePage.vue`, `USING.md`, `README.md`)** :
  - **Calibrage compact « 1 coup d'œil »** : Suppression de la rangée de raccourcis d'accès rapide et retour à une limite de 3 éléments par catégorie (3 actualités, 3 événements, appels actifs) afin de garantir une synthèse complète en 1 seule vue sans scroll excessif.
  - **Maintien des optimisations typographiques et ergonomiques** : Préservation du mode `ios` unifié, de la base fluide `clamp()`, des vignettes 68px et de la barre d'onglets tactile 58px.
- **Élimination des Conflits de Precache Workbox (`add-to-cache-list-conflicting-entries`)** (`vite.config.ts`) :
  - **Dédoublonnage des assets statiques** : Suppression de `includeAssets` et activation de `includeManifestIcons: false` dans `VitePWA` pour laisser `workbox.globPatterns` scanner et versionner les icônes et fichiers statiques sans créer de double entrée dans `sw.js`.
  - **Manifest PWA Complet** : Ajout explicite des propriétés `display: 'standalone'`, `start_url: './'`, `scope: './'` et `background_color: '#ffffff'`.

## [1.2.8] - 2026-09-01

### Ajouté & Amélioré
- **Adaptation Dynamique en Hauteur (Viewport Height `vh` / `clamp`) & Raccourcis d'Accueil** (`variables.css`, `TabsPage.vue`, `PublicHomePage.vue`, `USING.md`, `README.md`) :
  - **Typographie Fluide Indexée sur la Hauteur (`clamp(16px, 0.92rem + 0.35vh, 18px)`)** : Adaptation proportionnelle à la hauteur d'écran pour compenser la très haute résolution des dalles modernes allongées (Google Pixel 9, Samsung S24+ / Ultra, iPhone Pro Max) sans jamais tasser les écrans plus compacts.
  - **Variables de Mise en Page Dynamiques** : Introduction de `--app-section-gap`, `--app-item-min-height`, `--app-card-padding` et `--app-thumbnail-size` calculés en `vh` / `clamp` pour un étirement naturel et harmonieux de l'ensemble des blocs de l'application.
  - **Barre d'Onglets Tactile Redimensionnée (`TabsPage.vue`)** : Hauteur portée à `clamp(56px, 6.5vh, 64px)`, icônes à `clamp(24px, 3vh, 28px)` et labels à `clamp(11.5px, 1.4vh, 13px)` en graisse `600`.
  - **Tuiles de Raccourcis d'Accès Rapide (`PublicHomePage.vue`)** : Rangée de 3 cartes interactives sous la préinscription (🏆 *Tournois*, ♟️ *Jeu & Cours*, 📅 *Calendrier*) enrichissant la page d'accueil et occupant 100 % de l'espace vertical disponible.

## [1.2.7] - 2026-08-31

### Ajouté & Amélioré
- **Montée de Version Majeure Ionic 9 (`@ionic/vue` & `@ionic/vue-router` v9.0.1)** (`package.json`, `package-lock.json`, `README.md`) :
  - **Mise à niveau du socle applicatif** : Migration de `@ionic/vue` et `@ionic/vue-router` de la v8.8 vers la v9.0.1.
  - **Compatibilité pleine et entière avec Vue 3.5, Vue Router 5 et Capacitor 8** : Aucun breaking change sur les formulaires, composants d'échiquier personnalisés et cycle de vie des modales.
  - **Préservation stricte de l'écosystème WordPress / React 18** : Maintien intact des overrides et dépendances React 18 pour l'outillage de build Gutenberg (`@wordpress/scripts`).

### Corrigé & Amélioré
- **Unification du Mode iOS et Optimisation Typographique Android Haute Densité (Pixel 9, S24, POCO, iPhone)** (`main.ts`, `variables.css`, `TabsPage.vue`, `PublicHomePage.vue`) :
  - **Unification globale du mode de rendu (`IonicVue { mode: 'ios' }`)** : Application uniforme du thème `ios` sur tous les appareils et navigateurs, éliminant les disparités de densité et de compacité du thème Material Design (`md`) sur les terminaux Android Stock haute résolution (Google Pixel 9).
  - **Base Typographique Fluide (`font-size: 100%`)** : Définition d'une base fluide compatible avec le moteur *Non-Linear Font Scaling* d'Android 14 et 15.
  - **Nettoyage des micro-polices et ergonomie d'onglets** : Suppression des tailles en dur restrictives (`9px`) dans la barre de navigation inférieure au profit des standards Ionic harmonisés (`11px` / `22px` pour les icônes).
  - **Équilibrage de la Page d'Accueil (`PublicHomePage.vue`)** : Rehaussement des métas/descriptions (`0.95rem`), augmentation des vignettes d'actualités (`64px`) et passage de l'affichage des actualités et événements récents à 4 entrées pour une occupation visuelle naturelle sur les écrans modernes longs (20:9).
- **Normalisation & Stabilité Dimensionnelle des Échiquiers (`shared-components.scss`, `TypePartieHeros.vue`, `PlacementViewer.vue`, `ABCDaireTactiqueViewer.vue`)** :
  - **Verrouillage contre le rétrécissement Flexbox (`flex-shrink: 0`)** : Empêche la compression verticale et horizontale de l'échiquier lors de l'apparition dynamique de blocs sous-jacents (commentaires de coup PGN, cartes ou boutons de choix QCM).
  - **Standardisation de la taille maximale (`max-width: 500px`)** : Suppression de la contrainte variable `min(500px, 60vh)` dans la classe globale `.chessboard-container` au profit d'une taille constante sur un appareil donné.
  - **Suppression des surcharges CSS locales `scoped`** : Nettoyage des redéfinitions locales redondantes dans `TypePartieHeros.vue`, `PlacementViewer.vue` et `ABCDaireTactiqueViewer.vue` assurant une continuité visuelle parfaite lors de la transition entre étapes PGN, FEN et QCM.

### Ajouté & Amélioré
- **Navigation PGN & Pédagogie Pas-à-Pas (`PgnViewer.vue`, `ABCDaireTactiqueViewer.vue`, `TypePartieHeros.vue`)** :
  - **Suppression de l'Avance Rapide en Fin de PGN (Exercices Type 3 & 4)** : Retrait du bouton d'accès direct à la fin du PGN dans le lecteur de récapitulation du Type 3 (ABCDaire) et dans les étapes PGN du Type 4 (Partie du Héros). L'apprenant doit obligatoirement parcourir la séquence coup par coup avec le bouton *Suivant* afin de lire l'ensemble des commentaires, explications et annotations tactiques.

- **Chronométrage & Cycle de Vie des Exercices (`ContenuPage.vue`, `apprentissage.ts`, composants `Type*.vue`)** :
  - **Mesure Centralisée du Temps Passé** : Démarrage d'un chronomètre à l'affichage de chaque leçon ou exercice dans `ContenuPage.vue` et transmission de la durée exacte (`time_spent`) en secondes lors de la validation via l'API REST ROI (`validerElement(id, timeSpentSeconds, attemptsCount)`).
  - **Délégation Événementielle Unifiée** : Suppression des appels prématurés ou redondants à `store.validerElement(id)` dans l'ensemble des sous-composants d'exercices (`TypePopEchecs.vue`, `TypePosiPlan.vue`, `Type100Commandements.vue`, `TypeABCDaire.vue`, `TypeAssociPlan.vue`, `TypeCapOuPasCap.vue`, `TypeDestinationFinale.vue`, `TypeEchecEval.vue`, `TypeJugementFinal.vue`, `TypeOuvreBoite.vue`, `TypePartieHeros.vue`). Les composants émettent désormais exclusivement l'événement `@success` vers le parent `ContenuPage.vue` qui assure la persistance atomique du temps.

- **Fourniture du Web Worker Stockfish (`Plugin.php`)** :
  - Enregistrement du filtre WordPress `dame_pwa_stockfish_worker_url` et de la méthode `get_stockfish_worker_url()` permettant aux plugins de l'écosystème (comme ROI) d'accéder directement au binaire Stockfish mutualisé dans la PWA sans duplication de fichiers.

## [1.2.6] - 2026-08-30

### Corrigé & Amélioré
- **Exercices Type 3 ABCDaire Tactique (`ABCDaireTactiqueViewer.vue`)** :
  - **Prise en charge des FEN partielles sans Roi (`PositionError: ERR_KINGS`)** : Sécurisation du décodage de la position initiale (`Chess.fromSetup()`) sans appel bloquant à `.unwrap()`.
  - **Extraction directe des coups PGN pour positions pédagogiques** : Conservation immédiate des coups et variantes textuels (`san` brut, ex: `1. Nd6+`) même lorsque la FEN initiale décrit une position incomplète ne répondant pas aux règles FIDE complètes.
  - **Validation fluide des déplacements** : Les coups attendus sont désormais fidèlement reconnus et validés sur l'échiquier interactif sur toutes les positions d'exercices d'entraînement.

## [1.2.5] - 2026-08-27

### Ajouté & Amélioré
- **Refonte de l'Exercice Type 4 : La Partie dont tu es le Héros (`TypePartieHeros.vue`, `partieHerosParser.ts`)** :
  - **Découpage Dynamique d'Étude PGN** : Parsing complet d'un PGN d'étude d'échecs (`chessops`) découpant automatiquement la partie en séquences de défilement PGN et en embranchements QCM interactifs.
  - **Détection Automatique des Choix QCM** : Identification des points de décision via les 3 flèches indicatrices `[%cal ...]` et les 2 variantes associées au coup principal.
  - **Feedbacks Contextuels Différenciés** : Affichage des explications de l'auteur directement dans le feedback de `SeriesCardFooter` (explication de la variante en rouge en cas d'erreur, explication de la ligne principale en vert en cas de réussite).
  - **Expérience Utilisateur Unifiée** : Navigation avec défilement pas-à-pas commenté, `ExerciseHeader` dynamique et `SeriesCardFooter` réservant sa zone de feedback pour une stabilité visuelle optimale.
  - **Rétrocompatibilité Totale** : Prise en charge automatique des anciens formats JSON multi-étapes.

- **Refonte de l'Exercice Type 3 ABCDaire Tactique (`ABCDaireTactiqueViewer.vue`, `TypeABCDaire.vue`)** :
  - **Exécution Runtime d'une Série de 4 Mini-PGN** : Interprétation client autonome des 4 positions tactiques configurées sous format standard PGN.
  - **Orientation Dynamique selon le Trait** : Détection du camp au trait dans la FEN de départ et orientation automatique de l'échiquier (trait aux noirs -> noirs en bas).
  - **Boucle Interactive Joueur / Ordinateur** : Masquage total des formes/shapes durant la phase de jeu, annulation automatique en cas d'erreur sans limite d'essais, réplique automatique de l'ordinateur après un délai naturel de 500ms jusqu'au coup final du PGN.
  - **Mode Révélation & Relecture PGN (`PgnViewer.vue`)** : Une fois la variante résolue, transition instantanée vers le visualiseur PGN pas-à-pas avec restitution immédiate des commentaires et des formes/shapes (`[%csl ...]`, `[%cal ...]`) sur la position de départ (`ply 0`) et tout au long de la séquence de coups.
  - **Fiabilisation des watchers d'Échiquier (`Chessboard.vue`)** : Calcul conditionnel de `normalizedDiagram` évitant toute réinitialisation intempestive des formes lors de l'instanciation de visualiseurs autonomes.
  - **Intégration d'En-tête et Pied de Série Unifiés** : Utilisation des composants transverses `ExerciseHeader` (consigne et badge `Carte X / 4`) et `SeriesCardFooter` (feedback fixe et passage à la carte suivante).
  - **Rétrocompatibilité Totale** : Prise en charge automatique des anciens enregistrements d'exercices à FEN unique (`fen`, `solution`).

## [1.2.4] - 2026-08-25

### Ajouté & Amélioré
- **Assistance et Suggestions Stockfish dans la Partie (`PlayPage.vue`, `usePlayGame.ts`)** :
  - **Déclenchement du calcul dès le 1er coup** : Initialisation et lancement explicite de l'analyse Stockfish lors de l'activation du bouton « Aide » au coup 0 (`toggleHint`), garantissant l'apparition de la flèche de suggestion verte sans nécessiter de coup préalable.
  - **Maintien de la flèche d'aide lors des interactions manuelles (`@shapes-change`)** : Écoute de l'événement de modification des formes de l'échiquier pour redessiner automatiquement la flèche verte du meilleur coup (`lastSuggestedMove`) si une pièce est saisie puis relâchée/désélectionnée sur le plateau.
  - **Cycle de vie propre de la suggestion** : Persistance de `lastSuggestedMove` durant toute la phase de réflexion du joueur et réinitialisation ciblée dès qu'un coup est validé sur l'échiquier.
  - **Optimisation de la réinitialisation de partie** : Élimination de l'appel `resetBoard()` redondant lors du démarrage d'une nouvelle partie pour laisser le cycle de rendu Vue réinstancier l'échiquier de façon parfaitement synchronisée.

### Modifié & Amélioré
- **Ergonomie & Design de l'Écran Profil (`ProfilePage.vue`, `ChessThemeCustomizer.vue`, `USING.md`)** :
  - **Panneau Accordéon Dépliable** : Mise en place d'un panneau accordéon pour la personnalisation de l'échiquier. En état replié par défaut, un résumé compact du style actif est affiché (*« Style actif : Pièces • Fond »*) avec un chevron rotatif, évitant l'encombrement vertical de l'écran.
  - **Désactivation des interactions sur la prévisualisation** : Figeage complet des pièces de l'échiquier de prévisualisation (`:board-config="{ viewOnly: true }"`, `pointer-events: none` et `user-select: none`) pour éviter tout déplacement accidentel.
  - **Harmonisation visuelle des cartes & contrastes** : Unification des styles de cartes (`border-radius: 14px`, `padding: 16px`, bordure fine `1px solid var(--ion-color-step-150)` et ombre douce). Adoucissement de l'Espace Administration et bascule du bouton de déconnexion en style `outline` rouge pour un meilleur équilibre visuel.
  - **Standardisation de la hauteur des boutons** : Calibrage ergonomique unifié (`--min-height: 48px`, `--border-radius: 10px`, `font-size: 15px`, `font-weight: 600`) pour tous les boutons d'action du profil (Accès Administration, Changement d'identité, Enregistrement des styles, Déconnexion).

## [1.2.3] - 2026-08-25

### Modifié & Amélioré
- **Actualisation des Jeux de Pièces & Thèmes d'Échiquier (`chessPreferences.ts`, `ChessThemeCustomizer.vue`, `USING.md`, `README.md`)** :
  - **Jeux de pièces vectoriels (10 styles)** : Mise à disposition de la liste complète (`cburnett`, `merida`, `alpha`, `cardinal`, `dubrovny`, `fantasy`, `firi`, `maestro`, `tatiana`, `staunty`) avec `CBurnett` en style par défaut et confirmation du retrait définitif de l'ancien style `staunton`.
  - **Thèmes de fond d'échiquier (9 palettes)** : Intégration de `wood3` (*Bois Veiné HD*) aux côtés des 8 autres textures/couleurs (`brown`, `blue`, `green`, `ic`, `grey`, `purple`, `wood`, `maple`), avec `Brown (Bois)` en thème par défaut.
  - **Interface Profil & Customizer** : Mise à jour du libellé d'action pour rétablir les préférences par défaut (*CBurnett & Brown*).
  - **Synchronisation documentaire** : Mise à jour conjointe de `README.md` et `USING.md`.

## [1.2.2] - 2026-08-25

### Ajouté & Amélioré
- **Standardisation des Thèmes & Jeux de Pièces (`chessPreferences.ts`, `ChessThemeCustomizer.vue`, `VisionViewer.vue`, `QuiSuisJeViewer.vue`)** :
  - **Jeu de pièces par défaut (`cburnett`)** : Alignement sur le standard Lichess / Chess.com et retrait du jeu doublon obsolète `staunton` conformément à `eg-chessboard` 1.6.4.
  - **Actualisation des options de personnalisation** : Liste des jeux vectoriels disponible enrichie (`cburnett`, `merida`, `alpha`, `cardinal`, `dubrovny`, `maestro`, `staunty`, `fantasy`, `tatiana`).
  - **Mise à jour de la documentation** : Actualisation de `USING.md` pour refléter la combinaison par défaut *Cburnett* & *Bois Classique*.
- **Harmonisation des Feedbacks & Navigation par Cartes (`PlacementViewer.vue`, `VisionViewer.vue`)** :
  - **Suppression des toasts redondants** : Élimination des appels superflus à `useFeedback` (`showSuccess`/`showError`) dans `PlacementViewer.vue` pour centraliser l'information visuelle uniquement sur `SeriesCardFooter`.
  - **Indicateur d'étape dynamique (`VisionViewer.vue`)** : Ajout du badge d'étape `Carte X / 4` dans `ExerciseHeader` pour harmoniser l'expérience avec `PlacementViewer`.
- **Support des Exercices Pop'Echecs (Type 2) en Série de 4 Diagrammes (`PlacementViewer.vue`, `TypePopEchecs.vue`, `fenUtils.ts`)** :
  - **Moteur d'interprétation client** : Détection automatique de la pièce cible à partir du cercle bleu (`brush: 'blue'`), extraction de la position initiale sans la pièce (`removePieceFromFen`) et orientation dynamique selon le trait de la FEN (`getActiveColorFromFen` : Noirs en bas si le trait est aux Noirs).
  - **Masquage et révélation des annotations** : Les formes et flèches (`shapes`) sont masquées pendant la phase de réflexion, puis entièrement révélées sur l'échiquier dès que l'apprenant clique sur la bonne case cible.
  - **Gestion de la série interactive** : Intégration d'un en-tête `ExerciseHeader` synchronisé avec la consigne spécifique du diagramme actif et du pied de série `SeriesCardFooter` avec feedback visuel et validation à l'issue des 4 cartes.
  - **Utilitaires et tests unitaires** : Ajout des fonctions d'analyse FEN/Shapes dans `fenUtils.ts` et couverture de test complète dans `TypePopEchecs.spec.ts`.

## [1.2.1] - 2026-08-25

### Ajouté & Amélioré
- **Centralisation et normalisation des styles SCSS/CSS récurrents (Étape 3 du plan de refactorisation)** :
  - **Enrichissement de `pwa/src/theme/shared-components.scss`** : Centralisation modulaire des styles transverses par familles d'éléments (Layouts, Échiquiers, Cartes & En-têtes, Choix QCM, Palettes & Pièces, Bannières & Actions).
  - **Nomenclature canonique stricte et épurée** :
    - Layouts : `.exercise-viewer-layout`, `.exercise-stage`.
    - Échiquiers : `.chessboard-container`, `.chessboard-container--mini` (320px pour appariement et choix de scénarios), `.chessboard-container--small`.
    - Cartes : `.exercise-card`, `.exercise-card-header`.
    - QCM : `.qcm-choices`, `.choice-btn`, `.choice-btn--centered` (avec gestion du retour à la ligne natif Ionic via `&::part(native)`).
    - Palettes & Pièces : `.piece-palette`, `.piece-btn`, `.piece-icon-box` (unification des sélecteurs de pièces vectorielles via `:is(piece, .piece)` et neutralisation du damier d'arrière-plan).
    - Actions & Feedback : `.feedback-banner`, `.feedback-text`, `.exercise-action-btn`.
  - **Nettoyage massif des styles scoped redondants** : Élimination totale des blocs `<style scoped>` dupliqués dans l'ensemble des Viewers d'exercices (`PlacementViewer`, `CapOuPasCapViewer`, `PuzzleViewer`, `ParcoursViewer`, `QcmViewer`, `TextOrderViewer`, `InteractiveQcmViewer`, `QuiSuisJeViewer`, `JugementFinalViewer`, `VisionViewer`, `MatchingViewer`, `PgnViewer`, `EvalViewer`).
  - **Documentation technique et directives agent à jour** : Tableau exhaustif des classes par famille dans `README.md` et mise à jour des règles projet dans `pwa/AGENTS.md`.
- **Harmonisation complète des Viewers d'Exercices (Étape 2 du plan de refactorisation)** :
  - **Migration vers le composant unifié `<Chessboard>`** : Intégration systématique du wrapper standardisé dans `PuzzleViewer.vue`, `QcmViewer.vue`, `ParcoursViewer.vue`, `VisionViewer.vue`, `CapOuPasCapViewer.vue`, `InteractiveQcmViewer.vue`, `MatchingViewer.vue`, `EvalViewer.vue`, `JugementFinalViewer.vue`, `DiagramViewer.vue` et `PgnViewer.vue`.
  - **Standardisation des retours utilisateurs via `useFeedback`** : Remplacement des appels directs à `toastController` par les méthodes réactives et typées `showSuccess()` et `showError()` dans tous les viewers d'apprentissage.
  - **Gestion propre du cycle de vie des échiquiers** : Destruction et nettoyage systématique des instances mémoires des échiquiers à l'unmount des composants.
- **Indicateur visuel d'état de connexion sur l'onglet Profil (`TabsPage.vue`)** :
  - Remplacement de l'icône statique par un affichage dynamique et réactif selon l'état d'authentification (`authStore.isAuthenticated`).
  - **Connecté** : Icône `personCircle` (icône pleine d'utilisateur) et libellé personnalisé avec le prénom de l'adhérent (ou `Profil`).
  - **Déconnecté** : Icône `logInOutline` (porte de connexion avec flèche entrante) et libellé `Connexion` pour inciter visuellement à l'authentification.
- **Gestion optimisée du cycle de vie des sessions et renouvellement transparent (`stores/auth.ts`, `utils/safeFetch.ts`)** :
  - **Verrou de concurrence (Mutex)** : Mise en place d'un singleton de promesse (`activeRefreshPromise`) empêchant les requêtes concurrentes de consommer plusieurs fois le `refresh_token` à usage unique lors des retours d'inactivité ou des événements multiples.
  - **Anti-rebond de validation** : Débouncing sur `validateSession()` pour harmoniser les déclenchements entre `document.visibilitychange` et `App.appStateChange`.

### Corrigé & Fiabilisé
- **Gestion des séquences et transitions dans les exercices interactifs** :
  - **Détection de fin de défilement PGN (`PgnViewer.vue`)** : Détection fiable du dernier coup par stabilisation du ply (`beforePly === afterPly`), assurant le déclenchement de l'événement `@finished` et la transition automatique vers les étapes de résolution interactive (ex: QCM / Puzzle dans `TypePartieHeros.vue`).
  - **Verrouillage des coups automatiques de l'ordinateur (`PuzzleViewer.vue`)** : Mise en place d'un verrou (`isComputerPlaying`) évitant que le coup automatique joué par l'ordinateur ne soit réinterprété comme un coup du joueur dans la séquence multi-coups (résolution de l'erreur `reading 'from'` sur les exercices de type T10 Échec & Éval et les puzzles tactiques).
  - **Activation des coordonnées par défaut sur `<Chessboard>` (`Chessboard.vue`)** : Affichage par défaut des repères de colonnes (a-h) et rangées (1-8) sur l'ensemble des échiquiers du module apprentissage (Vision'Checs, Partie du Héros, PosiPlan, etc.), tout en préservant la possibilité de les masquer sur les mini-diagrammes (`MatchingViewer.vue`).
  - **Harmonisation UI/UX de `InteractiveQcmViewer` et `TypePosiPlan` (`InteractiveQcmViewer.vue`, `TypePosiPlan.vue`)** :
    - Alignement complet sur la présentation de `QcmViewer` (largeur de carte, typographie et disposition des boutons de choix).
    - Intégration de la barre de feedback unifiée `SeriesCardFooter` affichant les explications de chaque choix.
    - Synchronisation dynamique de la consigne et du badge d'étape dans l'en-tête `ExerciseHeader`.
- **Prise en charge des coups tactiques et préservation des shapes (`TypePartieHeros.vue`, `PuzzleViewer.vue`)** :
  - **Support du type `puzzle`/`move` dans `TypePartieHeros.vue`** : Prise en charge des étapes nécessitant un déplacement de pièces sur l'échiquier (en plus des étapes PGN et QCM).
  - **Tolérance & normalisation des coups dans `PuzzleViewer.vue`** : Prise en charge des formats SAN (`Nf3`, `exd5`), LAN (`e2e4`, `g1f3`) et sans ponctuation (`#`, `+`, `=`), évitant tout blocage lorsque le coup attendu est au format UCI ou SAN simplifié.
  - **Persistance et réaffichage immédiat des shapes sur coup incorrect** : Réapplication automatique des flèches et cercles d'aide (`setShapes`) lors de l'annulation (`undoLastMove`) d'un coup erroné.
  - **Priorisation et persistance du `refresh_token` (`stores/auth.ts`)** : Prise en charge native du `refresh_token` émis par le plugin WordPress *Simple JWT Login v4*, assurant le maintien transparent de la session même après plusieurs jours d'inactivité.
  - **Purge de session expirée (`stores/auth.ts`)** : Ajout d'une vérification proactive d'expiration JWT (`isTokenExpired`) et déconnexion systématique (`logout()`) lorsque le rafraîchissement échoue définitivement, empêchant la persistance d'une session fantôme et l'envoi répété de tokens invalides.
  - **Interception HTTP 400 dans `safeFetch` (`utils/safeFetch.ts`)** : Prise en charge des rejets HTTP 400 émis par le plugin WordPress *Simple JWT Login* sur les requêtes avec en-tête `Authorization`, déclenchant immédiatement le rafraîchissement transparent du jeton et le rejeu de la requête.
  - **Repli automatique de l'Agenda (`stores/agenda.ts`)** : Extension du repli gracieux aux erreurs HTTP 400 (en plus de 401/403) pour basculer automatiquement en requête publique sans en-tête d'autorisation et garantir l'affichage des événements même en cas d'anomalie de token.
  - **Validation des coups suggérés sur l'Échiquier (`composables/play/usePlayGame.ts`)** : Contrôle du format des cases UCI (`/^[a-h][1-8]$/`) pour éliminer l'erreur SVG `<line> attribute NaN` lors des coups spéciaux ou de fin de partie Stockfish (`bestmove (none)`).
  - **Correction du badge d'étape des 100 Commandements (`views/types/Type100Commandements.vue`)** : Transmission de la prop `stepBadgeText` au composant `ExerciseHeader` pour l'affichage correct du compteur de questions.

## [1.2.0] - 2026-08-23

### Ajouté & Amélioré
- **Optimisation de l'affichage Échiquier sur iPad et Tablettes en mode Paysage** :
  - **Partie d'Échecs (`PlayPage.vue`)** : Levée de la contrainte globale de largeur `max-width: 600px` en mode paysage via la classe dynamique `landscape-wrapper`, permettant à l'échiquier d'occuper harmonieusement l'écran (`width: min(75vh, 50vw)`) avec centrage vertical et disposition aérée des commandes de jeu.
  - **Analyse de partie (`AnalysisPage.vue`)** : Suppression du bridage de largeur en mode paysage, garantissant l'alignement responsive parfait entre le plateau et le panneau latéral de défilement de l'historique des coups.
- **Affichage Split-View (Master-Detail 1/3 - 2/3) en mode Paysage sur Tablette & Ordinateur** :
  - Conditionnement de la media query (`min-width: 1024px` ou `min-width: 768px and min-height: 600px in landscape`) pour réserver le Split-View aux véritables tablettes et ordinateurs, tout en préservant la vue pleine largeur naturelle sur iPhone et smartphones en mode paysage.
  - **Actualités (`ActualitesSegmentView.vue`)** : Allègement des cartes de la liste latérale (suppression des extraits de texte verbeux, vignettes compactes et titres percutants) permettant d'afficher 3 à 4 articles simultanément.
  - **Tournois (`TournoisSegmentView.vue`)** : Remplacement des grandes cartes génériques par une liste compacte et dense d'éléments avec icône trophée, titre et statut.
  - **Agenda Liste (`AgendaSegmentView.vue`)** : Colonne 1/3 liste des événements chronologiques, colonne 2/3 affichage détaillé (`AgendaDetailContent.vue`) avec bouton GPS/carte et actions. Sélection intelligente de l'événement courant/à venir par défaut.
  - **Bénévolat (`BenevolatSegmentView.vue`)** : Colonne 1/3 liste des appels en cours et terminés, colonne 2/3 panneau d'inscription et de vote des créneaux (`BenevolatDetailContent.vue`).
  - **Extraction et mutualisation des vues de détail** : Refactorisation de `NewsDetailPage.vue`, `AgendaDetailPage.vue`, `GenericPage.vue`, `BenevolatDetailPage.vue` et `BenevolatVotePage.vue` pour déléguer leur rendu aux composants purs de contenu sans aucune duplication de code.
- **Affichage iPad et Écrans larges en Mode Paysage pour l'Agenda (`AgendaCalendarView.vue`)** :
  - Mise en place d'une disposition responsive en deux colonnes (50% / 50%) sur tablettes et écrans larges en mode paysage (`@media (min-width: 768px), (orientation: landscape) and (min-width: 640px)`).
  - La moitié gauche accueille le calendrier du mois (en-tête mois, jours de la semaine et grille mensuelle) dimensionné pour être intégralement visible sans aucun défilement vertical de la page.
  - La moitié droite accueille la liste des événements du jour sélectionné avec son propre défilement interne (`overflow-y: auto`).
- **Navigation fluide dans le Calendrier de l'Agenda (`AgendaCalendarView.vue`)** :
  - Clic sur un jour hors du mois courant (jours du mois précédent ou suivant affichés pour compléter les semaines) : bascule automatiquement la vue sur le mois ciblé, charge ses événements et sélectionne la date cliquée.
- **Recentrage automatique & Synchronisation de l'Agenda (`LeClubPage.vue`)** :
  - Déclenchement systématique de `agendaStore.fetchAgenda()` et `scrollToCurrentEvent()` lors de l'accès à l'onglet Agenda ou du changement de segment pour garantir le rafraîchissement complet des événements sans dépendre d'un passage préalable par l'accueil.
  - Déclenchement automatique de `scrollToCurrentEvent()` lors du basculement en vue Liste (`changeAgendaViewMode`).
  - Fiabilisation du scroll (`behavior: 'smooth', block: 'start'`) vers l'événement du jour ou le prochain événement à venir.

### Corrigé & Fiabilisé
- **Fiabilisation du chargement de l'Agenda (`stores/agenda.ts`, `LeClubPage.vue`)** :
  - Découplage de l'indicateur d'état `isLoading` et du verrou interne de requête (`isFetchingAgenda`) pour éviter l'annulation prématurée de `fetchAgenda()` lors de l'initialisation de la vue.
  - Nettoyage du hook `onIonViewWillEnter` pour garantir le chargement systématique et fluide des événements sans collision d'état.

## [1.1.1] - 2026-08-23

### Corrigé & Fiabilisé
- **Fiabilisation des mises à jour PWA & Persistance de session** :
  - Invalidation automatique du cache persistant TanStack Query (`DAME_QUERY_CACHE`) lors de la détection d'une nouvelle version de bundle applicatif sans déconnecter l'utilisateur ni effacer son token de session.
  - Découplage du jeton JWT brut dans les clés de cache de l'Agenda (`stores/agenda.ts`) au profit d'un état discriminant `'auth' | 'public'` pour éviter les duplications et désynchronisations lors du renouvellement de token ou au retour d'arrière-plan.
  - Nettoyage et sécurisation de la session (`stores/auth.ts`) : déconnexion systématique en cas d'échec de renouvellement de jeton JWT (`tryRefreshToken`), en préservant uniquement la session lors des coupures réseau temporaires.
  - Repli gracieux automatique en mode public lors des erreurs 401/403 de l'Agenda afin d'assurer l'affichage des événements sans blocage.
  - Correction de l'emplacement du composant `ion-refresher` (Pull-to-refresh) en enfant direct de `ion-content` sur la page d'accueil publique (`PublicHomePage.vue`).
  - Dynamisation de la date du jour `todayStr` via un `computed()` réactif (`agendaStore.getTodayLocal()`) pour fiabiliser le filtrage des événements à venir sur l'accueil public.
  - Ajout d'un bouton explicite "Actualiser l'agenda" dans la vue de l'agenda (`AgendaSegmentView.vue`).
  - Augmentation du timeout réseau de 4s à 8s sur les requêtes d'agenda pour sécuriser les connexions mobiles lentes.

## [1.1.0] - 2026-08-21

### Ajouté
- **Personnalisation globale du thème de fond et du jeu de pièces de l'échiquier** :
  - Création du store Pinia persistant `useChessPreferencesStore` (`pwa/src/stores/chessPreferences.ts`) mémorisant les choix `pieceSet` et `boardTheme`.
  - Intégration des 8 jeux de pièces vectoriels (`staunton`, `merida`, `cburnett`, `alpha`, `cardinal`, `dubrovny`, `maestro`, `staunty`) et des 8 thèmes de plateau (`brown`, `blue`, `green`, `ic`, `grey`, `purple`, `wood`, `maple`) d'`eg-chessboard`.
  - Composant interactif compact `ChessThemeCustomizer.vue` (`pwa/src/components/profile/ChessThemeCustomizer.vue`) avec double rouleau rotatif inline direct (`wheel-picker`), prévisualisation en direct de l'échiquier en position initiale, bouton d'enregistrement avec toast de confirmation et bouton de rétablissement des valeurs par défaut.
  - Intégration directe dans le profil adhérent (`pwa/src/views/ProfilePage.vue`).
  - Propagation globale et réactive des préférences sur l'ensemble des 16 composants et viewers d'échiquier de la PWA (`PlayPage`, `AnalysisPage`, `PuzzleViewer`, `DiagramViewer`, `CapOuPasCapViewer`, `EvalViewer`, `InteractiveQcmViewer`, `JugementFinalViewer`, `MatchingViewer`, `ParcoursViewer`, `PgnViewer`, `PlacementViewer`, `QcmViewer`, `QuiSuisJeViewer`, `TextOrderViewer`, `VisionViewer`).

### Amélioré & Sécurisé
- **Typage strict TypeScript & Éradication intégrale des `any` (`pwa/src/`)** :
  - Remplacement de plus d'une vingtaine d'occurrences de types `any` dans les composants, vues, stores, composables et utilitaires du frontend PWA.
  - Création de l'interface transverse WordPress (`pwa/src/types/wp.ts` : `WpPage`, `WpUser`, `WpFeaturedMedia`).
  - Typage strict des instances de l'échiquier `eg-chessboard` (`BoardCore`, `DrawShape`, `Move`, `Key`).
  - Typage strict des gestionnaires d'événements Ionic (`RefresherCustomEvent`, `InfiniteScrollCustomEvent`, `ItemReorderCustomEvent`).
  - Typage précis des stores (`BenevolatDay`, `BenevolatTimeSlot`, `MessageRecipient`, `Identity`, `AssociatedMember`).
  - Activation de la règle ESLint `@typescript-eslint/no-explicit-any: 'error'` dans `eslint.config.js` pour verrouiller définitivement l'interdiction de tout `any` explicite.

### Amélioré
- **Centralisation de `playerColor` via l'état `BoardCoreState` (`eg-chessboard`)** :
  - Mise à jour des utilitaires `undoMove` et `getMaterialDiffDisplay` (`pwa/src/utils/boardApiWrapper.ts`) pour lire automatiquement la couleur du joueur depuis l'état de l'échiquier (`boardApi.getState().playerColor`).
  - Typage strict du composable `usePlayGame.ts` avec `BoardCore` et allègement de l'appel d'annulation de coup (`undoMove`).

## [1.0.3] - 2026-08-18

### Ajouté & Amélioré
- **Synchronisation réactive du tour de jeu (`PlayPage.vue`, `usePlayGame.ts`)** :
  - Intégration d'`eg-chessboard` v1.5.0 avec écoute de l'événement natif `@turn-change` pour actualiser instantanément l'indicateur et le message du tour (*"C'est au tour des Blancs / Noirs"*).
  - Introduction d'une référence réactive `turnColor` dans le composable `usePlayGame` mise à jour sur chaque action (coup, annulation, reset).
- **Mise en cache & Lazy Loading des sous-vues du club (`LeClubPage.vue`)** :
  - Chargement asynchrone (`defineAsyncComponent`) des composants d'onglets (`ActualitesSegmentView`, `AgendaSegmentView`, `TournoisSegmentView`, `BenevolatSegmentView`).
  - Préservation de l'état des segments avec `<KeepAlive>` lors de la navigation entre onglets.

### Optimisé
- **Lazy loading complet du routeur & Code Splitting (`pwa/src/router/index.ts`)** :
  - Remplacement de tous les imports statiques de vues (`TabsPage`, `LoginPage`, `MembersPage`, `ContactsPage`, `LeClubPage`, `BenevolatPage`, `MessagesPage`, `AdminLayout`) par des imports dynamiques asynchrones (`() => import(...)`).
  - Réduction de la taille du chunk initial `index-[hash].js` pour les visiteurs et adhérents non-administrateurs, avec mise en cache partagée du composant réutilisable `BenevolatPage` entre les routes publiques et d'administration.

### Corrigé
- **Optimisation du stockage local & Suppression de la double persistance (`pwa/src/stores/agenda.ts`)** :
  - Suppression de l'option `persist: true` du store Pinia Agenda afin d'éviter la duplication du tableau des événements dans le `localStorage`. La persistance hors-ligne reste intégralement gérée par TanStack Query (`queryClient.ts` / `DAME_QUERY_CACHE`), éliminant les risques d'engorgement du quota `localStorage` (5-10 Mo) et les blocages au démarrage.

## [1.0.2] - 2026-08-15

### Ajouté
- **Hub Apprentissage & Pratique (`ApprentissageHubPage.vue`)** :
  - Accueil à deux panneaux séparant l'accès aux cours théoriques et l'accès à l'échiquier de jeu.
  - Ruban diagonal **"En dev"** sur le panneau des cours théoriques avec accès réservé aux profils autorisés (administrateurs, entraîneurs) pendant la phase de conception.
- **Intégration du moteur Stockfish 18 WebAssembly** :
  - Déploiement des binaires `stockfish.js` et `stockfish.wasm` dans `pwa/public/stockfish/`.
  - Configuration du type MIME `application/wasm` via `.htaccess` et secours PHP dans `Plugin.php`.
  - Gestion du temps de réflexion dynamique de l'IA calculé selon le niveau Elo (`Elo * 1.4 ms`).
  - Mémorisation locale (`localStorage`) du niveau d'Elo choisi pour les prochaines sessions.
- **Vue d'analyse de partie (`AnalysisPage.vue`)** :
  - Enregistrement de la route `/analysis` et reconnexion au bouton "Analyser" de la barre d'actions.
  - Revue coup par coup, tableau structuré des coups joués et navigation (`Premier`, `Précédent`, `Suivant`, `Dernier`).

### Modifié & Harmonisé
- **Refonte et harmonisation visuelle de l'Espace de Jeu (`PlayPage.vue`, `PlayInfoBar.vue`, `PlayActionsPanel.vue`)** :
  - Épuration complète de l'échiquier : suppression des barres superflues ("Adversaire" / "Toi"), du matériel et des pendules / chronomètres.
  - En-tête blanc/neutre iOS standard avec bouton `< Back` bleu.
  - Carte d'information méta style "Exercice" avec typographie soignée et badge d'Elo.
  - Marges latérales et espacements aérés calés sur le standard de l'application (`max-width: 600px`, `class="ion-padding"`).
  - Barre d'actions avec boutons épurés `outline`, icônes modernes et badges de compteurs discrets.
- **Harmonisation visuelle de l'Analyse (`AnalysisPage.vue`)** :
  - En-tête blanc/neutre iOS standard, carte méta récapitulative du nombre de coups, échiquier aéré avec coins arrondis et ombre douce.

### Corrigé
- **Gestion de fin de partie et échec et mat (`PlayPage.vue`)** :
  - Correction du déclenchement prématuré de `undoLastMove()` lors de la détection du mat, garantissant que la pièce victorieuse reste sur sa case finale.

## [1.0.1] - 2026-08-14

### Corrigé
- **Gestion des erreurs d'authentification (`pwa/src/stores/auth.ts`)** :
  - Extraction et décodage du payload JSON retourné par le SDK `simple-jwt-login` lors d'erreurs HTTP 400 (`HTTP Error: 400 - {...}`) afin d'afficher des alertes claires et traduites (ex: "Identifiants incorrects.") en cas de mauvais identifiant ou mot de passe.
- **Gestion des annulations de requêtes TanStack Query (`pwa/src/stores/agenda.ts`)** :
  - Silence des exceptions `CancelledError` lors de l'invalidation / purge légitime des requêtes de l'agenda pendant une connexion.
- **Ouverture des cartes et applications d'itinéraire (`AgendaDetailPage.vue`, `ContactDetailPage.vue`)** :
  - Remplacement de la liaison `:href` par un déclencheur explicite (`openMap()`) utilisant les schémas d'URL natifs (`maps://` sous iOS, `geo:` sous Android, Google Maps sous Web) avec inclusion du nom du lieu pour un guidage GPS fiable.
- **Navigation & Annulation sur l'écran de connexion (`pwa/src/views/LoginPage.vue`)** :
  - Ajout du bouton flèche de retour standard dans le header (`ion-back-button`) avec redirection par défaut vers `/tabs/home`.
  - Ajout d'un bouton explicite "Annuler" sous le formulaire de connexion.
- **Accessibilité & Focus à la connexion (`pwa/src/views/LoginPage.vue`)** :
  - Retrait anticipé du focus (`blur()`) lors de la soumission du formulaire pour éviter l'avertissement de blocage `aria-hidden` lors de la transition d'écran Ionic.
- **Étanchéité du cache TanStack Query & Pinia par statut d'authentification (`pwa/src/stores/agenda.ts`, `pwa/src/stores/auth.ts`)** :
  - Intégration du jeton JWT dans les clés de cache `fetchBatch` et `fetchMonthEvents` pour éviter le partage de requêtes et de données mis en cache entre sessions anonymes, abonnés et administrateurs.
  - Purge automatique du cache `queryClient.removeQueries({ queryKey: ['agenda'] })` lors de la déconnexion (`clearData()`), de la connexion réussie (`login()`) ou du changement d'identité rattachée (`selectIdentity()`).
- **Unification du chargement de l'Agenda (`LeClubPage.vue`, `pwa/src/stores/agenda.ts`)** :
  - Remplacement du requêtage manuel et de la logique de fusion dans `LeClubPage.vue` par un appel centralisé à `agendaStore.fetchAgenda()`.
- **Sécurisation du cache du Bénévolat (`pwa/src/stores/benevolat.ts`)** :
  - Suppression automatique des requêtes utilisateur `['benevolat', 'user-vote']` lors de la réinitialisation des stores (`clearData()`).

## [1.0.0] - 2026-08-14

### Ajouté
- **Représentation alternative de l'Agenda (Vue Calendrier style iOS)** (`pwa/src/components/agenda/AgendaCalendarView.vue`, `pwa/src/components/agenda/AgendaSegmentView.vue`) :
  - Ajout du composant `AgendaCalendarView` proposant une grille mensuelle 7 colonnes avec navigation de mois et bouton "Aujourd'hui".
  - Affichage sous les numéros de jours de puces colorées indiquant les catégories des événements du jour.
  - Sélection d'un jour pour afficher immédiatement la liste des événements associés en dessous de la grille avec bande de couleur de catégorie, plage horaire, titre et lieu.
  - Sélecteur de mode de vue (Liste ☰ / Calendrier 📅) dans l'Agenda avec sauvegarde de la préférence dans `localStorage` (`dame_agenda_view_mode`).

### Modifié
- **Correction de la recherche textuelle de l'Agenda** (`AgendaSegmentView.vue`, `AgendaCalendarView.vue`) :
  - Remplacement de la vérification restrictive sur `title.raw` par une recherche multicritère sur `title.rendered`, `title.raw`, `location_name`, `agenda_description` et `categories_data`.
  - Intégration et filtrage dynamique du champ de recherche sur les vues **Liste** ET **Calendrier** avec affichage d'un message adapté si aucun résultat.
- **Optimisation de l'affichage Calendrier et navigation par swipe** (`LeClubPage.vue`, `AgendaCalendarView.vue`) :
  - Suppression du bloc de titre condensé (`<ion-header collapse="condense">`) dans `LeClubPage.vue` pour libérer ~60px de hauteur utile et fixer le titre "Agenda" dans la toolbar supérieure sans besoin de scroller.
  - Compactage de la grille des jours (`aspect-ratio: 1 / 0.85`, pastilles de 5px, marges minimales) et réduction de la hauteur des éléments de liste pour afficher au moins 3 événements simultanément sans scroller.
  - Formatage court des sous-titres d'événements ("Jour entier" au lieu de "Toute la journée", horaires et intitulé du lieu séparés par des puces).
  - Prise en charge des gestes tactiles **Swipe horizontal** (`@touchstart` / `@touchend`) sur le calendrier pour naviguer intuitivement vers le mois précédent (swipe vers la droite) ou suivant (swipe vers la gauche).




- **Tri chronologique strict de l'agenda** (`pwa/src/stores/agenda.ts`, `AgendaSegmentView.vue`) :

  - Ajout d'une fonction `sortEvents` triant systématiquement tous les événements par date (`_dame_start_date`) et heure (`_dame_start_time`) lors des opérations de fusion (`fetchBatch`, `fetchAgenda`, `fetchMonthEvents`).
  - Garantie que la vue liste consécutive aux navigations dans le calendrier conserve un ordre chronologique parfait.
- **Nettoyage et conformité ESLint** (`eslint.config.js`, composables, utils et tests) :

  - Désactivation des règles React inappropriées (`react-hooks/*`) dans la config ESLint Vue.
  - Correction de l'auto-formatting Prettier / WordPress standards et résolution intégrale des erreurs et warnings.
- **Correction d'échelle et d'affichage mobile Android High-DPI (Samsung S24)** (`pwa/index.html`, `pwa/src/theme/variables.css`) :
  - Remplacement du `meta viewport` restrictif (`maximum-scale=1.0, user-scalable=no`) par une configuration fluide standard (`width=device-width, initial-scale=1.0, viewport-fit=cover`) afin de rétablir le calcul correct des pixels virtuels CSS sur Android WebView / Chrome.
  - Ajout des règles `-webkit-text-size-adjust: 100%; text-size-adjust: 100%;` pour bloquer l'auto-inflation sauvage du texte et garantir l'adaptabilité du composant `eg-chessboard`.
- **Intégration locale du SDK `simple-jwt-login` v1.0.0** (`pwa/src/stores/auth.ts`) :
  - Ajout de `"simple-jwt-login": "file:../js-sdk"` en dépendance locale dans `package.json` (même pattern que `eg-chessboard`).
  - Remplacement de l'implémentation manuelle `callSdk()` (~120 lignes : `getSiteRootUrl`, `JWT_NAMESPACE`, `JWT_CONFIG`, `AbortController`, parsing manuel) par les méthodes typées du SDK : `jwtSdk.authenticate()`, `jwtSdk.validateToken()`, `jwtSdk.revokeToken()`, `jwtSdk.getValidJwt()`.
  - Utilisation de `LocalStorageTokenStorage('dame')` — clés `dame:jwt` / `dame:refresh_token` — pour la persistance des tokens par le SDK. Le `token` ref Pinia reste la source de vérité pour les composants Vue, synchronisé via `onTokenRefreshed` et `setTokens()` à l'initialisation.
  - Le refresh silencieux et la déduplication des appels concurrents sont désormais gérés nativement par `getValidJwt()` du SDK.


### Sécurité
- **Suppression de la dépendance `simple-jwt-login` (npm)** :
  - Retrait du package npm `simple-jwt-login@0.1.5` qui utilisait des requêtes `XMLHttpRequest` **synchrones** sur le thread principal, déclenchant un avertissement de dépréciation navigateur.
  - Remplacement complet par une implémentation native `fetch` asynchrone dans `pwa/src/stores/auth.ts` (méthode `callSdk`), fidèle au comportement exact du SDK d'origine :
    - `authenticate` → `POST /?rest_route=/simple-jwt-login/v1/auth` (params en body JSON)
    - `refreshToken` → `POST /?rest_route=/simple-jwt-login/v1/auth/refresh` (params en body JSON)
    - `validateToken` → `GET /?rest_route=/simple-jwt-login/v1/auth/validate` (params en query string)
    - `revokeToken` → `POST /?rest_route=/simple-jwt-login/v1/auth/revoke` (params en body JSON)
  - Gestion robuste de `VITE_API_BASE_URL` relative (`.env.production = /wp-json`) via `window.location.origin` comme base de fallback pour la construction d'URL.
  - Timeout de 10 secondes via `AbortController` sur chaque appel JWT.


### Ajouté
- **Migration de l'installeur PWA dans `dame-pwa`** :
  - Transfert complet des styles CSS (`assets/css/public-pwa-installer.css`) et des scripts JS (`assets/js/public-pwa-installer.js`) de la bannière d'installation PWA depuis le plugin parent `dame`.
  - Enregistrement autonome de la bannière et du Service Worker via la nouvelle classe `DAME_PWA\Assets\FrontendAssets`.
  - Resolution des 404 sur les manifests et scripts via l'ajout de `<base href="./" />`, la redirection 302 avec headers `nocache` et la suppression du lien manifest manuel redondant.
- **Intégration directe de Stockfish dans la PWA (`vite.config.ts`, `PlayPage.vue`, `auth.ts`)** :
  - Copie et livraison automatique des fichiers `stockfish.js` et `stockfish.wasm` depuis `node_modules/eg-chessboard/dist/` lors de la build Vite avec `vite-plugin-static-copy`.
  - Conservation stricte des noms originaux pour garantir la liaison du module WebAssembly UCI.
  - Mise en cache hors-ligne via le Service Worker PWA (`VitePWA`) pour une utilisation 100% autonome.
  - Suppression de la récupération distante de `stockfish_url` depuis le backend WordPress (`pwa-config`).
- **Composant d'En-tête Unifié d'Exercice (`ExerciseHeader.vue`)** :
  - Création et déploiement du composant réutilisable `ExerciseHeader.vue` pour harmoniser l'affichage supérieur de l'ensemble des types d'exercices (Types 1 à 16).
  - **Panel 1 (Métadonnées Compactes)** : Affiche le titre de l'exercice sur la première ligne, puis le Type humain de l'exercice en bas à gauche et la chaîne `Chapitre // Niveau X` en bas à droite (ex: `Matérialité // Niveau 1`), où le chapitre correspond à l'un des 5 thèmes officiels (*Matérialité*, *Activité*, *Sécurité*, *Structure*, *Combinaison*).
  - **Panel 2 (Consigne / Question + Badge)** : Panneau ultra-compact combinant la consigne ou question courante et le badge de progression de série `x / N` (ex: `Diagramme 1 / 4`, `Question 1 / 3` ou `1 / 1`).
  - Ajout du helper `formatChapitreNiveauLabel()` dans `stringUtils.ts` et de la suite de tests unitaires Vitest dans `tests/unit/ExerciseHeader.spec.ts`.
- **Exercice Type 8 (Vision'checs) — Refonte Multi-Diagrammes & Panneau Responsive** :
  - Refonte complète de `VisionViewer.vue` et `TypeVisionChecs.vue` pour gérer la nouvelle structure API `config.diagrammes` (série de 4 diagrammes par exercice) avec rétrocompatibilité automatique pour l'ancien format monodiagramme (`config.fen_depart`).
  - Déduction dynamique du coup attendu depuis la flèche bleue (`brush: "blue"`) dans les `shapes` de chaque diagramme et orientation de l'échiquier selon le trait FEN (`w` ➔ blanc, `b` ➔ noir).
  - Création de la fonction utilitaire `fenUtils.ts` pour extraire automatiquement les pièces et leurs coordonnées depuis la FEN.
  - Rendu responsive dual-panel avec grille compacte à **4 colonnes sur mobile** (`<=768px`) sous forme de badges de pièces horizontaux avec fond neutre uniforme et icônes SVG natives (`<cg-board>`) devant leurs coordonnées (`c6`, `d7`, `b8`, etc.).
  - Dimensionnement dynamique de l'échiquier contraint par la hauteur de la vue (`max-width: min(100%, calc(100vh - 230px))`) garantissant l'affichage à 100% de l'échiquier (rangées 1 à 8 et colonnes a à h) sans aucun défilement vertical sur écran de téléphone.
  - Révélation de la position complète et animation du déplacement de la pièce (`boardApi.move(...)`) en maintenant les annotations visuelles (`:preserve-shapes-on-position-change="true"`).
  - Ajout de la suite de tests unitaires Vitest dans `tests/unit/TypeVisionChecs.spec.ts`.
- **Exercice Type 1 (100 Commandements) — Support des séries de QCM** :
  - Mise à jour du composant `Type100Commandements.vue` pour gérer la nouvelle structure API `config.qcms` (série de QCMs successifs) avec rétrocompatibilité automatique pour l'ancien format de QCM unique (`config.question`).
  - Enregistrement de la progression via `store.validerElement(id)` à la fin de la série complète de QCMs.
  - Ajout des tests unitaires Vitest correspondants dans `tests/unit/Type100Commandements.spec.ts`.
- **Affichage du type d'exercice dans la playlist des cours (`CoursPage.vue` & `stringUtils.ts`)** :
  - Remplacement des labels de statut textuels redondants ("Complété", "Disponible", "Verrouillé") sous chaque élément de la liste par le nom humain du type de contenu (ex: "100 Commandements", "Vision'checs", "Cap ou pas Cap ?", "Leçon"). L'état de progression de chaque élément reste clairement indiqué par l'icône de droite (coche verte pour complété, cadenas pour verrouillé, flèche pour disponible).
  - Ajout de la fonction utilitaire `getContenuTypeLabel()` et de la table `EXERCICE_TYPES_MAP` dans `stringUtils.ts` pour mapper dynamiquement le type de chaque exercice.

### Corrigé
- **Décodage des entités HTML dans les titres (`stringUtils.ts`, `CoursPage.vue`, `ContenuPage.vue`, `ApprentissageHubPage.vue`)** :
  - Ajout de la fonction utilitaire `decodeHtmlEntities()` (s'appuyant sur `DOMParser` avec repli par expressions régulières) pour éliminer les entités HTML affichées en brut (ex: `&#8211;`, `&rsquo;`, `&amp;`, `&#039;`) dans les titres de cours, de chapitres, d'exercices et l'en-tête navigateur.
- **Réinitialisation de l'état de réussite lors de la relecture d'un exercice (`ContenuPage.vue`)** :
  - Correction de l'initialisation de `estReussi` lors du chargement d'un exercice (`post_type === 'roi_exercice'`). Désormais, rejouer un exercice déjà validé antérieurement réinitialise l'affichage au premier QCM/étape et exige d'aller au bout de l'exercice pour afficher la carte "Exercice réussi !".
