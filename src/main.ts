import { Notice, Plugin } from "obsidian";
import { BUDGET_BLOCK_LANGUAGE, containsBudgetBlock } from "./blockIO";
import { renderBudgetBlock } from "./dashboardController";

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

export default class BudgetPlugin extends Plugin {
	async onload(): Promise<void> {
		this.registerMarkdownCodeBlockProcessor(BUDGET_BLOCK_LANGUAGE, (source, el, ctx) =>
			renderBudgetBlock(this.app, source, el, ctx)
		);

		this.addCommand({
			id: "insert-budget",
			name: "Insérer un dashboard budget",
			editorCallback: (editor) => {
				editor.replaceSelection(`\`\`\`${BUDGET_BLOCK_LANGUAGE}\n${TEMPLATE}\n\`\`\`\n`);
			},
		});

		this.addRibbonIcon("dollar-sign", "Ouvrir le budget", () => this.openBudgetNote());
	}

	private async openBudgetNote(): Promise<void> {
		for (const file of this.app.vault.getMarkdownFiles()) {
			if (containsBudgetBlock(await this.app.vault.cachedRead(file))) {
				await this.app.workspace.getLeaf(false).openFile(file);
				return;
			}
		}
		new Notice("Aucune note ne contient de bloc budget.");
	}

	onunload(): void {}
}
