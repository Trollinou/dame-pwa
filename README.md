# DAME PWA

Extension WordPress et Application Web Progressive (PWA) Ionic/Vue pour l'association DAME.

## Prérequis & Qualité

- **WordPress :** 7.1 ou supérieur
- **PHP :** 8.4 avec typage strict (`declare(strict_types=1);` sur 100% des fichiers)
- **Analyse Statique :** PHPStan Niveau 7 (0 erreur) et WPCS/PHPCS conforme (0 erreur)
- **Tests PHP :** PHPUnit 11 (`composer test`)
- **Frontend :** Node.js 24 LTS, TypeScript strict, Vitest (tests unitaires 100% passants)
- **Intégration Continue (CI) :** GitHub Actions automatisée sur `main` et `develop` (`.github/workflows/qa.yml`) avec jobs parallèles PHP 8.4 et Node 24.

## Architecture

- `includes/` : Classes PHP du plugin WordPress (`DAME_PWA`).
- `pwa/` : Application Ionic 9 + Vue 3 + Pinia + TanStack Query.
  - `src/views/` : Vues organisées par domaines métier :
    - `src/views/learning/` : `ApprentissageHubPage.vue`, `ApprentissageCoursListPage.vue`, `CoursPage.vue`, `ContenuPage.vue`, `PlayPage.vue`, `AnalysisPage.vue` et `types/` (16 wrappers de leçons/exercices).
    - `src/views/public/` : `PublicHomePage.vue`, `LeClubPage.vue`, `NewsPage.vue`, `NewsDetailPage.vue`, `AgendaDetailPage.vue`, `TournamentPage.vue`, `BenevolatPage.vue`, `BenevolatVotePage.vue`, `PreInscriptionPage.vue`.
    - `src/views/admin/` : `HomePage.vue` (Dashboard), `MembersPage.vue`, `MemberDetailPage.vue`, `ContactsPage.vue`, `ContactDetailPage.vue`, `EventsPage.vue`, `AdminAgendaDetailPage.vue`, `HelloAssoPage.vue`, `HelloAssoDetailPage.vue`, `MessagesPage.vue`, `MessageDetailPage.vue`, `BenevolatDetailPage.vue`.
    - `src/views/auth/` : `LoginPage.vue`, `RegisterPage.vue`, `SelectPersonPage.vue`, `ProfilePage.vue`.
    - `src/views/layout/` : `TabsPage.vue`, `AdminLayout.vue`, `GenericPage.vue`.
  - `src/components/` : Composants modulaires organisés par piliers :
    - `src/components/learning/` : `LeconReader.vue`, `VideoReader.vue`, `ContentHeader.vue`, `LearningFeedbackCallout.vue`, `SeriesCardFooter.vue`, sous-dossier `play/` et sous-dossier `viewers/` (les 17 viewers d'exercices interactifs).
    - `src/components/public/` : Composants de la vitrine club (`agenda/`, `preinscription/`).
    - `src/components/auth/` : Personnalisation et profil (`profile/ChessThemeCustomizer.vue`).
    - `src/components/shared/` : Briques UI génériques pures (`Chessboard/`, `DataTable/`, `SplitMasterDetail.vue`, `SignaturePad.vue`, `MediaViewer/EgMediaViewer.vue`, `WpContent/WpContentRenderer.vue`).
  - `src/composables/` : Logique réutilisable découplée (`learning/`, `public/`, `core/`).
  - `src/utils/` : Utilitaires système (`safeFetch.ts`, `wpApi.ts`, `helloAsso.ts`, `seasonUtils.ts`), parseurs (`parsers/` dont `wpContentParser.ts`) et moteurs d'échecs (`chess/`). `seasonUtils.ts` centralise la détection des saisons sportives, le formatage des plages horaires et le parsing robuste des datetimes MySQL.
  - `src/stores/auth/` : Sous-modules spécialisés pour l'authentification (`types.ts`, `jwtService.ts`, `appConfig.ts`, `identitiesService.ts`) pilotés par la façade `useAuthStore` (`auth.ts`), alignés sur le SDK `simple-jwt-login` `1.2.0` / plugin WordPress `4.2.1` (`LocalStorageTokenStorage('dame')` comme source unique de vérité, `SimpleJwtLoginApiError` & `ERROR_CODES`, support conditionnel 2FA via `verifyTwoFactor()`, `useWpJson: true`, callback `onSessionExpired` sur rejet serveur `400`/`401`/`403`, maintien de session hors-ligne à l'initialisation via `sdk.isAuthenticated()`, et déconnexion résiliente via `sdk.logout()` avec coupure réactive immédiate de `isAuthenticated` avant nettoyage du cache et navigation).
  - `src/stores/` : Stores Pinia harmonisés avec TanStack Query (`news.ts`, `tournament.ts`, `members.ts`, `contacts.ts`, `dashboard.ts`, `benevolat.ts`, `apprentissage.ts`, `unread.ts`, `ticketing.ts`) pour la gestion unifiée du cache serveur, de la billetterie & pointage HelloAsso, du suivi des nouveautés et de l'état client.
  - `src/utils/safeFetch.ts` & `src/utils/wpApi.ts` : Couche réseau unifiée avec timeouts de protection, délégation native à `sdk.fetchWithAuth()` pour l'injection automatique du header `Authorization: Bearer <jwt>` et le rafraîchissement transparent sur `401` (sans double rafraîchissement pour préserver les *refresh tokens* rotatifs à usage unique) avec repli `400`, et pagination multi-pages WP REST automatique (`fetchWpCollection`).
  - `src/queryClient.ts` : Configuration de TanStack Query avec persistance et invalidation automatique des caches de requêtes lors des montées de version PWA.
  - `src/theme/` : Architecture SCSS centralisée KISS organisée en 3 piliers métier (`theme/public/`, `theme/learning/`, `theme/admin/`) + fondations communes (`theme/core/`, `variables.css`). Règle d'or CSS stricte : zéro balise `<style>` ou `<style scoped>` dans les composants Vue.
- **Rendu Visuel Unifié (`mode: 'ios'`) & Adaptation Dynamique en Hauteur (`vh` / `clamp`)** : Initialisation d'Ionic configurée en mode `ios` global associée à une échelle typographique et des variables de mise en page réactives en hauteur (`--app-section-gap`, `--app-item-min-height`, `--app-card-padding`), assurant une occupation à 100 % de l'écran et une lisibilité immédiate sans zoom sur tous les smartphones (iPhone, Samsung One UI, Xiaomi et Pixel 9 sous Android 14/15).
- **Stratégie de Performance & Découpage de Bundle (`pwa/vite.config.ts`)** :
  - **Manual Chunks** : Découpage ciblé des dépendances lourdes (`chess-vendor` pour `eg-chessboard` et `chessops`, `table-vendor` pour `@tanstack/vue-table`, `confetti-vendor` pour `canvas-confetti`, `ionic-vendor`, `tanstack-vendor`, `vue-vendor`) afin de différer le chargement du moteur d'échecs aux seules pages de jeu/analyse et celui du moteur de tableau aux seules vues d'administration.
  - **Service Worker Allégé & Caches Dynamiques à la Demande** : Retrait du binaire Stockfish WASM, du rapport `stats.html` et des 9 jeux de pièces vectoriels secondaires (~355 Ko de SVG base64, seul `cburnett` par défaut étant pré-caché) du pré-cache initial (`globIgnores`) au profit d'une mise en cache dynamique (`runtimeCaching` en `CacheFirst` via `stockfish-engine-cache` et `pwa-chess-pieces-cache`), réduisant l'empreinte de pré-cache Service Worker à ~1.71 Mo.
  - **Nettoyage Automatique de Production** : Purge systématique des `console.log` et `debugger` en build de production via `esbuild.drop`.
