import { App, Modal } from "obsidian";
import { t } from "./i18n";

/** Demande confirmation avant toute suppression : un clic de travers sur une croix ne doit rien effacer. */
export class ConfirmModal extends Modal {
	constructor(
		app: App,
		private readonly message: string,
		private readonly onConfirm: () => void
	) {
		super(app);
	}

	onOpen(): void {
		this.contentEl.createEl("p", { text: this.message });
		const buttons = this.contentEl.createDiv({ cls: "modal-button-container" });
		// mod-warning plutôt que setDestructive(), qui n'existe que depuis Obsidian 1.13.
		const confirmButton = buttons.createEl("button", { cls: "mod-warning", text: t().remove });
		confirmButton.addEventListener("click", () => {
			this.close();
			this.onConfirm();
		});
		const cancelButton = buttons.createEl("button", { text: t().cancel });
		cancelButton.addEventListener("click", () => this.close());
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
