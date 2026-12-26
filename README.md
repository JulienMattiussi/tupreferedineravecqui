<div align="center">

# Tu préfères dîner avec qui ?

### Deux personnalités françaises, une seule place à table.

![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38BDF8?logo=tailwindcss&logoColor=white)
![Playwright](https://img.shields.io/badge/e2e-Playwright-2EAD33?logo=playwright&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-16A34A)

</div>

---

## Le jeu

Deux personnalités apparaissent côte à côte : politique, showbiz, médias, milliardaires ou « célèbre malgré lui ». Photo,
âge, fonction et un court résumé tiré de Wikipédia. Tu choisis avec qui tu préfères dîner,
et une nouvelle paire arrive.

- Clic sur une carte pour choisir, puis « Confirmer » (ou « Annuler »).
- Un filtre pour rester dans un seul domaine, caché par défaut : ajouter `?withfilter=true` à l'adresse.
- Le même duel ne revient jamais, et une fois tes classements remplis, au moins un dîner sur 15 ramène quelqu'un qui y figure.
- « Mes stats » : nombre de dîners, les 10 personnes les plus invitées et les 10 plus
  recalées, filtrables par domaine, et ta catégorie favorite et la moins appréciée. Tout reste dans ton navigateur.

## Les données

714 personnalités françaises vivantes, les plus connues de chaque domaine selon
[Wikidata](https://www.wikidata.org) (nombre de Wikipédias qui leur consacrent un
article), plus une sélection à la main de milliardaires et de personnes célèbres pour une affaire
judiciaire jugée il y a plus de deux ans. Les résumés viennent de [Wikipédia](https://fr.wikipedia.org), les photos de
[Wikimedia Commons](https://commons.wikimedia.org), avec leur auteur et leur licence
affichés sous chaque photo.

## Développement

```bash
nvm use          # Node 26
make install
make start       # http://localhost:4903
make pool        # régénère public/people.json depuis Wikidata (~10 min)
make check       # build, lint, typecheck, knip, formatage, tests
make test-e2e    # tests de bout en bout (Chromium)
```

## Licence

[MIT](LICENSE). Les photos restent sous la licence de leurs auteurs.
