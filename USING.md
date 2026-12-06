# Guide d'utilisation DAME-PWA

## Page d'Accueil & Ergonomie Mobile

L'application Web Progressive (PWA) est calibrée avec une ergonomie unifiée (mode iOS standard) et une adaptation dynamique en hauteur (`vh` / `clamp`), assurant un affichage synthétique « en 1 coup d'œil » sur tous les appareils (iOS, Samsung, Xiaomi et Google Pixel) :
- **Carte Préinscription Saison** : Accès direct et contextuel au formulaire de préinscription ou de réinscription des adhérents et représentants légaux avec bouton tactile à hauteur confortable.
- **Dernières Nouvelles** : Affichage des 3 actualités les plus récentes du club avec grandes vignettes (`68px`) et dates formatées.
- **Prochains Événements** : Liste des 3 prochains rendez-vous de l'agenda avec badge signalant les événements en cours.
- **Appel à Bénévoles** : Consultation des besoins actifs pour les compétitions et manifestations du club.
- **Barre de Navigation Inférieure** : Accès instantané aux onglets *Accueil*, *Le Club*, *Apprentissage* et *Connexion / Profil* avec libellés nets (`12.5px`), icônes tactiles (`26px`), hauteur de barre fluide (`58px`), réinitialisation propre de la pile à chaque changement d'onglet, et masquage automatique pendant les exercices, leçons et vidéos (`/tabs/apprentissage/contenu/:id`) pour maximiser l'espace disponible.

## Module Préinscriptions & Réinscriptions (Adhérents & Familles)

Le module de préinscription (`/pre-inscription`) permet aux nouveaux visiteurs comme aux adhérents existants de préparer leur dossier pour la saison à venir :

1. **Parcours Adhérent Individuel** :
   - Si l'adhérent n'est pas encore inscrit pour la saison active, ses coordonnées sont automatiquement pré-remplies.
   - **Détection de préinscription existante** : Si l'adhérent a déjà transmis son dossier (en attente de validation par les administrateurs du club), le formulaire recharge prioritairement les données de sa préinscription récente plutôt que la fiche de l'année précédente.
   - **Bannière d'état & mise à jour sans doublon** : Une bannière `ℹ️ Préinscription en cours` informe l'adhérent qu'il modifie son dossier existant. Le bouton d'action devient *« Mettre à jour la préinscription »* et actualise directement le dossier sans générer de fiche superflue.

2. **Parcours Responsable Légal & Multi-Adhérents (Fratries)** :
   - Un représentant légal connecté accède à une liste déroulante lui permettant de basculer entre :
     - `-- Nouvelle préinscription (vierge) --` pour inscrire un nouvel enfant.
     - Chacun de ses enfants rattachés (ex. *Lucas*, *Emma*).
   - **Distinction garantie par enfant** : Même si tous les enfants partagent la même adresse e-mail familiale, le système distingue rigoureusement chaque profil via l'identifiant adhérent et le couple prénom/date de naissance.
   - **Statut visuel dans le sélecteur** : Les enfants ayant déjà une préinscription enregistrée affichent l'indicateur `📝 Nom (Enfant/Associé - Préinscription déjà saisie)`.
   - **Reprise et modification unitaire** : Sélectionner un enfant déjà préinscrit recharge immédiatement sa préinscription en cours et permet de la corriger de façon totalement indépendante de ses frères et sœurs.

3. **Signature Électronique Intégrée & Dématérialisation** :
   - Lorsque l'adhérent répond « NON partout » au questionnaire de santé, une zone de signature tactile manuscrite s'affiche directement dans le formulaire.
   - **Majeurs** : Signature de l'adhérent sous l'attestation sur l'honneur.
   - **Mineurs (Option groupée)** : Deux consentements explicites (Attestation de santé sur l'honneur pour l'enfant + Autorisation parentale) validés par une **signature unique** du représentant légal 1.
   - Les documents PDF officiels (attestation de santé FFE et autorisation parentale) sont automatiquement générés, signés et rattachés au dossier sans nécessiter d'impression papier.

4. **Confirmation Immédiate par Courriel & Pièces Jointes Signées** :
   - Dès la validation de la préinscription, un courriel d'accusé de réception est automatiquement expédié à l'adhérent et à ses responsables légaux.
   - Le message récapitule les modalités de traitement (adhésion validée à réception du règlement), propose le lien direct vers le paiement en ligne (HelloAsso) et joint les copies PDF signées pour conservation.

5. **Suivi sur la Page d'Accueil** :
   - Lorsque tous les membres du foyer non inscrits ont soumis leur préinscription, la carte d'accueil affiche un message de confirmation rassurant (*« Votre dossier de préinscription a bien été transmis et est en cours de traitement par le club »*) accompagné du bouton d'accès *« Consulter / Modifier ma préinscription »*.

## Module Le Club (Actualités, Agenda, Tournois, Bénévolat)

Le module **Le Club** propose une navigation par segments adaptée dynamiquement à la taille de l'écran et à l'orientation :

1. **Affichage Split-View (1/3 - 2/3) sur Tablette Paysage et Ordinateur** :
   - **Disposition 1/3 (Gauche)** : Liste fluide des éléments avec carte active mise en valeur lors de la sélection.
   - **Disposition 2/3 (Droite)** : Panneau latéral dédié affichant le contenu complet et les actions associées.
   - **Actualités** : Sélection automatique du premier article. Rendu interactif des galeries photos `eg-media` avec grille justifiée et lightbox plein écran. Conversion automatique des shortcodes d'appel à bénévoles en boutons d'action natifs (`<ion-button>`) redirigeant directement vers la vue d'inscription / vote.
   - **Agenda (Mode Liste ☰)** : Affichage exclusif des événements en cours ou à venir (les événements antérieurs en sont exclus et restent consultables dans le mode Calendrier). Chargement direct et exhaustif de l'intégralité des événements futurs dès l'ouverture, sans palier ni pagination infinie. Sélection intelligente par défaut de l'événement courant ou du plus proche à venir. Prise en charge des galeries photos dans le descriptif de l'événement.
   - **Tournois** : Consultation instantanée des modalités, règlements, galeries photos (`eg-media` ou Piwigo) et formulaires HelloAsso. Les widgets intégrés (`<iframe>`) ou shortcodes (`[helloasso campaign="..."]`) insérés sur WordPress sont automatiquement convertis en boutons d'action natifs (`<ion-button>`) sécurisés et redirigent vers le formulaire HelloAsso complet sans être bloqués par le nettoyeur HTML.
   - **Visionneuse Photos & Galeries Découplées (`eg-media`)** : Les articles et pages intégrant le bloc WordPress `eg-media` (galeries de club, photos d'événements, y compris serveurs distants Piwigo) sont restitués sous forme de mosaïque justifiée fluide. Le clic sur une photo ouvre instantanément une lightbox plein écran haute résolution avec défilement tactile (swipe), touches directionnelles clavier (gauche/droite/échap) et bandeau de miniatures dynamique centré sur la photo active.
   - **Bénévolat** : Sélection des créneaux horaires, formulaire d'inscription direct pour les adhérents avec affichage dynamique du ratio de bénévoles souhaités par tranche horaire `(X inscrit(s) / Y souhaité(s))` ou `(X inscrit(s))` si non spécifié (sans restriction de quota à l'inscription).
   - **Liaison Bidirectionnelle Agenda ⟷ Bénévolat** :
     - *Depuis l'Agenda* : Chaque événement lié à un appel à bénévoles actif affiche le badge `[ 🤝 Bénévoles demandés ]` en liste et en calendrier avec redirection instantanée, ainsi qu'un encart dédié dans la fiche détaillée avec bouton CTA direct *« 🤝 Participer comme bénévole → »*.
     - *Depuis le Bénévolat* : Chaque appel lié affiche la pastille `[ 📅 Événement associé ]` dans les listes et une bannière cliquable en tête de fiche de vote renvoyant vers l'événement d'agenda lié.
   - **Double défilement indépendant** : Le scroll de la liste de gauche ne déplace pas le panneau de détail de droite, et inversement.

2. **Affichage Mobile & Portrait** :
   - Liste des éléments en pleine largeur.
   - Le clic sur un élément ouvre la page de détail plein écran avec bouton de retour.

