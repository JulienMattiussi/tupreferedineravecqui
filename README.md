<div align="center">

<a href="https://tupreferedineravecqui.yavadeus.dev/">
  <img src="public/og.png" alt="Tu préfères dîner avec qui ? Deux silhouettes en contre-jour face à face" width="100%" />
</a>

<br />

### Deux personnalités françaises, une seule place à table.

<a href="https://tupreferedineravecqui.yavadeus.dev/"><img src="https://img.shields.io/badge/%F0%9F%8D%BD%EF%B8%8F_JOUER-tupreferedineravecqui.yavadeus.dev-ffe14d?style=for-the-badge&labelColor=0b1030" alt="Jouer" /></a>

<br /><br />

![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white&labelColor=141a45)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white&labelColor=141a45)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white&labelColor=141a45)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38BDF8?logo=tailwindcss&logoColor=white&labelColor=141a45)
![Playwright](https://img.shields.io/badge/e2e-Playwright-2EAD33?logo=playwright&logoColor=white&labelColor=141a45)
![License](https://img.shields.io/badge/license-MIT-ff2e88?labelColor=141a45)

</div>

---

## 🍽️ Le jeu

Ce soir, une seule personne a droit à ta table. Deux personnalités françaises apparaissent
côte à côte, avec photo, âge, fonction et un court résumé tiré de Wikipédia. Tu choisis,
tu confirmes, et la paire suivante entre en scène.

|                                  |                                                                                         |
| -------------------------------- | --------------------------------------------------------------------------------------- |
| 🏛️ **Politique**                 | Ministres, élus, anciens présidents                                                     |
| ⭐ **Artistes**                  | Cinéma, chanson, scène                                                                  |
| 📺 **Télé**                      | Animateurs, présentateurs, visages de la télé                                           |
| 💎 **Milliardaires ou pas loin** | Les plus grandes fortunes françaises                                                    |
| ⛓️ **Malgré eux**                | Célèbres pour une affaire judiciaire, jugée il y a plus de deux ans. Humour noir assumé |

- **Choisir** : clic sur une carte, puis « Confirmer » (ou « Annuler »). Au clavier : Tab puis Entrée.
- **Jamais deux fois le même duel**, et une fois tes classements remplis, au moins un dîner sur 15 ramène l'un de tes favoris ou de tes recalés.
- **Partager ce dilemme** : après un dîner, envoie le duel à un ami ou une amie, qui découvre en jouant si vous êtes d'accord.
- **Un filtre par catégorie**, caché par défaut : ajoute `?withfilter=true` à l'adresse.

## 📊 Les stats

« Mes stats » fait le bilan de tes soirées : nombre de dîners réservés, les 10 personnes
les plus invitées et les 10 plus recalées (avec podium et ex aequo), ta catégorie favorite
et la moins appréciée, avec le taux de chaque catégorie. Sous chaque personne, sa « bête
noire » et sa « proie favorite » : la catégorie qui la bat et celle qu'elle bat le plus. Le
tout filtrable par catégorie.

L'onglet « Tout le monde » montre la même chose pour l'ensemble des joueurs du site. Sous les
classements, « Ça divise » montre les personnes autant invitées que recalées.

> 🔒 **Ton historique ne quitte pas ton navigateur.** Pour les stats du site, seule la paire
> de chaque dîner (qui a été choisi, qui a été recalé) est envoyée : pas de compte, pas de
> cookie, pas d'identifiant, aucune trace de qui a choisi quoi.

## 📚 Les données

**645 personnalités françaises vivantes**, les plus connues de chaque domaine selon
[Wikidata](https://www.wikidata.org) (au nombre de Wikipédias qui leur consacrent un
article), complétées à la main pour les milliardaires et les « malgré eux ».

- Les résumés viennent de [Wikipédia](https://fr.wikipedia.org), chargés à la volée.
- Les photos viennent de [Wikimedia Commons](https://commons.wikimedia.org), sous licence
  libre, avec leur auteur et leur licence affichés sous chaque photo. Sans photo libre,
  la carte montre une silhouette en contre-jour.
- Les textes sont factuels : l'humour naît de la confrontation, jamais d'un commentaire
  sur les personnes.

## 🛠️ Développement

```bash
nvm use          # Node 26
make install
make start       # http://localhost:4903
```

| Commande        | Effet                                                               |
| --------------- | ------------------------------------------------------------------- |
| `make pool`     | Régénère `public/people.json` depuis Wikidata (~10 min, avec cache) |
| `make og`       | Régénère l'image de partage `public/og.png` depuis `design/og.html` |
| `make check`    | Build, lint, typecheck, knip, formatage, tests                      |
| `make test-e2e` | Tests de bout en bout (Chromium, Wikimedia simulé)                  |

Déployé sur [Vercel](https://vercel.com), stats du site dans Redis. La documentation technique (architecture, règles
du pool, conventions) est dans [AGENTS.md](AGENTS.md).

## ☕ Soutenir le projet

Si le jeu t'a fait rire, tu peux offrir un café à l'auteur :

<a href="https://buymeacoffee.com/julienmattiussi" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="40"></a>

## 📄 Licence

[MIT](LICENSE). Les photos restent sous la licence de leurs auteurs.

<div align="center">
<br />
<sub>Made with ❤️ by <a href="https://github.com/JulienMattiussi">YavaDeus</a></sub>
</div>
