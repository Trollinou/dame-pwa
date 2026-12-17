# Document de Conception Technique — PWA Autonome d'Apprentissage Hors-Ligne (`EEA — École d'Échecs Autonome`)

> **Statut** : Implémenté sur la branche `feat/offline-learning-pwa` — Recette en cours  
> **URL Publique Cible** : `https://mon_site/eea/` (alias `EEA`, embarquée dans le plugin WordPress `dame-pwa`)  
> **Portée** : Dépôts `roi` (WordPress 7.1 / PHP 8.4), `dame` (adhérents / identités) et `dame-pwa` (Vue 3.5 / Ionic 9 / Vite 8)  
> **Périmètre fonctionnel** : Cours & Parcours (`ApprentissageHubPage`, `ApprentissageCoursListPage`, `CoursPage`, `ContenuPage`), Jeu contre Stockfish (`PlayPage`) et Analyse de parties (`AnalysisPage`)

---

## 1. Résumé Exécutif & Registre des Décisions d'Architecture (ADR)

### 1.1. Contexte et Objectif
La PWA principale `dame-pwa` regroupe la vie associative (agenda, actualités, bénévolat, tournois, administration) et le module d'apprentissage échiquéen propulsé par le plugin WordPress `ROI`. Dans la salle du club, les postes informatiques mis à disposition des enfants ne disposent pas d'accès réseau permanent (synchronisation ponctuelle par partage de connexion mobile). À domicile, les familles souhaitent également disposer d'une application dédiée à l'entraînement de l'enfant sur téléphone, tablette ou ordinateur personnel sans connexion permanente.

L'objectif est de concevoir une **application autonome d'apprentissage 100 % PWA**, partageant le code métier et les vues d'apprentissage avec `dame-pwa`, capable de :
1. **Fonctionner intégralement hors-ligne** après une activation initiale (catalogue des cours/exercices/leçons, images des leçons, moteur Stockfish WASM, sauvegarde de progression et de parties).
2. **S'adapter à deux modes d'exploitation** :
   - **Mode Club** : poste partagé activé par un entraîneur/administrateur, permettant aux enfants de sélectionner librement leur profil (sans mot de passe individuel), tout en protégeant l'administration et la synchronisation du poste par un code PIN entraîneur.
   - **Mode Individuel** : appareil personnel activé par un adhérent ou représentant légal, restreint aux seuls profils liés à son adresse email.
3. **Rester 100 % maître de ses mises à jour** : aucune requête réseau silencieuse en arrière-plan ; la synchronisation (envoi des progressions/parties + récupération incrémentale des nouveautés + éventuelle mise à jour du shell PWA) est déclenchée manuellement, précédée d'un manifeste de prévisualisation et d'une confirmation explicite.

### 1.2. Registre des Décisions d'Architecture (ADR)

