import { App, MarkdownPostProcessorContext, MarkdownRenderChild, Notice, TFile } from "obsidian";
import {
	AddItemTarget,
	addCommonBlock,
	addItem,
	addPerson,
	moveItem,
	removeCommonBlock,
	removeItem,
	removePerson,
	setSectionHidden,
	updateCommonBlockTitle,
	updateItemAmount,
	updateItemCC,
	updateItemLabel,
	updateItemYearly,
	updatePersonColor,
	updatePersonName,
	updateSectionTitle,
} from "./budgetMutations";
import { BudgetParseError, parseBudgetBlock, replaceBlockContent, serializeBudgetData } from "./blockIO";
import { ConfirmModal } from "./confirmModal";
import { renderDashboard } from "./dashboardRenderer";
import { labelled, t } from "./i18n";
import { BudgetData, HideableSection, ItemLocation, ItemSection, LineItem, Person } from "./types";
import { WideNoteChild } from "./wideNote";

let personCounter = 0;

// Chaque écriture (persist) fait qu'Obsidian ré-analyse la note et rappelle
// renderBudgetBlock avec une toute nouvelle instance, sans mémoire
// de l'édition en cours dans l'ancienne. On garde donc l'intention "garder
// cette ligne ouverte" ici, hors de toute closure d'instance, pour qu'elle
// survive à ce ré-affichage externe et pas seulement au rendu local immédiat.
const pendingAutoEditByPath = new Map<string, ItemLocation>();

// Dashboards affichés : un réglage changé (la devise) les redessine sans rouvrir la note.
const visibleDashboards = new Set<() => void>();

export function redrawDashboards(): void {
	visibleDashboards.forEach((draw) => draw());
}

function createEmptyPerson(): Person {
	personCounter += 1;
	return {
		id: `personne-${Date.now()}-${personCounter}`,
		name: t().newPerson,
		color: "#4f8ef7",
		income: [],
		expenses: [],
		versementCommun: [],
		savings: [],
		investments: [],
		ceilings: [],
	};
}

function createEmptyLineItem(): LineItem {
	return { label: t().newItem, amount: 0 };
}

function itemAt(data: BudgetData, location: ItemLocation): LineItem | undefined {
	if (location.kind === "personItem") {
		return data.people.find((person) => person.id === location.personId)?.[location.section][location.index];
	}
	return data.commonBlocks[location.blockIndex]?.items[location.itemIndex];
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

export function renderBudgetBlock(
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
	ctx.addChild(new WideNoteChild(el));

	let pending: Promise<void> = Promise.resolve();
	let pendingAutoEdit: ItemLocation | null = pendingAutoEditByPath.get(ctx.sourcePath) ?? null;
	pendingAutoEditByPath.delete(ctx.sourcePath);

	const persist = (next: BudgetData): Promise<void> => {
		pending = pending.catch(() => {}).then(async () => {
			const file = app.vault.getAbstractFileByPath(ctx.sourcePath);
			if (!(file instanceof TFile)) {
				new Notice(t().noteNotFound);
				return;
			}

			const section = ctx.getSectionInfo(el);
			if (!section) {
				new Notice(t().blockNotFound);
				return;
			}

			try {
				await app.vault.process(file, (content) =>
					replaceBlockContent(content, section.lineStart, section.lineEnd, serializeBudgetData(next))
				);
			} catch (error) {
				new Notice(`${t().saveFailed} - ${(error as Error).message}`);
			}
		});
		return pending;
	};

	const askConfirmation = (message: string, onConfirm: () => void): void => new ConfirmModal(app, message, onConfirm).open();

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
				onSectionTitleChange: (section: ItemSection, title: string) =>
					rerender(updateSectionTitle(data, section, title, t().sections[section])),
				onSectionHiddenChange: (section: HideableSection, hidden: boolean) =>
					rerender(setSectionHidden(data, section, hidden)),
				onRemoveItem: (location: ItemLocation) => {
					const label = itemAt(data, location)?.label ?? "";
					askConfirmation(t().confirmRemoveItem(label), () => rerender(removeItem(data, location)));
				},
				onAddItem: (target: AddItemTarget) => {
					const next = addItem(data, target, createEmptyLineItem());
					const location = locationOfNewItem(next, target);
					pendingAutoEdit = location;
					pendingAutoEditByPath.set(ctx.sourcePath, location);
					rerender(next);
				},
				onAddPerson: () => rerender(addPerson(data, createEmptyPerson())),
				onRemovePerson: (personId: string) => {
					const name = data.people.find((person) => person.id === personId)?.name ?? "";
					askConfirmation(t().confirmRemovePerson(name), () => rerender(removePerson(data, personId)));
				},
				onColorChange: (personId: string, color: string) => rerender(updatePersonColor(data, personId, color)),
				onPersonNameChange: (personId: string, name: string) => rerender(updatePersonName(data, personId, name)),
				onCommonBlockTitleChange: (blockIndex: number, title: string) =>
					rerender(updateCommonBlockTitle(data, blockIndex, title)),
				onCCChange: (location: ItemLocation, cc: boolean) => rerender(updateItemCC(data, location, cc)),
				onYearlyChange: (location: ItemLocation, yearly: boolean) =>
					rerender(updateItemYearly(data, location, yearly)),
				onMoveItem: (location: ItemLocation, toIndex: number) => rerender(moveItem(data, location, toIndex)),
				onAddCommonBlock: () => rerender(addCommonBlock(data, { title: t().newBlock, items: [] })),
				onRemoveCommonBlock: (blockIndex: number) => {
					const title = data.commonBlocks[blockIndex]?.title ?? "";
					askConfirmation(t().confirmRemoveBlock(title), () => rerender(removeCommonBlock(data, blockIndex)));
				},
			},
			autoEditLocation
		);
	};

	draw();
	const lifecycle = new MarkdownRenderChild(el);
	visibleDashboards.add(draw);
	lifecycle.register(() => visibleDashboards.delete(draw));
	ctx.addChild(lifecycle);
}

function renderParseError(el: HTMLElement, error: BudgetParseError, source: string): void {
	el.empty();
	el.addClass("budget-dashboard-error");
	el.createDiv({ text: labelled(t().cannotRender, error.message) });
	el.createEl("pre", { text: source });
}