- **Automatisation Intégrale des Mises à Jour & Anti-Cache PWA** :
  - **Génération dynamique de `version.json`** : Plugin Vite personnalisé émettant automatiquement `version.json` dans `dist/` avec le numéro de version de `package.json` et un horodatage de build `buildTime` (exclu du pré-cache Service Worker via `globIgnores`).
  - **Enregistrement Service Worker avec `updateViaCache: 'none'`** : Contournement strict du cache HTTP lors de la vérification de `sw.js` dans le navigateur.
  - **Contrôle Actif avec Cache-Buster** : Requêtes en direct `fetch('./version.json?_t=' + Date.now(), { cache: 'no-store' })` déclenchées au démarrage, au réveil de l'écran (`visibilitychange`, `pageshow`, Capacitor `appStateChange`) et lors du clic sur le profil.
  - **Auto-Purge & Actualisation Transparente** : Dès qu'une nouvelle version serveur est détectée, l'application purge automatiquement le `CacheStorage` et le cache persistant TanStack (`DAME_QUERY_CACHE`) puis recharge immédiatement la page tout en préservant la session utilisateur.
  - **En-têtes HTTP Anti-Cache (`pwa/public/.htaccess`)** : Directives ciblées `mod_headers` (`no-cache, no-store, must-revalidate`) sur `sw.js`, `index.html`, `version.json` et manifestes, sans aucune règle de réécriture (`RewriteRule`).

## Espace de Jeu & Apprentissage

