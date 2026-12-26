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
│   ├── types.ts         # Person, PersonDetails, domaines et leurs libellés
│   ├── pairs.ts         # PairPicker (tirage, évite les 20 derniers vus et les paires jouées, peut imposer une personne) + ageOf
│   ├── categories.ts    # Catégorie favorite et moins appréciée (part de duels gagnés)
│   ├── history.ts       # Historique du joueur (paires jouées, choix, refus) en localStorage, classements, retour des favoris
│   ├── remarks.ts       # Remarques au joueur après chaque dîner (jamais sur l'invité)
│   └── wiki.ts          # Résumé Wikipédia, crédits photo Commons (avec cache), URL de miniature
├── App.tsx              # Charge le pool et l'historique, aiguille entre duel et stats (#stats)
├── Duel.tsx             # Écran de jeu : paire, choix à confirmer, animations, filtre
├── PersonCard.tsx       # Carte d'une personne (photo, infos, crédits)
├── Silhouette.tsx       # Silhouette en contre-jour à la place d'une photo manquante
├── StatsView.tsx        # Mes stats : dîners, classements filtrables par domaine, effacement
├── RankingList.tsx      # Un top 10 (plus invités ou plus recalés), photo ronde, lien Wikipédia
├── RankingAvatar.tsx    # Photo ronde d'un classement, crédits au survol
├── CategoryTile.tsx     # Tuile catégorie favorite ou moins appréciée
├── DomainFilter.tsx     # Filtre par domaine, affiché avec ?withfilter=true
├── DomainIcon.tsx       # Icône de chaque domaine (filtre, carte, stats)
├── main.tsx             # Point d'entrée
└── index.css            # Import Tailwind + thème plateau télé (couleurs, polices, animations)
scripts/
├── build-pool.ts        # Génère public/people.json depuis Wikidata
├── render-og.ts         # Rend design/og.html en public/og.png (Playwright)
└── lib/
    ├── rules.ts         # Règles pures : métiers, nationalité, domaines, fonctions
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
├── unit/                # Un fichier par module de src/lib et scripts/lib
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
   (notoriété), 250 personnes par domaine au plus (200 en showbiz).
   Une personne sous le plafond peut être repêchée en ajout manuel.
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
- « Milliardaires » (domaine `milliardaires`, « Milliardaire » sur la carte) : uniquement des
  ajouts manuels, Wikidata renseigne trop peu la fortune pour une requête.
- `DESCRIPTION_OVERRIDES` : une description française quand Wikidata n'en a pas.
- Fonction affichée : pour les politiques, le mandat en cours le plus notable, seulement
  s'il a commencé en 2015 ou après (Wikidata oublie souvent les dates de fin) et si son
  libellé n'est pas trop vague (« président »). Sinon, la description Wikidata.
- Libellés « acteur ou actrice » accordés selon le genre (P21).

La génération prend environ 10 minutes : le service SPARQL répond souvent 5xx, ou 200 avec
un JSON tronqué, et le script relance. Chaque résultat est mis en cache dans
`scripts/.cache/` (non versionné) : une relance reprend là où le script s'est arrêté.
`npm run pool -- --fresh` ignore le cache. Changer le texte d'une requête invalide son
cache.

---

## Stats

- **Personnelles (phase 2, en place)** : uniquement dans le `localStorage` du navigateur
  (`src/lib/history.ts`, clé `tpdaq:history`, format versionné). Paires déjà jouées (jamais
  reproposées), nombre de dîners, nombre de choix et de refus par personne. Rien n'est
  envoyé nulle part.
- **Retour des favoris** : une fois les deux top 10 pleins, au plus 14 dîners d'affilée
  sans personne de ces classements ; le 15e en ramène une (`favouritesDue`), dans le
  domaine filtré s'il y en a.
- **Communes (phase 3, plus tard)** : agrégats anonymes du site, sans aucune trace de qui a
  choisi quoi, ni identifiant, ni lien avec les stats personnelles. Aucune donnée
  personnelle, pour ne pas relever du RGPD. Les stats personnelles restent locales et ne
  s'y mêlent jamais.

---

## Règles de développement

### Structure

- `src/lib/` et `scripts/lib/` : logique pure, zéro React. Les composants et
  `build-pool.ts` ne font que du câblage.
- Alias `@/` vers `src/` pour les imports de `src/` et des tests. Les scripts Node
  (exécutés sans bundler, suppression des types native) importent en relatif avec
  l'extension `.ts` et n'utilisent que de la syntaxe effaçable.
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