| ID | Décision | Choix retenu | Justification |
| :--- | :--- | :--- | :--- |
| **ADR-01** | **Distribution & Packaging** | **100 % PWA installable** (Chrome/Edge en mode app sur PC du club ; Safari « Ajouter à l'écran d'accueil » sur iOS ; Chrome/Edge sur Android/PC perso) | Zéro passage par App Store / Play Store, zéro binaire natif (ni Tauri ni Capacitor) à compiler/signer. |
| **ADR-02** | **Partage de code** | **Multi-build Vite dans `dame-pwa`** (2 points d'entrée HTML/TS, 2 manifests/scopes PWA distincts : `/pwa` et `/eea/` via `pwa/dist-eea/`) | Partage direct sans duplication des vues `pwa/src/views/learning/`, des composants `eg-chessboard` et des types `roi-types`. |
| **ADR-03** | **Abstraction Données** | **Pattern Adaptateur `LearningDataProvider`** (`OnlineRestProvider` pour `dame-pwa`, `OfflineIndexedDbProvider` pour `EEA`) | `dame-pwa` conserve son fonctionnement temps réel via TanStack Query sans régression ; l'app autonome lit exclusivement dans IndexedDB (Dexie.js). |
| **ADR-04** | **Authentification Longue Durée** | **Device Token dédié et révocable** (`X-ROI-Device-Token`), obtenu via login WP unifié (`simple-jwt-login`) ou code d'appairage Club à usage unique | Un JWT classique expire entre deux séances hors-ligne ; le Device Token est scopé (`club` ou `individual`) et révocable à distance depuis WP. |
| **ADR-05** | **Sécurité Locale Club & RGPD** | **Sélection libre par groupe/nom + auto-lock d'inactivité + PIN entraîneur local** ; minimisation stricte des données adhérents | Zéro friction pour les enfants ; aucune donnée sensible (email, téléphone, adresse, date de naissance) stockée sur un PC partagé. |
| **ADR-06** | **Révocation & Fin d'adhésion** | **Verrouillage + purge locale immédiate** à la détection d'une révocation (`ROI_DEVICE_REVOKED`) ou fin de saison (`ROI_SUBSCRIPTION_EXPIRED`) | Empêche l'utilisation hors-ligne illimitée après perte/vol de poste ou non-renouvellement d'adhésion ; `allow_final_flush` gère l'envoi ultime si autorisé. |
| **ADR-07** | **Contenus & Médias** | **Catalogue JSON complet + Cache API images de leçons** ; vidéos non téléchargées avec état « Nécessite une connexion » non bloquant hors-ligne | Maîtrise du poids de synchronisation sur partage de connexion 4G tout en garantissant des leçons illustrées complètes et un parcours non bloqué. |
| **ADR-08** | **Synchronisation** | **100 % manuelle en 2 phases** (Dry-Run Manifeste -> Confirmation -> Push/Pull) + Service Worker en `registerType: 'prompt'` | Aucun trafic réseau parasite au retour du Wi-Fi ; possibilité de refuser la mise à jour et de rester sur l'ancienne base locale. |
| **ADR-09** | **Fusion Progression & Parties** | **Progression additive idempotente bidirectionnelle** (union + `reset_watermark_at`) ; **Parties en upload-only** avec `client_uuid` anti-doublon | Évite les conflits multi-appareils et évite d'encombrer les PC du club avec l'historique des parties de tous les adhérents. |
| **ADR-10** | **Auto-mise à jour applicative (Self-Update PWA)** | **Couplage en un seul bloc** (App + Base) dans la synchro manuelle ; séquence `Push -> MàJ App (SW) + Reload auto -> Reprise auto du Pull` ; détection hybride (`./version.json` + `min_required_app_version`) | Garantit l'adéquation stricte entre le code client et le format de la base (zéro dérive), sans ressaisie du PIN entraîneur ni trafic réseau parasite. |
| **ADR-11** | **Déploiement & URL Permanente `/eea/`** | **Embarqué dans le plugin `dame-pwa`** (`pwa/dist-eea/`, activé automatiquement quand `ROI` est actif) ; routage hybride sans `.htaccess` (PHP sert `/eea/`, `/eea/sw.js`, `/eea/manifest.webmanifest`, `/eea/version.json` ; Apache/Nginx sert les assets) | Un seul ZIP WordPress à maintenir, URL courte mémorisable `https://mon_site/eea/` (filtrable via `dame_pwa_eea_slug`), icône dédiée distincte et bloc QR code dans l'admin WP. |

---

## 2. Architecture Globale & Partage de Code (Multi-build `dame-pwa`)

### 2.1. Vue d'ensemble des composants

```mermaid
flowchart TD
    subgraph WP["Serveur WordPress 7.1 (PHP 8.4)"]
        DAME["Plugin DAME (Adhérents, Groupes, Identités)"]
        ROI_REST["Plugin ROI — API REST Enrichie /wp-json/roi/v1/*"]
        ROI_DEVICES["Plugin ROI — Devices_Controller (/roi/v1/devices/*)"]
        ROI_CACHE["Object Cache wp_cache (groupe roi_chess)"]
        WP_DB[("Base MySQL (Posts, roi_progression, roi_offline_devices)")]
        DAME --> ROI_REST
        DAME --> ROI_DEVICES
        ROI_REST --> ROI_CACHE
        ROI_DEVICES --> ROI_CACHE
        ROI_CACHE --> WP_DB
    end

    subgraph SHARED["Code Partagé dans dame-pwa/pwa/src/"]
        VIEWS["Vues Learning (Hub, Cours, Contenu, Play, Analysis)"]
        STORE["Store useApprentissageStore"]
        CHESS["eg-chessboard + Stockfish WASM"]
        IFACE["Interface LearningDataProvider"]
        VIEWS --> STORE
        VIEWS --> CHESS
        STORE --> IFACE
    end

    subgraph APP_MAIN["Build 1 : dame-pwa (/pwa)"]
        MAIN_ENTRY["main.ts + router/index.ts"]
        ONLINE_PROV["OnlineRestProvider (TanStack Query + JWT)"]
        MAIN_ENTRY --> VIEWS
        IFACE --> ONLINE_PROV
        ONLINE_PROV -->|"REST temps réel"| ROI_REST
    end

    subgraph APP_OFFLINE["Build 2 : EEA (/eea/)"]
        LEARN_ENTRY["eea-main.ts + router/eea.ts"]
        OFFLINE_PROV["OfflineIndexedDbProvider"]
        SYNC_ENG["SyncEngine (100% Manuel)"]
        DEXIE[("IndexedDB via Dexie.js")]
        MEDIA_CACHE[("Cache API (Images leçons + Stockfish)")]
        LEARN_ENTRY --> VIEWS
        IFACE --> OFFLINE_PROV
        OFFLINE_PROV --> DEXIE
        OFFLINE_PROV --> MEDIA_CACHE
        SYNC_ENG --> DEXIE
        SYNC_ENG --> MEDIA_CACHE
        SYNC_ENG -->|"Sync manuelle X-ROI-Device-Token"| ROI_REST
        SYNC_ENG -->|"Manifeste & Activation"| ROI_DEVICES
    end
```

### 2.2. Stratégie Multi-build Vite (`dame-pwa`)

L'objectif est de produire deux artefacts de déploiement distincts à partir du même dépôt `dame-pwa`, chacun ayant son propre `manifest.webmanifest`, son propre Service Worker Workbox et son propre `scope` HTTP afin que les navigateurs (Desktop et Mobile) les considèrent comme deux applications installables indépendantes, sans collision de cache ni de `localStorage` / `IndexedDB`.

| Paramètre | `dame-pwa` (Application principale) | `EEA` — École d'Échecs Autonome (PWA hors-ligne) |
| :--- | :--- | :--- |
| **Point d'entrée HTML** | `pwa/index.html` | `pwa/eea.html` |
| **Point d'entrée TS** | `pwa/src/main.ts` | `pwa/src/eea-main.ts` |
| **Configuration Vite** | `pwa/vite.config.ts` | `pwa/vite.eea.config.ts` |
| **Dossier de build** | `pwa/dist/` | `pwa/dist-eea/` |
| **URL & Scope PWA** | `/pwa` (redirect vers `pwa/dist/`) | **`/eea/`** (URL propre permanente, scope `/eea/`) |
| **Stratégie Service Worker** | `registerType: 'autoUpdate'` | **`registerType: 'prompt'`** (jamais de reload spontané) |
| **Précaching Workbox** | Assets JS/CSS/icônes (hors Stockfish WASM) | **Assets JS/CSS/icônes + `stockfish.js` + `stockfish.wasm` + jeu de pièces par défaut** |
| **Nom de base IndexedDB** | TanStack Persister (`dame-pwa`) | `roi_learning_offline_db` (isolé) |
| **Préfixe stockage** | `dame_*` | `roi_learn_*` |

#### Règles critiques pour `pwa/vite.eea.config.ts`
1. **Précaching garanti de Stockfish** : contrairement à `pwa/vite.config.ts` qui exclut les gros fichiers ou laisse Stockfish en `runtimeCaching`, `EEA` doit impérativement inclure `stockfish.js`, `stockfish.wasm` et le CSS/SVG du jeu de pièces par défaut (`cburnett`) dans `workbox.globPatterns` avec `maximumFileSizeToCacheInBytes` ajusté (ex. `20 * 1024 * 1024`), garantissant que `PlayPage` et `AnalysisPage` fonctionnent dès la première ouverture hors-ligne sans avoir été visités au préalable en ligne.
2. **Contrôle manuel de mise à jour applicative (`registerType: 'prompt'`)** : Workbox ne doit pas activer `skipWaiting: true` automatiquement. La mise à jour du shell applicatif (nouveau JS/CSS) est proposée dans l'écran de synchronisation en même temps que la mise à jour de la base de contenu, puis appliquée sur consentement explicite.
3. **Isolation du routeur & Tree-shaking strict** : `pwa/src/router/eea.ts` n'embarque aucune route `/admin/*`, `/agenda/*`, `/benevolat/*`, `/helloasso/*`, `/tournoi/*`, `/news/*`, et le plugin Vite `eeaTreeShakeStubsPlugin()` (`pwa/src/stores/authEeaStub.ts`) substitue `useAuthStore` lors du build `EEA` afin d'exclure totalement le routeur principal `dame-pwa` et les vues hors apprentissage (68 entrées pré-cachées).
4. **Chemin absolu dédié des assets statiques (`window.__EEA_ASSETS_BASE__`)** : le document HTML étant servi par WordPress sous `https://mon_site/eea/` alors que les bundles statiques résident dans `/wp-content/plugins/dame-pwa/pwa/dist-eea/`, le build Vite utilise `experimental.renderBuiltUrl` avec injection runtime `window.__EEA_ASSETS_BASE__` dans `Plugin::serve_eea_shell()` (y compris dans `getStockfishUrls()` de `pwa/src/utils/chess/stockfish.ts`) ainsi que la substitution `/__EEA_ASSETS_BASE__/` dans `index.html` et `sw.js`.

### 2.3. Interface `LearningDataProvider` & Découplage des Vues

Actuellement, `pwa/src/stores/apprentissage.ts` couple directement la logique métier (calcul de déblocage `isCoursUnlocked`, `isElementUnlocked`, `coursAssignes`, `coursTroncCommun`, `prochainContenuAReprendre`) avec `useQuery` / `safeFetch` et `useAuthStore`.

L'architecture retenue extrait la couche d'accès aux données derrière un contrat TypeScript injecté au démarrage (`provide(LEARNING_DATA_PROVIDER, provider)` ou factory Pinia) :

```typescript
// pwa/src/services/learning/LearningDataProvider.ts

import type {
	CoursItem,
	ContenuResponse,
	SavedGame,
	SaveGameRequest,
} from '@/types/roi';

export interface LearningProfile {
	memberId: number;
	nom: string;
	prenom: string;
	displayName: string;
	groups: Array< { id: number; name: string; slug: string } >;
	assignedCourseIds: number[];
}

export interface ProgressValidationPayload {
	elementId: number;
	timeSpentSeconds?: number;
	attemptsCount?: number;
}

export interface LearningDataProvider {
	readonly mode: 'online' | 'offline';

	// Profil actif
	getActiveProfileId(): string | null;

	// Parcours & Contenus
	getParcours( profileId: string ): Promise< CoursItem[] >;
	getContenu( contenuId: number ): Promise< ContenuResponse | null >;
	prefetchCoursContenus( coursId: number, profileId: string ): Promise< void >;

	// Progression
	getProgression( profileId: string ): Promise< number[] >;
	validerElement(
		profileId: string,
		payload: ProgressValidationPayload
	): Promise< number[] >;

	// Parties (PlayPage / AnalysisPage)
	saveGame(
		profileId: string,
		game: SaveGameRequest & { clientUuid?: string }
	): Promise< { id: number | string; synced: boolean } >;
	getLocalGames?( profileId: string ): Promise< SavedGame[] >;

	// Résolution média hors-ligne (images de leçons)
	resolveMediaUrl?( originalUrl: string ): Promise< string >;
}
```

#### Comportement des deux implémentations
- **`OnlineRestProvider`** (utilisé par `dame-pwa`) : encapsule l'implémentation existante basée sur `TanStack Query` + `safeFetch` vers `/wp-json/roi/v1/*` avec l'en-tête `X-Selected-Identity`. Le store `useAuthStore` réconcilie automatiquement `selectedIdentity` au rafraîchissement de `/dame/v1/my-identities` (ex. bascule d'un `wp_virtual` obsolète vers la fiche `member_*` active) et aligne l'accès Apprentissage sur la règle par profil actif (`isSelectedIdentityActiveMember` / `canAccessApprentissageExercises` / `activeMemberIdentities`), avec un mode **accès libre** sans persistance (`isFreeAccessAdmin` / `isFreeAccessMode`) pour les comptes privilégiés non rattachés.
- **`OfflineIndexedDbProvider`** (utilisé par `EEA`) :
  - Lit les parcours dans la table Dexie `courses` et filtre/annote `is_assigned` / `unlocked_by_assignment` selon `profiles.assignedCourseIds` du profil actif.
  - Lit les contenus dans la table Dexie `contents`.
  - Lit et écrit la progression dans `profiles.elementsValides` et empile les validations dans `sync_outbox_progress`.
  - Enregistre les parties terminées dans `local_games` (statut `pending_sync`) avec génération d'un `clientUuid` (UUID v4) pour consultation immédiate dans `AnalysisPage` et envoi ultérieur lors de la synchronisation.

#### Adaptations minimales des vues partagées (`pwa/src/views/learning/`)
- `useApprentissageStore` délègue les lectures/écritures au `LearningDataProvider` actif tout en conservant **100 % des getters réactifs existants** (`coursAssignes`, `coursTroncCommun`, `niveauxDisponibles`, `isCoursUnlocked`, `isElementUnlocked`, `prochainContenuAReprendre`), et expose `isFreeAccessMode` :
  - En mode accès libre (`isFreeAccessAdmin` en ligne), `isCoursUnlocked` et `isElementUnlocked` retournent `true` sans prérequis, aucun appel `GET`/`POST /roi/v1/progression` n'est émis et les validations restent strictement en mémoire locale (`localFreeAccessValidated`).
  - Pour un représentant légal pur (`rep_*`) ou un adhérent inactif sur la saison (`is_active_season === false`), `canAccessApprentissageExercises` bloque les appels `/roi/v1/parcours` et `/roi/v1/progression`.
- `ApprentissageCoursListPage.vue` : affiche la bannière informative de mode accès libre lorsque `isFreeAccessMode` est actif, et affiche un écran dédié de blocage avec boutons de bascule en 1 clic vers les profils adhérents actifs du compte (`activeMemberIdentities`) lorsque `canAccessApprentissageExercises` est `false`.
- `ContenuPage.vue` :
  - Si `provider.mode === 'offline'` et que le contenu est de type `video` alors que `navigator.onLine === false` (ou mode hors-ligne strict), affiche un panneau explicite *« Vidéo indisponible hors-ligne — connexion requise pour le visionnage »* accompagné d'un bouton **« Passer cet élément pour continuer »** qui déverrouille localement l'élément suivant dans le parcours **sans marquer la vidéo comme validée sur le serveur**.
  - Pour les leçons HTML contenant des images, un pipe/composant ou hook `DOMPurify` réécrit si nécessaire ou laisse le Service Worker / Cache API servir l'image locale depuis `roi-lesson-media-v1`.
- `PlayPage.vue` et `AnalysisPage.vue` :
  - `PlayPage.vue` sauvegarde la partie via `provider.saveGame(...)` au lieu d'appeler directement `/roi/v1/games`.
  - `AnalysisPage.vue` propose en mode `offline` la liste des parties enregistrées localement (`provider.getLocalGames(...)`) en plus du chargement PGN manuel.

### 2.4. Mise en Place WordPress & Routage de l'URL `https://mon_site/eea/`

Pour offrir aux adhérents, parents et entraîneurs une adresse simple et pérenne (`https://mon_site/eea`), **EEA est directement embarquée dans le plugin WordPress `dame-pwa`** (aucun plugin séparé ni modification manuelle `.htaccess` à maintenir).

#### Condition d'activation et personnalisation du slug
- Le routage EEA dans `\DAME_PWA\Core\Plugin::handle_pwa_routing()` (hook `init`, priorité `1`) n'est actif **que si le plugin `ROI` est actif** (`defined( 'ROI_VERSION' )`).
- Le slug par défaut est `eea`, personnalisable côté site via le filtre WordPress :
  ```php
  $eea_slug = trim( (string) apply_filters( 'dame_pwa_eea_slug', 'eea' ), '/' );
  ```
- **Canonisation du slash final** : une requête sur `https://mon_site/eea` (sans slash) est redirigée en `301` (ou `302`) vers `https://mon_site/eea/` afin de garantir une résolution uniforme du scope Service Worker et des URLs relatives (`./version.json`, `./manifest.webmanifest`, `./sw.js`).

#### Architecture de routage hybride (PHP pour 4 points d'entrée, Serveur Web pour les assets)

| URL demandée | Servi par | Rôle, En-têtes HTTP & Comportement |
| :--- | :--- | :--- |
| **`/eea/`** | PHP (`dame-pwa`) | Lit `pwa/dist-eea/index.html`, substitue `__EEA_ASSETS_BASE__` par `\DAME_PWA_PLUGIN_URL . 'pwa/dist-eea/'`, pose `DONOTCACHEPAGE` et `Cache-Control: no-cache`, renvoie le shell HTML (l'URL reste `https://mon_site/eea/` dans la barre d'adresse). |
| **`/eea/sw.js`** | PHP (`dame-pwa`) | Lit `pwa/dist-eea/sw.js`, substitue `__EEA_ASSETS_BASE__`, envoie `Content-Type: application/javascript; charset=utf-8`, **`Service-Worker-Allowed: /eea/`**, `Cache-Control: no-store, no-cache, must-revalidate` et `DONOTCACHEPAGE`. |
| **`/eea/manifest.webmanifest`** | PHP (`dame-pwa`) | Génère dynamiquement le JSON manifeste (`name: "École d'Échecs Autonome"`, `short_name: "EEA"`, `id: home_url( "/{$eea_slug}/" )`, `start_url: home_url( "/{$eea_slug}/" )`, `scope: home_url( "/{$eea_slug}/" )`, `display: "standalone"`, icônes dédiées `icon-eea-192.png` / `icon-eea-512.png`). |
| **`/eea/version.json`** | PHP (`dame-pwa`) | Lit `pwa/dist-eea/version.json`, envoie `Content-Type: application/json`, `Cache-Control: no-store, no-cache, must-revalidate` et `DONOTCACHEPAGE`. |
| **`/wp-content/plugins/dame-pwa/pwa/dist-eea/assets/*` & `stockfish/*`** | **Apache / Nginx direct** | Zéro bootstrap WordPress : servis en statique (HTTP/2, compression Gzip/Brotli, MIME `application/wasm` déjà couvert par `handle_wasm_mime_type()` en secours). |

> **Conformité Service Worker W3C** : même si les fichiers JS/CSS/WASM se trouvent physiquement dans `/wp-content/plugins/dame-pwa/pwa/dist-eea/`, le Service Worker enregistré depuis `/eea/sw.js` avec `scope: '/eea/'` (et `Service-Worker-Allowed: /eea/`) contrôle les pages sous `/eea/` et **a le droit d'intercepter et de pré-cacher toutes les sous-ressources *same-origin* chargées par ces pages** (assets du plugin comme images WordPress de `/wp-content/uploads/`).

#### Isolation vis-à-vis de `dame-pwa` & Compatibilité Caches WordPress
1. **Zéro collision d'installation** : `inject_pwa_manifest_link()` continue de n'injecter le manifeste `dame-pwa` que sur le site WordPress principal (hors `/eea/`). Sur un même téléphone ou PC, `dame-pwa` (`scope: /pwa` ou `/`, icône club) et `EEA` (`scope: /eea/`, `id` distinct, icône dédiée `icon-eea-*.png`) s'installent côte à côte sans conflit.
2. **Plugins de cache / CDN (WP Rocket, LiteSpeed, W3TC, Cloudflare)** : la constante `DONOTCACHEPAGE` et les en-têtes `no-store` protègent `/eea/sw.js` et `/eea/version.json`. Il est en outre recommandé d'ajouter `/eea/*` aux exceptions de cache pleine page / minification HTML si un CDN agressif réécrit les pages WordPress.
3. **Packaging unifié (`scripts/package.cjs`)** : lors de la génération de `dame-pwa-vX.Y.Z.zip`, `scripts/package.cjs` compile successivement les deux builds (`npm run build` puis `npm run build:eea`) afin qu'une mise à jour standard du plugin dans WordPress déploie simultanément `dame-pwa` et `EEA`.

---

## 3. Authentification, Activation, Sécurité & RGPD

### 3.1. Pourquoi `simple-jwt-login` seul ne suffit pas hors-ligne
Dans `dame-pwa` (`pwa/src/stores/auth.ts`), la session repose sur un JWT `simple-jwt-login` qui est validé et rafraîchi régulièrement. Sur un poste de club restant déconnecté pendant plusieurs semaines, ou sur l'appareil personnel d'un enfant :
1. Un JWT / refresh token standard finit par expirer, ce qui obligerait un entraîneur à ressaisir son mot de passe WordPress sur chaque PC du club à chaque séance de synchronisation.
2. Stocker les identifiants ou un jeton administrateur WordPress à privilèges complets sur un poste partagé utilisé par des enfants exposerait le site WordPress entier en cas de compromission du navigateur.

### 3.2. Mécanisme du « Device Token » dédié et révocable
À l'activation de la PWA autonome, l'appareil reçoit un **Device Token** spécifique, stocké côté WordPress sous forme de hash cryptographique et strictement cantonné aux endpoints d'apprentissage `/wp-json/roi/v1/*` (`devices/manifest`, `parcours`, `contenu`, `progression` et `games` en écriture).

- **Format du secret** : chaîne aléatoire de 256 bits (`bin2hex(random_bytes(32))`, préfixée `roi_dt_`) transmise **une seule fois** à la création et conservée côté client dans IndexedDB (`device_meta.deviceToken`).
- **Stockage serveur** : la table `{$wpdb->prefix}roi_offline_devices` ne stocke **jamais le secret en clair**, uniquement `token_hash = hash('sha256', $raw_token)` (lookup indexé en $O(1)$).
- **En-tête d'authentification** : `X-ROI-Device-Token: roi_dt_...` (et `X-ROI-Device-Id: <uuid>` recommandé pour la traçabilité ; rejeté en `403` si divergent).
- **Scopes stricts** :
  - `club` : accès en lecture au catalogue et à la liste minimisée des adhérents actifs de la saison courante ; accès en écriture aux progressions et parties de ces adhérents uniquement. **Aucun accès** aux endpoints `/dame/v1/*`, `/wp/v2/*` ou `/roi/v1/progression/reset`.
  - `individual` : accès en lecture au catalogue et aux seuls profils `member_id` rattachés à l'email du compte WP activateur (adhérent lui-même ou représentant légal via DAME) ; accès en écriture restreint à ces `member_id` uniquement.

### 3.3. Flux d'activation unifié & Code d'appairage Club

L'écran d'activation initial propose **un parcours principal unifié** complété par **un parcours rapide par code d'appairage** pour les postes du club (évitant de taper un mot de passe admin sur un PC partagé).

```mermaid
sequenceDiagram
    autonumber
    participant U as "Utilisateur / Entraîneur"
    participant App as "EEA (Écran Activation)"
    participant JWT as "WordPress (simple-jwt-login)"
    participant API as "ROI API (/roi/v1/devices/*)"
    participant DB as "WordPress DB"

    alt Voie A : Login WordPress Unifié
        U->>App: Saisit identifiant + mot de passe (+ 2FA si actif)
        App->>JWT: POST /simple-jwt-login/v1/auth
        JWT-->>App: JWT temporaire d'activation
        App->>API: POST /devices/activate (Bearer JWT, device_name, requested_mode?)
        API->>DB: Vérifie rôles WP & droits apprentissage / club
        alt Rôle Adhérent / Parent
            API->>DB: Crée Device Token scope="individual" (profils liés à l'email)
        else Rôle Entraîneur / Admin
            Note over App,U: L'entraîneur choisit Mode Club ou Individuel (+ PIN club local)
            API->>DB: Crée Device Token scope="club" ou "individual"
        end
        API-->>App: device_id, device_token (en clair 1 seule fois), mode, expires_at
    else Voie B : Code d'appairage Club (Sans mot de passe sur le PC)
        Note over U,DB: Préalable : l'entraîneur génère un code 8 caractères (TTL 15 min) dans l'admin WP
        U->>App: Saisit le code d'appairage + nom du poste (ex. "PC Salle 1")
        App->>API: POST /devices/pair (pairing_code, device_name, platform_info)
        API->>DB: Vérifie code non expiré / non utilisé, marque consommé
        API->>DB: Crée Device Token scope="club"
        API-->>App: device_id, device_token, mode="club"
    end

    App->>App: Stocke device_token dans IndexedDB + configure PIN entraîneur si Mode Club
    App->>App: Lance la synchronisation initiale obligatoire (catalogue + profils + images)
```

> **Note de sécurité** : en Voie A, le JWT `simple-jwt-login` utilisé pour l'activation est **immédiatement détruit** de la mémoire et n'est jamais persisté dans `EEA`. Seul le `device_token` scopé reste sur l'appareil.

### 3.4. Sécurité Locale en Mode Club & Minimisation RGPD

#### Minimisation des données sur les postes partagés
Conformément au RGPD (protection des données de mineurs sur un matériel partagé), le payload des adhérents téléchargé en Mode Club est **strictement filtré** :
- **Champs autorisés** : `member_id` (int), `prenom`, `nom` (ou initiale configurable côté WP, par défaut `prenom` + `nom` pour éviter les homonymes), `groups` (`[{id, name, slug}]`), `assigned_course_ids`, `elements_valides`, `progression_details_summary` (uniquement les clés nécessaires au déblocage et stats locales), `reset_watermark_at`.
- **Champs formellement exclus** : adresse email, téléphone, adresse postale, date de naissance, nom du représentant légal, statut financier/cotisation, historique des parties antérieures.

#### Code PIN Entraîneur Local & Auto-verrouillage
1. **Configuration initiale** : lors de l'activation en Mode Club, l'entraîneur définit un code PIN local à 4–6 chiffres.
2. **Stockage cryptographique du PIN** : le PIN n'est jamais stocké en clair. Un sel aléatoire (`16` octets) est généré et le hash est dérivé via l'API Web Crypto native (`PBKDF2-SHA256`, `100 000` itérations) puis enregistré dans `device_meta` (avec un repli arithmétique local automatique en contexte `HTTP` non sécurisé de développement type `http://*.local` où `crypto.subtle` est désactivé).
3. **Actions protégées par le PIN** :
   - Ouverture du panneau **« Synchronisation & Administration du poste »**.
   - Déclenchement d'une synchronisation réseau (envoi/réception).
   - Désactivation / réinitialisation du poste ou purge de la base locale.
   - Modification de la durée d'auto-verrouillage ou du PIN lui-même.
4. **Temporisation d'inactivité (Auto-switch)** : un écouteur d'inactivité (`pointerdown`, `keydown`, `touchstart`) réarme un minuteur configurable (défaut : `15 minutes`). À expiration (ou au clic sur « Changer d'élève »), le profil actif est fermé et l'application revient sur l'écran de sélection des profils afin d'éviter qu'un enfant ne continue dans la session du précédent.
5. **Procédure d'oubli du PIN** : aucun contournement local possible. L'entraîneur révoque le poste dans WordPress (ou clique « Réinitialiser ce poste » qui exige soit une nouvelle authentification WP, soit l'effacement complet préalable des données si hors-ligne).

### 3.5. Administration des Postes, Révocation & Fin d'Adhésion

Un nouvel écran léger dans l'administration WordPress (`ROI > Appareils Hors-Ligne`) permet aux entraîneurs et administrateurs de :
- **Partager & Installer EEA** : bloc dédié affichant l'URL publique `https://mon_site/eea/` (bouton *Copier l'URL*) ainsi qu'un **QR Code** généré localement (prêt à imprimer pour la salle du club ou à diffuser aux parents).
- Lister tous les appareils activés (`device_name`, `mode`, utilisateur activateur, date de dernière synchronisation, version du catalogue embarquée, statut).
- Générer un **code d'appairage Club** à usage unique valable 15 minutes.
- **Révoquer immédiatement** un poste (avec distinction : *Révocation de sécurité / vol* vs *Fin de vie / désactivation normale*).

#### Comportement lors de la synchronisation en cas de révocation ou d'expiration saisonnière

| Situation détectée par `/devices/manifest` ou envoi batch | Code erreur API | `allow_final_flush` | Comportement client imposé |
| :--- | :--- | :--- | :--- |
| **Poste révoqué (perte, vol, compromission)** | `403 ROI_DEVICE_REVOKED` | `false` | **Verrouillage immédiat**, aucune écriture serveur acceptée, **purge atomique** d'IndexedDB (`profiles`, `courses`, `contents`, `outbox`, `local_games`, `device_meta`) et du cache images, retour à l'écran d'activation avec message explicatif. |
| **Adhésion non renouvelée (changement de saison) ou accès apprentissage retiré** | `403 ROI_SUBSCRIPTION_EXPIRED` | `true` (optionnel) ou `false` | Si `allow_final_flush: true` (et que le poste est sain), envoi ultime des progressions/parties locales puis **verrouillage et purge atomique** de toute la base locale. Sinon purge immédiate. |
| **Poste Club : un adhérent spécifique n'a pas renouvelé** | `200 OK` (absent de la liste `profiles` active) | N/A | Ses données éventuelles en attente sont envoyées avant son retrait, puis son profil local est supprimé de la table `profiles` du poste Club. |

---

## 4. Modèles de Données (Backend WordPress & Client IndexedDB)

### 4.1. Diagramme Entité-Relation

```mermaid
erDiagram
    WP_USER ||--o{ ROI_OFFLINE_DEVICE : "active"
    WP_USER ||--o{ ROI_PAIRING_CODE : "génère"
    ROI_OFFLINE_DEVICE ||--o{ DEVICE_SYNC_LOG : "journalise"
    DAME_ADHERENT ||--o{ LOCAL_PROFILE : "projette (minimisé)"
    LOCAL_PROFILE ||--o{ OUTBOX_PROGRESS : "empile"
    LOCAL_PROFILE ||--o{ LOCAL_GAME : "enregistre"
    ROI_COURS ||--o{ ROI_CONTENU : "contient (playlist)"
    LOCAL_COURS ||--o{ LOCAL_CONTENU : "référence"
```

### 4.2. Schéma Backend WordPress (`roi`)

#### Table 1 : `{$wpdb->prefix}roi_offline_devices`
Créée/mise à jour via `dbDelta()` dans `ROI\Core\Activator`.

| Colonne | Type SQL | Description |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED AUTO_INCREMENT PK` | Identifiant interne SQL |
| `device_uuid` | `CHAR(36) NOT NULL UNIQUE` | UUID v4 généré pour l'appareil |
| `token_hash` | `CHAR(64) NOT NULL UNIQUE` | Hash SHA-256 du Device Token (`roi_dt_...`) |
| `mode` | `VARCHAR(20) NOT NULL` | `'club'` ou `'individual'` |
| `device_name` | `VARCHAR(120) NOT NULL` | Libellé lisible (ex. `"PC Club #2"`, `"Tablette Léo"`) |
| `activated_by_user_id` | `BIGINT UNSIGNED NOT NULL` | ID utilisateur WP ayant activé l'appareil |
| `activation_email` | `VARCHAR(190) NULL` | Email de référence (utilisé en mode `individual`) |
| `status` | `VARCHAR(20) NOT NULL DEFAULT 'active'` | `'active'`, `'revoked'`, `'expired'` |
| `allow_final_flush` | `TINYINT(1) NOT NULL DEFAULT 0` | Autorise ou non un dernier envoi (`POST /progression`, `POST /games`) avant purge |
| `last_catalog_version` | `VARCHAR(64) NULL` | Dernier `catalog_version` confirmé par ce poste |
| `last_sync_at` | `DATETIME NULL` | Horodatage UTC de la dernière synchro réussie |
| `revoked_at` | `DATETIME NULL` | Horodatage UTC de révocation |
| `created_at` | `DATETIME NOT NULL` | Date de création UTC |

#### Table 2 : `{$wpdb->prefix}roi_offline_pairing_codes`

| Colonne | Type SQL | Description |
| :--- | :--- | :--- |
| `id` | `BIGINT UNSIGNED AUTO_INCREMENT PK` | Identifiant interne |
| `code_hash` | `CHAR(64) NOT NULL UNIQUE` | Hash SHA-256 du code court (8 caractères alphanumériques sans ambiguïté `O/0/I/1`) |
| `created_by_user_id` | `BIGINT UNSIGNED NOT NULL` | Entraîneur / Admin créateur |
| `mode` | `VARCHAR(20) NOT NULL DEFAULT 'club'` | Mode cible (`'club'`) |
| `suggested_name` | `VARCHAR(120) NULL` | Nom suggéré pour le poste |
| `expires_at` | `DATETIME NOT NULL` | Expiration courte (15 min) |
| `used_at` | `DATETIME NULL` | Renseigné dès consommation (usage unique strict) |
| `used_by_device_uuid` | `CHAR(36) NULL` | Lien vers le poste créé |

#### Table 3 : `{$wpdb->prefix}roi_progression` (Détachement des comptes WordPress)
Table dédiée indexée par `(member_id, element_id)` permettant de sauvegarder la progression d'un enfant adhérent `DAME` **même s'il ne possède aucun compte WordPress**, tout en migrant de manière rétro-compatible les anciennes clés `wp_usermeta` (`_roi_element_valide_member_{id}`) et en gérant l'idempotence (`client_event_uuid`) ainsi que les resets entraîneur (`reset_at`). Voir le DDL complet dans [spec-roi-offline-api.md](./spec-roi-offline-api.md).

#### Évolutions de métadonnées et cache WordPress (conventions `roi`)
1. **Versionnement global du catalogue (`roi_offline_catalog_meta`)** :
   - Stocké via `update_option( 'roi_offline_catalog_meta', $meta, false )` avec **`'autoload' => false`** (conforme à la directive WP 7.1 du projet).
   - Contient `catalog_version` (hash SHA-256 déterministe ou incrément monotonic basé sur le dernier `modified` des CPT `roi_cours`, `roi_lecon`, `roi_exercice`, `roi_video` et des assignations) et `updated_at`.
   - Invalidé automatiquement sur `save_post_roi_*`, `deleted_post` et mutation d'assignation de cours, en parallèle de `wp_cache_delete(..., 'roi_chess')`.
2. **Idempotence des parties (`_roi_game_client_uuid`)** :
   - Enregistrée via `register_post_meta()` avec `show_in_rest => true` sur le CPT des parties.
   - Avant insertion dans `Games_Controller` / service partagé, vérification de l'unicité de `_roi_game_client_uuid` pour ce `member_id` afin d'ignorer proprement les ré-envois après coupure réseau.
3. **Watermark de réinitialisation de progression (`_roi_progression_reset_at`)** :
   - Horodatage UTC posé lorsqu'un entraîneur réinitialise la progression d'un élève ou d'un cours depuis l'admin. Permet d'arbitrer les validations antérieures effectuées hors-ligne avant ce reset (cf. section 5.3).

### 4.3. Schéma Client IndexedDB (Dexie.js — Base `roi_learning_offline_db`)

L'utilisation de **Dexie.js** (léger, typé TypeScript strict, gestion propre des transactions multi-tables et des migrations de schéma) est recommandée pour éviter les écueils de l'API IndexedDB brute.

| Store (Table Dexie) | Clé primaire & Index | Structure des enregistrements |
| :--- | :--- | :--- |
| **`device_meta`** | `key` (PK) | Clés uniques : `auth` (`deviceUuid`, `deviceToken`, `mode`, `deviceName`, `clubPinHash`, `clubPinSalt`, `inactivityMinutes`), `sync_state` (`catalogVersion`, `lastSyncAt`, `lastServerTime`, `isLocked`, `lockReason`). |
| **`profiles`** | `memberId` (PK), `nom`, `prenom` | `{ memberId, nom, prenom, displayName, groups, assignedCourseIds, elementsValides: number[], progressionMeta: Record<number, { validatedAt: string }>, resetWatermarkAt: string \| null, localOverrideSkippedVideos: number[] }`. |
| **`courses`** | `id` (PK), `niveau`, `ordre` | `{ id, title, niveau, ordre, sortIndex, audience_type, target_groups, is_assigned_global, target_members, playlist: PlaylistItem[], modified }` (tri hiérarchique strict `Niveau → Chapitre → Ordre` et filtrage local des cours restreints par profil/groupe). |
| **`contents`** | `id` (PK), `type`, `modified` | `{ id, type, title, modified, payload: ContenuResponse, mediaUrls: string[] }`. |
| **`sync_outbox_progress`** | `++id` (PK), `memberId`, `[memberId+elementId]`, `status` | `{ id?, clientEventUuid, memberId, elementId, timeSpentSeconds, attemptsCount, validatedAtClient (ISO UTC), status: 'pending' \| 'in_flight' }`. |
| **`local_games`** | `clientUuid` (PK), `memberId`, `syncStatus`, `createdAt` | `{ clientUuid, memberId, difficultyLevel, hintsCount, takebacksCount, durationSeconds, pgn, playedAtClient, syncStatus: 'pending' \| 'synced' }`. |

#### Stockage des images de leçons (Cache API)
- Cache dédié nommé **`roi-lesson-media-v1`** (séparé du cache Workbox du shell applicatif afin de ne jamais être purgé par une mise à jour Workbox).
- Chaque URL d'image référencée dans `contents.mediaUrls` est téléchargée et mise en cache dans `roi-lesson-media-v1`. Lors de la synchronisation, les URLs qui ne figurent plus dans aucun contenu actif sont purgées (*garbage collection*).

---

## 5. Protocole de Synchronisation 100 % Manuel & Contrats REST

### 5.1. Séquence de Synchronisation en 2 Phases

Aucune requête réseau n'est émise automatiquement au retour d'une connexion. Tout part d'une action volontaire sur le bouton **« Synchroniser »** (protégé par le PIN entraîneur en Mode Club).

```mermaid
sequenceDiagram
    autonumber
    participant UI as "Écran Synchro (PIN validé si Club)"
    participant SE as "SyncEngine"
    participant IDB as "IndexedDB (Dexie)"
    participant SW as "Service Worker"
    participant API as "WordPress /roi/v1/*"

    Note over UI,API: PHASE 1 — Vérification légère (Dry-Run Manifeste & Version App)
    UI->>SE: Clic "Vérifier et préparer la synchronisation"
    SE->>IDB: Lit outbox (progress + games) & last_catalog_version
    SE->>API: GET /devices/manifest?since_catalog=...
    API-->>SE: Statut appareil, min_required_app_version, delta (changed_course_ids, changed_content_ids, deleted_content_ids), taille Ko
    SE->>SW: GET ./version.json (cache no-store) + registration.update() (SANS activer)
    SW-->>SE: version distante (vA.B.C) + état nouveau SW (waiting / installing)
    SE-->>UI: Affiche récapitulatif bloc unique : "MàJ app vX.Y.Z -> vA.B.C + X progrès à envoyer, Y parties, Z contenus à télécharger"

    alt L'utilisateur clique "Annuler / Rester sur cette version"
        UI-->>UI: Aucune modification locale, ni activation SW — ancienne app + ancienne base intactes
    else L'utilisateur clique "Confirmer la synchronisation"
        Note over UI,API: PHASE 2 — Sécurisation Push -> Bascule App -> Reprise auto Pull
        SE->>API: POST /progression (events[]) + POST /games (games[])
        API-->>SE: Ack par clientEventUuid / clientUuid + état fusionné
        SE->>IDB: Supprime les items outbox acquittés, marque local_games='synced'

        opt Une mise à jour applicative (SW) est disponible
            SE->>SW: Attend que le nouveau SW soit en état waiting (précaching différentiel Workbox)
            SE->>SE: Écrit sessionStorage['roi_learn_resume_sync'] (TTL 3 min + jeton PIN)
            SE->>SW: Envoie SKIP_WAITING -> controllerchange -> window.location.reload()
            Note over UI,IDB: Redémarrage sur la nouvelle version -> migrations Dexie rétro-compatibles -> Reprise auto du Pull
        end

        SE->>API: GET /parcours?include_all_audiences=1 + GET /contenu?ids=... (lots <= 50) + GET /progression?scope=device
        API-->>SE: Cours, contenus (avec media_urls extraites), profils minimisés + progressions fusionnées
        SE->>SE: Télécharge uniquement les nouvelles/modifiées media_urls vers Cache API (roi-lesson-media-v1)
        SE->>IDB: Transaction Dexie atomique : upsert courses/contents/profiles, purge deleted_content_ids, maj catalog_version
        SE->>SE: Garbage-collect images orphelines dans Cache API + supprime marqueur resume_sync
        SE-->>UI: Synchro complète terminée — nouvelle app & nouvelle base prêtes hors-ligne
    end
```

### 5.2. Contrats REST `/wp-json/roi/v1/*` (Réutilisation Enrichie & `/devices/*`)

Conformément au principe de réutilisation, les **4 contrôleurs existants** (`Parcours_Controller`, `Contenu_Controller`, `Progression_Controller`, `Games_Controller`) sont enrichis pour accepter `X-ROI-Device-Token` et les opérations par lots, complétés par un unique nouveau contrôleur `Devices_Controller` sous `/wp-json/roi/v1/devices/*`. La spécification backend détaillée figure dans [spec-roi-offline-api.md](./spec-roi-offline-api.md).

| Endpoint | Méthode | Auth | Rôle & Comportement |
| :--- | :--- | :--- | :--- |
| `/devices/activate` | `POST` | Bearer JWT (`simple-jwt-login`) | Valide l'utilisateur WP, vérifie son droit d'accès apprentissage (ou rôle `administrator`/`entraineur` pour `club`), crée le Device Token et retourne `{ device_uuid, device_token, mode, allowed_member_ids }`. |
| `/devices/pair` | `POST` | Public + `pairing_code` (rate-limited) | Consomme un code d'appairage Club à usage unique (TTL 15 min) et délivre le Device Token scopé `club`. |
| `/devices/manifest` | `GET` | `X-ROI-Device-Token` | Retourne en < 5 Ko l'état du poste (`active` / `revoked` / `expired`), `min_required_app_version`, `server_catalog_version`, et les IDs modifiés/supprimés depuis `since_catalog` (`changed_course_ids`, `changed_content_ids`, `deleted_content_ids`, `media_urls_count`, `estimated_payload_kb`). |
| `/progression` | `POST` | `X-ROI-Device-Token` (ou JWT) | Mode batch enrichi (`events[]`, max 200) avec `client_event_uuid`, fusion idempotente dans `roi_progression` et arbitrage via `reset_at`. En session WP, exige un adhérent actif (`403` pour inactifs/`rep_*`) ou retourne un no-op `persisted: false` en mode accès libre admin. |
| `/games` | `POST` | `X-ROI-Device-Token` (ou JWT) | Mode upload-only enrichi (`client_uuid` unitaire ou lot `games[]`, max 50) avec dédoublonnage `_roi_game_client_uuid`. |
| `/parcours` | `GET` | `X-ROI-Device-Token` (ou JWT) | Paramètre `include_all_audiences=1` (mode `club`) retournant tous les cours publiés et audiences pour filtrage local hors-ligne + en-tête `X-ROI-Catalog-Version`. En session WP, vérifie `is_member_active()` (`403` si inactif/`rep_*`, catalogue complet pour admin en accès libre). |
| `/contenu` | `GET` | `X-ROI-Device-Token` (ou JWT) | Mode batch `?ids=12,15,...` (max 50) retournant les contenus avec `media_urls` extraites côté serveur par `ROI\Services\Html_Processor`. |
| `/progression` | `GET` | `X-ROI-Device-Token` (ou JWT) | Paramètre `scope=device` retournant `{ profiles: OfflineMinimizedProfile[] }`, projection minimisée RGPD des profils autorisés avec leurs progressions fusionnées et `reset_watermark_at`. En session WP, aligne `member_id`/`X-Selected-Identity` (`[]` en accès libre admin, `403` pour inactifs/`rep_*`). |
| `/devices` & `/devices/{uuid}` & `/devices/pairing-codes` & `/devices/catalog/force-reset` | `GET` / `DELETE` / `POST` | `administrator` / `entraineur` | Administration des postes enregistrés, révocation (`allow_final_flush`), génération de codes d'appairage 15 min et forçage de resynchronisation complète du catalogue. |

#### Extrait de contrat TypeScript cible (`roi/src/types/api/offline.ts`)

```typescript
export type OfflineDeviceMode = 'club' | 'individual';
export type OfflineDeviceStatus = 'active' | 'revoked' | 'expired';

export interface DeviceManifestResponse {
	device_status: OfflineDeviceStatus;
	allow_final_flush: boolean;
	mode: OfflineDeviceMode;
	current_season: string;
	min_required_app_version: string;
	server_catalog_version: string;
	server_time_utc: string;
	delta: {
		full_reset_required: boolean;
		changed_course_ids: number[];
		changed_content_ids: number[];
		deleted_content_ids: number[];
		media_urls_count: number;
		estimated_payload_kb: number;
	};
}

export interface OfflineProgressPushItem {
	client_event_uuid: string;
	member_id: number;
	element_id: number;
	time_spent?: number;
	attempts?: number;
	validated_at_client: string; // ISO-8601 UTC
}

export interface OfflineGamePushItem {
	client_uuid: string;
	member_id: number;
	difficulty_level: number;
	hints_count: number;
	takebacks_count: number;
	duration: number;
	pgn: string;
	played_at_client: string; // ISO-8601 UTC
}

export interface OfflineMinimizedProfile {
	member_id: number;
	nom: string;
	prenom: string;
	display_name: string;
	groups: Array< { id: number; name: string; slug: string } >;
	assigned_course_ids: number[];
	elements_valides: number[];
	reset_watermark_at: string | null;
}
```

### 5.3. Matrice de Résolution des Conflits & Cas Limites

| Scénario | Règle de résolution |
| :--- | :--- |
| **Un enfant valide un exercice au club ET le refait à la maison avant synchro** | **Fusion additive idempotente** : union ensembliste des `element_id`. Si l'exercice est déjà validé côté serveur, le serveur conserve la première date de validation, incrémente/agrège `attempts` et `time_spent` sans erreur ni doublon, et acquitte l'événement client. |
| **L'entraîneur a réinitialisé un cours/élève dans WP entre deux synchros** | Si `validated_at_client < reset_watermark_at` du profil/élément, le serveur **rejette la ré-application** de l'ancienne validation (tout en acquittant l'événement outbox pour vider la file client) ; si `validated_at_client >= reset_watermark_at` (refait *après* le reset), la validation est conservée. |
| **Coupure de partage 4G en plein envoi batch (`POST /progression` ou `POST /games`)** | Chaque lot envoyé contient des `client_event_uuid` et `client_uuid`. Au prochain essai, les éléments déjà traités renvoient `status: 'duplicate_ignored'` et sont retirés proprement de `sync_outbox_progress` / marqués `synced` dans `local_games`. |
| **Coupure de partage 4G en plein téléchargement (`GET /contenu?ids=...`) ou images** | `device_meta.sync_state.catalogVersion` n'est mis à jour qu'**à la toute fin** de la transaction finale. Tant que la synchro n'est pas complète, `since_catalog` reste sur l'ancienne version et la base précédente reste utilisable sans état incohérent. |
| **Vidéo présente dans un parcours hors-ligne** | L'enfant peut consulter la fiche titre/description hors-ligne et débloquer l'élément suivant localement (`localOverrideSkippedVideos`) sans envoyer de fausse validation serveur de la vidéo. |
| **Cours supprimé ou retiré d'une playlist** | Les contenus présents dans `deleted_content_ids` sont supprimés d'IndexedDB ; les images non utilisées par d'autres leçons sont nettoyées du Cache API. Les validations historiques déjà enregistrées sur WP restent intactes. |
| **Coupure 4G pendant le téléchargement de la MàJ applicative (nouveau SW)** | Workbox abandonne atomiquement le Service Worker en cours d'installation (`installing`) ; l'ancien SW, l'ancienne interface et la base locale restent 100 % intacts et exploitables hors-ligne ; l'envoi batch déjà acquitté n'est pas perdu. |
| **Appareil personnel (Mode Individuel) sur Wi-Fi activant un SW `waiting` à la réouverture froide** | Par contrainte standard W3C, un navigateur peut activer un SW en attente après fermeture de tous les onglets. Les migrations de schéma Dexie sont strictement rétro-compatibles (zéro perte d'outbox ni de contenu) ; si `appVersion` requiert une base plus récente que `catalogVersion`, un bandeau invite l'utilisateur à lancer une synchronisation manuelle. |

### 5.4. Mécanisme Détaillé d'Auto-Mise à Jour Applicative (Self-Update PWA)

La PWA autonome embarque son propre mécanisme d'auto-mise à jour applicative directement intégré dans le flux de synchronisation manuelle :

1. **Couplage en un seul bloc** : accepter la synchronisation applique systématiquement **à la fois** la mise à jour applicative (si disponible) et la mise à jour de la base de contenu. Refuser conserve l'application et la base telles quelles. Ce couplage garantit qu'un nouveau type d'exercice ou une évolution de contrat `roi-types` déployés sur WordPress ne soient jamais lus par un code client obsolète.
2. **Détection hybride (`./version.json` + `/devices/manifest`)** :
   - Côté frontend, le build `EEA` émet un fichier `version.json` (`{ version, buildTime, releaseNotes? }`, sur le modèle de `versionJsonPlugin()` dans `pwa/vite.config.ts`). En Phase 1, le `SyncEngine` interroge `fetch('./version.json', { cache: 'no-store' })` et déclenche `registration.update()` sans activer le nouveau Service Worker (`registerType: 'prompt'`).
   - Côté backend WordPress, `/devices/manifest` expose `min_required_app_version` (configurable/filtrable dans `ROI`). Si la version locale est inférieure à ce seuil et que `./version.json` ne propose pas encore la version attendue (ex. déploiement CDN en cours), la synchro refuse proprement le téléchargement de la base pour préserver l'intégrité locale.
3. **Séquence « Push -> Bascule App -> Reprise auto du Pull »** :
   - **Étape A (Push préalable)** : les progressions et parties locales sont envoyées et acquittées par `POST /progression` et `POST /games` *avant* de basculer vers le nouveau code afin d'éviter tout risque lors d'une migration de schéma local.
   - **Étape B (Rechargement contrôlé)** : si un nouveau SW est en état `waiting` (ou en cours d'installation), `SyncEngine` attend `waiting`, écrit un jeton éphémère en `sessionStorage` :
     ```typescript
     interface ResumeSyncToken {
       resumePull: true;
       pinVerifiedUntil: number; // Timestamp UTC (TTL max 3 minutes)
       expectedServerCatalogVersion: string;
     }
     ```
     puis envoie `SKIP_WAITING` au nouveau SW et recharge la page sur `controllerchange`.
   - **Étape C (Reprise automatique sans ressaisie de PIN)** : au démarrage de la nouvelle version, `eea-main.ts` exécute d'abord les migrations Dexie non destructives, détecte `sessionStorage['roi_learn_resume_sync']` valide (non expiré), le supprime immédiatement et reprend automatiquement les appels `GET /parcours`, `GET /contenu?ids=...`, `GET /progression?scope=device` et la mise en cache des images sans redemander le PIN entraîneur.
4. **Optimisation de la bande passante 4G (précaching différentiel Workbox)** : chaque chunk JS/CSS pré-caché par Workbox étant indexé par son empreinte de contenu (*content-hash*), une mise à jour de l'application ne télécharge que les bundles modifiés ; `stockfish.wasm` et les assets inchangés sont réutilisés directement depuis le cache local existant.

---

## 6. Contraintes Spécifiques 100 % PWA & Déploiement Terrain

### 6.1. Persistance du Stockage Navigateur (`StorageManager`)
Sans binaire natif, le navigateur gère l'espace disque de l'application. Pour éviter une éviction silencieuse des données (IndexedDB + Cache API) sous pression disque :
1. **Demande de stockage persistant** : dès l'activation réussie, `EEA` appelle `navigator.storage.persist()` et vérifie l'état via `navigator.storage.persisted()`.
2. **Diagnostic dans l'écran Synchro** : affichage de l'espace utilisé / quota disponible (`navigator.storage.estimate()`) et d'un badge d'alerte si `persisted === false` (notamment sur Safari/iOS si l'app est ouverte dans un onglet navigateur et non depuis l'écran d'accueil).
3. **Règle absolue iOS/iPadOS** : sur Safari iOS, un stockage non installé sur l'écran d'accueil peut être purgé après 7 jours sans visite (ITP). L'écran d'accueil de `EEA` sur iOS doit détecter `(!window.navigator.standalone)` et **guider l'installation sur l'écran d'accueil avant d'autoriser l'activation hors-ligne**.

### 6.2. Stockfish WASM Hors-Ligne & En-têtes HTTP
- Vérifier dans le build `EEA` (via `scripts/sync-stockfish.cjs`) la variante Stockfish utilisée (`single-threaded` vs `multi-threaded` `SharedArrayBuffer`).
- **Recommandation** : utiliser par défaut le build **WASM mono-thread** (ne nécessitant pas les en-têtes HTTP `Cross-Origin-Opener-Policy: same-origin` et `Cross-Origin-Embedder-Policy: require-corp`), car les hébergements mutualisés WordPress et les lecteurs embarqués bloquent souvent COOP/COEP ou cassent les ressources tierces. La force de jeu d'un WASM mono-thread est largement suffisante pour l'apprentissage jusqu'au niveau club avancé.

### 6.3. Extraction et Mise en Cache Fiable des Images de Leçons
- Les leçons WordPress contiennent du HTML (`ContenuLeconResponse`) pouvant référencer des images (`/wp-content/uploads/...`, schémas d'échiquier ou illustrations).
- Côté PHP (`ROI`), lors de la préparation de la réponse `GET /contenu/{id}` ou `GET /contenu?ids=...`, **`ROI\Services\Html_Processor`** (appuyé sur `WP_HTML_Tag_Processor`, jamais de regex) parcourt les balises `<img>` et `<source>` pour extraire les URLs canoniques dans un champ `media_urls: string[]`.
- Côté client, le `SyncEngine` précharge ces URLs via `fetch(..., { mode: 'cors' })` (ou même-origine) et les stocke dans le cache `roi-lesson-media-v1`. Le Service Worker de `EEA` intercepte les requêtes d'images correspondantes en stratégie **`CacheFirst`** sur ce cache dédié.

### 6.4. Checklist Opérationnelle pour les PC du Club (Windows / Linux)
1. Créer un **profil navigateur dédié** (Chrome ou Edge) sur chaque PC du club (ne pas partager avec un profil personnel).
2. Vérifier dans les paramètres de confidentialité du profil que l'option *« Effacer les cookies et données de site à la fermeture »* est **désactivée**.
3. Ouvrir `https://mon_site/eea/` une première fois avec partage de connexion mobile, cliquer sur **« Installer l'application »** dans la barre d'adresse et épingler le raccourci **EEA** sur le Bureau Windows/Linux.
4. Saisir le **code d'appairage Club** (généré depuis WordPress), définir le **PIN entraîneur** du poste, lancer la première synchronisation complète et tester une ouverture avion/hors-ligne.
5. Côté serveur WordPress (si un plugin de cache pleine page ou CDN est actif), vérifier l'exclusion de `/eea/*` du cache HTML/JS.

---

## 7. Parcours Utilisateur & États de l'Application

### 7.1. Machine à États du Cycle de Vie (`EEA`)

```mermaid
stateDiagram-v2
    [*] --> CheckInstall : Démarrage App
    CheckInstall --> GuideInstallIOS : "iOS non installé (non standalone)"
    CheckInstall --> Activation : "Aucun device_token local"
    CheckInstall --> Verrouille : "Statut local locked / revoked"
    CheckInstall --> InitialSync : "Activé mais catalogVersion vide"
    CheckInstall --> ModeClubSelecteur : "Mode Club prêt"
    CheckInstall --> ModeIndividuelReady : "Mode Individuel prêt"

    Activation --> InitialSync : "Login WP ou Code Appairage réussi"
    InitialSync --> ModeClubSelecteur : "Synchro initiale OK (Club)"
    InitialSync --> ModeIndividuelReady : "Synchro initiale OK (Individuel)"

    ModeClubSelecteur --> SessionEnfant : "Sélection profil enfant"
    SessionEnfant --> ModeClubSelecteur : "Inactivité (auto-lock) ou bouton Changer d'élève"
    ModeClubSelecteur --> AdminPinModal : "Clic Synchroniser / Admin poste"
    AdminPinModal --> EcranSynchro : "PIN entraîneur valide"

    ModeIndividuelReady --> SessionEnfant : "Profil unique auto ou choix fratrie"
    SessionEnfant --> EcranSynchro : "Bouton Synchroniser (Mode Individuel)"

    EcranSynchro --> ManifestPreview : "Appel GET /devices/manifest"
    ManifestPreview --> EcranSynchro : "Annuler (reste sur ancienne base)"
    ManifestPreview --> SyncExecution : "Confirmer (Push -> Pull -> Images)"
    SyncExecution --> ModeClubSelecteur : "Synchro terminée (Club)"
    SyncExecution --> ModeIndividuelReady : "Synchro terminée (Individuel)"
    SyncExecution --> Verrouille : "403 ROI_DEVICE_REVOKED ou EXPIRED (+ purge)"
```

### 7.2. Arborescence Simplifiée des Routes Internes (`EEA` sur `https://mon_site/eea/`)
1. `#/activation` : choix Login WP unifié ou Code d'appairage Club (masqué après activation).
2. `#/profiles` :
   - En **Mode Club** : recherche instantanée par prénom/nom + filtres par groupe d'entraînement (`groups`), badge discret indiquant les éventuelles validations en attente d'envoi sur ce poste, bouton cadenas « Espace Entraîneur / Synchro ».
   - En **Mode Individuel** : accès direct si 1 seul profil lié à l'email, ou sélecteur familial simplifié si plusieurs enfants pour un même responsable légal.
3. `#/apprendre` (encapsulé par `EeaTabsPage.vue` avec 3 onglets : *Apprentissage*, *Élève / Changer d'élève*, *Synchro / Cadenas* ; barre d'onglets masquée automatiquement sur `#/apprendre/contenu/:id` afin de garder `ApprentissageHubPage.vue` et `ApprentissageCoursListPage.vue` 100 % neutres) :
   - Reprendre le cours en cours (`prochainContenuAReprendre`).
   - Mes cours assignés & Parcours par niveau (`ApprentissageCoursListPage` -> `CoursPage` -> `ContenuPage`).
   - Jouer contre l'ordinateur (`PlayPage` avec Stockfish local).
   - Analyser une partie (`AnalysisPage` avec accès aux parties locales jouées sur ce poste + import PGN).
4. `#/sync` : écran dédié à la synchronisation manuelle (résumé des éléments locaux en attente, état du stockage persistant, vérification du manifeste, confirmation et barre de progression par étape : `1/4 Envoi progressions & parties`, `2/4 Téléchargement cours & exercices`, `3/4 Mise en cache des images`, `4/4 Finalisation`).

---

## 8. Impacts par Dépôt, Feuille de Route & Stratégie de Tests

### 8.1. Synthèse des Impacts par Dépôt

| Dépôt | Évolutions principales à prévoir |
| :--- | :--- |
| **`dame`** | Vérifier / exposer un helper PHP propre permettant à `ROI` de résoudre les `member_id` actifs de la saison courante (projection minimisée) et les `member_id` rattachés à un email donné (adhérent + représentant légal). |
| **`roi`** | Spécification complète autonome disponible dans [spec-roi-offline-api.md](./spec-roi-offline-api.md) :<br>1. Nouvelles tables `roi_offline_devices`, `roi_offline_pairing_codes` et `roi_progression` (avec migration rétro-compatible `wp_usermeta`).<br>2. Option `roi_offline_catalog_meta` (`autoload => false`) + invalidation sur hooks `save_post_*` / `deleted_post` et groupe cache `roi_chess`.<br>3. Extraction des `media_urls` via `ROI\Services\Html_Processor`.<br>4. Enrichissement des 4 contrôleurs existants (`Parcours`, `Contenu`, `Progression`, `Games`) + nouveau `Devices_Controller` (`/roi/v1/devices/*`).<br>5. Écran admin WP `Appareils Hors-Ligne` (codes d'appairage, révocation, bloc URL `https://mon_site/eea/` + QR code).<br>6. Nouveaux types exportés dans `src/types/api/offline.ts` (`roi-types`). |
| **`dame-pwa`** | 1. Réexport des nouveaux types dans `pwa/src/types/roi.ts`.<br>2. Extraction de `LearningDataProvider` (`OnlineRestProvider` + `OfflineIndexedDbProvider` sous Dexie.js).<br>3. Adaptation légère de `useApprentissageStore`, `ContenuPage.vue`, `PlayPage.vue`, `AnalysisPage.vue`.<br>4. Moteur `SyncEngine`, gestion PIN Web Crypto, Cache API `roi-lesson-media-v1`, détection SW `prompt` + auto-mise à jour.<br>5. Multi-build Vite (`pwa/eea.html`, `pwa/vite.eea.config.ts`, `pwa/dist-eea/`, icônes dédiées EEA) et routeur `pwa/src/router/eea.ts`.<br>6. Extension de `includes/Core/Plugin.php` (routage `/eea/`, `/eea/sw.js` avec `Service-Worker-Allowed`, `/eea/manifest.webmanifest`, `/eea/version.json`, substitution `__EEA_ASSETS_BASE__`, filtre `dame_pwa_eea_slug`) et `scripts/package.cjs` (double build). |

### 8.2. Feuille de Route Recommandée (Itérative)

- **Phase 0 — Cadrage & Branches** ✅ : création des branches dédiées `feat/offline-learning-pwa` sur `roi`, `dame` (si nécessaire) et `dame-pwa` ; validation des baselines QA (`phpstan`, `npm run typecheck`, `npm run type-check`).
- **Phase 1 — Socle Backend `roi` & Contrats `roi-types`** ✅ (cf. [spec-roi-offline-api.md](./spec-roi-offline-api.md)) : schéma SQL (`roi_offline_devices`, `roi_offline_pairing_codes`, `roi_progression`), middleware `X-ROI-Device-Token`, enrichissement des endpoints `/parcours`, `/contenu`, `/progression`, `/games`, nouveau `Devices_Controller` (`/devices/*`), extraction images via `Html_Processor`, interface admin WP (incluant QR Code `/eea/`).
- **Phase 2 — Abstraction `LearningDataProvider` dans `dame-pwa`** ✅ : découplage de `useApprentissageStore` et des vues `views/learning/` derrière `OnlineRestProvider` ; vérification stricte de zéro régression sur `dame-pwa`.
- **Phase 3 — Moteur Hors-Ligne, Multi-build `EEA` & Routage `/eea/`** ✅ : intégration Dexie.js, `OfflineIndexedDbProvider`, `SyncEngine`, PIN Web Crypto, multi-build Vite (`pwa/dist-eea/`) avec précaching Stockfish WASM, `registerType: 'prompt'` et `EeaTabsPage.vue`, routage PHP `/eea/*` dans `dame-pwa` et double build dans `scripts/package.cjs`.
- **Phase 4 — Recette Terrain & Durcissement** (en cours) : tests de coupure réseau en plein transfert, test sur un vrai PC du club (Windows/Chrome/Edge sans Wi-Fi) et sur iOS Safari installé à l'écran d'accueil.

### 8.3. Stratégie de Tests & Validation Qualité

| Cible | Outils & Scénarios clés |
| :--- | :--- |
| **Backend `roi`** | - `vendor/bin/phpstan analyze --debug --memory-limit=2G` (Level 8) & `vendor/bin/phpcs`.<br>- Tests d'intégration PHPUnit : activation JWT, consommation unique code d'appairage, rejet scope `individual` tentant d'écrire pour un `member_id` tiers, fusion idempotente + watermark de reset, dédoublonnage `client_uuid` des parties, révocation immédiate. |
| **Frontend `dame-pwa`** | - `npm run type-check` (`vue-tsc`), `npm run lint`, `npm run build` (pour les 2 builds).<br>- **Vitest + `fake-indexeddb`** : tests unitaires de `OfflineIndexedDbProvider`, dérivation PIN PBKDF2, file `sync_outbox_progress`, reprise après coupure réseau sur `SyncEngine`, contournement non-bloquant des vidéos hors-ligne. |
| **E2E Hors-Ligne** | - **Playwright** avec `await context.setOffline(true)` après synchro initiale : parcours complet *sélection profil Club -> leçon avec image -> exercice -> partie `PlayPage` contre Stockfish -> relecture dans `AnalysisPage` -> reconnexion -> vérification manifeste -> confirmation synchro + simulation bascule Service Worker (`Push -> SW waiting -> Reload -> Reprise auto du Pull` sans ressaisie du PIN)*. |

### 8.4. Registre des Risques & Parades

| Risque | Impact | Parade retenue |
| :--- | :--- | :--- |
| **Éviction du cache par Safari iOS** (si utilisé dans l'onglet Safari) | Perte de la base locale après 7 jours | Blocage de l'activation hors-ligne tant que `standalone === false` sur iOS + appel `navigator.storage.persist()`. |
| **Effacement des données sur PC du club** (profil navigateur invité / nettoyage auto) | Perte des progressions non synchronisées | Guide d'installation avec profil Chrome/Edge dédié + vérification de l'état `persisted` + synchro en fin de séance. |
| **Volume important d'images de leçons en partage 4G** | Synchro initiale lente ou coûteuse | Téléchargement incrémental (uniquement les nouvelles URLs), estimation de taille dans `/devices/manifest` avant confirmation, exclusion des vidéos. |
| **Oubli du PIN entraîneur sur un PC du club** | Impossibilité de synchroniser le poste | Option de réinitialisation par ré-authentification WP complète (en ligne) ou révocation + ré-appairage rapide depuis WordPress. |
| **Doublon ou perte lors d'une coupure réseau pendant le Push** | Double validation ou perte de parties | Clés d'idempotence (`client_event_uuid` et `client_uuid`) + suppression de l'outbox uniquement sur acquittement explicite du serveur. |
