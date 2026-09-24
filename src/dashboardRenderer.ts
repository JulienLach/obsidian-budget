import { AddItemTarget } from "./budgetMutations";
import { computeSynthesis, sumLineItems } from "./budgetMath";
import { BudgetData, CommonBlock, ExpenseItem, ItemLocation, ItemSection, LineItem, Person } from "./types";

function preventFocusLoss(button: HTMLElement): void {
	button.addEventListener("mousedown", (event) => event.preventDefault());
}

export interface DashboardCallbacks {
	onAmountChange: (location: ItemLocation, amount: number) => void;
	onLabelChange: (location: ItemLocation, label: string) => void;
	onRemoveItem: (location: ItemLocation) => void;
	onAddItem: (target: AddItemTarget) => void;
	onAddPerson: () => void;
	onRemovePerson: (personId: string) => void;
	onColorChange: (personId: string, color: string) => void;
	onCCChange: (location: ItemLocation, cc: boolean) => void;
	onAddCommonBlock: () => void;
	onRemoveCommonBlock: (blockIndex: number) => void;
}

const SECTION_LABELS: Record<ItemSection, string> = {
	income: "Revenus",
	expenses: "Dépenses",
	savings: "Épargne",
};

export function renderDashboard(container: HTMLElement, data: BudgetData, callbacks: DashboardCallbacks): void {
	container.empty();
	container.addClass("budget-dashboard");

	const columns = container.createDiv({ cls: "budget-dashboard__columns" });

	for (const person of data.people) {
		renderPersonColumn(columns, person, callbacks);
	}

	const addPersonButton = container.createEl("button", {
		cls: "budget-dashboard__add-person",
		text: "+ Ajouter une personne",
	});
	preventFocusLoss(addPersonButton);
	addPersonButton.addEventListener("click", () => callbacks.onAddPerson());

	renderCommonColumn(container, data.commonBlocks, callbacks);
}

function renderPersonColumn(parent: HTMLElement, person: Person, callbacks: DashboardCallbacks): void {
	const column = parent.createDiv({ cls: "budget-dashboard__person" });
	if (CSS.supports("color", person.color)) {
		column.style.setProperty("--budget-person-color", person.color);
	}

	const header = column.createDiv({ cls: "budget-dashboard__person-header" });
	header.createSpan({ text: person.name });

	const actions = header.createDiv({ cls: "budget-dashboard__person-header-actions" });

	const colorInput = actions.createEl("input", { cls: "budget-dashboard__color-input", type: "color" });
	colorInput.value = CSS.supports("color", person.color) ? person.color : "#888888";
	colorInput.addEventListener("input", () => callbacks.onColorChange(person.id, colorInput.value));

	const removeButton = actions.createEl("button", { cls: "budget-dashboard__remove", text: "×" });
	preventFocusLoss(removeButton);
	removeButton.addEventListener("click", () => callbacks.onRemovePerson(person.id));

	(["income", "expenses", "savings"] as ItemSection[]).forEach((section) => {
		renderSection(column, person, section, callbacks);
	});

	renderSynthesis(column, person);
}

function renderSection(column: HTMLElement, person: Person, section: ItemSection, callbacks: DashboardCallbacks): void {
	const sectionEl = column.createDiv({ cls: `budget-dashboard__section budget-dashboard__section--${section}` });
	sectionEl.createEl("h4", { text: SECTION_LABELS[section] });

	const items = person[section] as LineItem[];
	items.forEach((item, index) => {
		const location: ItemLocation = { kind: "personItem", section, personId: person.id, index };
		renderItemRow(sectionEl, item, location, callbacks);
	});

	const total = sumLineItems(items);
	sectionEl.createDiv({ cls: "budget-dashboard__total", text: `Total : ${formatAmount(total)}` });

	const addButton = sectionEl.createEl("button", { cls: "budget-dashboard__add-item", text: "+ Ajouter" });
	preventFocusLoss(addButton);
	addButton.addEventListener("click", () => callbacks.onAddItem({ kind: "personItem", section, personId: person.id }));
}

