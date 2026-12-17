# Plan de Consolidation Technique — Refonte du Routage & du Slug de `dame-pwa`

> **Statut** : En attente — *À reprendre après la mise en production et la validation terrain de `EEA` (`https://mon_site/eea/`)*  
> **Portée** : Dépôt `dame-pwa` (`includes/Core/Plugin.php`, `pwa/vite.config.ts`)  
> **Référence d'architecture** : [design-learning-offline-pwa.md](./design-learning-offline-pwa.md) (Section 2.4 — Mise en place WordPress & routage hybride `/eea/`)

---

## 1. Contexte & Périmètre du Chantier

Lors de la conception de la PWA autonome **EEA** (*École d'Échecs Autonome*), un modèle de routage hybride propre a été défini pour servir l'application sous `https://mon_site/eea/`. En comparaison, le routage historique de la PWA principale `dame-pwa` (`/pwa`) présente plusieurs écarts vis-à-vis des bonnes pratiques PWA et expose un slug (`/pwa`) peu parlant pour les adhérents.

Ce document consigne l'audit complet et le plan d'alignement à exécuter **après** le déploiement d'EEA.

> **Rappel de périmètre** : Ce chantier aligne **uniquement le routage, le manifeste, le scope Service Worker et le slug public** de `dame-pwa` sur le modèle éprouvé d'EEA. Il **conserve intégralement** le fonctionnement métier temps réel de `dame-pwa` (`registerType: 'autoUpdate'`, TanStack Query, authentification JWT `simple-jwt-login`, Capacitor).

---

## 2. Constat — Limites de la Mise en Place Actuelle de `dame-pwa`

L'analyse de `dame-pwa/includes/Core/Plugin.php` et `dame-pwa/pwa/vite.config.ts` met en évidence 5 défauts structurels :

| Point observé | Implémentation actuelle | Impact concret |
| :--- | :--- | :--- |
| **1. Incohérence `start_url` / scope SW** | `serve_dynamic_manifest()` déclare `start_url: home_url('/pwa')`, mais `handle_pwa_routing()` répond par une redirection `302` vers `.../pwa/dist/index.html?v=DAME_PWA_VERSION`. Le Service Worker (`sw.js`) reste confiné à `/wp-content/plugins/dame-pwa/pwa/dist/`. | Le Service Worker **ne contrôle pas `/pwa`**. À l'ouverture de l'icône installée hors-ligne ou sur réseau dégradé, la requête initiale `/pwa` échoue avant même d'atteindre `index.html`. |
| **2. Paramètre `?v=VERSION` sur `index.html`** | `get_pwa_url()` concatène `?v=` . `DAME_PWA_VERSION` sur `index.html`. | Rompt la correspondance stricte avec le pré-cache Workbox (`index.html` sans query string) si `ignoreURLParametersMatching` n'est pas configuré, et duplique inutilement le cache-busting déjà assuré par les hashes Vite. |
| **3. Double manifeste concurrent** | Coexistence entre `dame-manifest.json` (dynamique PHP via `inject_pwa_manifest_link()`, nom/icône du site WP, `start_url: /pwa`) et `pwa/dist/manifest.webmanifest` (statique Vite, `name: 'Echiquier Lédonien'`, `start_url: './'`). | Selon que l'utilisateur installe l'app depuis le site WordPress ou depuis l'interface PWA déjà ouverte, deux applications différentes (nom, icône, `start_url`) peuvent être créées. |
| **4. Exposition du chemin interne WP** | La redirection `302` affiche `/wp-content/plugins/dame-pwa/pwa/dist/index.html?v=...` dans la barre d'adresse et les liens copiés. | URL longue et technique ; couplage fort des favoris utilisateurs avec l'arborescence physique du plugin. |
| **5. Slug `/pwa` technique** | L'URL d'accès `/pwa` met en avant un sigle technique au lieu d'un terme associatif compréhensible. | Moins intuitif à communiquer oralement ou sur des supports papier aux adhérents et parents. |

---

## 3. Architecture Cible (Alignement sur le Modèle Hybride EEA)

Une fois le routage hybride d'EEA validé en production (notamment vis-à-vis de l'hébergement et des éventuels caches/CDN), mutualiser la mécanique dans une classe dédiée (ex. `DAME_PWA\Core\PwaRouter`) appelée par `DAME_PWA\Core\Plugin` pour les deux applications.

### 3.1. Choix du Nouveau Slug Public
- Définir un slug clair et associatif (à trancher au démarrage du chantier, par exemple `/club/`, `/app/`, `/mon-club/` ou `/espace-club/`).
- Exposer un filtre WordPress `apply_filters( 'dame_pwa_slug', '<nouveau_slug>' )` (symétrique de `dame_pwa_eea_slug`), avec canonisation du slash final (`/<nouveau_slug>` → `301` vers `/<nouveau_slug>/`).

### 3.2. Table de Routage Hybride Cible

