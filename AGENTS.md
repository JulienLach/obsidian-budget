# AGENTS.md - obsidian-budget

Détails propres à ce projet. Les guidelines générales sont dans l'`AGENTS.md` global.

## Vue d'ensemble

Plugin Obsidian « Budget », publié dans le catalogue communautaire : il affiche un budget mensuel sous forme de tableau de bord modifiable dans une note. Ni backend ni base de données : les sections API, auth et SQL du global ne s'appliquent pas.

Stack : TypeScript et API Obsidian, sans framework ni dépendance à l'exécution. Bundle `main.js` avec esbuild. Fonctionnalités et format des données : `README.md`.

## Organisation (`src/`)

| Fichier | Rôle |
|---|---|
| `main.ts`, `settingsTab.ts` | Chargement du plugin, commande, ruban, réglages |
| `blockIO.ts` | Lire, valider et réécrire le JSON du bloc `budget` |
| `budgetMath.ts` | Calculs (totaux, reste à vivre, taux d'épargne), fonctions pures |
| `budgetMutations.ts` | Modifications : chaque fonction reçoit un `BudgetData` et en renvoie un nouveau |
| `dashboardController.ts` | Relie le bloc, l'affichage et l'écriture dans la note |
| `dashboardRenderer.ts` | Construction du DOM |
| `i18n.ts`, `format.ts` | Textes français et anglais, montants et devises |

## Règles

- **Le bloc `budget` de la note est la seule source de vérité** : rien n'est stocké ailleurs, et les valeurs calculées n'y sont jamais écrites
- **Ne jamais perdre les données de l'utilisateur** : le JSON peut être écrit à la main, donc chaque champ est vérifié à la lecture, et les champs inconnus sont conservés à la réécriture
- **Compatibilité** : un nouveau champ est optionnel, les blocs existants doivent continuer à s'afficher
- **Logique testable sans Obsidian** : ne pas importer `obsidian` dans `blockIO`, `budgetMath`, `budgetMutations`, `format` ni `i18n`, car les tests tournent sous Node
- **Textes** : toujours via `t()`, en français et en anglais
- **Mobile** : le plugin marche aussi sur téléphone, donc pas d'API Node ou Electron, et rien d'accessible uniquement au survol
- Le README et le CHANGELOG sont en anglais

## Commandes

`npm run dev` (esbuild en continu), `npm run typecheck`, `npm run lint` (règles officielles d'Obsidian), `npm test`, `npm run build`. La CI lance les quatre dernières.

## Git et publication

- Une branche et une PR par fonctionnalité, vers `develop`
- Release : version dans `manifest.json` et `package.json`, entrée dans `CHANGELOG.md`, PR `develop` → `main`, puis tag `X.Y.Z` **sans `v`** sur `main`. Le tag doit être égal à la version de `manifest.json`, sinon le workflow `cd.yml` échoue
- `main` reste la branche par défaut sur GitHub : Obsidian y lit `manifest.json` pour détecter les mises à jour