- **Hub Apprentissage** : Accessible à tous depuis la barre d'onglets (`/tabs/apprentissage`), il présente 3 panneaux compacts : les cours théoriques (`/tabs/apprentissage/cours`), l'échiquier de jeu (`/play`) et le panneau « Analyse de partie » (en développement). Badge contextuel « 📌 X assigné(s) » signalant les cours prescrits par les entraîneurs.
- **Contrôle d'Accès par Profil & Mode Accès Libre Admin** : Les cours et exercices requièrent un profil adhérent actif sur la saison en cours (`is_active_season`, avec sélecteur rapide vers les profils enfants/actifs pour les représentants légaux `rep_*` et anciens adhérents) ; les comptes privilégiés non rattachés (`wp_virtual`) disposent d'un mode accès libre sans prérequis et sans persistance de progression.
- **Parcours Pédagogique par Niveaux & Chapitres** : Distinction entre « 📌 Cours assignés » (immédiatement déverrouillés) et la « 📚 Méthode EEF » organisée avec une carte d'accès direct « Reprendre » (colorée selon le chapitre), un sélecteur de niveau dynamique (affiché dès que plusieurs niveaux sont disponibles en base) et des onglets par chapitre (`<ion-segment scrollable>`) colorés selon leur chapitre (`chapitre_couleur` : teinté au repos, plein à l'état actif) et pré-sélectionnés automatiquement sur la progression en cours.
- **Navigation, Tab-Bar & Synchronisation de Progression** : Unification des contenus sous `/tabs/apprentissage/contenu/:id` (redirection depuis `/contenu/:id`), réinitialisation de la pile d'historique au clic sur les onglets dans `TabsPage.vue` (`ionRouter.navigate(..., 'root', 'replace')`) sans flash de sous-page, conservation de la barre d'onglets sur `/tabs/apprentissage/cours` et `/tabs/apprentissage/cours/:id` (avec bouton retour `libraryOutline` vers *Cours & Parcours*), masquage de la barre d'onglets sur `/tabs/apprentissage/contenu/:id` (boutons d'en-tête `listOutline` → *Liste du cours* à gauche de `libraryOutline` → *Cours & Parcours* avec navigation `back`/`replace`), suppression des `<ion-back-button>` redondants dans le parcours Apprentissage, `router.replace()` lors de l'enchaînement d'exercices, confirmation « Reprendre plus tard / Abandonner » (`resignGame()`) au retour d'une partie en cours sur `PlayPage.vue`, mise à jour optimiste instantanée du cache TanStack Query (`queryProgression`) et sécurisation de la navigation sortante (`onBeforeRouteLeave` dans `ContenuPage.vue`).
- **Moteur Stockfish, Arbitrage Réactif & Mode Coach Bienveillant** : Embarqué via `eg-chessboard` 1.8.5 avec démarrage automatique à la construction (`BoardCore`) sans `diagram`, calcul dynamique du temps de réflexion (`Elo * 1.2 ms`), normalisation UCI standard des roques (`normalizeCastlingUci`), Mode Coach natif (`StockfishConfig.coachMode`, événement `@coach-alert`, méthodes `core.coachUndo()` / `core.coachProceed()`, suggestions MultiPV jusqu'à 3 coups filtrés à `maxScoreDiffCp: 50` avec flèches colorées `green` / `blue` / `yellow` préservant les formes et glyphes via `drawArrows: true` / `drawMoves()`, et immunité automatique sur tous les coups suggérés via `lastSuggestedMoves` ainsi que sur les coups de fin de partie), préservation de la ligne principale (mainline) après reprise de coup (`undoLastMove()` / `coachUndo()` avec archivage des coups annulés en sous-variantes PGN), appréciation des coups en temps réel (`!`, `??`), modale didactique de légende des glyphes accessible directement depuis le badge `🎓 Coach ℹ️`, interruption conditionnelle douce sur pièce en prise (`hanging_piece`) ou échange défavorable (`bad_trade`), et gestion native de l'arbitrage (`core.offerDraw()` avec acceptation Stockfish $\ge 20$ coups et score $\le +0.30$ pion, et abandon formel `core.resign()`).
- **Cycle Dynamique des Boutons de Jeu** : Avant le 1er coup (`ply = 0`), bouton unique de réglages ; en cours de partie (`ply > 0`), masquage du bouton `[Nouv.]` au profit des actions `[Oups]`, `[Aide]` (mode Coach), `[Nulle]` et `[Abandon]` ; en fin de partie, bascule vers `[Nouveau]` et `[Analyse]`.
- **Envoi PGN & Exclusion Mode Coach** : En mode 1 joueur standard, les parties des adhérents connectés sont transmises à l'API REST `roi` (`POST /roi/v1/games`) avec synchronisation locale résiliente (purge automatique des rejets client 4xx). Les parties jouées en mode Coach sont rigoureusement exclues de l'API REST afin de préserver l'intégrité des statistiques. En mode Analyse, un bouton d'en-tête permet la copie instantanée du PGN complet (Seven Tag Roster FIDE + tags d'entraînement et d'arbitrage) dans le presse-papier.
- **Ergonomie iPad & Tablettes (Paysage)** : Adaptation plein écran avec disposition côte-à-côte centrée pour l'échiquier de jeu et la revue d'analyse.
- **Personnalisation Globale de l'Échiquier** : Store Pinia persistant `useChessPreferencesStore` gérant le jeu de pièces vectoriel (`pieceSet` parmi 10 styles, défaut: `cburnett`) et le thème d'arrière-plan (`boardTheme` parmi 9 palettes, défaut: `brown`) injectés réactivement sur tous les échiquiers de l'application.

## Profil & Personnalisation

- Disposition adaptative de `ProfilePage.vue` : colonne unique sur mobile, grille 2 colonnes (`>= 992px`, `max-width: 1120px`) sur ordinateur avec en-tête compact horizontal et panneau de personnalisation sticky à droite (état non connecté centré sur `500px`).
- Composant `ChessThemeCustomizer.vue` avec double rouleau rotatif (`wheel-picker`) : 3 lignes sur mobile, 5 lignes sur ordinateur avec dépliage automatique, sélection directe au clic et défilement molette 1 par 1.
- Échiquier de prévisualisation réactif en position initiale (`max-width: 340px`).
- Sauvegarde locale hors ligne des préférences utilisateur répercutée sur tous les viewers d'exercices, cours, analyse et jeu.
- **Avatar pièce d'échecs personnalisable par adhérent (`MemberAvatarBadge.vue`, `MemberAvatarModal.vue`, `useMemberAvatarStore`)** : accessible depuis le médaillon cliquable (avec badge crayon) de `ProfilePage.vue` pour chaque profil adhérent actif (`member_id > 0`), permettant de choisir une pièce (6 pièces × blanc/noir), une couleur de pastille (10 teintes) et un style parmi les 10 sets `eg-chessboard`, affiché dans `SelectPersonPage.vue`, la liste « Membres associés » et l'onglet Profil de `TabsPage.vue`, et synchronisé entre la PWA et EEA via `GET`/`POST /roi/v1/profiles/avatar`.

## Modèle d'Architecture Découplé (CMS ROI / Moteur Runtime PWA)

L'application suit un principe de découplage strict :
- **ROI (WordPress)** : Rôle de CMS auteur stockant les standards d'échecs (FEN + Shapes, PGN avec annotations `%csl`/`%cal`/variantes, vidéos pédagogiques `roi_video` avec URLs YouTube) et les consignes rédigées par l'auteur.
- **DAME-PWA (Client-Side)** : Moteur d'interprétation interactive via `fenUtils.ts`, `partieHerosParser.ts`, `eg-chessboard`, `chessops` et `VideoReader.vue` :
  - Détection automatique de la pièce cible à partir du cercle bleu (`brush: 'blue'`).
  - Dérivation de la `fen_depart` sans la pièce cible.
  - Calcul dynamique de l'orientation de l'échiquier selon le trait de la position (`getActiveColorFromFen(fen)` : Blancs en bas si trait aux Blancs, Noirs en bas si trait aux Noirs).
  - Découpage automatique des études PGN complètes (Type 4 — La Partie dont tu es le Héros) en séquences PGN (commentaires à hauteur adaptative sans défilement interne) et étapes interactives sur l'échiquier (validation des flèches `[%cal ...]` avec au moins 3 flèches de couleurs distinctes ayant chacune une pièce sur leur case d'origine, consigne par défaut *« Joue comme un champion ! »*).
  - Découpage itératif par série pour La Marche du Héros (Type 7) : tri en grille 2 colonnes, ordonnancement chronologique sans scroll par glisser-déposer (*drag & drop* tactile et souris avec tuile flottante, emplacement fantôme en pointillés et réorganisation fluide en direct via `useBoardDragReorder`, partagé avec le Type 11 *Class'échecs*) en grille 2 colonnes, résolution du coup final sans shapes sur erreur puis replay automatique du mini-PGN complet (1 ply/s avec shapes explicatives) avant validation dans `ContentHeader` et `SeriesCardFooter`.
  - Déroulement en série de 3 parkours tactiques pour les Parkour (Type 9) : moteur modulaire extensible de variantes (`parcoursVariants.ts` pour `standard`, `pacman`, `stealth`, `traces`, `developpement`), interdiction de se déplacer sur une case déjà occupée (alliée ou adverse) pour toutes les variantes hors `pacman`, validation des obstacles rouges (`standard`, `pacman`), vérification d'infiltrations furtives (`stealth`, `developpement` avec masquage initial des cercles rouges et révélation à la résolution) et gestion unifiée avec `ContentHeader` et `SeriesCardFooter`.
  - Déroulement en série de mini-situations pour Ouvre'boîte (Type 13) : parsing automatique des Mini-PGN avec filtrage dynamique des cartes vides, flèches indicatrices `[%cal]`, déduction de la bonne réponse (branche principale) et des variantes d'erreur, interaction directe sur l'échiquier (consigne par défaut : *« Trouve le bon coup ! »*), encart explicatif unifié à contraste élevé et navigation avec `ContentHeader` et `SeriesCardFooter`.
  - Déroulement en série de 5 mini-situations pour Cap ou pas Cap ? (Type 14) : support des variantes `qcm_multiple`, `qcm_oui_non` (avec options de réponses dynamiques configurables, ex: OUI/NON, BLANC/NOIR/ÉGALE, 0/1/2/3 et rétrocompatibilité totale), `move` (support des coups simples et multi-solutions avec variantes PGN et récapitulatif des coups trouvés en notation française), `notation` (apprentissage du repérage et notation française des pièces), `clic` (sélection/cerclage des pièces cibles ou différentiel de matériel avec bouton d'égalité) et `setup` (reconstitution sur échiquier vierge d'après texte descriptif ou de mémoire avec bouton pour revoir la position et conseil de l'entraîneur), sélecteurs neutres tactiles, masquage initial puis révélation complète des shapes et navigation `SeriesCardFooter`.
  - Déroulement en série de 6 devinettes pour Qui-suis-je ? (Type 12) : support des variantes `pieces` (indices textuels multilignes + palette des 6 pièces blanches en notation française) et `cases` (indices textuels multilignes + échiquier interactif avec révélation par cercle vert), enchaînement fluide avec `ContentHeader` et `SeriesCardFooter`.
  - Déroulement par cartes pour 100 Commandements (Type 1), Pop'Echecs (Type 2) et ABCDaire Tactique (Type 3) : prise en charge des consignes globales et surcharges par diagramme/Mini-PGN, indicateur visuel de la pièce à placer (`ion-chip` avec `ion-avatar` SVG et concordance grammaticale de genre en français pour Pop'Echecs).
  - Masquage initial des `shapes` de solution pendant la recherche, avec **maintien visible du cercle jaune (`brush: 'yellow'`)** pour mettre en évidence la pièce d'étude (Types 2 Pop'Echecs, 3 ABCDaire Tactique et 14 Cap ou pas Cap ? dans toutes les variantes), puis révélation complète des annotations dès la réussite.
  - Gestion des séries multi-diagrammes et étapes avec `ContentHeader` (`useExerciseHeader`) et `SeriesCardFooter`.
  - Intégration de vidéos pédagogiques (`VideoReader.vue`) avec mode plein écran universel (hybride Fullscreen natif Android/Desktop + Pseudo-Fullscreen CSS iOS sans blocage), bascule automatique en immersion lors de la rotation paysage sur mobile et validation de progression au seuil de 95%.
  - **Ton pédagogique unifié (tutoiement)** : Ensemble des consignes par défaut, indications de progression (`SeriesCardFooter`), questions et messages de retour des exercices, leçons et vidéos rédigés à la 2ᵉ personne du singulier (« tu »).

## Composants & Composables Partagés (PWA Frontend)

Pour garantir la cohérence technique, l'application s'appuie sur un socle de composants et composables partagés situés dans `pwa/src/components/shared/` et `pwa/src/composables/` :