| URL demandée | Servi par | Rôle, En-têtes HTTP & Comportement |
| :--- | :--- | :--- |
| **`/<nouveau_slug>/`** | PHP (`dame-pwa`) | Lit `pwa/dist/index.html`, substitue `__PWA_ASSETS_BASE__` par `\DAME_PWA_PLUGIN_URL . 'pwa/dist/'`, pose `DONOTCACHEPAGE` et `Cache-Control: no-cache` (suppression définitive de `?v=DAME_PWA_VERSION`). |
| **`/<nouveau_slug>/sw.js`** | PHP (`dame-pwa`) | Lit `pwa/dist/sw.js`, substitue `__PWA_ASSETS_BASE__`, envoie `Content-Type: application/javascript; charset=utf-8`, **`Service-Worker-Allowed: /<nouveau_slug>/`**, `Cache-Control: no-store, no-cache, must-revalidate` et `DONOTCACHEPAGE`. |
| **`/<nouveau_slug>/manifest.webmanifest`** | PHP (`dame-pwa`) | **Source unique de manifeste** : `name` et `short_name` issus du site WP (ou configurables), `id: home_url('/<nouveau_slug>/')`, `start_url: home_url('/<nouveau_slug>/')`, `scope: home_url('/<nouveau_slug>/')`, icônes du site WP (ou repli `icon-192.png` / `icon-512.png`). |
| **`/<nouveau_slug>/version.json`** | PHP (`dame-pwa`) | Lit `pwa/dist/version.json`, envoie `Content-Type: application/json`, `Cache-Control: no-store, no-cache, must-revalidate` et `DONOTCACHEPAGE`. |
| **`/wp-content/plugins/dame-pwa/pwa/dist/assets/*` & `stockfish/*`** | **Apache / Nginx direct** | Zéro bootstrap WordPress : servis en statique (HTTP/2, compression, MIME `application/wasm` couvert par `handle_wasm_mime_type()` en secours). |

### 3.3. Unification du Manifeste dans `wp_head`
- `inject_pwa_manifest_link()` doit pointer directement vers `home_url('/<nouveau_slug>/manifest.webmanifest')` (remplaçant `?dame-manifest=1`), et la génération du manifeste statique redondant par `vite-plugin-pwa` doit être alignée ou désactivée côté client (`manifest: false`) pour garantir qu'il n'existe **qu'un seul manifeste officiel**.

---

## 4. Stratégie de Migration Sans Rupture (Adhérents Existants)

Contrairement à `EEA` (terrain vierge), `dame-pwa` possède déjà des utilisateurs et des icônes installées. La transition doit être transparente :

1. **Conservation permanente de `/pwa` en redirection `301`** :
   - Toute requête vers `/pwa` ou `/pwa/` redirige en `301` vers `home_url('/<nouveau_slug>/')`. Les favoris, anciens mails et liens partagés continuent de fonctionner.
2. **Compatibilité avec les icônes installées depuis l'ancien `dame-manifest.json`** :
   - Ces appareils ont `start_url: /pwa` ; grâce à la redirection `301` vers `/<nouveau_slug>/`, ils basculeront automatiquement vers la nouvelle URL propre et enregistreront le nouveau Service Worker de scope `/<nouveau_slug>/`.
3. **Compatibilité avec les icônes installées depuis l'ancien `pwa/dist/manifest.webmanifest`** :
   - Ne pas bloquer l'accès à `pwa/dist/index.html` dans un premier temps, ou y intégrer un court script de migration (uniquement si `window.location.pathname` contient `/wp-content/plugins/dame-pwa/pwa/dist/`) qui désenregistre l'ancien SW de scope `/pwa/dist/` et redirige vers `/<nouveau_slug>/` (hors contexte Capacitor).
4. **Conservation du filtre `dame_pwa_url`** :
   - `get_pwa_url()` retourne désormais `home_url('/<nouveau_slug>/')` afin que le plugin principal `DAME` diffuse automatiquement la nouvelle URL propre.

---

## 5. Checklist de Reprise & Critères d'Acceptation

- [ ] **Prérequis** : `EEA` (`/eea/`) déployée et validée en conditions réelles (y compris comportement des caches WordPress/CDN sur `/eea/sw.js`).
- [ ] **Décision produit** : Arrêter le nouveau slug public remplaçant `/pwa`.
- [ ] **Branche dédiée** : Créer `refactor/dame-pwa-routing` dans `dame-pwa`.
- [ ] **Backend PHP** : Extraire `DAME_PWA\Core\PwaRouter` partagé entre `EEA` (`/eea/`) et `dame-pwa` (`/<nouveau_slug>/`) ; conserver `/pwa` → `301` `/<nouveau_slug>/` ; unifier `manifest.webmanifest` (et garder `dame-manifest.json` en alias/redirection transitoire si besoin).
- [ ] **Build Vite** : Adapter `pwa/vite.config.ts` (`__PWA_ASSETS_BASE__`, suppression du double manifeste).
- [ ] **Validation QA (`dame-pwa`)** : `npm run type-check`, `npm run lint`, `npm run test:unit`, `vendor/bin/phpstan analyze --debug --memory-limit=2G`, `vendor/bin/phpcs`.
- [ ] **Vérification navigateur (DevTools > Application & Lighthouse)** :
  - Un seul manifeste détecté, zéro warning sur `start_url` / `scope`.
  - Service Worker actif sur le scope `/<nouveau_slug>/` (vérifier l'en-tête `Service-Worker-Allowed`).
  - L'ouverture de `/<nouveau_slug>/` avec `Offline` coché dans DevTools affiche l'app shell (écran offline propre si non connecté) sans erreur réseau navigateur.
  - Les anciens raccourcis `/pwa` redirigent sans erreur.