3. **Module Agenda - Mode Calendrier (Style iOS) 📅** :
   - Grille mensuelle affichant les numéros de jours du mois avec swipe tactile horizontal pour changer de mois (permet d'explorer librement les événements passés comme futurs).
   - Puces/pastilles de couleur sous les chiffres représentant les catégories des événements prévus.
   - Sélection d'une date pour consulter instantanément les événements du jour sélectionné sous le calendrier (ou dans le volet latéral droit en affichage tablette/paysage).
   - **Navigation inter-mois intuitive** : Le clic sur un jour appartenant au mois précédent ou suivant déplace automatiquement l'affichage vers ce mois et sélectionne le jour demandé.
   - **Persistance** : Le choix d'affichage (Liste ou Calendrier) est sauvegardé dans le navigateur (`localStorage`) pour être conservé lors des futures sessions.

4. **Badges de Nouveautés & Suivi des Non-Lus 🔴** :
   - **Badges contextuels** : Affichage d'un badge rouge indiquant le nombre de nouveaux éléments sur les sous-onglets *Actualités*, *Tournois* et *Bénévolat* dans une barre de segments défilante (aucun badge sur l'Agenda où les nouveautés s'insèrent naturellement dans la chronologie).
   - **Badge global** : La somme totale des éléments non lus est reportée sur l'onglet principal *Le Club* dans la barre de navigation inférieure.
   - **Initialisation intelligente (Cold Start)** : Lors de la première installation ou initialisation, l'historique antérieur est considéré comme déjà connu (compteur à zéro au départ), évitant la surcharge de badges.
   - **Filtre Bénévolat** : Les appels à bénévoles dont la date est passée (*Appels terminés*) sont automatiquement exclus des compteurs.
   - **Décompte automatique & Action rapide** : Le badge d'un élément s'efface dès sa consultation (vue détail ou sélection split-view). Un bouton d'action rapide dans l'en-tête (**Tout lu** avec icône case cochée) permet également de tout marquer comme lu en un clic.


## Intégration WordPress & Bannière d'Installation PWA

Pour optimiser les performances PageSpeed et la couverture de code (DevTools Coverage) sur le site public WordPress :
- **Séparation Register / Enqueue** : Les assets de la bannière (`dame-pwa-public-installer` CSS et JS) sont pré-enregistrés de manière autonome avec une stratégie de chargement différé (`strategy => defer`).
- **Contrôle Contextuel & Filtre** : Par défaut, les assets sont exclus des requêtes d'administration, flux RSS, aperçus et requêtes REST/JSON. Le filtre `add_filter( 'dame_pwa_should_enqueue_installer', '__return_false' );` permet de désactiver globalement l'injection automatique.
- **Shortcode à la Demande `[dame_pwa_installer]`** : Permet de placer un conteneur et d'enclencher le chargement des scripts/styles de la PWA exclusivement sur les pages de présentation de l'application ou dans les blocs Gutenberg spécifiques.

## Module Apprentissage & Jeu

L'onglet **Apprentissage** (`/tabs/apprentissage`) présente trois pôles :

1. **Cours & Parcours 🎓** (`/tabs/apprentissage/cours`) :
   - **Barre d'onglets toujours accessible** : La barre de navigation inférieure (*Accueil*, *Le Club*, *Apprentissage*, *Profil*) reste visible sur la liste des cours et dans le sommaire d'un cours (`/tabs/apprentissage/cours/:id`) ; seul l'exercice actif (`/contenu/:id`) passe en plein écran pour maximiser la hauteur de l'échiquier.
   - **Carte « Reprendre »** : Affichée en haut de page aux couleurs du chapitre en cours, elle résume le chemin (`N1 · Chapitre · Cours`) et permet d'ouvrir en 1 clic le prochain exercice non validé.
   - **Section « Cours assignés » (Prescrits par vos entraîneurs)** : Lorsqu'un ou plusieurs cours sont prescrits spécifiquement à l'adhérent (ou à son groupe d'entraînement) par les entraîneurs, ils sont présentés en tête de liste sous la section dédiée `📌 Cours assignés` avec badge `📌 Assigné`. Ces cours bénéficient d'un déverrouillage immédiat sans prérequis séquentiel. Un badge contextuel `📌 X assigné(s)` est également visible sur la carte du Hub d'Apprentissage.
   - **Section « Méthode EEF »** : Organisée par niveau (sélecteur automatique dès que plusieurs niveaux existent en base) et par onglets chapitres (premier mot du chapitre avec compteur de progression, chacun portant la couleur assignée au chapitre : fond teinté au repos et couleur pleine lorsqu'il est actif), pré-sélectionnés automatiquement sur le niveau et le chapitre en cours de l'apprenant.
   - **Sommaire d'un cours** (`/tabs/apprentissage/cours/:id`) : Bandeau pleine largeur coloré selon le chapitre affichant le titre complet du cours, l'avancement (`X/Y`) et un bouton d'accès rapide *Continuer / Commencer*.
   - **Actualisation Manuelle (Pull-to-refresh) 🔄** : Glisser vers le bas sur la liste des cours ou sur le détail d'un cours permet de forcer l'actualisation immédiate des parcours et de la progression.
   - **Synchronisation Différentielle & Économie Réseau** : Toute modification d'un exercice dans l'administration WordPress est automatiquement détectée grâce à son horodatage `modified`. L'application ne retélécharge que les exercices modifiés ou manquants, garantissant un affichage à jour sans nécessiter de vider le cache et sans surconsommer de données mobiles.
   - **Persistance & Synchronisation Instantanée de la Progression** : La validation d'un exercice ou d'une leçon met à jour immédiatement le cache local en 0ms (déblocage instantané du contenu suivant) et sauvegarde la réussite sur le serveur WordPress pour tout profil adhérent actif (aligné avec le mode EEA). Les comptes responsables légaux purs (`rep_*`) ou anciens adhérents inactifs sont invités à basculer vers un profil adhérent actif ; les administrateurs/encadrants sans fiche adhérent active bénéficient d'un mode accès libre sans sauvegarde. L'utilisation des boutons d'en-tête (flèche retour, liste ou maison) ou du bouton retour du navigateur garantit l'enregistrement complet de la progression.
   - **Fin de Cours Pédagogique** : À la fin du dernier exercice d'un cours, l'action *Cours suivant* (ou *Terminer le cours*) permet d'enchaîner directement vers le cours suivant ou de revenir à la sélection des chapitres.
   - **Boutons de navigation d'en-tête dans un exercice (`/contenu/:id`)** :
     - **Retour** (`ion-back-button`) : retour direct au sommaire du cours actif (`/tabs/apprentissage/cours/:id`), même après avoir enchaîné plusieurs exercices.
     - **Liste** (`listOutline`) : retour à la page de sélection des chapitres et cours (`/tabs/apprentissage/cours`) sur l'onglet du chapitre en cours.
     - **Maison** (`homeOutline`) : retour direct au Hub Apprentissage (`/tabs/apprentissage`).
   - **Structure des Exercices, Vidéos & Leçons** :
      - **En-tête unifié (`ContentHeader`)** : Carte unique compacte affichant le type adapté (« Exercice / Type », « Vidéo » ou « Leçon ») à gauche, le chapitre abrégé et le niveau (`Activité · N1`) à droite, ainsi que la consigne et le badge d'étape. Pour les exercices, le titre redondant est masqué ; pour les Vidéos et Leçons, le titre complet reste affiché et la ligne de consigne est masquée automatiquement.
      - **Navigation hiérarchique Apprentissage** : La navigation dans le parcours s'effectue sans bouton *Back* ambigu : depuis *Cours & Parcours* (`/tabs/apprentissage/cours`), l'onglet *Apprentissage* de la barre inférieure ramène au Hub ; depuis la vue d'un cours (`/tabs/apprentissage/cours/:id`), le bouton d'en-tête droit (icône bibliothèque) ramène directement à *Cours & Parcours* ; dans un exercice, une leçon ou une vidéo (`/tabs/apprentissage/contenu/:id`), la barre d'onglets est masquée et l'en-tête propose l'icône liste (*Liste du cours*) à gauche de l'icône bibliothèque (*Cours & Parcours*).
      - **Ton pédagogique unifié (tutoiement)** : L'ensemble des consignes par défaut, indications de pied de carte, questions et messages de retour (succès/erreur) des exercices, leçons et vidéos s'adresse aux joueurs à la 2ᵉ personne du singulier (« tu »).
      - **Échiquiers, Grilles & Contrôles unifiés (Charte Apprentissage KISS)** :
        - **Ergonomie Mobile Portrait (Zéro-scroll, pas de bascule paysage & anti-zoom sur clic rapide)** : Échiquier calibré dynamiquement (`min(100%, 42dvh, 460px)`, ratio 1:1 sans arrondi), boutons de choix tactiles à hauteur stricte de **44px** et `touch-action: manipulation` sur les flèches PGN et boutons pour empêcher le zoom involontaire lors des clics rapides sur iOS tout en préservant le pincement à deux doigts (*pinch-to-zoom*). Le basculement en paysage sur smartphone n'altère pas la mise en page (sauf pour le Type 15 *Jugement final*, calibré zéro-scroll en 2 colonnes avec 4 échiquiers de taille identique alignés face au 2ᵉ plan et synchronisation des 3 animations sur tous appareils).
        - **Multi-Échiquiers adaptatifs** : Disposition en 2 colonnes sur mobile/tablette portrait (`.learning-board-grid-2col`) pour les exercices de comparaison ou de tri (*La Marche du Héros*, *Ordonnancement / Class'échecs*), passant automatiquement à 3–4 colonnes sur Tablette Paysage et Ordinateur.
        - **Tablette Portrait / Paysage & Ordinateur** : Header, contenu et Footer partagent la même largeur (`720px` tablette portrait, `1040px` paysage/ordinateur). Les flèches de navigation PGN restent toujours sous l'échiquier : lorsqu'un PGN contient des commentaires textuels, ils s'affichent à droite en 2 colonnes ; sinon le lecteur reste centré en 1 colonne (comme les diagrammes solo). Les exercices interactifs (QCM, *Cap ou pas Cap*, etc.) passent en écran scindé 2 colonnes (échiquier à gauche, consignes/choix/palettes à droite), et sur Type 15 (*Jugement final*), les libellés `Plan X` / `Choisir` passent à gauche des mini-échiquiers pour maximiser leur taille.
        - **Encarts pédagogiques unifiés (`.learning-callout`)** : Rendu graphique harmonieux pour les conseils d'entraîneurs (jaune), les indices (bleu), les descriptions (indigo) et les explications (vert/rouge).
        - **Palettes de pièces tactiles** : Boutons de 44x44px avec suppression automatique du damier de fond sous les pièces SVG isolées.
      - **Exercices 100 Commandements (Type 1)** :
        - Consigne globale par défaut (« Sélectionne la bonne réponse. »), personnalisable dans l'éditeur et surchargeable par diagramme/QCM.
        - Progression carte par carte avec questions QCM textuelles et choix multiples interactifs.
      - **Exercices Pop'Echecs (Type 2)** :
        - Consigne globale par défaut (« Place la pièce sur la meilleure case. »), surchargeable au niveau de chaque diagramme.
        - **Indicateur de pièce à placer** : Affichage sous l'échiquier d'un badge interactif (`ion-chip` + `ion-avatar`) présentant l'icône SVG du jeu de pièces actif et l'intitulé complet accordé (ex. *« Dame blanche »*, *« Fou noir »*, *« Pion blanc »*).
        - Série de 4 diagrammes avec masquage des annotations/formes de solution initiales pendant la phase de réflexion, **à l'exception du cercle jaune optionnel** entourant la pièce d'étude (qui reste visible pour guider l'analyse de situation).
        - Clic sur la case cible : placement de la pièce, validation instantanée, révélation des flèches/formes du diagramme complet.
        - Retrait automatique avec feedback rouge en cas d'erreur de case et rétablissement rigoureux de l'échiquier de départ (préservant intactes toutes les pièces existantes).
      - **Exercices ABCDaire Tactique (Type 3)** :
        - Consigne globale par défaut (« Trouve le meilleur coup. »), avec possibilité de définir une consigne spécifique pour chaque Mini-PGN.
        - Série de 4 Mini-PGN contenant 1 ou plusieurs coups (attaque, défense, mat, gain matériel).
        - Orientation automatique de l'échiquier selon le trait de la position initiale (Blancs ou Noirs en bas).
        - Masquage des flèches et formes tactiques pendant la recherche et le jeu du coup, **avec maintien visible du cercle jaune** sur la pièce d'étude si défini par l'entraîneur à la racine du PGN.
        - Déplacement direct sur l'échiquier du meilleur coup attendu :
        - En cas de mauvais coup : annulation immédiate, maintien du repère jaune et possibilité de réessayer sans limite.
        - En cas de bon coup : si l'exercice comporte des coups intermédiaires, l'ordinateur joue sa réplique scriptée (délai de 500ms) et l'apprenant rejoue jusqu'au coup final.
        - Révélation & Relecture PGN : à l'issue de la variante réussie, les commandes de navigation PGN pas-à-pas sont débloquées (Début, Précédent, Suivant) avec affichage des commentaires et des shapes (cases et flèches de l'entraîneur), sans bouton d'avance rapide à la fin afin de garantir la lecture pas-à-pas des explications. Les boutons *Début* et *Précédent* sont automatiquement grisés/désactivés (`disabled`) sur la position initiale, et le bouton *Suivant* est désactivé une fois parvenu au dernier coup. Le bouton *Carte suivante* ou *Terminer l'exercice* du pied de carte (`SeriesCardFooter`) reste inactif (grisé) jusqu'à ce que l'apprenant ait fait défiler tous les coups du PGN jusqu'au dernier. Sur la dernière carte, la victoire (`🎉 Exercice réussi !` et pluie de confettis) est fêtée uniquement à la fin du PGN d'explication et non dès la résolution de la dernière interrogation tactique.
      - **Exercices La Partie dont tu es le Héros (Type 4)** :
        - Saisie simplifiée d'une étude PGN complète dans le CMS auteur (partie commentée avec flèches et variantes), avec consigne par défaut *« Joue comme un champion ! »*.
        - Découpage dynamique côté client en étapes séquentielles : défilement PGN commenté pas-à-pas (boutons Début, Précédent, Suivant avec désactivation contextuelle au début et à la fin de la séquence, sans saut direct à la fin pour garantir l'assimilation des coups et commentaires, et surbrillance du dernier coup joué) et étapes interactives sur l'échiquier (avec surbrillance du coup adverse précédent).
        - Moments de décision identifiés par la présence de variantes PGN **et** d'au moins 3 flèches indicatrices `[%cal ...]` de couleurs distinctes ayant chacune une pièce sur leur case d'origine (les variantes explicatives sans flèches valides restent en défilement PGN normal).
        - Sélection interactive du coup directement sur l'échiquier :
          - Choix d'une variante : feedback rouge dans le pied de carte avec l'explication spécifique du mauvais coup rédigée par l'auteur, puis réinitialisation de l'échiquier.
          - Coup hors propositions : avertissement et réinitialisation de l'échiquier.
          - Choix du coup principal : feedback vert avec l'explication du bon coup et déblocage de l'étape suivante.
        - Reprise de la séquence PGN suivante directement sur la position résultante (un demi-coup plus tard) avec restitution du commentaire et des formes du coup validé.
        - Bulle de commentaires PGN ergonomique : affichage propre des retours à la ligne (`pre-line`) pour préserver les listes pédagogiques, hauteur adaptative à la longueur du texte sans défilement interne (l'écran entier défile si nécessaire sur mobile).
        - Progression fluide avec `ContentHeader` et `SeriesCardFooter` jusqu'au coup final de la partie et validation de la progression. Lorsque la partie se poursuit après le dernier choix, la séquence PGN finale exige de visionner l'intégralité des coups jusqu'au terme de la partie pour afficher `🎉 Exercice réussi !` et déclencher la célébration.
      - **Exercices Posi'Plan (Type 5)** :
        - Saisie d'une étude PGN complète dans le CMS auteur (partie avec choix initial, variantes explorables et commentaires).
        - **Choix Initial & Exploration des Variantes** :
          - Dès la position initiale, présentation d'un choix clé parmi 3 options : le coup principal et deux variantes alternatives.
          - L'échiquier affiche la position de départ (FEN) ainsi que les flèches et formes d'annotation initiales (`[%cal]`, `[%csl]`), sans panneau latéral de 3 boutons : l'apprenant joue directement son coup sur l'échiquier.
          - Si l'apprenant joue une variante alternative sur l'échiquier : bascule en mode exploration de la variante avec boutons de navigation PGN (*Début*, *Précédent*, *Suivant*), surbrillance du dernier coup, restitution des flèches et commentaires du coup courant, et bouton d'action proéminent **« ⬅️ Retourner au choix initial »** pour réexaminer la position de départ.
          - Si l'apprenant joue un coup hors propositions : avertissement et réinitialisation de l'échiquier.
        - **Déroulement de la Branche Principale** :
          - Dès le bon plan initial sélectionné, l'étape est validée dans le `SeriesCardFooter` (feedback vert) et l'apprenant avance sur la branche principale.
          - Enchaînement séquentiel des réponses adverses et des étapes QCM sur les décisions clés suivantes (avec surbrillance du dernier coup joué en navigation PGN et à l'entrée de chaque QCM), avec jeu direct du coup sur l'échiquier sans affichage des 3 boutons de choix :
            - Les mauvais choix prévus dans le PGN affichent l'explication spécifique dans la zone de feedback rouge du `SeriesCardFooter` puis réinitialisent la position sur l'échiquier.
            - Un coup hors propositions affiche un avertissement puis réinitialise l'échiquier.
            - Le bon coup valide l'étape dans le `SeriesCardFooter` (feedback vert) et permet de passer aux coups suivants.
          - Au terme du dernier coup de la ligne principale, restitution du commentaire explicatif final et validation de l'exercice avec célébration confettis.
        - Intégration complète et harmonisée de `ContentHeader` (titre, type, consigne contextuelle, badge d'étape) et `SeriesCardFooter` (feedback vert/rouge, bouton *« Étape suivante »* et validation finale).
      - **Exercices Associ'Plan (Type 6)** :
        - Saisie simplifiée dans le CMS de 4 PGNs purs : chaque PGN porte sa FEN de départ `[FEN "..."]`, ses annotations graphiques `[%csl]/[%cal]` et sa description pédagogique dans son commentaire initial `{ ... }`.
        - Déroulement séquentiel par élimination sur les **Plans A, B, C et D** avec `ContentHeader` et `SeriesCardFooter` :
          - **Plans A, B et C (Choix par élimination + PGN)** : La description du plan courant est affichée à gauche et les diagrammes restants (4, puis 3, puis 2) sont empilés à droite. L'apprenant clique sur le diagramme correspondant : en cas d'erreur, un message l'invite à réessayer ; en cas de bon choix, le `PgnViewer` du plan s'ouvre immédiatement pour en dérouler tous les coups avant de passer au plan suivant.
          - **Plan D (Prise de connaissance + PGN)** : Une fois les trois premiers plans associés et visionnés, la description du Plan D et son unique échiquier restant sont affichés pour prise de connaissance (avec zoom tactile possible), puis l'apprenant clique sur *« Dérouler le Plan D »* pour en visionner le PGN jusqu'au bout.
          - La validation complète de l'exercice, le calcul du temps passé et la célébration confettis ont lieu à l'issue du PGN du Plan D.
      - **Exercices La Marche du Héros (Type 7)** :
        - Saisie simplifiée de 3 ou 5 séries de parties d'échecs (modes 3x5 ou 5x3) avec détection automatique de l'orientation et prévisualisation interactive.
        - Parcours itératif et progressif par série avec `ContentHeader` et `SeriesCardFooter` :
          - **Étape 1 (Sélection / Tri de la série en grille 2 colonnes)** : Présentation des diagrammes restants dans la banque sous forme d'une grille à 2 colonnes divisant la hauteur de défilement par deux (avec surbrillance du dernier coup menant à chaque diagramme). Chaque position peut être agrandie en plein écran par appui prolongé (500ms) ou clic droit. L'apprenant sélectionne par un clic le nombre requis de diagrammes ($N = 5$ ou $3$). Le décompte des cartes sélectionnées et restantes s'affiche en direct dans l'indication d'attente du `SeriesCardFooter` fixe et immobile. Dès l'atteinte des $N$ cartes, la cohérence de la série est vérifiée : si elles appartiennent à la même partie, le feedback vert s'affiche et le bouton *« Classer la série »* se débloque. Sinon, une indication rouge invite à désélectionner une position erronée.
          - **Étape 2 (Ordre chronologique en grille 2 colonnes par glisser-déposer)** : Présentation des cartes de la série sous forme d'une grille compacte à 2 colonnes où l'ensemble des diagrammes ($N = 5$ ou $3$) reste visible à l'écran sans défilement sur smartphone en mode portrait (avec surbrillance du dernier coup sur chaque carte). L'ordre chronologique de 1 à $N$ est ajusté par glisser-déposer (*drag & drop* tactile et souris) : la tuile saisie flotte sous le doigt/curseur avec son numéro cible en direct tandis que les autres cartes se décalent en temps réel autour d'un emplacement fantôme en pointillés (y compris avant la 1ʳᵉ tuile). Dès que la chronologie est exacte, le bouton *« Coup suivant »* s'active dans le footer. Pour la dernière série, cette étape démarre directement avec les cartes restantes.
          - **Étape 3 (Coup suivant & Replay explicatif)** : Résolution interactive du coup décisif sur grand échiquier via `PuzzleViewer` (aucune shape n'est affichée au départ ni en cas de mauvais coup). Une fois le coup décisif trouvé, le plateau bascule automatiquement après `600 ms` en mode lecture seule pour rejouer le mini-PGN complet depuis la position initiale à raison d'un ply par seconde (`1000 ms`) avec les shapes explicatives de chaque ply. Le passage à la série suivante (ou la célébration confettis et le passage à l'exercice suivant sur la dernière série) est débloqué dès la fin du premier passage complet de l'animation.
      - **Exercices Parkour (Type 9)** :
        - Série de **3 parkours tactiques séquentiels** avec consignes contextuelles, en-tête unifié `ContentHeader` et pied fixe `SeriesCardFooter`.
        - Chaque parkour est configuré avec sa propre position FEN, sa couleur de jeu, sa case de départ (cercle bleu), sa case cible d'arrivée (cercle vert), ses obstacles/pièges (cercles rouges) et sa variante de règles (avec interdiction commune de se déplacer sur une case déjà occupée, alliée ou adverse, dans toutes les variantes hors `pacman`) :
          - **Variante Standard (`standard`)** : Déplacer la pièce jusqu'à la case d'arrivée cible en évitant de s'arrêter sur les cases interdites (rouges). À l'affichage initial, les flèches indicatrices et l'éventuelle pièce d'arrivée sont masquées et ne sont révélées qu'une fois le parkour résolu.
          - **Variante Pacman / Gourmand (`pacman`)** : Obligation de capturer l'intégralité des pièces adverses disséminées sur l'échiquier avant de rejoindre la case d'arrivée verte.
          - **Variante Pas vu, pas pris / Furtif (`stealth`)** : Atteindre la case cible sans jamais s'arrêter sur une case contrôlée/attaquée par les pièces adverses (les éventuels cercles rouges ne sont pas considérés comme des cases piégées). À l'affichage initial, les flèches indicatrices, les cercles rouges et la pièce sur la case d'arrivée sont masqués jusqu'à la résolution, puis révélés une fois la solution trouvée.
            - **Parkour en Boucle Fermée (Tour complet d'une pièce)** : Si seul le cercle bleu de départ est configuré (ou si départ = arrivée), le moteur active le mode boucle (*Winding Number*). L'exercice est validé lorsque l'apprenant effectue un tour complet ($\ge 360^\circ$ en cumul angulaire autour de la pièce adverse et passage par les 4 quadrants) sans jamais poser le pied sur une case attaquée et revient sur sa case de départ. Les allers-retours frauduleux sont automatiquement rejetés.
          - **Variante Traces / Déduction de Pièce (`traces`)** : Présentation d'un échiquier sans pièce avec uniquement les cercles de traces (`shapes`). L'apprenant doit déduire quelle pièce blanche (parmi Roi, Dame, Tour, Fou, Cavalier, Pion) a effectué ce déplacement. Dès la bonne pièce sélectionnée dans la palette dédiée, la position complète avec la pièce est révélée sur sa case finale et l'étape est validée.
          - **Variante Développement (`developpement`)** : Variante de `stealth` à destination cachée. L'apprenant doit déplacer sa pièce vers la bonne case de développement déduite de la consigne sans jamais passer par une case attaquée par l'adversaire (les éventuels cercles rouges ne sont pas considérés comme des cases piégées). La case cible (cercle vert ou cercle bleu cible), les cercles rouges et les flèches indicatrices sont masqués au départ (compatible à la fois avec le format standard cercle bleu de départ + cercle vert d'arrivée et le format alternatif cercle bleu seul sur la cible) et sont révélés dès l'atteinte de la destination par n'importe quel chemin légal.
        - **Architecture de Variantes Extensible** : Moteur de règles modulaire (`parcoursVariants.ts`) permettant l'ajout aisé de nouvelles variantes de jeu.
        - **Ergonomie Mobile & Scaffold** : Retours d'erreurs et de succès intégrés en temps réel dans le `SeriesCardFooter` fixe, indications d'attente dynamiques selon la variante, verrouillage/déblocage fluide du bouton *« Parkour suivant »* et célébration festive confettis sur le 3ᵉ parkour.
      - **Exercices Qui-suis-je ? (Type 12)** :
        - Déroulement structuré en **série de 6 cartes** sous une consigne commune avec `ContentHeader` (titre, consigne générale, badge `Carte X / 6`) et pied fixe `SeriesCardFooter`.
        - Chaque carte affiche des indices et affirmations pédagogiques (avec gestion propre des retours à la ligne).
        - **Variante Pièces (`pieces`)** :
          - Présentation d'une palette tactile des 6 pièces blanches (Roi, Dame, Tour, Fou, Cavalier, Pion).
          - L'apprenant déduit et sélectionne la pièce blanche correspondante.
          - Dès la bonne pièce touchée, un feedback de validation s'affiche et le passage à la carte suivante est débloqué.
        - **Variante Cases (`cases`)** :
          - Présentation d'un échiquier vide interactif.
          - L'apprenant touche la case de l'échiquier déduite des indices.
          - Dès la bonne case touchée, un cercle vert s'affiche sur la case cible avec feedback de succès et déblocage du passage à la carte suivante.
      - **Exercices Ouvre'boîte (Type 13)** :
        - Déroulement en **série de mini-situations** (jusqu'à 6 cartes, avec détection et adaptation dynamique du nombre total de cartes configurées) avec `ContentHeader` (titre, consigne générale par défaut *« Trouve le bon coup ! »*, badge `Carte X / Total`) et pied fixe `SeriesCardFooter`.
        - Saisie auteur sous forme de Mini-PGN (position de départ FEN avec flèches indicatrices `[%cal ...]`, branche principale comme coup gagnant avec son explication, et variantes alternatives comme mauvais coups avec leurs explications d'erreur).
        - **Interaction Directe sur l'Échiquier** :
          - L'apprenant **touche/glisse directement la pièce sur l'échiquier** pour jouer le coup choisi parmi les propositions indiquées par les flèches.
        - **Panneau Pédagogique Détaillé** :
          - En cas de mauvais coup, l'échiquier se repositionne avec avertissement et l'explication complète d'erreur s'affiche sous l'échiquier (`LearningFeedbackCallout`) afin que l'élève puisse comprendre son erreur à son propre rythme avant de tenter un autre coup.
          - En cas de bon coup, celui-ci est validé sur l'échiquier et l'encart d'explication de succès (`LearningFeedbackCallout`) s'affiche avec un confort de lecture optimal sans défilement vertical inutile.
          - L'avancement vers la carte suivante s'effectue au rythme de l'élève via le bouton fixe du `SeriesCardFooter`.
      - **Exercices Cap ou pas Cap ? (Type 14)** :
        - Déroulement en **série de 5 mini-situations** sous une consigne commune avec `ContentHeader` (titre, consigne générale, badge `Carte X / 5`) et pied fixe `SeriesCardFooter`.
        - Saisie auteur en 5 Mini-PGN (position de départ FEN ou coup tactique à analyser, avec flèches/cercles pédagogiques).
        - **Variante QCM Multiple (`qcm_multiple`)** :
          - Présentation de la liste d'affirmations définies pour la série sous l'échiquier.
          - Chaque affirmation dispose d'un **groupe de boutons de choix tactiles** configurables (par défaut : OUI vert et NON rouge, ou choix personnalisés tels que `0`, `1`, `2`, `3`).
          - L'échiquier maintient visible le repère visuel d'observation (cercle jaune `[%csl Y...]` sur la pièce d'étude ciblée par l'énoncé) tout en masquant les flèches et annotations de solution. Dès que toutes les affirmations sont complétées avec la combinaison exacte, les shapes de l'entraîneur (flèches, attaques, défenses) sont révélées sur l'échiquier, le feedback vert s'affiche et le bouton *« Carte suivante »* s'active.
        - **Variante QCM Oui/Non / QCM Simple (`qcm_oui_non`) & QCM Multiple (`qcm_multiple`)** :
          - Une question commune affichée au-dessus d'un groupe de boutons de choix tactiles (par défaut OUI / NON, ou choix personnalisés tels que `BLANC`, `NOIR`, `ÉGALE`).
          - Si le mini-PGN comporte un coup initial, celui-ci s'anime de façon différée sur l'échiquier pour situer l'action à évaluer (ou reste statique en FEN pure si le PGN ne contient aucun coup). Le cercle jaune d'observation est maintenu visible (`[%csl Y...]`) et les annotations visuelles de solution (flèches `[%cal]`) restent masquées pendant la réflexion.
          - **Explication Pédagogique & Substitution Zero-Scroll Mobile** : Dès la bonne réponse sélectionnée, les shapes de l'entraîneur sont révélées sur l'échiquier. Si le mini-PGN comporte un commentaire d'analyse de situation (ou `move_explication`), celui-ci s'affiche dans un encart pédagogique vert unifié (`LearningFeedbackCallout`) qui se substitue automatiquement à la zone de boutons/choix, garantissant un confort de lecture immédiat sans aucun défilement vertical sur mobile. Le bouton *« Carte suivante »* se débloque en bas d'écran.
        - **Variante Move (`move`)** :
          - Résolution du coup attendu directement sur l'échiquier interactif avec révélation des annotations et validation de l'étape.
          - **Mode Multi-coups** : Si le PGN contient des variantes de coups multiples (ex: *Quels sont les échecs possibles ?*), l'apprenant doit trouver l'ensemble des coups légaux valides. Un badge affiche la progression (`Trouvés : X / Total`), les pastilles des coups découverts s'affichent au fur et à mesure en notation française (ex: `Cf3`, `Fxb5+`, `Dd1`), l'échiquier se réinitialise après chaque coup trouvé, et la carte se valide avec le message récapitulatif dès que tous les coups ont été découverts.
        - **Variante Notation (`notation`)** :
          - Présentation de la position FEN sur l'échiquier en lecture seule (non interactif).
          - Sous l'échiquier, affichage d'une ligne pour chaque pièce présente avec son icône graphique thématisée selon sa couleur (blanche/noire) et son libellé (ex: *Tour blanche*, *Dame noire*, *Pion blanc*).
          - L'apprenant saisit la notation française exacte de chaque pièce (ex: `Tc2`, `Dd4`, `c3`, `Re1`).
          - La saisie exige une casse exacte (initiale majuscule pour les pièces, minuscules pour les cases et les pions sans lettre), valide en temps réel chaque case avec indicateur visuel (✓ vert / ✗ rouge) et accepte l'ordre interchangeable pour les pièces multiples de même nature (ex: 2 cavaliers).
          - Dès que toutes les pièces ont leurs coordonnées exactes, la carte est validée et le bouton *« Carte suivante »* s'active.
        - **Variante Clic / Sélection (`clic`)** :
          - L'apprenant sélectionne ou désélectionne les pièces et cases directement en les touchant sur l'échiquier (ajout/retrait d'un cercle rouge).
          - **Repère d'observation exclusif (cercle jaune)** : Seuls les cercles jaunes/oranges (`[%csl Y...]`) sont maintenus visibles sur l'échiquier pendant la réflexion en tant que repère visuel d'observation. Toutes les autres couleurs de cercles (`R` rouge, `G` vert, `B` bleu, etc.) sont masquées pendant la réflexion et constituent les cibles que l'élève doit découvrir et cliquer (permettant à l'entraîneur d'utiliser différentes couleurs dans son PGN pour différencier les camps ou les types d'attaques/défenses).
          - **Sous-mode Cibles (`cibles`)** : L'apprenant doit entourer les pièces ou cases précises ciblées par l'exercice (pièces non protégées, attaques ou défenses du coup joué).
        - **Sous-mode Prises possibles puis Meilleur coup (`prises_meilleur_coup`)** :
          - *Convention PGN :* Cercle vert = prise possible et meilleur coup / Cercles rouges = autres prises possibles.
          - *Étape 1 (Clic) :* L'apprenant identifie et entoure toutes les prises possibles des deux camps (cercles rouges et vert).
          - *Étape 2 (Move) :* L'échiquier s'active et l'apprenant joue la meilleure prise sur l'échiquier (la cible verte). La carte est validée dès le bon coup joué et révèle l'ensemble des flèches et cercles explicatifs.
        - **Sous-mode Différentiel de matériel (`materiel`)** : L'apprenant entoure n'importe quelle pièce excédentaire du camp concerné pour désigner l'avantage matériel. Si le matériel est égal entre les deux camps, un bouton *« ⚖️ Pas de différence de matériel »* permet de valider la position d'un simple toucher.
        - **Variante Reconstitution / Setup (`setup`)** :
          - **Sous-mode Mémorisation (`memoire`)** : L'apprenant étudie la position initiale sur l'échiquier puis clique sur *« J'ai mémorisé ! »*. La carte se retourne sur un échiquier vierge accompagné d'une palette de 12 pièces (blanches et noires) et d'un outil gomme pour replacer les pièces de mémoire. Un bouton *« 👁️ Revoir la position »* permet de consulter à nouveau la position sans pénalité (les pièces déjà reconstituées sont intégralement conservées lors du retour à la reconstitution via *« Reprendre la reconstitution »*), et un bloc *Conseil de l'entraîneur* s'affiche pour guider la réflexion.
          - **Sous-mode Description textuelle (`texte`)** : L'apprenant dispose d'un échiquier vierge et de la palette de pièces pour replacer fidèlement la position décrite textuellement en notation française.
          - Dès que la position posée correspond à la FEN cible, la carte est validée.
      - **Vidéos Pédagogiques FFE / Entraîneurs (`roi_video`)** :
        - Intégration de vidéos officielles issues de la Fédération (École d'Échecs à la Française) ou de vidéos spécifiques recommandées par les entraîneurs (ouvertures, tactiques).
        - **En-tête et Pied Unifiés** : En-tête `ContentHeader` compact (Type « Vidéo ») et pied de page fixe `SeriesCardFooter` (sans zone de feedback inutile).
        - **Lecteur optimisé & Plein écran / Paysage Universel (iOS & Android)** : 
          - Lecteur YouTube responsive 16:9 sans distraction (`enablejsapi=1&playsinline=1`).
          - **Option 1 (Plein écran Hybride & Pseudo-Fullscreen iOS)** : Le bouton « Plein écran / Paysage » utilise l'API Fullscreen native sur Android/Desktop et active un mode *Pseudo-Fullscreen* immersif en CSS (`fixed`, 100vw / 100vh, fond noir et `z-index` supérieur) sur iPhone/Safari où l'API Fullscreen sur élément DOM est absente. Un bouton flottant semi-transparent « Quitter » dans la safe area permet de quitter l'immersion à tout moment.
          - **Option 2 (Bascule Automatique en Paysage)** : Dès que l'apprenant tourne son smartphone à l'horizontale (mode paysage), le lecteur passe automatiquement en immersion plein écran à 100% sans être masqué par l'en-tête ni par `SeriesCardFooter`. Le retour en mode portrait rétablit la disposition normale et les boutons de validation.
        - **Suivi Dynamique & Validation au Seuil de 95%** :
          - L'avancement est mesuré en temps réel en arrière-plan sans encombrer l'écran.
          - Le bouton d'action dans le footer fixe (`SeriesCardFooter`) affiche le pourcentage en direct (`Valider (X% / 95%)`) et reste verrouillé tant que l'élève n'a pas visionné au moins 95% de la vidéo ou atteint son terme.
          - Dès le seuil atteint, le bouton s'active en vert vif (« Valider la vidéo »).
          - Au clic sur « Valider la vidéo », la célébration confettis s'anime et les boutons de navigation (« Cours » et « Terminer le cours » ou « Élément suivant ») apparaissent.
          - Si une vidéo a déjà été validée par le passé, elle s'ouvre directement avec ses boutons de navigation prêts sans rejouer de confettis intempestifs.
      - **Leçons Pédagogiques de Cours (`roi_lecon`)** :
        - Présentation unifiée sous forme d'une carte unique (`1 / 1`) avec `ContentHeader` compact (Type « Leçon », sans sous-panneau redondant).
        - Lecture et hydratation interactive des diagrammes FEN/blocs `roi/diagramme` (avec orientation et tracés `shapes` extraits depuis `data-shapes` ou `data-wp-context`) et visualisateurs PGN au fil du texte.
        - **Validation au seuil de défilement (95%)** : Le bouton de validation du footer fixe `SeriesCardFooter` (sans zone de feedback) reste inactif tant que l'élève n'a pas fait défiler au moins 95% du contenu de la leçon (ou débloqué d'emblée si le document est court et ne nécessite pas d'ascenseur).
        - Dès la validation, la célébration confettis se déclenche et permet d'enchaîner directement vers la suite du cours.
      - **Navigation en Série & Fin de Contenu (`SeriesCardFooter`)** : Ancré de manière fixe et permanente au bas de l'écran (Scaffold mobile) sous le pouce de l'utilisateur dès la première carte (portail persistant et téléportation sécurisée), le footer intègre le badge d'étape (`Carte X / Y`, `Étape 1 / 1` ou `Leçon 1 / 1`), la zone de feedback masquable (inactive pour les vidéos et leçons), un texte d'indication centré tant que l'étape n'est pas résolue, un bouton **RAZ** à droite sur les exercices à manipulation de plateau ou d'ordre (*Parkour*, *Class'échecs* et variantes interactives sur échiquier de *Cap ou pas Cap ?*) pour revenir à l'état initial de l'étape courante sans perdre les étapes précédentes, et le bouton d'avancement débloqué dès la validation de la position (avec support du verrouillage temporaire `disabled` pour imposer la lecture intégrale des explications ou le seuil de 95%). Il respecte scrupuleusement la marge de sécurité basse des smartphones (Home Indicator iOS/Android) pour un confort tactile absolu. La zone de contenu centrale défile en toute fluidité avec un dégagement inférieur automatique (`.has-series-footer`) permettant à l'utilisateur d'amener facilement toutes les questions et les boutons OUI/NON bien au-dessus du footer fixe. Dès la dernière étape résolue, le footer se métamorphose sur place pour proposer le bouton *« Cours »* et le bouton *« Élément suivant »* (ou *« Terminer le cours »*) animé d'une pulsation lumineuse douce, accompagné d'une double gerbe de confettis festifs (`canvas-confetti`) et d'une vibration haptique sur smartphone, pour une ergonomie sans défilement superflu.
      - **Chronométrage & Validation finale** : Mesure en temps réel du temps passé sur la leçon, vidéo ou exercice, puis transmission atomique de la durée (`time_spent`) lors de la validation de la réussite dans la progression de l'adhérent. L'enregistrement de la validation s'exécute immédiatement dès le déclenchement des confettis (avec synchronisation et attente de la promesse lors des navigations), garantissant le déblocage instantané de l'élément suivant dans la playlist de cours.

2. **Partie d'Échecs & Échiquier ♟️** :
   - Accessible librement à tous les visiteurs et adhérents.
   - **Disposition responsive Paysage (iPad & Tablettes)** : L'échiquier et les panneaux de commandes / historique se placent automatiquement côte à côte sur toute la largeur disponible avec un centrage vertical optimal.
   - **Mode 1 Joueur (vs Stockfish 19)** :
     - Choix de la couleur (Blancs, Noirs ou Aléatoire).
     - Choix du niveau Elo de 1320 à 3190 (mémorisé pour les prochaines parties).
     - **Mode Coach Bienveillant Natif (`eg-chessboard` 1.8.5)** :
       - Option activable / désactivable dans les paramètres de la partie (`StockfishConfig.coachMode`, mémorisée localement) avec indicateur interactif `🎓 Coach ℹ️` dans la barre d'information. Cliquer sur le badge ouvre la modale didactique « Légende du Coach » détaillant les 7 évaluations de coups (`!!`, `!`, `!?`, `?!`, `?`, `??`, `□`) et les alertes tactiques (`pin`, `undefended`, `checkable`, `trapped`) avec leurs pastilles vectorielles authentiques.
       - **Fluidité continue, Suggestions MultiPV & Immunité Intelligente** : Appréciation visuelle sur la case d'arrivée (`!`) sans aucun clic de confirmation rébarbatif, laissant Stockfish répondre à son rythme naturel. L'aide (`💡 Aide`) calcule jusqu'à 3 coups (`multiPv: 3`) filtrés à 50 centipions (`maxScoreDiffCp: 50`) et trace les flèches correspondantes (**1er = Vert**, **2e = Bleu**, **3e = Jaune**) en préservant les formes et glyphes déjà présents sur le plateau (maintien natif assuré par `eg-chessboard` lors des sélections/désélections de pièces). Jouer n'importe lequel des coups suggérés (`lastSuggestedMoves`) ou un coup mettant fin à la partie (échec et mat, pat, nulle) bénéficie d'une immunité automatique et ne déclenche jamais de fausse alerte de gaffe.
       - **Interruption conditionnelle sur Pièce en prise (`hanging_piece`) ou Échange défavorable (`bad_trade`)** : Dès qu'une vulnérabilité tactique majeure est commise (`@coach-alert`), Stockfish est mis en pause douce par `eg-chessboard` (sans détruire le Web Worker) pour éviter une capture brutale immédiate.
       - **Bandeau didactique interactif** : Propose deux choix instantanés en 1 clic :
         - `[ 🔄 Reprendre ]` : Appelle `boardApi.coachUndo()` pour annuler le demi-coup du joueur et nettoyer les glyphes d'alerte (incrémente le compteur « Oups »). Lorsqu'un nouveau coup est joué ensuite, il devient automatiquement la ligne principale (mainline) tandis que le coup annulé est conservé en sous-variante PGN (`( 2. Qh5 )`).
         - `[ ⏩ Continuer ]` : Appelle `boardApi.coachProceed()` pour lever la pause et laisser Stockfish jouer immédiatement sa réplique.
       - **Persistance des glyphes** : Les badges d'évaluation et alertes tactiques restent affichés jusqu'au début du coup suivant de l'adhérent pour faciliter la compréhension cause-à-effet.
     - Temps de réflexion et limitation fine en nœuds déterministes selon l'Elo (`getNodesForElo`).
     - Indicateur dynamique de réflexion de l'ordinateur en direct.
     - **Surbrillance du dernier coup joué (`highlightLastMove`)** : Maintien continu de la surbrillance des cases de départ et d'arrivée (`.last-move`) aussi bien pour les coups du joueur que pour les répliques de l'ordinateur, offrant un repère visuel immédiat lors des transitions tactiques.
     - Demande de conseil dynamique MultiPV en cours de partie à pleine puissance 3500+ Elo même en mode 2 joueurs (`core.requestHint({ multiPv: 3, movetime: 1500, maxScoreDiffCp: 50, drawArrows: true })`).
     - Démarrage automatique de Stockfish dès l'initialisation de `BoardCore` sans `diagram` (y compris lorsque Stockfish joue les Blancs, sans appel redondant à `newGame()` au montage), normalisation UCI des roques via `normalizeCastlingUci` et exposition de `drawCircle()` compatible avec les glyphes tactiques/Coach actifs.
     - Réinitialisation propre de la partie et purge UCI (`core.newGame()`) sans détruire le Web Worker.
     - **Panneau d'actions dynamique épuré (`PlayActionsPanel.vue`) & Tiroir de Réglages (`PlaySettingsModal.vue`)** :
       - *Tiroir Nouvelle Partie (`PlaySettingsModal.vue`)* : Hauteur d'ouverture adaptée (`breakpoint: 0.6`) et bouton d'action principal « Jouer » intégré en haut à droite de la barre d'outils (standard iOS avec bouton « Annuler » à gauche), affichant l'intégralité du formulaire sans nécessiter de défilement ou d'étirement du tiroir.
       - *En cours de partie (`!isGameOver`, dès le lancement à `ply = 0` et jusqu'à la fin de partie)* : Les contrôles de jeu sont immédiatement disponibles sous l'échiquier. Aucun bouton de nouvelle partie n'est proposé afin de respecter l'arbitrage officiel (la partie en cours doit être formellement conclue par mat, nulle ou abandon avant de pouvoir en démarrer une autre) :
         - `[ 🔄 Oups ]` (1ère position, tous modes) : Désactivé au coup initial (`ply = 0`), puis actif dès qu'un coup a été joué pour parer aux erreurs de manipulation (missclicks).
         - `[ 💡 Aide ]` (2ème position, mode Coach uniquement) : Demande d'un conseil tactique Stockfish, activable dès l'ouverture. Strictement réservé au mode Coach avec purge automatique des flèches lors du passage en mode normal.
         - `[ ⚖️ Nulle ]` (3ème position) : Proposition de partie nulle arbitrée par Stockfish (`core.offerDraw()`, acceptée si $\ge 20$ coups et score $\le +0.30$ pion, sinon toast explicatif) ou soumise à acceptation en mode 2 joueurs.
         - `[ 🏳️ Abandon ]` (4ème position) : Abandon formel avec dialogue de confirmation avant enregistrement et clôture de partie.
       - *En fin de partie (`isGameOver`)* : Seuls deux boutons sont affichés : `[ ⚙️ Nouveau ]` (ouvre le tiroir de réglages pour lancer une nouvelle partie) et `[ 📊 Analyse ]`.
       - *Reprise de partie* : Si une partie rechargée était déjà terminée, le plateau est immédiatement verrouillé en lecture seule (`viewOnly = true`) et seuls `[Nouveau]` et `[Analyse]` sont disponibles. Si la partie était en cours lors d'un changement d'écran ou retour arrière, la position active au dernier coup joué est fidèlement restaurée (sortie immédiate du mode historique `stopViewingHistory`), les pièces et cases surbrillant le coup précédent restent intactes, et la réflexion du moteur Stockfish est automatiquement relancée si c'était son tour de jouer.
     - **Enregistrement et synchronisation automatique vers ROI (`/roi/v1/games`)** :
       - Transmission systématique des parties terminées (mat, nulle, pat).
       - **Exclusion stricte du Mode Coach** : Les parties disputées avec l'assistance du Coach ne sont jamais transmises à l'API REST ni enregistrées dans la file d'attente hors ligne, afin de préserver l'intégrité des statistiques officielles des adhérents.
       - Transmission des abandons uniquement si la partie a atteint au moins 30 demi-coups (15 coups complets).
       - Transmission ciblée selon l'identité active via l'en-tête `X-Selected-Identity` : adhérent (`member_id > 0`) et administrateur (`member_id = 0`), exclusion des profils non connectés et des responsables légaux (parents).
       - Sauvegarde locale hors ligne (`dame_pending_games`) avec synchronisation automatique dès le rétablissement du réseau ou à l'arrivée sur l'écran de jeu, assortie d'une purge automatique des rejets client définitifs (codes HTTP 4xx hors 408/429) pour prévenir toute boucle de requêtes invalides.
   - **Mode 2 Joueurs (Pass & Play)** :
     - Jeu local sur le même écran pour deux joueurs humains, moteur d'analyse IA désactivé.
   - **Analyse & Revue de Partie (Stockfish 19 - `AnalysisPage.vue`)** :
     - **Affichage Responsive Dual-Mode** :
       - *Sur Mobile (portrait & paysage, `height < 560px` ou `width < 768px`)* : Échiquier avec barre d'évaluation en tête, corps de page scrollable verticalement (aucun basculement en 2 colonnes lors de la rotation paysage sur smartphone).
       - *Sur Tablette Paysage & Ordinateur (`min-height: 560px`)* : Affichage ergonomique en 2 colonnes côte-à-côte (échiquier carré 1:1 et barre d'évaluation à gauche, commandes, carte de bilan et liste des coups à droite).
     - **Éval direct (Évaluation continue)** : Calcul continu Stockfish (`infinite: true`) avec barre d'évaluation verticale dynamique, score numérique (+1.2, -0.8, #M2), variante principale calculée (PV) et flèche verte du meilleur coup sur l'échiquier, avec synchronisation immédiate sans nécessiter de redimensionnement de fenêtre.
     - **Conseil Multi-Coups (Hint MultiPV)** : Demande ponctuelle des meilleurs coups calculés à pleine puissance (`core.requestHint({ multiPv: 3, movetime: 1500, maxScoreDiffCp: 50, drawArrows: true })`) avec tracé des flèches colorées selon le rang (`green`, `blue`, `yellow`) en préservant les formes existantes (`core.drawMoves(..., true)`) et retour textuel classé avec notation SAN et cases (ex: *« Conseil Stockfish : 1. e4 (E2 ➔ E4) • 2. d4 (D2 ➔ D4) »*). Gestion explicite de la fin de partie invitant à reculer sur un coup antérieur si la partie est terminée sur la position affichée.
     - **Bilan (Revue de partie autonome & navigation didactique)** :
      - *Calcul optimisé* : Analyse à `depth: 12` avec jauge de progression, annulation fluide, scores de précision globale Blancs/Noirs et tableau récapitulatif des jugements (`!!`, `★`, `✓`, `•`, `?!`, `?`, `??`, `✗`).
      - *Badges visuels automatiques (v1.7.4+)* : Lors de la navigation dans l'historique de la partie analysée, l'échiquier affiche nativement le badge de jugement du coup (`!!`, `??`, `!`, `?`, `?!`) sur la case d'arrivée sans surcharger le PGN.
      - *Inspection didactique coup par coup* : Dès la sélection d'un coup dans l'historique (ou sélection automatique de la première imprécision/erreur à la fin du bilan), l'échiquier se positionne par défaut sur la position **avant le coup** ($N-1$).
      - *Double flèche visuelle* : Tracé simultané de la flèche du coup joué (couleur selon le jugement : rouge pour gaffe, jaune pour imprécision/erreur, bleue pour bon coup) et de la flèche verte du **meilleur coup alternatif**.
      - *Fiche de coup interactive* : Carte dédiée affichant le coup joué, les éventuels coups repris (`↺ Coup(s) repris`), le meilleur coup recommandé, les annotations et un sélecteur « Avant le coup » / « Après le coup » pour alterner entre la vue de départ et le résultat sur le plateau (avec nettoyage propre des glyphes pré-coup).
      - *Signalement visuel des coups repris (`eg-chessboard` 1.8.2)* : Les coups ayant fait l'objet d'une reprise (`undoLastMove()` / `coachUndo()`) arborent un badge `↺` dans la grille d'historique et affichent le détail des coups annulés dans la fiche de coup (en mode Bilan) ou dans un bandeau dédié lors de la navigation.
      - *Cohérence « Conseil » & « Éval direct »* : En mode Bilan, le bouton « Conseil » restitue directement la recommandation du bilan pour le coup analysé, et « Éval direct » évalue la position au trait du joueur qui doit exécuter ce coup.
     - **Exportation et Copie PGN Enrichie (`copyOutline`)** : Bouton dans la barre d'en-tête permettant de copier instantanément le PGN complet dans le presse-papier avec le Seven Tag Roster standard FIDE (`Event`, `Site`, `Date`, `Round`, `White`, `Black`, `Result`) et les métadonnées d'arbitrage et d'entraînement (`WhiteElo`, `BlackElo`, `Variant`, `Termination`, `Annotator`, `Takebacks`, `Hints`), accompagné d'un toast de confirmation.

## Module Profil & Personnalisation de l'Échiquier

Dans l'onglet **Profil** (lorsque l'utilisateur est connecté), un panneau dépliable (accordéon sur mobile, déplié automatiquement dans la colonne de droite sur ordinateur `>= 992px` en grille 2 colonnes) permet de personnaliser l'apparence de l'échiquier pour l'ensemble de la PWA :

1. **Panneau Dépliable & Résumé en Direct** :
   - En état replié (mobile), affiche le style actif en cours (ex. *« Style actif : CBurnett • Bois Classique »*).
   - Un clic sur l'en-tête déplie/replie les contrôles et l'échiquier sans encombrer la page.
2. **Sélecteur de Pièces (Rouleau Wheel-Picker)** :
   - Rouleau rotatif (3 lignes visibles sur mobile, 5 lignes sur ordinateur avec molette 1 par 1 et clic direct sur chaque option) présentant les 10 styles vectoriels disponibles : *CBurnett* (défaut), *Mérida*, *Alpha*, *Cardinal*, *Dubrovny*, *Fantasy*, *Firi*, *Maestro*, *Tatiana*, *Staunty*.
3. **Sélecteur de Fond d'Échiquier (Rouleau Wheel-Picker)** :
   - Rouleau rotatif (3 lignes sur mobile, 5 lignes sur ordinateur avec molette 1 par 1 et clic direct) présentant les 9 nuances et textures d'arrière-plan : *Brown (Bois)* (défaut), *Bleu Acier*, *Vert Tournoi*, *Style IC*, *Gris Ardoise*, *Violet Lilas*, *Noyer Chaud*, *Bois Veiné HD*, *Érable Doré*.
4. **Prévisualisation en Temps Réel & Préchargement Fluide** :
   - Échiquier complet en position initiale monté à la demande (`v-if="isExpanded"`, `defineAsyncComponent`) et actualisé instantanément selon la combinaison sélectionnée, évitant de charger le moteur d'échiquier (`chess-vendor`) tant que l'accordéon reste replié.
   - À l'ouverture de l'accordéon, l'application précharge de manière transparente les 10 feuilles de style vectorielles (mises en cache via Workbox `pwa-chess-pieces-cache`) pour que le défilement des rouleaux reste instantané sans aucun temps de chargement visible. Sur le reste des écrans (jeu, exercices, analyse), seul le jeu de pièces réellement sélectionné est chargé en mémoire (économie de 96.5% de CSS).
5. **Validation & Persistance** :
   - Bouton **"Enregistrer mon style d'échiquier"** confirmant l'enregistrement avec notification toast.
   - Bouton **"Rétablir les valeurs par défaut"** pour revenir rapidement à la combinaison par défaut (CBurnett & Brown).
   - Les choix sont immédiatement appliqués sur tous les échiquiers (Partie, Analyse, Diagrammes, Puzzles et Exercices interactifs).
6. **Avatar Pièce d'Échecs Personnalisable (Adhérents)** :
   - Sur un profil adhérent actif (`member_id > 0`), un clic sur le médaillon en haut de **Mon Profil** (repéré par un badge crayon) ouvre le sélecteur d'avatar : choix de la pièce (6 pièces × blanc/noir), de la couleur de pastille (10 couleurs) et du style de pièces parmi les 10 jeux `eg-chessboard`.
   - Chaque adhérent lié à un compte famille conserve son propre avatar, affiché sur l'écran *« Qui êtes-vous ? »*, dans *« Membres associés »*, dans la barre d'onglets et synchronisé automatiquement avec la PWA hors-ligne `EEA`.

## Espace Administration & Gestion Club (Adhérents, Contacts, Événements, HelloAsso, Bénévolat, Messages)

Accessible aux profils administrateurs via le menu latéral, l'espace d'administration permet de piloter les données de l'association :

1. **Gestion des Adhérents (`/admin/members`)** :
   - **Filtrage par Saison** : Par défaut, la liste affiche les adhérents inscrits pour la dernière saison en cours. Le sélecteur de filtre permet d'isoler une saison spécifique ou de sélectionner **« Toutes les saisons »** pour obtenir une vue globale exhaustive de tous les adhérents enregistrés.
   - **Recherche & Tri** : Recherche textuelle instantanée insensible aux accents et tri par nom, catégorie d'âge, licence, Elo, téléphone ou e-mail.
   - **Export CSV** : Bouton d'exportation générant un fichier CSV encodé en UTF-8 BOM (`adherents.csv`) respectant le filtrage actif.
2. **Répertoire de Contacts (`/admin/contact`)** : Annuaire avec filtres combinés par type de contact, région et département.
3. **Gestion des Événements (`/admin/agenda`)** :
   - **Liste chronologique** : Classement par ordre croissant des événements (date et heure de début).
   - **Filtre par saison** : Filtrage automatique par saison sportive (du 1er septembre de l'année X au 31 août de l'année X+1). Options disponibles : *Toutes les saisons*, *Saison courante* (sélectionnée par défaut), puis saisons précédentes par ordre décroissant.
   - **Informations complètes** : Affichage de la date de début, plage horaire / calendaire (heures de début/fin ou dates de début/fin si plusieurs jours), titre, badges de catégories avec code couleur et lieu de l'événement.
   - **Affichage détaillé** : Le clic sur un événement ouvre la fiche détaillée complète équivalente à l'affichage public (`/admin/agenda/:id`) avec bouton retour vers la liste d'administration.
   - **Export Excel / CSV** : Export complet des données selon le filtre de saison affiché avec l'ensemble des colonnes disponibles (ID, titre, dates début/fin, plage/horaires, heures, journée entière, catégories avec code couleur, saison, lieu, adresse, code postal, ville, type/niveau de compétition et description).
4. **Billetterie & Émargement HelloAsso (`/admin/helloasso`)** :
   - **Suivi des Collectes (`/admin/helloasso`)** : Tableau de bord de l'ensemble des campagnes synchronisées (Tournois, Adhésions, Stages, Dons & Autres) avec indicateurs en direct (nombre d'inscrits, pointés présents, total collecté en euros, saison sportive et dernière synchronisation).
   - **Formatage des Horaires & Périodes (`seasonUtils.ts`)** :
     - Événements sur une seule journée avec horaires : affichage complet `JJ/MM/AAAA (HHhMM à HHhMM)` ou `JJ/MM/AAAA (à HHhMM)` en ignorant automatiquement les marqueurs de journée entière (`00:00:00` et `23:59:59`).
     - Événements multi-jours : plage explicite `Du JJ/MM/AAAA au JJ/MM/AAAA`.
     - Collectes non datées : libellé `Formulaire permanent` et badge `Permanente`.
   - **Détection Intelligente des Saisons Sportives** :
     - La saison d'une collecte est déterminée en priorité par son `linked_season_id`, puis par sa date de fin `end_date` (permettant à une campagne d'adhésion ouverte dès la fin juin mais courant jusqu'au 31 août de l'année suivante d'être correctement attribuée à la saison de destination), et enfin par sa date de début.
     - Les formulaires permanents sans date restent visibles quel que soit le filtre de saison sportive sélectionné.
   - **Filtres combinés & Tri Automatique** : Filtrage par saison sportive et par type de collecte (*Tous (avec le total)*, *Événements (Event)*, *Adhésions (Membership)*, *Dons (Donation)*, *Boutique (Shop)*, et *Paiement direct (Checkout)* si présent). Les requêtes REST appliquent un tri par défaut par date décroissante (`orderby=start_date&order=desc`) affichant les collectes événementielles datées en tête et les formulaires permanents en fin de liste, avec support du filtrage par `form_type`.
   - **Pointage & Émargement (`/admin/helloasso/:id`)** :
     - Barre de progression visuelle du taux de présence (`checked_in_count / total_items`).
     - Bouton de **pointage direct 1-clic** avec mise à jour optimiste et retour visuel immédiat.
     - Fiche modale détaillée au clic sur un participant (coordonnées payeur, téléphone, e-mail, licence FFE, code FIDE, Elo et date de commande).
     - Badges de distinction : `[ ★ Adhérent ]` (vert) vs `[ Externe / Ligue ]` (bleu) et source (`HelloAsso` vs `Sur place`).
     - **Inscription sur place** : Formulaire modal pour enregistrer des paiements comptants (espèces ou chèque) avec attribution d'une formule tarifaire et pointage automatique.
     - **Exports intégrés** : Téléchargement CSV standard (encodé en UTF-8 BOM pour Excel) et export spécial pour arbitres au format Sharly Chess (`boule_inscrits.csv`).
5. **Appels à Bénévolat (`/admin/benevolat`)** : Suivi des réponses et créneaux avec filtrage par statut (*Tous les appels*, *Appels en cours*, *Appels terminés*). Affichage consolidé du ratio d'avancement par créneau horaire (`X / Y souhaité(s)` en rouge si incomplet ou en bleu si atteint) et synthèse des créneaux pourvus.
6. **Messages & Communications (`/admin/message`)** : Historique et consultation détaillée des messages reçus.

## Informations Système, Mises à Jour & Gestion du Cache

En bas de la page **Profil** (accessible à tous les utilisateurs, connectés ou non), une section dédiée permet de suivre l'état de l'application et de forcer la mise à niveau :

1. **Version Applicative** :
   - Affiche la version courante de la PWA (ex: `Version 1.6.9`), synchronisée avec le plugin WordPress.
2. **Rechercher les mises à jour** :
   - Interroge directement le serveur avec un paramètre anti-cache unique (`version.json?_t=...`) en ignorant le cache HTTP pour comparer la version réelle déployée avec la version locale du terminal.
   - En cas de nouvelle version détectée, déclenche automatiquement la purge des caches et recharge l'application avec notification toast.
   - Si l'application est à jour, confirme la version exacte en cours d'exécution.
3. **Mises à Jour Automatiques en Arrière-Plan** :
   - L'application vérifie en toute transparence la version serveur à chaque ouverture, réveil de l'écran (`visibilitychange`, `pageshow`, reprise Capacitor) et à intervalle régulier.
   - L'enregistrement du Service Worker avec `updateViaCache: 'none'` et les en-têtes HTTP anti-cache garantissent le déploiement immédiat des nouveautés sur iOS et Android sans intervention manuelle de l'utilisateur.
4. **Vider le cache & actualiser** :
   - Permet de forcer un nettoyage complet manuel si nécessaire.
   - Purge le `CacheStorage` d'assets et le cache des requêtes tout en **préservant scrupuleusement la session active** (aucun mot de passe à resaisir).
   - Recharge immédiatement l'application pour afficher la dernière version disponible.
5. **Résilience de Session Hors-Ligne & Support 2FA (`simple-jwt-login` `1.2.0`)** :
   - Persistance unique des jetons JWT et `refresh_token` via `LocalStorageTokenStorage('dame')` (avec migration automatique de l'ancienne clé `dame_jwt_token`) et initialisation instantanée de l'état connecté au démarrage (`sdk.isAuthenticated()`).
   - Les requêtes authentifiées utilisent `sdk.fetchWithAuth()` (via `safeFetch`) pour injecter automatiquement le jeton Bearer et rejouer de manière transparente toute requête recevant un statut `401`, sans double rafraîchissement afin de préserver les *refresh tokens* rotatifs à usage unique.
   - Gestion typée des erreurs via `SimpleJwtLoginApiError` et `ERROR_CODES`, avec support conditionnel de la 2FA (`two_factor_required` / `verifyTwoFactor()`) totalement transparent et invisible pour les comptes sans 2FA activée.
   - En cas de coupure réseau (mode hors-ligne, tunnel, perte 4G/Wi-Fi) ou d'erreur serveur `5xx` lors d'un rafraîchissement (`REFRESH_TOKEN_STORE_FAILED`), la session reste active localement sans déconnecter l'utilisateur. Seul un rejet explicite du `refresh_token` par le serveur (`400`/`401`/`403`) déclenche `onSessionExpired` et redirige vers la page de connexion.
   - La déconnexion (`logout()`) coupe immédiatement l'état réactif `isAuthenticated`, appelle `await sdk.logout()`, puis garantit dans un bloc `finally` le nettoyage du stockage local (`dame:jwt`, `dame:refresh_token`, `dame_user`, `dame_selected_identity`) et du cache TanStack Query avant la redirection vers l'accueil, évitant tout appel `401` résiduel même hors-ligne.

## Système de Design & Classes Canoniques Réutilisables

L'architecture CSS centralisée (`pwa/src/theme/core/`) met à disposition un catalogue de **classes canoniques explicites** et de **tokens de design** à réutiliser obligatoirement sur l'ensemble des vues pour garantir un rendu 100% homogène et éviter la duplication de styles :

### 1. Classes Canoniques de Composants

| Classe Canonique | Usage & Description | Rendu & Propriétés |
| :--- | :--- | :--- |
| **`.dame-panel`** | Cartes et panneaux d'information standard (Profil, Tournois, Détails d'événements, Customiseur, Inscription). | Fond adaptatif (clair/sombre), arrondi `12px` (`--dame-card-radius`), bordure subtile `var(--dame-card-border)` et ombre légère `var(--dame-card-shadow)`, padding `16px`. |
| **`.dame-list-item`** | Items interactifs et cliquables dans les listes (Agenda, Tournois, Bénévolat, Membres associés). | Arrondi `8px` (`--dame-item-radius`), marge basse `4px`, retour hover/tactile doux. |
| **`.dame-btn-large`** | Grands boutons d'action pleine largeur / tactiles (48px de haut). | Hauteur minimale `48px`, arrondi `10px`, typographie `15px` semi-bold (`600`). |
| **`.dame-empty-state`** | Zones d'état vide, introuvable ou confirmation de fin. | Centrage vertical/horizontal flex, padding aéré `32px 16px`, texte centré. |
| **`.dame-meta-card`** | En-têtes compacts de match / partie / revue d'analyse. | Fond adaptatif, arrondi `12px`, padding compact `10px 14px`, bordure fine. |
| **`.dame-badge`** | Badges de rôle et d'identité (`--admin`, `--rep`, `--member`). | Pilule arrondie `20px`, typographie `12px` uppercase bold, couleurs thématiques. |
| **`.dame-stat-grid`** | Grilles de statistiques / métriques ELO / licences / rapports (`--2col`, `--3col`). | Grille responsive avec gap de `10px` et centrage automatique du texte. |
| **`.dame-stat-box`** | Boîte de métrique individuelle dans `.dame-stat-grid` (avec `.dame-stat-label` et `.dame-stat-value`). | Fond doux, arrondi `8px`, libellé uppercase et valeur en gras. |
| **`.dame-banner`** | Bannières d'alerte contextuelles ou état hors-ligne (`--primary`, `--warning`, `--success`, `--danger`, `--block`, `--info`). | Conteneur flexible avec icône et texte, fond et bordures harmonisés. |
| **`.dame-brand-header`** | En-tête de marque standardisé avec logo (`.brand-logo`) et nom du club (`.brand-name`). | Alignement flex centré, espacement gauche `12px`, texte gras adaptatif clair/sombre. |
| **`.dame-badge-group`** | Cluster horizontal pour regrouper les badges de statut et les icônes de liste (`--wrap` pour affichage sous la date dans `<ion-label>`). | Conteneur flex en ligne avec gap de `8px` (`flex-wrap: wrap` et `margin-top: 6px` avec `--wrap`). |
| **`.dame-list-chevron`** | Chevron de navigation standardisé pour éléments de liste interactifs. | Opacité douce `0.6` et taille `1.1rem`. |
| **`.detail-header`** | En-tête canonique des pages et vues de détail (Actualités, Agenda, Tournois). | Titre `h1` normalisé (`1.5rem`, `700`) et métadonnées associées (`.detail-date`). |
| **`.detail-body`** | Corps de texte enrichi et descriptions HTML (actualités, tournois, messages). | Typographie soignée, interlignage `1.6`, espacement propre des paragraphes et listes. |
| **`.multiline-large-title`** | Titres principaux adaptatifs multi-lignes pour les en-têtes collapsibles Ionic. | Retour à la ligne préservé sans troncature brute dans les barres d'outils. |

### 2. Tokens de Design SCSS (`pwa/src/theme/core/_base.scss`)

Les variables CSS racine normalisent les espacements et géométries :
- `--dame-card-radius: 12px;` : Rayon de courbure universel des cartes et panneaux.
- `--dame-item-radius: 8px;` : Rayon de courbure des items de liste, badges et vignettes.
- `--dame-card-border: 1px solid var(--ion-background-color-step-150, var(--ion-color-step-150, #e2e8f0));` : Bordure subtile standard adaptée aux modes clair et sombre.
- `--dame-card-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);` : Ombrage doux pour les conteneurs élevés.

### 3. Exemple d'Utilisation dans un Composant Vue

```vue
<template>
  <!-- Panneau d'information standard -->
  <div class="dame-panel">
    <h3>Titre du panneau</h3>
    <p>Contenu textuel formaté...</p>
    
    <!-- Grand bouton d'action -->
    <ion-button expand="block" color="primary" class="dame-btn-large">
      Valider l'action
    </ion-button>
  </div>

  <!-- Liste d'items interactifs -->
  <ion-list lines="none">
    <ion-item button class="dame-list-item">
      <ion-label>Élément interactif</ion-label>
    </ion-item>
  </ion-list>
</template>
```

## Assurance Qualité & Intégration Continue (CI)

Le projet dispose d'une suite de contrôles automatisée exécutée localement et sur GitHub Actions (`.github/workflows/qa.yml`) :

### 1. Contrôles Qualité Backend (PHP 8.4)
- **PHPStan** : Analyse statique au niveau 7 (`composer run lint:php`).
- **PHP CodeSniffer** : Validation des standards de code WordPress (`composer run lint`).
- **PHPUnit** : Tests unitaires du plugin WordPress (`composer test`).

### 2. Contrôles Qualité Frontend (Vue 3 / TypeScript)
- **Type-Check** : Vérification des types TypeScript et templates Vue (`npm run type-check`).
- **ESLint** : Validation du style de code JavaScript/TypeScript (`npm run lint`).
- **Vitest** : Suite de tests unitaires PWA (`npm run test:unit`).
- **Builds Production** : Compilation Vite de la PWA principale (`npm run build`) et de la PWA autonome hors-ligne EEA (`npm run build:eea`).

## PWA Autonome Hors-Ligne (`EEA`)

Accessible sur `https://mon_site/eea/` (lorsque le plugin `ROI` est actif), l'application dispose de sa propre icône dédiée (onglet du navigateur et raccourci sur l'écran d'accueil iOS/Android) :
1. **Activation** : Par identifiants WordPress (Mode Individuel ou Club) ou par **code d'appairage Club** généré dans WordPress (`ROI > Appareils Hors-Ligne`). En Mode Club, un code PIN entraîneur (4–6 chiffres) protège la synchronisation et les réglages du poste.
2. **Utilisation hors-ligne** : Sélection du profil élève sur une grille responsive (2 à 4 colonnes) triée par prénom avec recherche sans distinction d'accents et affichage adapté aux enfants (prénom, initiales du nom ou nom complet en cas d'homonymie), navigation via la barre d'onglets persistante (*Apprentissage*, *Profil* affichant l'avatar de l'élève actif tout en conservant la session active, *Synchro* protégé par PIN en Mode Club), personnalisation de l'avatar pièce d'échecs depuis le Hub Apprentissage, accès complet aux cours, leçons (images mises en cache localement), exercices interactifs et jeu contre Stockfish (`PlayPage`). Les vidéos indisponibles hors-ligne peuvent être contournées localement sans bloquer le parcours.
3. **Synchronisation manuelle** : Depuis l'onglet `Synchro` (protégé par PIN en Mode Club), vérification du manifeste serveur, aperçu des envois (progressions, parties, avatars) / téléchargements et mise à jour éventuelle de l'application avant confirmation explicite.

### 3. Pipeline GitHub Actions
Déclenché à chaque `push` ou `pull_request` sur les branches `main` et `develop`, le workflow parallélise les jobs PHP 8.4 et Node 24 avec mise en cache optimisée (Composer, cache npm global et artefacts partagés) pour une exécution ultra-rapide sous les 60 secondes.

