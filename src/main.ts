import { Notice, Plugin, getLanguage } from "obsidian";
import { BUDGET_BLOCK_LANGUAGE, containsBudgetBlock } from "./blockIO";
import { renderBudgetBlock } from "./dashboardController";
import { setLanguage, t } from "./i18n";

// Bloc de départ inséré par la commande, avec des libellés dans la langue d'Obsidian.
function templateBlock(): string {
	const labels = t().template;
	const example = {
		people: [
			{
				id: "person-1",
				name: labels.personName,
				color: "#4f8ef7",
				income: [{ label: labels.salary, amount: 2000 }],
				expenses: [{ label: labels.rent, amount: 600, cc: true }],
				savings: [{ label: labels.monthlySavings, amount: 300 }],
			},
		],
		commonBlocks: [],
	};
	return JSON.stringify(example, null, 2);
}

export default class BudgetPlugin extends Plugin {
	async onload(): Promise<void> {
		setLanguage(getLanguage());

		this.registerMarkdownCodeBlockProcessor(BUDGET_BLOCK_LANGUAGE, (source, el, ctx) =>
			renderBudgetBlock(this.app, source, el, ctx)
		);

		this.addCommand({
			id: "insert-dashboard",
			name: t().insertDashboard,
			editorCallback: (editor) => {
				editor.replaceSelection(`\`\`\`${BUDGET_BLOCK_LANGUAGE}\n${templateBlock()}\n\`\`\`\n`);
			},
		});

		this.addRibbonIcon("dollar-sign", t().openBudget, () => this.openBudgetNote());
	}

	private async openBudgetNote(): Promise<void> {
		for (const file of this.app.vault.getMarkdownFiles()) {
			if (containsBudgetBlock(await this.app.vault.cachedRead(file))) {
				await this.app.workspace.getLeaf(false).openFile(file);
				return;
			}
		}
		new Notice(t().noBudgetNote);
	}

	onunload(): void {}
}
