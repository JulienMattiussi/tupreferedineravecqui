# Tu préfères dîner avec qui ?

Site humoristique : deux personnalités françaises vivantes (politique, showbiz, médias,
milliardaires, « célèbre malgré lui »)
côte à côte, et le joueur choisit avec laquelle il préférerait dîner. Les paires
s'enchaînent au hasard. Interface en **français**. Partage la stack et les conventions de
`allinmorse` et `hide-words`.

---

## Stack

| Outil                            | Usage                                                                                                         |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| React 19 + TypeScript strict     | UI                                                                                                            |
| Vite                             | Build / dev server (port **4903**)                                                                            |
| Vercel Functions + Redis         | API des stats du site (`api/`), Redis Cloud partagé via `ioredis`, région `fra1`                              |
| Tailwind CSS v4                  | Styles (via `@tailwindcss/vite`, thème dans `src/index.css`, pas de config JS)                                |
| Vitest (jsdom) + Testing Library | Tests unitaires et de composants                                                                              |
| Playwright (Chromium, un worker) | Tests de bout en bout, Wikimedia simulé                                                                       |
| ESLint, Prettier, Knip           | Lint, formatage, code mort                                                                                    |
| Node 26 (`.nvmrc`, `engines`)    | Versions paires uniquement (Vitest et jsdom ne supportent pas 25) : `source ~/.nvm/nvm.sh && nvm use` d'abord |

---

## Arborescence

```
src/
├── lib/                 # Logique pure, zéro React (entièrement testée)
│   ├── types.ts         # Person, PersonDetails, domaines et leurs libellés (showbiz « Artistes », medias « Télé »)
│   ├── pairs.ts         # PairPicker (tirage, évite les 20 derniers vus et les paires jouées, peut imposer une personne) + ageOf
│   ├── categories.ts    # Part de duels gagnés par catégorie, favorite et moins appréciée
│   ├── history.ts       # Historique du joueur (paires jouées, résultats, choix, refus) en localStorage, retour des favoris
│   ├── rankings.ts      # Tally (choix et refus par id), classements, rangs partagés, vainqueur et podium, « Ça divise »
│   ├── votes.ts         # Choix anonymes envoyés au site : format, validation, totaux et bilan par catégorie (partagé avec l'API)
│   ├── rivals.ts        # Bête noire et proie favorite d'une personne (catégorie), bilan local
│   ├── outbox.ts        # File des choix à envoyer (localStorage), envoi par lots avec sendBeacon
│   ├── globalStats.ts   # Lecture des stats du site (GET /api/stats)
│   ├── remarks.ts       # Remarques au joueur après chaque dîner (jamais sur l'invité)
│   ├── share.ts         # Lien de partage d'un duel (?d=, code brouillé avec contrôle), texte partagé
│   └── wiki.ts          # Résumé Wikipédia, crédits photo Commons (avec cache), URL de miniature
├── App.tsx              # Charge le pool et l'historique, aiguille entre duel et stats (#stats)
├── Duel.tsx             # Écran de jeu : paire, choix à confirmer, animations, filtre
├── PersonCard.tsx       # Carte d'une personne (photo, infos, crédits)
├── ShareButton.tsx      # « Partager ce dilemme » : partage natif, sinon copie du lien
├── Silhouette.tsx       # Silhouette en contre-jour à la place d'une photo manquante
├── StatsView.tsx        # Page des stats : onglets « Mes stats » et « Tout le monde », effacement
├── StatsBoard.tsx       # Compteur, catégories et leurs taux, deux top 10 et « Ça divise », filtrables (pour les deux onglets)
├── GlobalStats.tsx      # Onglet « Tout le monde » : charge les stats du site
├── RankingList.tsx      # Un top 10 (plus invités ou plus recalés), photo ronde, lien Wikipédia
├── RankingAvatar.tsx    # Photo ronde d'un classement, crédits au survol
├── PersonLabel.tsx      # Nom (lien Wikipédia) et catégorie d'une ligne de classement
├── RivalsLine.tsx       # « Bête noire » et « Proie favorite » sous une ligne de classement
├── DividedList.tsx      # « Ça divise » : autant invités que recalés (40 à 60 %), barre partagée
├── CategoryTile.tsx     # Tuile catégorie favorite ou moins appréciée
├── DomainFilter.tsx     # Filtre par domaine (avec ?withfilter=true en jeu), taux de duels gagnés dans les stats
├── DomainIcon.tsx       # Icône de chaque domaine (filtre, carte, stats)
├── main.tsx             # Point d'entrée
└── index.css            # Import Tailwind + thème plateau télé (couleurs, polices, animations)
api/                     # Fonctions Vercel (gestionnaires Web Request/Response)
├── votes.ts             # POST : ajoute un lot de choix aux compteurs
└── stats.ts             # GET : les compteurs, en cache CDN 5 minutes
server/
├── store.ts             # Compteurs dans Redis (clés tpdaq:*) ou en mémoire sans REDIS_URL
├── limiter.ts           # Limite de requêtes par adresse, en mémoire seulement
└── devApi.ts            # Plugin Vite : sert api/*.ts sous /api avec make start
scripts/
├── build-pool.ts        # Génère public/people.json depuis Wikidata
├── render-og.ts         # Rend design/og.html en public/og.png (Playwright)
├── data/
│   └── frwiki-views.json # Vues annuelles sur fr.wikipedia par personne (relevé à la main, versionné)
└── lib/
    ├── rules.ts         # Règles pures : métiers, nationalité, domaines, fonctions
    ├── parties.ts       # Partis des politiques, ajoutés à la fonction affichée
    └── wikidata.ts      # Requêtes SPARQL avec relances et cache disque
design/
└── og.html              # Source de l'image de partage (polices Google, rendue par make og)
public/
├── people.json          # Le pool généré (versionné)
├── og.png               # Image de partage (Open Graph, 1200x630), générée par make og
└── favicon.svg
tests/
├── fixtures.ts          # Fabrique de Person pour les tests
├── setup.ts             # jest-dom
├── unit/                # Un fichier par module de src/lib et scripts/lib, plus l'API (api.test.ts)
├── component/           # App, duel et stats (Testing Library)
└── e2e/                 # Playwright, Wikimedia simulé par page.route
```