### 1. Composant Wrapper `<Chessboard>` (`src/components/shared/Chessboard/`)
Encapsule la bibliothèque `eg-chessboard` et centralise la configuration globale de l'échiquier :
- **Injection automatique des préférences & Chargement CSS dynamique** : Applique de manière réactive le style de pièces (`pieceSet`) et le thème du plateau (`boardTheme`) issus de `useChessPreferencesStore`. Ne charge en base que la feuille structurelle `eg-chessboard/base.css` (13 Ko), tandis que la feuille de style vectorielle du jeu de pièces choisi (ex. `cburnett.css` : 11.9 Ko) est importée de façon paresseuse via le composable `useChessThemeLoader`.
- **Intégration Stockfish 19 & Architecture Mono-Moteur** : Moteur WASM ultra-léger (1.84 Mo, sans en-tête COOP/COEP) avec démarrage automatique sans `diagram` dès la construction de `BoardCore`, gérant en mono-worker préemptif le jeu bot par niveau Elo (1320 à 3190 avec nœuds déterministes via `getNodesForElo`), la normalisation UCI des roques via `normalizeCastlingUci` (ré-exporté dans `stockfish.ts` et `Chessboard/types.ts`), le calcul de conseils MultiPV à la volée à pleine puissance 3500+ Elo même en modes désactivés (`core.requestHint({ multiPv: 3, movetime: 1500, maxScoreDiffCp: 50, drawArrows: true })` retournant `StockfishHint[]` et traçant les flèches `green`, `blue`, `yellow` sans écraser les formes ou glyphes existants via `core.drawMoves()`), l'évaluation continue réagissant en direct à la navigation dans l'historique (`core.startLiveAnalysis()`), la revue post-mortem haute performance avec support d'annulation (`core.reviewGame({ depth: 10, signal })` / `core.cancelReview()`), et la purge UCI propre (`core.newGame()`).
- **Nettoyage automatique du cycle de vie** : Détruit proprement l'instance principale (`boardApi.destroy()`) et l'instance de zoom modal (`zoomBoardApi.destroy()`) à la destruction du composant (`onUnmounted`) pour prévenir toute fuite de mémoire ou persistance des Web Workers Stockfish.
- **Props principales** : `fen`, `shapes` (appliquées dès `board-created` et préservées lors des changements de `fen`), `glyphs` (badges tactiques `'trapped'`, `'undefended'`, `'pin'`, `'checkable'` et d'évaluation `'!'`, `'!!'`, `'??'`, `'?!'`), `viewOnly` (défaut: `true`), `orientation`, `playerColor`, `coordinates`, `autoCastling`, `highlightLastMove` (défaut: `true`), `lastMove`, `stockfishEnabled`, `stockfishConfig`, `zoomable` (défaut: `false` sur `Chessboard`, `true` sur `DiagramViewer`), `fitContainer` (défaut: `false`).
- **Badges tactiques & Glyphes d'évaluation (v1.7.4+ / v1.8.5+)** : Intègre nativement la couche visuelle de badges d'annotations sur l'échiquier via `eg-chessboard` (`@lichess-org/chessground@^10.5.0`), exposant `setGlyph()`, `getGlyph()`, `getGlyphs()`, `clearGlyphs()` et `drawCircle()` (préservant les glyphes `customSvg` actifs lors du tracé de cercles), synchronisés automatiquement sur le plateau principal ainsi que sur l'aperçu zoomé plein écran.
- **Zoom plein écran universel intégré** : Lorsqu'activé (`zoomable="true"`), l'échiquier prend en charge l'appui prolongé (touch 500ms) et le clic droit pour ouvrir une modale plein écran haute résolution téléportée (`<Teleport to="body">`) avec neutralisation des clics parasites au relâchement.
- **Événements supportés** : `@board-created`, `@move`, `@turn-change`, `@check`, `@checkmate`, `@stalemate`, `@draw`, `@resign`, `@draw-declined`, `@draw-offer`, `@coach-alert`, `@stockfish-hint`, `@evaluation`, `@engine-status`, `@game-review-progress`, `@square-click`, `@shapes-change`, `@promotion`.
- **Adoption unifiée, Surbrillance & Module d'Analyse Responsive** : Utilisé de façon homogène par toute l'application avec maintien de la surbrillance active du dernier coup joué (`highlightLastMove: true` par défaut, préservation de `lastMove` sur les positions FEN statiques via `eg-chessboard` 1.8.7, et restauration de `lastMove` après `undoLastMove()` sur mauvais coup dans `PuzzleViewer.vue` et `ABCDaireTactiqueViewer.vue`) en partie (`PlayPage.vue`), viewers PGN/diagrammes et exercices interactifs (notamment Types 4, 5 et 7), ainsi que dans `AnalysisPage.vue` qui offre un rendu responsive dual-mode (colonne unique avec scroll sous l'échiquier sur mobile portrait, et 2 colonnes côte-à-côte sur tablette/desktop), ratio carré `1:1` garanti sans déformation, bilan post-mortem avec affichage automatique des badges d'évaluation sur la case d'arrivée (`!!`, `??`, `!`, `?`, `?!`), navigation didactique avant/après coup et tracé simultané de la double flèche (coup joué coloré vs meilleur coup vert).

```vue
<template>
  <div class="chessboard-container">
    <Chessboard
      :fen="currentFen"
      :shapes="currentShapes"
      :view-only="true"
      @board-created="onBoardCreated"
    />
  </div>
</template>

<script setup lang="ts">
import { Chessboard } from '@/components/shared/Chessboard';
import type { BoardCore } from 'eg-chessboard';

const onBoardCreated = (api: BoardCore) => {
  // Accès direct à l'API du plateau si nécessaire
};
</script>
```

### 2. Composable `useFeedback` (`src/composables/useFeedback.ts`)
Standardise l'affichage des notifications Toasts Ionic (couleur, durée, position) :
- `showSuccess(message, duration?)` : Toast vert de validation / réussite.
- `showError(message, duration?)` : Toast rouge d'erreur / coup invalide.
- `showWarning(message, duration?)` : Toast d'avertissement.
- `showInfo(message, duration?)` : Toast d'information générale.
- `showToast(message, type, options)` : Toast entièrement personnalisable.

```ts
import { useFeedback } from '@/composables/useFeedback';

const { showSuccess, showError } = useFeedback();

if (isCorrect) {
  showSuccess('Bravo, coup gagnant !');
} else {
  showError('Ce n\'est pas le bon coup, réessaie.');
}
```

### 3. Composable `useCardNavigation` (`src/composables/useCardNavigation.ts`)
Gère l'état et l'avancement dans les exercices séquentiels ou séries multi-cartes :
- `currentCard` : Numéro de la carte active (1-indexé).
- `isSolved` : Booléen indiquant si la carte active a été validée.
- `isLastCard` : Indicateur calculé de la dernière étape.
- `next()` : Passe à l'étape suivante ou déclenche le callback `onCompleted()`.
- `markSolved({ autoAdvanceDelay })` : Marque l'étape comme résolue avec possibilité d'avancement automatique différé.
- `reset(targetCard?)` : Réinitialise la progression.

```ts
import { useCardNavigation } from '@/composables/useCardNavigation';

const emit = defineEmits<{ (e: 'success'): void; (e: 'next'): void }>();

const { currentCard, isSolved, next, markSolved } = useCardNavigation(
  () => props.totalCards || 1,
  () => emit('success'),
  () => emit('next')
);
```

### 4. Composant En-tête de Contenu `<ContentHeader>` (`src/components/shared/ContentHeader.vue`)
Composant d'en-tête standardisé et générique pour l'ensemble des contenus pédagogiques (Exercices, Vidéos, Leçons) :
- **Panneau 1 (Métadonnées Compactes)** : Affiche le titre (`title`), son type adapté (`typeLabel`, ex: "Exercice", "Vidéo", "Leçon", "Vision'checs", etc.) et le chapitre/niveau associé (`chapitreNiveauLabel`).
- **Panneau 2 (Consigne & Badge d'étape - Optionnel / Masquable)** : Affiche optionnellement le texte de la consigne (`consigne`) et le badge d'étape interactive (`stepBadgeText`, supportant les retours à la ligne `\n` pour découper série et sous-étape sur deux lignes compactes et préserver la largeur de la consigne). Grâce à la prop `hideSubPanel: true` (ou en l'absence de consigne/badge), ce deuxième panneau est totalement masqué pour les Vidéos et les Leçons, allégeant la vue.
- **Orchestration centralisée (`useExerciseHeader`)** : `ContenuPage.vue` expose `provideExerciseHeader()` (`src/composables/learning/useExerciseHeader.ts`) et rend l'unique `<ContentHeader>` pour les 16 types d'exercices ; chaque exercice/viewer pilote dynamiquement `consigne`, `stepBadgeText` et `hideSubPanel` via `setHeaderState()`.

```vue
<template>
  <!-- Pour un exercice standard -->
  <ContentHeader
    :title="exercice.titre"
    type-label="Pop'Échecs"
    :chapitre-niveau-label="exercice.chapitre"
    :consigne="exercice.consigne"
    :step-badge-text="`Étape ${currentCard}/${totalCards}`"
  />

  <!-- Pour une vidéo ou une leçon (Panel 2 masqué) -->
  <ContentHeader
    :title="lecon.titre"
    type-label="Leçon"
    :chapitre-niveau-label="lecon.chapitre"
    :hide-sub-panel="true"
  />
</template>

<script setup lang="ts">
import ContentHeader from '@/components/shared/ContentHeader.vue';
</script>
```

### 5. Composant Pied de Série `<SeriesCardFooter>` (`src/components/shared/SeriesCardFooter.vue`)
Barre de navigation et zone d'action fixe pour les exercices, vidéos et leçons :
- **Zone de feedback masquable (`hideFeedback`)** : Affiche les messages dynamiques d'encouragement ou d'erreur (`feedback: { message, type }`) lors des exercices interactifs. Pour les Vidéos et les Leçons où il n'y a pas d'évaluation de choix bon/mauvais, la prop `:hide-feedback="true"` masque intégralement cette zone sans réserver d'espace vide.
### 6. Architecture CSS & Charte de Styles Unifiée de l'Apprentissage (Principe KISS)

Pour garantir une expérience graphique et tactile fluide sans dispersion de code, toute la section Apprentissage est régie par une architecture SCSS centralisée dans `pwa/src/theme/learning/` :
- **`_learning-layout.scss`** : Gestion des conteneurs et des seuils unifiés via deux mixins (`learning-tablet-portrait` à `min-width: 768px` et `min-height: 560px` en portrait → `max-width: 720px` ; `learning-landscape` à `min-width: 992px` ou `(min-width: 768px) and (orientation: landscape)` avec `min-height: 560px` → `max-width: 1040px` en 2+ colonnes). Les smartphones restent en présentation 1 colonne même en rotation paysage (à l'exception du Type 15 *Jugement final*, toujours affiché en 2 colonnes). La grille `.learning-board-grid-2col` passe automatiquement à 3–4 colonnes (`auto-fit`) en mode Paysage.
- **`_learning-components.scss`** : Composants maîtres réutilisables basés sur les variables natives Ionic.

#### ⚠️ Règle d'Or d'Architecture (KISS & Maintenance)
> **Il est strictement interdit d'ajouter des balises `<style>` ou règles CSS locales dans les vues et viewers d'apprentissage.**  
> Toute nouvelle vue s'assemble exclusivement à l'aide des **briques Lego communes** :
> 1. **Conteneur de stage** : `<div class="exercise-stage">` ou `<div class="exercise-viewer-layout">`.
> 2. **Échiquier** : `<div class="chessboard-container">` (solo 1:1 sans coins arrondis pour alignement parfait des pièces) ou `<div class="learning-board-grid-2col">` avec `<div class="learning-board-card">` (grille 2 par ligne).
> 3. **Encart pédagogique d'explication** : `<LearningFeedbackCallout type="success|error|info|tip|quote|warning" :text="..." />` ou `<div class="learning-callout learning-callout--info|--tip|--quote|--success|--error|--warning">` (bordure latérale gauche colorée pour conseils/citations/explications). Pour les explications détaillées de l'entraîneur sous l'exercice, `ContenuPage.vue` fournit le composable centralisé `useExerciseFeedback()` (`src/composables/learning/useExerciseFeedback.ts`) via `setCoachFeedback()` / `clearCoachFeedback()`, rendant un `<LearningFeedbackCallout>` unique dans la zone scrollable au-dessus du footer fixe.
> 4. **Bandeau d'instruction / action sous échiquier** : `<div class="learning-instruction-bar">` (bandeau centré neutre avec bordure 1px subtile, sans barre latérale).
> 5. **Boutons de choix / QCM** : `<div class="qcm-choices">` avec `<ion-button class="choice-btn">` (`min-height: 38px`, `height: auto` multi-lignes, `--border-radius: 6px`).
> 6. **Boutons bascules OUI / NON** : `.neutral-toggle` / `.neutral-toggle--large` avec `.toggle-btn` (32px / 36px).
> 7. **Palettes tactiles & PGN** : `<div class="learning-piece-palette">` (6 colonnes), `<div class="setup-palette-grid">` (7 colonnes x 2 lignes pour 12 pièces + gomme), `.navigation-controls` / `.nav-btn` et `.comment-container` avec `.comment-empty`.

```vue
<template>
  <div class="exercise-stage">
    <ContentHeader title="Mon Exercice" consigne="Trouve le bon coup" />

    <div class="chessboard-container">
      <Chessboard :fen="fen" :view-only="true" />
    </div>

    <!-- Bandeau d'action sous l'échiquier -->
    <div class="learning-instruction-bar">
      <span>Trouve le coup suivant</span>
    </div>

    <!-- Carte de choix QCM harmonisée avec ContentHeader (sans bordure, ombre douce) -->
    <ion-card class="exercise-card">
      <ion-card-content>
        <div class="qcm-choices">
          <ion-button v-for="c in choix" :key="c.id" class="choice-btn" @click="valider(c)">
            {{ c.texte }}
          </ion-button>
        </div>
      </ion-card-content>
    </ion-card>
  </div>
</template>
```
- **Validation au seuil de 95% (Vidéos & Leçons)** :
  - Sur les Vidéos : le bouton reste verrouillé jusqu'à ce que 95% de la vidéo soient visionnés (`useYouTubePlayer`).
  - Sur les Leçons : le bouton se débloque dès que 95% du document ont été défilés / lus (ou immédiatement si le contenu tient sans ascenseur).
- **Célébration visuelle & sensorielle (`useCelebration.ts`)** : Déclenchement automatique d'un feu d'artifice de confettis (`canvas-confetti`) et d'un retour haptique sur smartphone (`@capacitor/haptics`) lors de la validation.
- **Orchestration inter-contenus sans prop-drilling** : Consomme optionnellement `useExerciseNavigation()` (`EXERCISE_NAVIGATION_KEY` injecté par `ContenuPage`) pour déclencher la navigation vers le prochain contenu ou le cours parent.
- **Ancrage fixe en bas d'écran (Scaffold Mobile & Teleport)** : Téléporté automatiquement via Vue 3 `<Teleport defer>` ciblant la référence DOM scopée du `<ion-footer>` persistant de `ContenuPage.vue` (via `provide('exerciseFooterPortal', footerPortalRef)` avec affichage permanent `v-show`, intégrant les safe areas mobiles et fallback inline pour les tests/vues isolées). Le conteneur parent `.exercice-container` reçoit la classe `.has-series-footer` appliquant un dégagement inférieur automatique (`padding-bottom: calc(120px + safe-area)`), garantissant qu'aucun élément en fond de page ne soit masqué derrière le footer fixe lors du défilement.
- **Verrouillage pédagogique & Célébration (`disabled`, `disabledHint`)** : Permet de désactiver le bouton d'avancement tant qu'une action requise (ex: seuil de 95% ou relecture du PGN) n'est pas achevée. La célébration finale (`isFinalCompleted`) est strictement conditionnée à la levée de tout verrouillage (`!disabled`).
- **Indicateur d'attente & Remise à zéro (`pendingHint`, `showReset`, `@reset`)** : Affiche un indice textuel centré (`pendingHint`) tant que le contenu n'a pas été résolu ou débloqué, et propose optionnellement un bouton neutre **RAZ** à droite (`showReset`, émettant `@reset`) sur les exercices avec manipulation de plateau ou d'ordre (Type 9 *Parkour*, Type 11 *Class'échecs* et variantes interactives sur échiquier du Type 14 *Cap ou pas Cap ?*).

```vue
<template>
  <SeriesCardFooter
    :current-card="currentCard"
    :total-cards="totalCards"
    :is-solved="isSolved"
    :disabled="isPgnReviewPending"
    :feedback="currentFeedback"
    @next="next"
  />
</template>

<script setup lang="ts">
import SeriesCardFooter, { type CardFeedback } from '@/components/shared/SeriesCardFooter.vue';
import { useCardNavigation } from '@/composables/useCardNavigation';

const { currentCard, isSolved, next } = useCardNavigation(() => 5);
const currentFeedback: CardFeedback = {
  message: 'Excellente réponse !',
  type: 'success'
};
</script>
```

### 6. Composant Visualiseur PGN `<PgnViewer>` (`src/components/shared/PgnViewer.vue`)
Composant de lecture et relecture pas-à-pas de séquences PGN commentées avec formes (shapes SVG) :
- **Contrôles de navigation contextuels** : Boutons Début (`viewStart`), Précédent (`viewPrevious`), Suivant (`viewNext`) et Fin (`viewEnd`).
- **Désactivation réactive aux bornes** :
  - Au début du PGN (`currentPly <= 0`) : les boutons Début et Précédent sont automatiquement désactivés (`disabled`).
  - Au dernier coup (`currentPly >= totalPly`) : les boutons Suivant et Fin sont automatiquement désactivés (`disabled`).
  - Sur un PGN sans coup (`totalPly === 0`) : l'ensemble des boutons de navigation est désactivé.
- **Support des formes et commentaires** : Restitution en temps réel des commentaires pédagogiques (`currentComment`) et des flèches/cases colorées (`setShapes`).
- **Événement `@finished`** : Émis dès que l'apprenant atteint le dernier coup de la séquence (ou immédiatement si 0 coup). Composant pur de lecture PGN sans footer interne : l'exercice parent conserve le pilotage unique de `<SeriesCardFooter>`.

### 7. Styles & Classes Partagées (`src/theme/shared-components.scss`)
Nomenclature canonique standardisée à utiliser systématiquement par les développeurs selon les familles d'éléments :

| Famille | Classe Canonique | Usage & Description |
| :--- | :--- | :--- |
| **Layouts** | `.exercise-viewer-layout` | Conteneur principal flex centré (largeur 100%) pour les viewers d'exercice. |
| | `.exercise-stage` | Sous-conteneur de phase ou étape intermédiaire d'exercice (`100%` mobile, `720px` tablette portrait, `1040px` paysage). |
| **Échiquiers** | `.chessboard-container` | Conteneur standard responsive (ratio 1:1, mobile `max-width: min(100%, 42dvh, 460px)`, tablette portrait `min(100%, 48dvh, 520px)`, paysage 1 colonne `min(100%, max(280px, calc(100dvh - 395px)), 580px)` — identique pour diagrammes et PGN sans commentaires, 2 colonnes `min(calc(100dvh - 300px), 540px)`, `margin: 0 auto 6px auto`, `flex-shrink: 0`, `border-radius: 0;`, `box-shadow: none;`). |
| | `.chessboard-container--mini` | Miniaturisation (300px, `flex-shrink: 0`) pour l'appariement (`MatchingViewer`) et les choix de plans (`JugementFinalViewer`). |
| | `.chessboard-container--small` | Variante compacte (360px, `flex-shrink: 0`) pour écrans à faible hauteur / portrait restreint. |
| **Cartes & En-têtes** | `.exercise-card` | Carte standard pour consignes, questions et contenus (bord arrondi 8px, padding interne `8px 10px`, ombre légère). |
| | `.exercise-card-header` | Titre centré de consigne ou de question (1.15rem, semi-bold). |
| **Choix & QCM** | `.qcm-choices` | Conteneur vertical de boutons de choix compact (gap 6px, max 500px). |
| | `.choice-btn` | Bouton de choix adaptatif (`min-height: 38px`, `height: auto`, padding `8px 12px`, `line-height: 1.35`, texte centré, retour à la ligne multi-lignes). |
| | `.choice-btn--centered` | Variante du bouton de choix avec texte centré. |
| **Palettes & Pièces** | `.piece-palette` | Grille 2x6 ou 6x2 pour sélection interactive de pièces. |
| | `.piece-btn` | Bouton carré de pièce avec effet hover/scale. |
| | `.piece-icon-box` | Conteneur et affichage d'icônes vectorielles de pièces isolées (neutralisation du fond damier). |
| **Actions & Feedback**| `.feedback-banner`<br>`.feedback-text` | Bannières et textes de feedback dynamique. |
| | `.exercise-action-btn` | Bouton d'action ou de validation en bas d'étape (max 320px, centré). |

### 8. Utilitaire `LoopTracker` (`src/utils/LoopTracker.ts`)
Gère le calcul en temps réel de l'enroulement angulaire (*Winding Number*) et la validation du passage par les 4 quadrants pour les exercices de parkour en boucle fermée (Type 9) :
- `squareToCoords(sq)` : Convertit une case algébrique (ex: `'c3'`) en coordonnées cartésiennes $(\{x, y\} \in [1..8] \times [1..8])$.
- `extractOpponentPieceSquare(fen, playerColor)` : Localise la case de la pièce adverse cible à partir du FEN.
- `LoopTracker(targetSquare, startSquare)` : Instancie le tracker sur la pièce cible et la case de départ.
- `onMove(toSquare)` : Calcule le $\Delta \theta$ normalisé dans $[-\pi, \pi]$, accumule l'angle total et renvoie `{ isFinished, totalAngleDeg, rotations, progressPercent }`. La complétion requiert $|\theta_{\text{total}}| \ge 360^\circ$, la visite des 4 quadrants et le retour à la case de départ après au moins 4 coups.

### 9. Composable `usePwaUpdate` & Résilience iOS (`src/composables/usePwaUpdate.ts`)
Centralise la gestion du cycle de vie des mises à jour applicatives et la purge ciblée des caches :
- **Surveillance au réveil** : Déclenche systématiquement `registration.update()` à chaque retour au premier plan (`visibilitychange`, `pageshow`, reprise Capacitor).
- **Rechargement sur `controllerchange`** : Dès qu'un nouveau Service Worker s'active (`skipWaiting`), l'application est rechargée instantanément.
- **Cache-Busting d'URL Dynamique** : Paramètre de version `?v=` injecté lors de la redirection `/pwa` (`Plugin.php`) pour forcer WebKit à bypasser le cache local sur les WebClips iOS.
- **Purge d'urgence & Préservation de session** : Fonction `clearCacheAndReload()` nettoyant le `CacheStorage` et `DAME_QUERY_CACHE` tout en maintenant intacts les jetons JWT et l'identité sélectionnée.

### 10. Utilitaires de Notation d'Échecs & Manipulation PGN (`src/utils/chessNotation.ts`)
Centralise et standardise toutes les opérations sur la notation échiquéenne française, les libellés de pièces, l'extraction de formes PGN et les algorithmes de mélange aléatoire :
- **Dictionnaires & Mappings de Rôles** :
  - `ROLE_NAMES_FR` : Noms en français (`pawn` -> `'Pion'`, `knight` -> `'Cavalier'`, `bishop` -> `'Fou'`, `rook` -> `'Tour'`, `queen` -> `'Dame'`, `king` -> `'Roi'`).
  - `ROLE_LETTERS_FR` : Initiales SAN françaises (`'C'`, `'F'`, `'T'`, `'D'`, `'R'`).
  - `CHAR_TO_ROLE` & `ROLE_TO_CHAR` : Conversion bidirectionnelle caractères FEN $\leftrightarrow$ rôles `chessops`.
- **Verbalisation & Libellés** :
  - `getPieceLabel(roleOrChar)` : Nom simple de la pièce en français (ex: `'n'` $\rightarrow$ `'Cavalier'`).
  - `getPieceDisplayName(roleOrChar, color)` : Nom avec accord en genre et en couleur (ex: `('r', 'white')` $\rightarrow$ `'Tour blanche'`, `('n', 'black')` $\rightarrow$ `'Cavalier noir'`).
  - `cleanNotation(raw)` : Nettoyage et normalisation de saisies textuelles de coups (ex: `' ta1 '` $\rightarrow$ `'Ta1'`).
  - `toFrenchNotation(san)` : Conversion SAN international vers français (ex: `'Nf3'` $\rightarrow$ `'Cf3'`).
  - `toInternationalNotation(san)` : Conversion SAN français vers international (ex: `'Cf3'` $\rightarrow$ `'Nf3'`).
  - `formatMoveInFrench(pos, san)` : Traduit un coup sur une position en libellé d'action clair (ex: `'Fou f1 en c4'`, `'Tour f1 en e1'`), en essayant d'abord la notation internationale standard puis française.
  - `formatMoveWithFrenchSan(pos, san)` : Libellé complet avec rappel SAN français sans symbole de mat `#` (ex: `'Fou f1 en c4 (Fc4)'`, `'Fou g7 en f6 (Ff6)'`).
- **Extraction des Annotations PGN (`[%csl]`, `[%cal]`)** :
  - `extractShapesAndComment(comments)` / `extractShapesAndText(comments)` : Analyse les balises de cercles/flèches Lichess/ChessBase, applique la palette `PGN_BRUSH_MAP` et renvoie `{ comment, shapes }`.
- **Algorithme de Mélange Aléatoire** :
  - `shuffleArray<T>(array, rng?)` : Mélange de Fisher-Yates immuable préservant le tableau original.

### 11. Composant Tableau de Données `<DataTable>` (`src/components/shared/DataTable/`)
Composant maître réutilisable pour l'affichage, le tri, la pagination, le filtrage facetté et l'export CSV des listes d'administration (Adhérents, Bénévolat, Contacts, Messages) :
- **Rendu Responsive Dual-Mode** : Mode tableau sticky triable sur Desktop/Tablette (`>768px`) et liste interactive sur Mobile (`<=768px`) via le slot `#mobile-item`.
- **Filtres Facettés Déclaratifs (`filters`)** : Prise en charge des listes déroulantes de filtre avec valeur neutre (`all`) et initialisation déclarative de valeur par défaut (`defaultValue`) sans verrouiller les sélections ultérieures.
- **Export CSV Formaté** : Export immédiat des lignes filtrées actives avec en-têtes personnalisés et encodage UTF-8 BOM (`\uFEFF`) pour Excel.

## API REST & Hooks Partagés

*   **Champ personnalisé Agenda :** L'API REST WordPress (`dame`) enregistre le champ `categories_data` sur le type de contenu `dame_agenda` pour inclure la couleur de chaque catégorie (`id`, `name`, `slug`, `color`).
*   **Liaison Bidirectionnelle Agenda ⟷ Bénévolat :** L'API REST WP enrichit les événements d'agenda (`linked_benevolat`) et les appels à bénévoles (`linked_agenda`). La PWA affiche les badges interactifs (`🤝 Bénévoles demandés` sur l'agenda, `📅 Événement associé` sur les bénévolats), l'encart d'inscription directe avec bouton CTA dans la fiche d'événement, et la bannière de renvoi contextuelle en tête de formulaire de bénévolat avec routage in-app fluide.
*   **API Bénévolat & Besoins par créneau horaire :** L'API REST WP (`GET /wp/v2/benevolats` et `GET /wp-json/dame/v1/benevolats/{id}/stats`) expose la propriété `needed` par créneau et le dictionnaire consolidé d'inscriptions `dame_benevolat_counts`. La PWA adapte dynamiquement les intitulés des créneaux en public `(X inscrit(s) / Y souhaité(s))` et affiche les jauges de progression colorées (`X / Y souhaité(s)`) en administration.
*   **Filtre Web Worker Stockfish (`dame_pwa_stockfish_worker_url`) :** Fournit l'URL absolue du Web Worker Stockfish (`pwa/dist/stockfish/stockfish.js`) pour mutualiser le moteur d'échecs avec d'autres extensions (ex: plugin `roi`).
*   **Optimisation & Enregistrement des Assets WordPress (PageSpeed / DevTools Coverage) :**
    *   Séparation stricte entre `wp_register_style()` / `wp_register_script()` (priorité 5) et `wp_enqueue_*()` (priorité 10).
    *   Stratégie de chargement différé moderne (`strategy => defer`, `in_footer => true`, WP 6.3+).
    *   Exclusion automatique des contextes inéligibles (`is_admin()`, `is_feed()`, `is_embed()`, `is_preview()`, requêtes REST/JSON).
    *   Filtre de contrôle contextuel : `apply_filters( 'dame_pwa_should_enqueue_installer', bool $should_enqueue )`.
    *   Shortcode à la demande : `[dame_pwa_installer]` pour charger et insérer le déclencheur d'installation uniquement sur les pages ciblées.

## Architecture SCSS & Classes Canoniques Réutilisables

Le styling suit une architecture centralisée KISS en 3 piliers métier + fondations communes (`pwa/src/theme/`), avec **interdiction absolue de balises `<style>` ou `<style scoped>` dans les composants Vue** :
1. `theme/core/` (`_base.scss`, `_shared.scss`, `_club-badges.scss`, `_chessboard.scss`, `_datatable.scss`) : Fondations, variables et tokens universels.
2. `theme/learning/` (`_learning-layout.scss`, `_learning-components.scss`) : Cours, leçons, viewers d'exercices, et modules de **Jeu (`PlayPage`)** et **Analyse (`AnalysisPage`)**.
3. `theme/public/` (`_public-layout.scss`, `_public-components.scss`) : Vitrine, accueil, actualités, agenda, calendrier, tournois, bénévolat, profil et formulaires.
4. `theme/admin/` (`_admin-layout.scss`, `_admin-components.scss`) : Shell d'administration club et gestion.

### Catalogue des Classes Canoniques Explicites (`theme/core/`)

| Classe Canonique | Destination & Rôle |
| :--- | :--- |
| **`.dame-panel`** | Panneaux, cartes d'information et conteneurs de contenu (fond dynamique, coins arrondis `12px`, bordure et ombre subtile). |
| **`.dame-list-item`** | Items de liste interactifs/cliquables (arrondi `8px`, marge basse `4px`, hover doux). |
| **`.dame-btn-large`** | Boutons d'action pleine largeur et ergonomiques (hauteur minimale `48px`, arrondi `10px`). |
| **`.dame-empty-state`** | Conteneurs d'état vide, non trouvé ou fin de vote (centrage vertical et aéré). |
| **`.dame-meta-card`** | En-têtes compacts pour les métadonnées de jeu, match ou analyse. |
| **`.dame-badge`** | Badges de rôle et d'identité (`--admin`, `--rep`, `--member`). |
| **`.dame-stat-grid`** | Grilles de statistiques / métriques ELO / licences / rapports (`--2col`, `--3col`). |
| **`.dame-stat-box`** | Boîte de métrique individuelle dans `.dame-stat-grid` (avec `.dame-stat-label` et `.dame-stat-value`). |
| **`.dame-banner`** | Bannières d'alerte contextuelles ou état hors-ligne (`--primary`, `--warning`, `--success`, `--danger`, `--block`, `--info`). |
| **`.dame-brand-header`** | En-tête de marque standardisé avec logo (`.brand-logo`) et nom (`.brand-name`). |
| **`.dame-badge-group`** | Cluster horizontal d'alignement flex pour les badges d'état et icônes d'action (`--wrap` pour retour à la ligne sous un `<ion-label>`). |
| **`.dame-list-chevron`** | Chevron de navigation standardisé pour éléments de liste. |
| **`.detail-header`** | En-tête canonique des vues de détail (`h1` normalisé et métadonnées). |
| **`.detail-body`** | Corps de texte enrichi et descriptions HTML (actualités, tournois, messages). |
| **`.multiline-large-title`** | Titres principaux adaptatifs multi-lignes pour les en-têtes collapsibles Ionic. |


## Développement & Release

```bash
# Tests PHPUnit
composer test

# Analyse PHPStan
composer run lint:php

# Linting PHPCS
composer run lint

# Vérification des types TypeScript
npm run type-check

# Linting ESLint
npm run lint

# Tests unitaires Vitest
npm run test:unit

# Synchronisation des binaires Stockfish depuis eg-chessboard
npm run sync:stockfish

# 1. Synchronisation et montée de version SemVer (met à jour package.json, PHP, CHANGELOG, etc.)
npm run version-sync -- 1.3.0

# 2. Compilation des deux PWA (dame-pwa + EEA hors-ligne)
npm run build
npm run build:eea

# 3. Création de l'archive de déploiement ZIP (valide la QA et compile dame-pwa + EEA)
npm run package
```

## PWA Autonome Hors-Ligne (`EEA` — École d'Échecs Autonome)

Embarquée dans `dame-pwa` et servie automatiquement sous `https://mon_site/eea/` (slug filtrable via `dame_pwa_eea_slug`) dès que le plugin `ROI` est actif :
- **Multi-build Vite & Isolation stricte** : `pwa/eea.html` + `pwa/vite.eea.config.ts` générant `pwa/dist-eea/` avec Service Worker Workbox en mode `registerType: 'prompt'`, précaching complet de Stockfish WASM et `cburnett`, résolution dynamique des assets via `base: '/__EEA_ASSETS_BASE__/'` + `experimental.renderBuiltUrl` + `window.__EEA_ASSETS_BASE__` (incluant `getStockfishUrls()` ainsi que les icônes HTML `<link rel="icon">` et `<link rel="apple-touch-icon">` en chemins racine `/assets/icon/...`), et exclusion du routeur principal via `authEeaStub.ts` (68 entrées pré-cachées).
- **Navigation dédiée (`EeaTabsPage.vue`, `router/eea.ts`)** : barre d'onglets à 3 boutons (*Apprentissage*, *Profil / Changer d'élève* avec avatar de l'élève actif, *Synchro / Cadenas*) persistante sur `/apprendre`, `/profiles` et `/sync` (masquée uniquement sur `/apprendre/contenu/`), conservant le profil actif lors d'un clic sur Profil tout en gardant `ApprentissageHubPage.vue` et `ApprentissageCoursListPage.vue` neutres.
- **Sélection de profil enfant & Avatars synchronisés (`EeaProfilesPage.vue`, `eeaProfileUtils.ts`, `EeaAvatarModal.vue`)** : grille responsive 2/3/4 colonnes (`1040px`), recherche insensible aux accents (`includesNormalized`), tri alphabétique « Prénom, NOM », tuiles verticales avec médaillon pièce d'échecs personnalisable depuis le Hub Apprentissage, initiales du nom (avec repli sur le nom complet en cas d'homonymie `(prénom, initiales)`), pastille de progression discrète et mise en évidence du profil actif ; persistance Dexie et push/pull via `SyncEngine`.
- **Abstraction `LearningDataProvider`** : `OnlineRestProvider` pour `dame-pwa` et `OfflineIndexedDbProvider` (Dexie.js `roi_learning_offline_db`) pour `EEA`, avec tri hiérarchique strict (`sortIndex` serveur ou `Niveau → Chapitre → Ordre`) et filtrage local des cours restreints par profil/groupe (`audience_type`).
- **Modes Club & Individuel** : Authentification par Device Token (`X-ROI-Device-Token`), code PIN entraîneur `PBKDF2-SHA256` (avec repli arithmétique en contexte HTTP de dev local), verrouillage d'inactivité et synchronisation manuelle en 2 phases (`SyncEngine`) avec mise à jour couplée App + Base.

### Intégration Continue (GitHub Actions)

Le workflow `.github/workflows/qa.yml` s'exécute automatiquement à chaque `push` et `pull_request` sur `main` et `develop` :
- **Job `qa-php` (PHP 8.4)** : Cache Composer, extensions PHP minimales (`dom, curl, libxml, mbstring, zip, gd` sans `imagick`), exécution de PHPStan, PHPCS et PHPUnit.
- **Job `qa-front` (Node 24 LTS)** : Cache npm, checkout multi-dépôts des contrats et bibliothèques partagées (`dame`, `roi`, `js-sdk`, `eg-chessboard`), cache des builds intermédiaires, `type-check`, `eslint`, `vitest` et `vite build`.
- **Objectif de performance** : Moins de 60 secondes d'exécution grâce au parallélisme des jobs et aux caches multi-niveaux.

