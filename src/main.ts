import { Notice, Plugin, getLanguage } from "obsidian";
import { BUDGET_BLOCK_LANGUAGE } from "./blockIO";
import { redrawDashboards, renderBudgetBlock } from "./dashboardController";
import { Currency, DEFAULT_CURRENCY, isCurrency, setCurrency } from "./format";
import { setLanguage, t } from "./i18n";
import { BudgetSettingTab, CurrencySettingHost } from "./settingsTab";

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

interface BudgetSettings {
	/** Note où un dashboard s'est affiché en dernier : l'icône du ruban l'ouvre sans parcourir le vault. */
	budgetNotePath: string | null;
	/** Devise de tous les montants affichés. */
	currency: Currency;
}

function toSettings(saved: unknown): BudgetSettings {
	const source = typeof saved === "object" && saved !== null ? (saved as Record<string, unknown>) : {};
	return {
		budgetNotePath: typeof source.budgetNotePath === "string" ? source.budgetNotePath : null,
		currency: isCurrency(source.currency) ? source.currency : DEFAULT_CURRENCY,
	};
}

export default class BudgetPlugin extends Plugin implements CurrencySettingHost {
	private budgetSettings: BudgetSettings = { budgetNotePath: null, currency: DEFAULT_CURRENCY };

	async onload(): Promise<void> {
		setLanguage(getLanguage());
		this.budgetSettings = toSettings(await this.loadData());
		setCurrency(this.budgetSettings.currency);
		this.addSettingTab(new BudgetSettingTab(this.app, this));

		this.registerMarkdownCodeBlockProcessor(BUDGET_BLOCK_LANGUAGE, (source, el, ctx) => {
			void this.rememberBudgetNote(ctx.sourcePath);
			renderBudgetBlock(this.app, source, el, ctx);
		});

		// Suit la note si elle est renommée ou déplacée, pour que l'icône du ruban continue de l'ouvrir.
		this.registerEvent(
			this.app.vault.on("rename", (file, oldPath) => {
				if (oldPath === this.budgetSettings.budgetNotePath) void this.rememberBudgetNote(file.path);
			})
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

	getCurrency(): Currency {
		return this.budgetSettings.currency;
	}

	async changeCurrency(currency: Currency): Promise<void> {
		this.budgetSettings.currency = currency;
		setCurrency(currency);
		redrawDashboards();
		await this.saveData(this.budgetSettings);
	}

	private async rememberBudgetNote(path: string): Promise<void> {
		if (path === this.budgetSettings.budgetNotePath || !this.app.vault.getFileByPath(path)) return;
		this.budgetSettings.budgetNotePath = path;
		await this.saveData(this.budgetSettings);
	}

	private async openBudgetNote(): Promise<void> {
		const path = this.budgetSettings.budgetNotePath;
		const file = path ? this.app.vault.getFileByPath(path) : null;
		if (!file) {
			new Notice(t().noBudgetNote);
			return;
		}
		await this.app.workspace.getLeaf(false).openFile(file);
	}

	onunload(): void {}
}