---

## Données

Deux étapes, pour rester sous les limites de débit de Wikimedia :

1. **Pool, à la génération** (`make pool`) : `scripts/build-pool.ts` interroge uniquement
   Wikidata (SPARQL, une requête par métier : une requête par domaine dépasse le délai du
   serveur) et écrit `public/people.json`. Critères : nationalité française (P27) confirmée
   par la description Wikidata, vivant, né en 1925 ou après, avec photo (sauf en médias) et article sur
   fr.wikipedia. Classement au nombre de wikis qui ont une page sur la personne
   (notoriété), 250 personnes par domaine au plus (200 en médias, 156 en showbiz, catégorie
   Artistes). Une personne sous le plafond peut être repêchée en ajout manuel.
2. **Détails, dans le navigateur** : `src/lib/wiki.ts` charge le résumé Wikipédia (API REST
   `page/summary`) et les crédits photo (API Commons) pour la paire affichée et la suivante.
   Les récupérer pour tout le pool au moment de la génération déclenche des erreurs 429. En
   cas d'échec : description Wikidata et lien `Special:FilePath`.

Règles (`scripts/lib/rules.ts`) :

- Domaine attribué par priorité : politique, médias, showbiz. Une personne trouvée
  dans un domaine prioritaire est exclue des suivants, même si elle n'y est pas retenue.
