# AGENTS.md - obsidian-budget

Project-specific guide for coding agents. The maintainer's general guidelines live in a personal global `AGENTS.md`, outside this repository.

## Overview

"Budget" is an Obsidian plugin published in the community catalog: it renders a monthly budget as an editable dashboard inside a note. There is no backend and no database: the API, auth and SQL sections of the global guidelines do not apply.

Stack: TypeScript and the Obsidian API, with no framework and no runtime dependency. Bundled into `main.js` with esbuild. Features and data format: see `README.md`.

## Code layout (`src/`)

| File | Role |
|---|---|
| `main.ts`, `settingsTab.ts` | Plugin loading, command, ribbon icon, settings |
| `blockIO.ts` | Read, validate and rewrite the JSON of the `budget` block |
| `budgetMath.ts` | Calculations (totals, left to live on, savings rate), pure functions |
| `budgetMutations.ts` | Edits: each function takes a `BudgetData` and returns a new one |
| `dashboardController.ts` | Connects the block, the display and writes to the note |
| `dashboardRenderer.ts` | DOM construction |
| `i18n.ts`, `format.ts` | French and English strings, amounts and currencies |

## Rules

- **The note's `budget` block is the single source of truth**: nothing is stored elsewhere, and computed values are never written to it
- **Never lose user data**: the JSON can be written by hand, so every field is checked when read, and unknown fields are preserved when the block is rewritten
- **Compatibility**: new fields are optional, existing blocks must keep rendering
- **Logic testable without Obsidian**: do not import `obsidian` in `blockIO`, `budgetMath`, `budgetMutations`, `format` or `i18n`, because the tests run under Node
- **Strings**: always through `t()`, in both French and English
- **Mobile**: the plugin also runs on phones, so no Node or Electron API, and nothing reachable only on hover
- Documentation (README, CHANGELOG, this file) is written in English

## Commands

`npm run dev` (esbuild in watch mode), `npm run typecheck`, `npm run lint` (official Obsidian rules), `npm test`, `npm run build`. CI runs the last four.

## Git and releases

- One branch and one PR per feature, targeting `develop`
- Release: bump the version in `manifest.json` and `package.json`, add a `CHANGELOG.md` entry, open a PR `develop` → `main`, then push a tag `X.Y.Z` **without a `v`** on `main`. The tag must match the version in `manifest.json`, otherwise the `cd.yml` workflow fails
- `main` stays the default branch on GitHub: Obsidian reads `manifest.json` there to detect updates
