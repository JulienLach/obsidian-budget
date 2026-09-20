import { Plugin } from "obsidian";

export default class BudgetDashboardPlugin extends Plugin {
	async onload(): Promise<void> {
		console.log("Budget Dashboard plugin loaded");
	}

	onunload(): void {}
}