- Les journalistes ne comptent pas comme « médias » (trop d'écrivains). Les youtubeurs et
  influenceurs non plus : seulement s'ils sont aussi à la télé, au cinéma ou en politique.
  Les animateurs radio seulement si leur description Wikidata mentionne la télévision
  (beaucoup d'animateurs télé n'ont que le métier radio dans Wikidata). Les animateurs, présentateurs de journal et journalistes de
  télévision, oui. Seuil de notoriété plus bas pour les médias (3 wikis, contre 13 en politique et 15 en showbiz) :
  Wikidata décrit mal les visages de la télé.
- Politique : seulement les personnes décrites comme politiques par Wikidata (« homme
  politique », « ministre »…) ou avec un mandat en cours. Les autres (un footballeur passé
  par un conseil municipal) retombent dans leur autre domaine s'ils en ont un.
- Médias : seulement ceux dont la description Wikidata mentionne une activité média
  (télévision, radio, animateur, journaliste, chroniqueur, consultant…). Les autres (un
  arbitre, un chef cuisinier) retombent dans leur autre domaine s'ils en ont un.
- Vues sur fr.wikipedia : au moins 3 000 par an, 5 000 en médias (`MIN_FRWIKI_VIEWS`), lues dans
  `scripts/data/frwiki-views.json`. Le nombre de wikis surestime des gens connus à
  l'étranger (Nathalie Licard, connue à la télé allemande). Ajouts manuels exemptés. Ce
  fichier n'est pas rafraîchi par `make pool` : une personne absente est gardée. Le relevé
  se fait une requête par personne (API REST `per-article`, mensuel sur un an, une toutes
  les 30 secondes pour éviter les 429) ; la fenêtre de 60 jours de l'API groupée est trop
  sensible aux pics.
- Exclusions manuelles (`MANUAL_EXCLUSIONS`) : des personnes que les règles laissent passer
  mais peu connues en France (un ancien ministre d'État de Monaco).
- Mannequins exclus (le choix serait trop facile), repérés par le métier Wikidata ou par
  la description (« mannequin », « miss », « reine de beauté »), sauf en politique.
- Photo : obligatoire, sauf en médias (`PHOTO_OPTIONAL`) où beaucoup de visages de la télé
  n'en ont pas dans Wikidata ; la carte affiche alors une silhouette.
- Ajouts manuels (`MANUAL_ADDITIONS`) : des personnes que les règles ratent (aucun métier
  Wikidata utile, double nationalité dans la description), ajoutées dans un domaine choisi,
  hors plafond, même sans photo (la carte affiche alors une silhouette, féminine ou masculine selon Wikidata P21).
- « Célèbre malgré lui » (domaine `malgrelui`, « malgré elle » pour une femme, « Malgré eux »
  dans le filtre) : uniquement des ajouts manuels, des personnes connues pour une affaire
  judiciaire, choisies une par une. Humour noir assumé, mais rien de moins de deux ans
  après la condamnation. 20 personnes au plus.
- « Milliardaires ou pas loin » (domaine `milliardaires`, « Milliardaire ou pas loin » sur la carte, car certains, comme Michel-Édouard Leclerc, ne le sont que par leur famille) : uniquement des
  ajouts manuels, Wikidata renseigne trop peu la fortune pour une requête.
- `DESCRIPTION_OVERRIDES` : une description française quand Wikidata n'en a pas, ou
  quand la sienne passe à côté de ce qui rend la personne connue (Michel Leeb, « acteur
  français » seulement). Elle remplace aussi la fonction affichée, pour un mandat que
  Wikidata n'a pas encore clos (Rachida Dati, plus ministre depuis février 2026).
- Fonction affichée : pour les politiques, le mandat en cours le plus notable, seulement
  s'il a commencé en 2015 ou après (Wikidata oublie souvent les dates de fin) et si son
  libellé n'est pas trop vague (« président »). Sinon, la description Wikidata. Notable =
  le plus de wikis ; la plupart des mandats locaux n'en ont aucun, et à égalité c'est le plus
  récent qui l'emporte (sinon le résultat dépendrait de l'ordre des réponses). Un mandat
  récent mais mineur peut ainsi passer devant (Yaël Braun-Pivet, députée après sa
  présidence de l'Assemblée) : le corriger par `DESCRIPTION_OVERRIDES`. Ajouter ou retirer
  un politique relance cette requête : relire les fonctions dans le diff de `people.json`.
- Parti (`scripts/lib/parties.ts`) : ajouté entre parenthèses à la fonction des politiques,
  d'après Wikidata (P102), partis français (ou sans pays) seulement. Adhésions en cours
  (sans date de fin, parti jamais dissous, P576) : affichées s'il y en a une ou deux ;
  au-delà, Wikidata ne dit pas laquelle est actuelle (il clôt rarement les adhésions).
  Aucune en cours mais un seul ancien parti : « ex-Parti socialiste ». Deux partis peuvent
  mêler l'ancien et l'actuel (PS et Renaissance) : c'est assumé. Un parti renommé
  (`RENAMED_PARTIES`, l'UMP devenue LR) compte comme le nouveau, sinon Wikidata le donne
  pour dissous et ses membres deviendraient « ex- ». Seulement sans autre parti en cours :
  Wikidata a souvent laissé l'UMP ouverte chez ceux qui sont partis ailleurs. Sigles seulement s'ils sont connus
  (`ACRONYMS` : PS, LR, RN…), sinon le nom (Renaissance, Horizons) : Wikidata en a de peu
  parlants (« RE »).
- Libellés « acteur ou actrice » accordés selon le genre (P21).

La génération prend environ 10 minutes : le service SPARQL répond souvent 5xx, ou 200 avec
un JSON tronqué, et le script relance. Chaque résultat est mis en cache dans
`scripts/.cache/` (non versionné) : une relance reprend là où le script s'est arrêté.
`npm run pool -- --fresh` ignore le cache. Changer le texte d'une requête invalide son
cache.

---

## Lien de partage

- Après un dîner confirmé, « Partager ce dilemme » ouvre le partage natif
  (`navigator.share`), ou copie le lien et le texte dans le presse-papier.
- Le lien `?d=<code>` porte la paire et le choix de l'expéditeur. Le code
  (`src/lib/share.ts`) entrelace les chiffres des deux ids Wikidata, ajoute en tête un
  chiffre de choix, passe en base 36 et finit par un caractère de contrôle : il ne se lit
  pas à l'oeil, pour qu'on ne fabrique pas un duel en combinant des ids. Ce n'est pas une
  sécurité, juste un frein.
- À l'ouverture, ce duel passe en premier (côtés tirés au hasard), avec le bandeau « On te
  pose la question : avec qui tu dînes ? », et le paramètre quitte l'adresse. Après le
  choix, une ligne dit si l'on est d'accord avec l'expéditeur. Un code invalide ou une
  personne sortie du pool : on joue normalement.

## Stats

- **Personnelles (phase 2, en place)** : uniquement dans le `localStorage` du navigateur
  (`src/lib/history.ts`, clé `tpdaq:history`, format versionné). Paires déjà jouées (jamais
  reproposées), nombre de dîners, nombre de choix et de refus par personne. Cet
  historique n'est jamais envoyé.
- **Bête noire et proie favorite** (`src/lib/rivals.ts`) : sous une ligne de classement, la
  catégorie contre laquelle la personne perd le plus et celle qu'elle bat le plus, en part
  de duels gagnés, à partir de 10 duels contre cette catégorie. Bête noire seulement si
  elle gagne plus d'une fois sur deux, proie seulement si elle perd plus d'une fois sur
  deux. Par catégorie et non par personne : avec 644 personnes, une même paire ne se
  croise presque jamais (et jamais deux fois chez un joueur), et un compteur par paire
  prendrait la moitié de la base partagée. Localement, l'historique garde les résultats
  (`results`, gagnant en premier) depuis la mise en ligne, `seenPairs` ne disant pas qui
  a gagné ; les catégories du jour s'appliquent.
- **Retour des favoris** : une fois les deux top 10 pleins, au plus 14 dîners d'affilée
  sans personne de ces classements ; le 15e en ramène une (`favouritesDue`), dans le
  domaine filtré s'il y en a.
- **Du site (phase 3, en place)** : agrégats anonymes, onglet « Tout le monde ». Sans
  aucune trace de qui a choisi quoi, ni identifiant, ni lien avec les stats personnelles :
  rien qui relève du RGPD.
  - Chaque dîner confirmé ajoute la paire `[choisi, recalé]` (deux ids, rien d'autre) à une
    file locale (`tpdaq:outbox`). Envoi par `sendBeacon` sur `POST /api/votes` par lots de
    10, quand la page est quittée, et au chargement suivant pour ce qui est resté en
    attente. Un lot quitte la file dès que le navigateur l'accepte : en perdre un fausse
    moins les stats que le compter deux fois. Seuls les dîners joués depuis la mise en
    ligne comptent, l'historique local n'est pas renvoyé.
  - L'API rejette les ids hors du pool (un envoi forgé ne crée jamais de clé), plafonne les
    lots à 50 choix et les adresses à 20 requêtes par minute, en mémoire seulement (jamais
    d'adresse stockée).
  - Redis : la base Redis Cloud gratuite (30 Mo) de `legoroscope`, partagée aussi avec
    `veilleur`, connectée au projet sur Vercel (Storage, environnement Production seulement,
    variable `REDIS_URL`). Clés `tpdaq:dinners` (entier), `tpdaq:chosen` et `tpdaq:refused`
    (hashes id vers nombre), `tpdaq:beat` et `tpdaq:lostto` (hashes `id>catégorie` vers
    nombre, environ 6 400 champs au plus, catégorie de l'adversaire au moment du vote), le préfixe `tpdaq:` évite toute collision. Le ping quotidien
    de `legoroscope` garde la base en vie (supprimée après 14 jours sans commande).
  - `GET /api/stats` est mis en cache par le CDN de Vercel 5 minutes
    (`Vercel-CDN-Cache-Control`) : une lecture Redis par région toutes les 5 minutes au
    plus, quel que soit le trafic. Fonctions épinglées à `fra1`, près de la base
    (Francfort).
  - Sans `REDIS_URL` (`make start`, previews), les compteurs vivent en mémoire et se
    perdent au redémarrage : on ne touche jamais la base partagée en local. `vite preview`
    et les e2e n'ont pas d'API : l'onglet affiche « indisponibles ».

---

## Règles de développement

### Structure

- `src/lib/` et `scripts/lib/` : logique pure, zéro React. Les composants et
  `build-pool.ts` ne font que du câblage.
- Alias `@/` vers `src/` pour les imports de `src/` et des tests. Les scripts Node
  (exécutés sans bundler, suppression des types native) importent en relatif avec
  l'extension `.ts` et n'utilisent que de la syntaxe effaçable. `api/` et `server/`
  (compilés par Vercel) importent en relatif avec l'extension `.js` ; ce qu'ils
  partagent avec l'app (`src/lib/votes.ts`) n'importe rien.
- Fichiers de moins de ~300 lignes ; au-delà, découper.
- Jamais `alert()` / `confirm()` / `prompt()`.

### Qualité du code

- Factoriser à la deuxième copie. Pas de code mort : `make knip` reste vert.
- Commentaires : le pourquoi seulement (le hook `.claude/hooks/flag-added-comments.py`
  signale ceux ajoutés dans `src/`).
- Code et commentaires en anglais, textes affichés en français.
- TypeScript strict avec `noUncheckedIndexedAccess` : ne pas désactiver.

### Contenu

- Photos sous licence libre : toujours afficher l'auteur et la licence sous chaque photo,
  avec un lien vers la page Commons.
- Les textes affichés sont factuels (tirés de Wikipédia et Wikidata). L'humour vient de la
  confrontation des deux personnes, jamais de commentaires sur elles.

### Accessibilité

- Chaque carte est un bouton « Dîner avec X » ; les liens (Wikipédia, crédits) restent hors
  du bouton. Focus clavier visible (Tab puis Entrée pour choisir).

### Tests

- Logique pure entièrement testée (`tests/unit/`), `fetch` simulé pour `wiki.ts`.
- `App` testé avec Testing Library (`tests/component/`).
- **e2e** (`make test-e2e`, hors de `make check`) : mise en page réelle (côte à côte,
  aussi sur mobile, sans défiler), enchaînement des paires. À lancer quand l'interface change.
  Wikimedia est simulé : les tests tournent hors ligne.
- Après une modification des règles du pool : `make pool` (depuis le cache, quelques
  secondes) et vérifier le diff de `public/people.json`.

### Fin de tâche

`make check` vert : build, lint, typecheck, knip, formatage, tests.

---

## Commandes

`make help` liste tout. Principales :

| Commande        | Effet                                                  |
| --------------- | ------------------------------------------------------ |
| `make start`    | Serveur de dev (http://localhost:4903)                 |
| `make build`    | Build de production (`dist/`)                          |
| `make pool`     | Régénère `public/people.json` depuis Wikidata          |
| `make og`       | Régénère `public/og.png` depuis `design/og.html`       |
| `make test`     | Tests unitaires et de composants                       |
| `make test-e2e` | Tests de bout en bout (Chromium, un worker, port 4636) |
| `make check`    | build + lint + typecheck + knip + formatage + tests    |
| `make fix`      | Formate puis lint                                      |

Déployé sur Vercel (`vercel.json`, sortie `dist/`) : https://tupreferedineravecqui.yavadeus.dev/ (domaine repris
dans les balises Open Graph de `index.html` et dans `design/og.html`).

---

## Conventions

- Pas de trailer `Co-Authored-By` dans les commits ni les descriptions de PR.
- Jamais de tiret long (em-dash, en-dash) : `-`, deux-points ou parenthèses.
- Ménager la machine : tests ciblés en itérant, `make check` en fin de tâche, jamais
  deux vérifications lourdes en même temps, aucun processus laissé en route.
- Garder ce fichier à jour dans la même tâche que le changement qu'il décrit.
