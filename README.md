# Budget

An Obsidian plugin that renders a fixed monthly budget for one or more people as an editable dashboard, right inside a note.

![Budget dashboard in Obsidian](docs/screenshots/dashboard.png)

There is no separate database and no hidden file: the whole budget lives in a `budget` code block as JSON. You can edit it by hand or through the dashboard, which writes every change back to the block.

The plugin UI is currently in French (section labels, buttons, command name). Amounts are shown in euros with French number formatting. The screenshots in this README come from a demo vault with fictional data, rendered with the labels translated to English for presentation.

## Features

- **One column per person** with four sections: income, expenses, transfer to the shared account (*Versement compte commun*) and savings, each with its own total.
- **Computed synthesis** per person: remaining budget (*Reste à vivre*) and savings rate, plus a stacked bar showing how income is split between expenses, savings and remaining budget.
- **Shared charge toggle**: a `CC` checkbox on each expense line marks it as a shared household charge.
- **Investments** section per person, with a doughnut chart and a legend showing each line's amount and share.
- **Regulated savings ceilings** (Livret A, LDDS, LEP...): each entry is a 0-100 fill rate against the legal ceiling, displayed as a progress bar with the average fill rate.
- **Additional costs** (*Frais annexes*): free-form blocks with a title and line items, for anything outside the per-person budget (annual costs, shared income...).
- **Household total** card showing the combined income of everyone.
- **Expense breakdown** (*Répartition des dépenses*): a doughnut per person. Every expense that weighs at least 2% of the total gets its own color, smaller ones are grouped into an "Autres" slice, and the legend still lists every expense line with its amount and percentage.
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

The plugin is not published in the Obsidian community plugins catalog, so you build it from source and copy it into your vault. You need [Node.js](https://nodejs.org/) and Git.

1. Clone the repository and build the plugin:

   ```bash
   git clone https://github.com/JulienLach/obsidian-budget.git
   cd obsidian-budget
   npm install
   npm run build
   ```

   This creates `main.js` at the root of the repository.

2. Create the plugin folder in your vault and copy the three plugin files into it. `.obsidian` is a hidden folder at the root of the vault, and the folder name `budget` is the plugin `id` from `manifest.json`:

   ```bash
   mkdir -p "/path/to/your-vault/.obsidian/plugins/budget"
   cp main.js manifest.json styles.css "/path/to/your-vault/.obsidian/plugins/budget/"
   ```

3. In Obsidian, open *Settings → Community plugins*. Turn off *Restricted mode* if it is on, click the reload icon next to *Installed plugins*, then enable **Budget**.

To update, run `git pull` and `npm run build` again, copy the files over the old ones, then disable and re-enable the plugin (or restart Obsidian).

## Usage

1. Open the command palette and run **"Insérer un dashboard budget"** ("Insert a budget dashboard"). It inserts a `budget` block with one example person at the cursor.
2. Switch to Live Preview or Reading view to see the dashboard, then click labels and amounts to edit them.
3. Use the `+` buttons to add people, line items and *Frais annexes* blocks.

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
        { "label": "PEA", "amount": 5000 }
      ],
      "ceilings": [
        { "label": "Livret A", "amount": 65 },
        { "label": "LDDS", "amount": 100 }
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
- `ceilings[].amount` is a fill rate from 0 to 100 (percentage of the account's legal ceiling), not a euro value.
- `expenses[].cc` is optional and marks a shared charge.
- `id` must be unique per person. Missing sections default to empty lists, and unknown fields are preserved when the dashboard rewrites the block.

The synthesis is always computed from the data and never stored:

- **Reste à vivre** (remaining budget) = income - expenses - savings. `versementCommun` is shown in its own section but is not deducted, and investments are not part of the calculation either.
- **Taux d'épargne** (savings rate) = savings / income × 100.

## Development

```bash
npm install
npm run dev     # build in watch mode (esbuild)
npm run build   # production build to main.js
npm test        # unit tests (Vitest)
```

## License

MIT - see [LICENSE](LICENSE).
