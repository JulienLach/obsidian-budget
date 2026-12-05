# Budget

An Obsidian plugin that renders a fixed monthly budget for one or more people as an editable dashboard, right inside a note.

![Budget dashboard in Obsidian](docs/screenshots/dashboard.png)

There is no separate database and no hidden file: the whole budget lives in a `budget` code block as JSON. You can edit it by hand or through the dashboard, which writes every change back to the block.

The interface follows Obsidian's language: French when Obsidian is set to French, English otherwise. Amounts are shown in euros, formatted for that language.

## Features

- **One column per person** with four sections: income, expenses, joint account transfer and savings, each with its own total.
- **Computed synthesis** per person: money left to live on and savings rate, plus a stacked bar showing how income is split between expenses, savings and what is left.
- **Shared charge toggle**: a `CC` checkbox on each expense line marks it as a shared household charge.
- **Investments** section per person, with a doughnut chart and a legend showing each line's amount and share.
- **Savings ceilings** for savings accounts capped by law, such as the French Livret A (balance ceiling) or the UK ISA (yearly allowance): each entry is a 0-100 fill rate against that limit, displayed as a progress bar with the average fill rate.
- **Other costs**: free-form blocks with a title and line items, for anything outside the per-person budget (annual costs, shared income...).
- **Household total** card showing the combined income of everyone.
- **Expense breakdown**: a doughnut per person. Every expense that weighs at least 2% of the total gets its own color, smaller ones are grouped into an "Other" slice, and the legend still lists every expense line with its amount and percentage.
- **Inline editing**: click a label or an amount to edit it. Add or remove people, line items and blocks with the `+` and `×` buttons.
- **Drag-and-drop reordering** of line items within the same list.
- **Per-person color** picked from the column header, used as the column's accent band.
- **Ribbon icon** (dollar sign) that opens the first note in the vault containing a `budget` block.
- **Wider notes**: a note containing a dashboard ignores the readable line length setting so the columns have room. Other notes are not affected.
- Styling follows the active Obsidian theme (light, dark and community themes).

## Screenshots

| Light theme | Investments and savings ceilings |
| --- | --- |
| ![Monthly budget in the light theme](docs/screenshots/dashboard-light.png) | ![Investments doughnuts and savings ceilings](docs/screenshots/investments.png) |

![Additional costs, household total and expense breakdown](docs/screenshots/expense-breakdown.png)

## Installation

### From the community plugins catalog

Once the plugin is listed in the Obsidian community catalog, open *Settings → Community plugins → Browse*, search for "Budget", then install and enable it.

### From a GitHub release

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/JulienLach/obsidian-budget/releases/latest).
2. Create the folder `<your-vault>/.obsidian/plugins/budget/` and put the three files in it. `.obsidian` is a hidden folder at the root of the vault, and `budget` is the plugin `id` from `manifest.json`.
3. In Obsidian, open *Settings → Community plugins*. Turn off *Restricted mode* if it is on, click the reload icon next to *Installed plugins*, then enable **Budget**.

To update, replace the three files with the ones from the new release, then disable and re-enable the plugin.

### From source

You need [Node.js](https://nodejs.org/) 20 or later and Git:

```bash
git clone https://github.com/JulienLach/obsidian-budget.git
cd obsidian-budget
npm install
npm run build
```

The build creates `main.js` at the root of the repository. Copy it with `manifest.json` and `styles.css` into the plugin folder, as in step 2 above.

## Usage

1. Open the command palette and run **Budget: Insert dashboard** (*Insérer un dashboard* in French). It inserts a `budget` block with one example person at the cursor.
2. Switch to Live Preview or Reading view to see the dashboard, then click labels and amounts to edit them.
3. Use the `+` buttons to add people, line items and *Other costs* blocks.

Every edit rewrites the JSON inside the block, so the note stays the single source of truth. If the JSON is invalid, the block shows the parse error and the raw content instead of the dashboard.

The ceilings list is only displayed once a person has at least one entry, so add the first one directly in the JSON.

## Data format

The `budget` block contains a JSON object:

```json
{
  "people": [
    {
      "id": "alice",
      "name": "Alice",
      "color": "#4f8ef7",
      "income": [{ "label": "Salary", "amount": 2400 }],
      "expenses": [
        { "label": "Rent", "amount": 700, "cc": true },
        { "label": "Phone", "amount": 15 }
      ],
      "versementCommun": [{ "label": "Shared account", "amount": 300 }],
      "savings": [{ "label": "Monthly savings", "amount": 250 }],
      "investments": [
        { "label": "Life insurance", "amount": 8000 },
        { "label": "Index funds", "amount": 5000 }
      ],
      "ceilings": [
        { "label": "Livret A", "amount": 65 },
        { "label": "ISA", "amount": 100 }
      ]
    }
  ],
  "commonBlocks": [
    {
      "title": "Annual costs",
      "items": [{ "label": "Car inspection", "amount": 80 }]
    }
  ]
}
```

- `income`, `expenses`, `versementCommun` and `savings` amounts are monthly amounts in euros. `commonBlocks` items are free-form euro amounts.
- `investments[].amount` is the amount invested so far in euros (a balance, not a monthly figure).
- `ceilings[].amount` is a fill rate from 0 to 100 (percentage of the account's legal limit), not a euro value.
- `expenses[].cc` is optional and marks a shared charge.
- `id` must be unique per person. Missing sections default to empty lists, and unknown fields are preserved when the dashboard rewrites the block.

The synthesis is always computed from the data and never stored:

- **Left to live on** = income - expenses - savings. `versementCommun` is shown in its own section but is not deducted, and investments are not part of the calculation either.
- **Savings rate** = savings / income × 100.

## Development

```bash
npm install
npm run dev        # build in watch mode (esbuild)
npm run build      # production build to main.js
npm run typecheck  # TypeScript type check
npm run lint       # official Obsidian ESLint rules (eslint-plugin-obsidianmd)
npm test           # unit tests (Vitest)
```

Development happens on the `develop` branch, where GitHub Actions runs these checks on every push and pull request. To publish a release, set the new `version` in `manifest.json` (and in `versions.json` if `minAppVersion` changes), update `CHANGELOG.md`, merge `develop` into `main`, then push a tag on `main` with exactly that version, without a `v` prefix (for example `1.0.2`). The release workflow builds the plugin and attaches `main.js`, `manifest.json` and `styles.css` to the GitHub release.

## License

MIT - see [LICENSE](LICENSE).
