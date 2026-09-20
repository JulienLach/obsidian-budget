import { Plugin } from "obsidian";
import { BUDGET_BLOCK_LANGUAGE } from "./blockIO";
import { renderBudgetDashboardBlock } from "./dashboardController";

const TEMPLATE = `{
  "people": [
    {
      "id": "personne-1",
      "name": "Alice",
      "color": "#4f8ef7",
      "income": [{ "label": "Salaire", "amount": 2000 }],
      "expenses": [{ "label": "Loyer", "amount": 600, "cc": true }],
      "savings": [{ "label": "Épargne mensuelle", "amount": 300 }]
    }
  ],
  "commonBlocks": []
}`;

export default class BudgetDashboardPlugin extends Plugin {
	async onload(): Promise<void> {
		this.registerMarkdownCodeBlockProcessor(BUDGET_BLOCK_LANGUAGE, (source, el, ctx) =>
			renderBudgetDashboardBlock(this.app, source, el, ctx)
		);

		this.addCommand({
			id: "insert-budget-dashboard",
			name: "Insérer un dashboard budget",
			editorCallback: (editor) => {
				editor.replaceSelection(`\`\`\`${BUDGET_BLOCK_LANGUAGE}\n${TEMPLATE}\n\`\`\`\n`);
			},
		});
	}

	onunload(): void {}
}
