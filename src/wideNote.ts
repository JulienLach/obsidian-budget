import { MarkdownRenderChild } from "obsidian";

const WIDE_NOTE_CLASS = "budget-wide-note";
const NOTE_VIEW_SELECTOR = ".markdown-source-view, .markdown-preview-view";
const DASHBOARD_SELECTOR = ".budget-dashboard";

/**
 * Élargit la note qui affiche un dashboard : pose une classe sur la vue de la note
 * (Live Preview ou mode Lecture) tant que le dashboard est affiché, et la retire quand
 * Obsidian décharge ce rendu (note modifiée, autre note ouverte, plugin désactivé).
 * Remplace un sélecteur CSS :has(), coûteux car réévalué à chaque changement du DOM.
 */
export class WideNoteChild extends MarkdownRenderChild {
	private noteView: HTMLElement | null = null;

	onload(): void {
		// Au moment du rendu, le bloc n'est pas encore dans la page : on attend son insertion pour trouver la vue.
		const stopWatching = this.containerEl.onNodeInserted(() => {
			this.noteView = this.containerEl.closest<HTMLElement>(NOTE_VIEW_SELECTOR);
			this.noteView?.addClass(WIDE_NOTE_CLASS);
		}, true);
		this.register(stopWatching);
	}

	onunload(): void {
		if (this.noteView && !this.hasOtherDashboard(this.noteView)) this.noteView.removeClass(WIDE_NOTE_CLASS);
	}

	/** Une autre instance du dashboard peut déjà être affichée dans la vue (nouveau rendu après une édition). */
	private hasOtherDashboard(view: HTMLElement): boolean {
		return Array.from(view.querySelectorAll(DASHBOARD_SELECTOR)).some((dashboard) => !this.containerEl.contains(dashboard));
	}
}