function renderItemRow(sectionEl: HTMLElement, item: LineItem, location: ItemLocation, callbacks: DashboardCallbacks): void {
	const row = sectionEl.createDiv({ cls: "budget-dashboard__row" });

	if (location.kind === "personItem" && location.section === "expenses") {
		const ccLabel = row.createEl("label", { cls: "budget-dashboard__cc-toggle", title: "Charge commune" });
		const ccCheckbox = ccLabel.createEl("input", { type: "checkbox" });
		ccCheckbox.checked = (item as ExpenseItem).cc === true;
		ccCheckbox.addEventListener("change", () => callbacks.onCCChange(location, ccCheckbox.checked));
		ccLabel.createSpan({ text: "CC" });
	}

	createEditableLabel(row, item.label, (label) => callbacks.onLabelChange(location, label));
	createEditableAmount(row, item.amount, (amount) => callbacks.onAmountChange(location, amount));

	const removeButton = row.createEl("button", { cls: "budget-dashboard__remove", text: "×" });
	preventFocusLoss(removeButton);
	removeButton.addEventListener("click", () => callbacks.onRemoveItem(location));
}

function renderSynthesis(column: HTMLElement, person: Person): void {
	const synthesis = computeSynthesis(person);
	const box = column.createDiv({ cls: "budget-dashboard__synthesis" });
	box.createDiv({ text: `Reste à vivre : ${formatAmount(synthesis.resteAVivre)}` });
	box.createDiv({ text: `Taux d'épargne : ${synthesis.tauxEpargne.toFixed(1)} %` });
	box.createDiv({ text: `Taux reste/revenu : ${synthesis.tauxResteRevenu.toFixed(1)} %` });

	const gauge = box.createDiv({ cls: "budget-dashboard__gauge" });
	const fill = gauge.createDiv({ cls: "budget-dashboard__gauge-fill" });
	fill.style.width = `${Math.max(0, Math.min(100, synthesis.tauxEpargne))}%`;
}

function renderCommonColumn(container: HTMLElement, blocks: CommonBlock[], callbacks: DashboardCallbacks): void {
	const column = container.createDiv({ cls: "budget-dashboard__common" });
	column.createEl("h3", { text: "Frais annexes" });

	blocks.forEach((block, blockIndex) => {
		const blockEl = column.createDiv({ cls: "budget-dashboard__block" });
		const header = blockEl.createDiv({ cls: "budget-dashboard__block-header" });
		header.createSpan({ text: block.title });
		const removeBlockButton = header.createEl("button", { cls: "budget-dashboard__remove", text: "×" });
		preventFocusLoss(removeBlockButton);
		removeBlockButton.addEventListener("click", () => callbacks.onRemoveCommonBlock(blockIndex));

		block.items.forEach((item, itemIndex) => {
			const location: ItemLocation = { kind: "commonItem", blockIndex, itemIndex };
			renderItemRow(blockEl, item, location, callbacks);
		});

		const addItemButton = blockEl.createEl("button", { cls: "budget-dashboard__add-item", text: "+ Ajouter" });
		preventFocusLoss(addItemButton);
		addItemButton.addEventListener("click", () => callbacks.onAddItem({ kind: "commonItem", blockIndex }));
	});

	const addBlockButton = column.createEl("button", { cls: "budget-dashboard__add-block", text: "+ Ajouter un bloc" });
	preventFocusLoss(addBlockButton);
	addBlockButton.addEventListener("click", () => callbacks.onAddCommonBlock());
}

function createEditableLabel(row: HTMLElement, value: string, onChange: (value: string) => void): void {
	const span = row.createSpan({ cls: "budget-dashboard__label", text: value });
	span.addEventListener("click", () => {
		const input = document.createElement("input");
		input.type = "text";
		input.value = value;
		span.replaceWith(input);
		input.focus();
		input.addEventListener("blur", () => onChange(input.value), { once: true });
		input.addEventListener("keydown", (event) => {
			if (event.key === "Enter") input.blur();
		});
	});
}

function createEditableAmount(row: HTMLElement, value: number, onChange: (value: number) => void): void {
	const span = row.createSpan({ cls: "budget-dashboard__amount", text: formatAmount(value) });
	span.addEventListener("click", () => {
		const input = document.createElement("input");
		input.type = "number";
		input.step = "0.01";
		input.value = String(value);
		span.replaceWith(input);
		input.focus();
		input.addEventListener(
			"blur",
			() => {
				const parsed = Number.parseFloat(input.value);
				onChange(Number.isNaN(parsed) ? 0 : parsed);
			},
			{ once: true }
		);
		input.addEventListener("keydown", (event) => {
			if (event.key === "Enter") input.blur();
		});
	});
}

function formatAmount(value: number): string {
	return `${value.toFixed(2)} €`;
}
