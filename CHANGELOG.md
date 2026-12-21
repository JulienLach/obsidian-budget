# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.6] - 2026-12-21

### Added

- `Escape` cancels the edit of a label, an amount or a title
- Every `×` button asks for confirmation before removing anything: a line, a person or an *Other costs* block with all its lines

### Changed

- The household total card shows the whole household synthesis (left to live on, savings rate and allocation bar with expenses and savings), not only the combined income. Its income label follows the renamed *Income* section title

### Fixed

- An empty or invalid amount keeps the previous amount instead of becoming 0, and leaving a field without changing it no longer rewrites the note
- On touch screens, the `CC`, `/yr` and hide section buttons are always shown: they only appeared on hover, which does not exist on a phone or a tablet

## [1.0.5] - 2026-12-21

### Added

- A plugin setting to choose the currency of every amount (EUR by default, USD, GBP or CHF). Open dashboards are redrawn right away. Amounts are formatted, not converted
- Yearly line items: the `/yr` toggle on an income, expense, joint account transfer or savings line marks its amount as yearly (insurance, taxes...). The line shows its monthly equivalent and counts for one twelfth in the totals, the synthesis, the household total and the expense breakdown. Stored as `"yearly": true` on the line
- The *Joint account transfer*, *Investments* and *Savings ceilings* sections can be hidden for everyone with the eye button shown when hovering their title, and shown again from the *Hidden sections* bar at the top of the dashboard. Hidden sections are stored in an optional `hiddenSections` field of the block and keep their lines

### Fixed

- The allocation bar under the synthesis now shows the renamed *Expenses* and *Savings* section titles instead of the default labels

## [1.0.4] - 2026-12-05

### Added

- Section titles can be renamed by clicking them: the new title is shared by everyone and stored in an optional `sectionTitles` field of the block. Clearing a title restores the default one, which follows Obsidian's language
- People's names and *Other costs* block titles can be renamed by clicking them, instead of only in the JSON

## [1.0.3] - 2026-12-05

### Fixed

- The dashboard is full width again with the Minimal theme, which caps each block of a note with its own `--line-width` and `--max-width` variables

### Removed

- README: removed the Development section, which is of no use to plugin users

## [1.0.2] - 2026-12-05

### Added

- Added this changelog
- Release files now come with GitHub artifact attestations, which prove they were built from this repository by the release workflow

### Changed

- The ribbon icon opens the remembered budget note (the last one where a dashboard was displayed, followed on rename) instead of reading every note of the vault
- The wider note layout is now applied with a class set by the plugin, instead of CSS `:has()` selectors and `!important`
- README: installation from the community plugins catalog only, the source build moved to the Development section
- Development now happens on the `develop` branch: CI runs on pushes and pull requests to `develop`, and `develop` is merged into `main` before each release

## [1.0.1] - 2026-12-05

### Added

- README: install from a GitHub release (three files, no build needed), and documentation of the CI and release workflow

### Changed

- `authorUrl` in the manifest now points to the author's website
- README: savings ceilings are illustrated with a French and a UK example (Livret A, ISA)

### Fixed

- The dashboard now uses the full note width in Live Preview too: the stylesheet still targeted the old `budget-dashboard` block class, and the readable line width also capped the editor

## [1.0.0] - 2026-12-05

### Added

- Budget dashboard rendered from a `budget` JSON code block, edited inline: click a label or an amount to change it, the block is rewritten in the note
- One column per person: income, expenses, joint account transfer and savings, each with its total
- Per-person synthesis: money left to live on, savings rate, and a bar splitting income between expenses, savings and what is left
- `CC` toggle to mark an expense as a shared household charge
- Investments section with a doughnut chart per person
- Savings ceilings: fill rate (0-100) of savings accounts capped by law, with a progress bar and the average
- Other costs: free-form blocks for anything outside the per-person budget
- Household total income card
- Expense breakdown doughnut per person, with every expense line listed in the legend
- Drag-and-drop reordering of lines within a list, and a color picker per person
- "Insert dashboard" command, and a ribbon icon that opens the first note containing a budget block
- Interface in French or English, following Obsidian's language
- CI (type check, official Obsidian ESLint rules, tests, build) and a release workflow triggered by a version tag
