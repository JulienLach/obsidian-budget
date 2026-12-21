# Budget

An Obsidian plugin that renders a fixed monthly budget for one or more people as an editable dashboard, right inside a note.

![Budget dashboard in Obsidian](docs/screenshots/dashboard.png)

There is no separate database and no hidden file: the whole budget lives in a `budget` code block as JSON. You can edit it by hand or through the dashboard, which writes every change back to the block.

The interface follows Obsidian's language: French when Obsidian is set to French, English otherwise. Amounts are shown in euros by default, formatted for that language: pick the US dollar, the pound sterling or the Swiss franc instead in *Settings → Budget*.

## Features

- **One column per person** with four sections: income, expenses, joint account transfer and savings, each with its own total.
- **Computed synthesis** per person: money left to live on and savings rate, plus a stacked bar showing how income is split between expenses, savings and what is left.
- **Shared charge toggle**: a `CC` checkbox on each expense line marks it as a shared household charge.
- **Yearly line items**: a `/yr` toggle (*/an* in French) on income, expense, joint account transfer and savings lines turns the amount you typed into a yearly amount, for insurance, taxes or a yearly bonus. The line shows its monthly equivalent next to it, and counts for one twelfth everywhere else in the dashboard.
- **Investments** section per person, with a doughnut chart and a legend showing each line's amount and share.
- **Savings ceilings** for savings accounts capped by law, such as the French Livret A (balance ceiling) or the UK ISA (yearly allowance): each entry is a 0-100 fill rate against that limit, displayed as a progress bar with the average fill rate.
- **Other costs**: free-form blocks with a title and line items, for anything outside the per-person budget (annual costs, shared income...).
- **Household total** card: the combined income of everyone, then the same synthesis as each person, computed for the whole household (left to live on, savings rate, and the bar splitting income between expenses, savings and what is left).
- **Expense breakdown**: a doughnut per person. Every expense that weighs at least 2% of the total gets its own color, smaller ones are grouped into an "Other" slice, and the legend still lists every expense line with its amount and percentage.
- **Inline editing**: click a label or an amount to edit it, then press `Enter` to save or `Escape` to cancel. An empty or invalid amount keeps the previous one. Add or remove people, line items and blocks with the `+` and `×` buttons. Every `×` asks for confirmation before removing a line, a person or an *Other costs* block.
- **Renamable titles**: click a person's name or an *Other costs* block title to rename it. Click a section title (for example *Joint account transfer*) to rename it for everyone, and clear it to get the default title back. The renamed *Expenses* and *Savings* titles are also used in the allocation bar.
- **Hideable sections**: hover the *Joint account transfer*, *Investments* or *Savings ceilings* title and click the eye button to hide that section for everyone, for example when there is no joint account. Hidden sections are listed at the top of the dashboard, click one to show it again. Income, expenses and savings feed the synthesis, so they cannot be hidden.
- **Drag-and-drop reordering** of line items within the same list.
- **Per-person color** picked from the column header, used as the column's accent band.
- **Ribbon icon** (dollar sign) that opens your budget note: the plugin remembers the last note where a dashboard was displayed, and follows it if you rename or move it. It never scans the vault.
- **Wider notes**: a note containing a dashboard ignores the readable line length setting so the columns have room. Other notes are not affected.
- **Currency setting**: amounts are formatted in euros by default, or in US dollars, pounds sterling or Swiss francs, picked in the plugin settings.
- **Phones and tablets**: on a computer the `CC`, `/yr` and eye buttons appear when hovering a line or a section; on touch screens they are always shown.
- Styling follows the active Obsidian theme (light, dark and community themes).

## Screenshots

| Light theme | Investments and savings ceilings |
| --- | --- |
| ![Monthly budget in the light theme](docs/screenshots/dashboard-light.png) | ![Investments doughnuts and savings ceilings](docs/screenshots/investments.png) |

![Additional costs, household total and expense breakdown](docs/screenshots/expense-breakdown.png)

## Installation

Open *Settings → Community plugins → Browse* in Obsidian, search for "Budget", then install and enable it.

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
        { "label": "Phone", "amount": 15 },
        { "label": "Car insurance", "amount": 480, "yearly": true }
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
  ],
  "sectionTitles": { "versementCommun": "Joint savings" },
  "hiddenSections": ["ceilings"]
}
```

- `income`, `expenses`, `versementCommun` and `savings` amounts are monthly amounts, unless the line is marked `yearly`. `commonBlocks` items are free-form amounts. Every amount is in the currency chosen in the plugin settings, which only changes how amounts are displayed: nothing is converted.
- `investments[].amount` is the amount invested so far (a balance, not a monthly figure).
- `ceilings[].amount` is a fill rate from 0 to 100 (percentage of the account's legal limit), not a money value.
- `expenses[].cc` is optional and marks a shared charge.
- `yearly` is optional on `income`, `expenses`, `versementCommun` and `savings` lines: `"yearly": true` means `amount` is a yearly amount, counted as `amount / 12` per month in every total.
- `sectionTitles` is optional and holds the section titles renamed from the dashboard, shared by everyone. Its keys are the section names (`income`, `expenses`, `versementCommun`, `savings`, `investments`, `ceilings`); a missing key keeps the default title, in Obsidian's language.
- `hiddenSections` is optional and lists the sections hidden from the dashboard, for everyone: `versementCommun`, `investments` and `ceilings`. Their lines stay in the block and come back when the section is shown again.
- `id` must be unique per person. Missing sections default to empty lists, and unknown fields are preserved when the dashboard rewrites the block.

The synthesis is always computed from the data and never stored, with yearly lines counted as one twelfth:

- **Left to live on** = income - expenses - savings. `versementCommun` is shown in its own section but is not deducted, and investments are not part of the calculation either.
- **Savings rate** = savings / income × 100.

The household total card applies the same formulas to everyone's income, expenses and savings added up.

## License

MIT - see [LICENSE](LICENSE).
