import { App, MarkdownPostProcessorContext, Notice, TFile } from "obsidian";
import {
	AddItemTarget,
	addCommonBlock,
	addItem,
	addPerson,
	moveItem,
	removeCommonBlock,
	removeItem,
	removePerson,
	updateItemAmount,
	updateItemCC,
	updateItemLabel,
	updatePersonColor,
} from "./budgetMutations";
import { BudgetParseError, parseBudgetBlock, replaceBlockContent, serializeBudgetData } from "./blockIO";
import { renderDashboard } from "./dashboardRenderer";
import { BudgetData, ItemLocation, LineItem, Person } from "./types";

let personCounter = 0;

// Chaque écriture (persist) fait qu'Obsidian ré-analyse la note et rappelle
// renderBudgetDashboardBlock avec une toute nouvelle instance, sans mémoire
// de l'édition en cours dans l'ancienne. On garde donc l'intention "garder
// cette ligne ouverte" ici, hors de toute closure d'instance, pour qu'elle
// survive à ce ré-affichage externe et pas seulement au rendu local immédiat.
const pendingAutoEditByPath = new Map<string, ItemLocation>();

function createEmptyPerson(): Person {
	personCounter += 1;
	return {
		id: `personne-${Date.now()}-${personCounter}`,
		name: "Nouvelle personne",
		color: "#4f8ef7",
		income: [],
		expenses: [],
		versementCommun: [],
		savings: [],
	};
}

function createEmptyLineItem(): LineItem {
	return { label: "Nouveau poste", amount: 0 };
}

function locationOfNewItem(data: BudgetData, target: AddItemTarget): ItemLocation {
	if (target.kind === "personItem") {
		const person = data.people.find((candidate) => candidate.id === target.personId);
		const items = person ? person[target.section] : [];
		return { kind: "personItem", section: target.section, personId: target.personId, index: items.length - 1 };
	}
	const block = data.commonBlocks[target.blockIndex];
	const items = block ? block.items : [];
	return { kind: "commonItem", blockIndex: target.blockIndex, itemIndex: items.length - 1 };
}

export function renderBudgetDashboardBlock(
	app: App,
	source: string,
	el: HTMLElement,
	ctx: MarkdownPostProcessorContext
): void {
	let data: BudgetData;
	try {
		data = parseBudgetBlock(source);
	} catch (error) {
		renderParseError(el, error as BudgetParseError, source);
		return;
	}

	let pending: Promise<void> = Promise.resolve();
	let pendingAutoEdit: ItemLocation | null = pendingAutoEditByPath.get(ctx.sourcePath) ?? null;
	pendingAutoEditByPath.delete(ctx.sourcePath);

	const persist = (next: BudgetData): Promise<void> => {
		pending = pending.catch(() => {}).then(async () => {
			const file = app.vault.getAbstractFileByPath(ctx.sourcePath);
			if (!(file instanceof TFile)) {
				new Notice("Budget Dashboard : impossible de retrouver la note pour enregistrer les modifications.");
				return;
			}

			const section = ctx.getSectionInfo(el);
			if (!section) {
				new Notice(
					"Budget Dashboard : impossible de localiser le bloc dans la note (note renommée, aperçu, ou bloc intégré ailleurs) ; modification non enregistrée."
				);
				return;
			}

			try {
				await app.vault.process(file, (content) =>
					replaceBlockContent(content, section.lineStart, section.lineEnd, serializeBudgetData(next))
				);
			} catch (error) {
				new Notice(`Budget Dashboard : échec de l'enregistrement — ${(error as Error).message}`);
			}
		});
		return pending;
	};

	const rerender = (next: BudgetData): void => {
		data = next;
		draw();
		void persist(next);
	};

	const draw = (): void => {
		const autoEditLocation = pendingAutoEdit;
		pendingAutoEdit = null;
		renderDashboard(
			el,
			data,
			{
				onAmountChange: (location: ItemLocation, amount: number) => rerender(updateItemAmount(data, location, amount)),
				onLabelChange: (location: ItemLocation, label: string) => rerender(updateItemLabel(data, location, label)),
				onRemoveItem: (location: ItemLocation) => rerender(removeItem(data, location)),
				onAddItem: (target: AddItemTarget) => {
					const next = addItem(data, target, createEmptyLineItem());
					const location = locationOfNewItem(next, target);
					pendingAutoEdit = location;
					pendingAutoEditByPath.set(ctx.sourcePath, location);
					rerender(next);
				},
				onAddPerson: () => rerender(addPerson(data, createEmptyPerson())),
				onRemovePerson: (personId: string) => rerender(removePerson(data, personId)),
				onColorChange: (personId: string, color: string) => rerender(updatePersonColor(data, personId, color)),
				onCCChange: (location: ItemLocation, cc: boolean, keepEditing?: boolean) => {
					const next = updateItemCC(data, location, cc);
					data = next;
					if (keepEditing) {
						// La coche CC n'entre dans aucun total affiché : pas besoin de tout
						// redessiner (et donc de fermer l'éditeur de libellé en cours) pour
						// refléter le changement, juste de le persister. On mémorise quand
						// même l'intention pour le ré-affichage externe qui suivra l'écriture.
						pendingAutoEditByPath.set(ctx.sourcePath, location);
						void persist(next);
					} else {
						rerender(next);
					}
				},
				onMoveItem: (location: ItemLocation, toIndex: number) => rerender(moveItem(data, location, toIndex)),
				onAddCommonBlock: () => rerender(addCommonBlock(data, { title: "Nouveau bloc", items: [] })),
				onRemoveCommonBlock: (blockIndex: number) => rerender(removeCommonBlock(data, blockIndex)),
			},
			autoEditLocation
		);
	};

	draw();
}

function renderParseError(el: HTMLElement, error: BudgetParseError, source: string): void {
	el.empty();
	el.addClass("budget-dashboard-error");
	el.createDiv({ text: `Impossible d'afficher le dashboard : ${error.message}` });
	el.createEl("pre", { text: source });
}
