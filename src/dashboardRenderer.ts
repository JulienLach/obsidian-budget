import { setIcon } from "obsidian";
import { AddItemTarget } from "./budgetMutations";
import { computeHouseholdSynthesis, computeSynthesis, monthlyAmount, sumLineItems, sumMonthlyItems } from "./budgetMath";
import { formatAmount, formatPercent, parseAmountInput } from "./format";
import { labelled, t } from "./i18n";
import {
	BudgetData,
	CommonBlock,
	ExpenseItem,
	HideableSection,
	ItemLocation,
	ItemSection,
	LineItem,
	Person,
	PersonSynthesis,
	SectionTitles,
	isHideableSection,
	isMonthlySection,
} from "./types";

function preventFocusLoss(button: HTMLElement): void {
	button.addEventListener("mousedown", (event) => event.preventDefault());
}

export interface DashboardCallbacks {
	onAmountChange: (location: ItemLocation, amount: number) => void;
	onLabelChange: (location: ItemLocation, label: string) => void;
	onSectionTitleChange: (section: ItemSection, title: string) => void;
	onSectionHiddenChange: (section: HideableSection, hidden: boolean) => void;
	onRemoveItem: (location: ItemLocation) => void;
	onAddItem: (target: AddItemTarget) => void;
	onAddPerson: () => void;
	onRemovePerson: (personId: string) => void;
	onColorChange: (personId: string, color: string) => void;
	onPersonNameChange: (personId: string, name: string) => void;
	onCommonBlockTitleChange: (blockIndex: number, title: string) => void;
	onCCChange: (location: ItemLocation, cc: boolean) => void;
	onYearlyChange: (location: ItemLocation, yearly: boolean) => void;
	onMoveItem: (location: ItemLocation, toIndex: number) => void;
	onAddCommonBlock: () => void;
	onRemoveCommonBlock: (blockIndex: number) => void;
}

/** Sections whose `amount` field actually holds a 0-100 fill rate, not a money value. */
const PERCENT_SECTIONS: ItemSection[] = ["ceilings"];

function isPercentSection(section: ItemSection): boolean {
	return PERCENT_SECTIONS.includes(section);
}

function formatSectionValue(section: ItemSection, value: number): string {
	return isPercentSection(section) ? formatPercent(value) : formatAmount(value);
}

function locationsEqual(a: ItemLocation, b: ItemLocation | null): boolean {
	if (!b || a.kind !== b.kind) return false;
	if (a.kind === "personItem" && b.kind === "personItem") {
		return a.personId === b.personId && a.section === b.section && a.index === b.index;
	}
	if (a.kind === "commonItem" && b.kind === "commonItem") {
		return a.blockIndex === b.blockIndex && a.itemIndex === b.itemIndex;
	}
	return false;
}

function isItemLocation(value: unknown): value is ItemLocation {
	if (typeof value !== "object" || value === null) return false;
	const candidate = value as Record<string, unknown>;
	if (candidate.kind === "personItem") {
		return typeof candidate.personId === "string" && typeof candidate.section === "string" && typeof candidate.index === "number";
	}
	if (candidate.kind === "commonItem") {
		return typeof candidate.blockIndex === "number" && typeof candidate.itemIndex === "number";
	}
	return false;
}

function sameList(a: ItemLocation, b: ItemLocation): boolean {
	if (a.kind !== b.kind) return false;
	if (a.kind === "personItem" && b.kind === "personItem") {
		return a.personId === b.personId && a.section === b.section;
	}
	if (a.kind === "commonItem" && b.kind === "commonItem") {
		return a.blockIndex === b.blockIndex;
	}
	return false;
}

function indexOf(location: ItemLocation): number {
	return location.kind === "personItem" ? location.index : location.itemIndex;
}

export function renderDashboard(
	container: HTMLElement,
	data: BudgetData,
	callbacks: DashboardCallbacks,
	autoEditLocation: ItemLocation | null = null
): void {
	container.empty();
	container.addClass("budget-dashboard");

	const budgetHeader = container.createDiv({ cls: "budget-dashboard__group-header" });
	budgetHeader.createEl("h3", { cls: "budget-dashboard__group-title", text: t().monthlyBudget });
	const addPersonButton = budgetHeader.createEl("button", {
		cls: "budget-dashboard__add-person",
		text: t().addPerson,
	});
	preventFocusLoss(addPersonButton);
	addPersonButton.addEventListener("click", () => callbacks.onAddPerson());

	const titles = data.sectionTitles ?? {};
	const view: SectionView = { titles, hidden: new Set(data.hiddenSections ?? []) };
	renderHiddenSections(container, view, callbacks);

	const columns = container.createDiv({ cls: "budget-dashboard__columns" });
	for (const person of data.people) {
		renderPersonColumn(columns, person, view, callbacks, autoEditLocation);
	}

	const showInvestments = !view.hidden.has("investments") || !view.hidden.has("ceilings");
	if (data.people.length > 0 && showInvestments) {
		container.createEl("h3", { cls: "budget-dashboard__group-title", text: t().investments });
		const investColumns = container.createDiv({ cls: "budget-dashboard__columns" });
		for (const person of data.people) {
			renderInvestmentColumn(investColumns, person, view, callbacks, autoEditLocation);
		}
	}

	container.createEl("h3", { cls: "budget-dashboard__group-title", text: t().otherCosts });
	const bottomRow = container.createDiv({ cls: "budget-dashboard__columns" });
	renderCommonColumn(bottomRow, data.commonBlocks, callbacks, autoEditLocation);
	if (data.people.length > 0) {
		renderHouseholdCard(bottomRow, data, view.titles);
	}

	if (data.people.length > 0) {
		container.createEl("h3", { cls: "budget-dashboard__group-title", text: t().expenseBreakdown });
		const expenseColumns = container.createDiv({ cls: "budget-dashboard__columns" });
		for (const person of data.people) {
			renderExpenseBreakdownColumn(expenseColumns, person);
		}
	}
}

/** Titres renommés et sections masquées, communs à toutes les colonnes. */
interface SectionView {
	titles: SectionTitles;
	hidden: Set<HideableSection>;
}

function sectionTitle(section: ItemSection, titles: SectionTitles): string {
	return titles[section] ?? t().sections[section];
}

/** Un bouton par section masquée pour la réafficher : sans lui, il faudrait retoucher le JSON. */
function renderHiddenSections(container: HTMLElement, view: SectionView, callbacks: DashboardCallbacks): void {
	if (view.hidden.size === 0) return;
	const bar = container.createDiv({ cls: "budget-dashboard__hidden-sections" });
	bar.createSpan({ text: labelled(t().hiddenSections, "") });
	for (const section of view.hidden) {
		const button = bar.createEl("button", {
			cls: "budget-dashboard__show-section",
			text: `+ ${sectionTitle(section, view.titles)}`,
			attr: { "aria-label": t().showSection },
		});
		preventFocusLoss(button);
		button.addEventListener("click", () => callbacks.onSectionHiddenChange(section, false));
	}
}

function renderExpenseBreakdownColumn(parent: HTMLElement, person: Person): void {
	const column = parent.createDiv({ cls: "budget-dashboard__person" });
	if (CSS.supports("color", person.color)) {
		column.style.setProperty("--budget-person-color", person.color);
	}

	const header = column.createDiv({ cls: "budget-dashboard__person-header" });
	header.createSpan({ text: person.name });

	renderExpenseChart(column, person);
}

/** Revenus du foyer, puis le même bloc de synthèse que chaque personne, calculé sur tout le foyer. */
function renderHouseholdCard(parent: HTMLElement, data: BudgetData, titles: SectionTitles): void {
	const synthesis = computeHouseholdSynthesis(data);
	const card = parent.createDiv({ cls: "budget-dashboard__household" });
	card.createEl("h3", { text: t().householdTotal });

	card.createDiv({
		cls: "budget-dashboard__total",
		text: labelled(sectionTitle("income", titles), formatAmount(synthesis.income)),
	});
	renderSynthesis(card, synthesis, titles);
}

function renderPersonColumn(
	parent: HTMLElement,
	person: Person,
	view: SectionView,
	callbacks: DashboardCallbacks,
	autoEditLocation: ItemLocation | null
): void {
	const column = parent.createDiv({ cls: "budget-dashboard__person" });
	if (CSS.supports("color", person.color)) {
		column.style.setProperty("--budget-person-color", person.color);
	}

	const header = column.createDiv({ cls: "budget-dashboard__person-header" });
	createEditableLabel(header, person.name, (name) => callbacks.onPersonNameChange(person.id, name), false);

	const actions = header.createDiv({ cls: "budget-dashboard__person-header-actions" });

	const colorInput = actions.createEl("input", { cls: "budget-dashboard__color-input", type: "color" });
	colorInput.value = CSS.supports("color", person.color) ? person.color : "#888888";
	colorInput.addEventListener("input", () => callbacks.onColorChange(person.id, colorInput.value));

	const removeButton = actions.createEl("button", { cls: "budget-dashboard__remove", text: "×" });
	preventFocusLoss(removeButton);
	removeButton.addEventListener("click", () => callbacks.onRemovePerson(person.id));

	(["income", "expenses", "versementCommun", "savings"] as ItemSection[]).forEach((section) => {
		if (isHideableSection(section) && view.hidden.has(section)) return;
		renderSection(column, person, section, view.titles, callbacks, autoEditLocation);
	});

	renderSynthesis(column, computeSynthesis(person), view.titles);
}

function renderInvestmentColumn(
	parent: HTMLElement,
	person: Person,
	view: SectionView,
	callbacks: DashboardCallbacks,
	autoEditLocation: ItemLocation | null
): void {
	const column = parent.createDiv({ cls: "budget-dashboard__person" });
	if (CSS.supports("color", person.color)) {
		column.style.setProperty("--budget-person-color", person.color);
	}

	const header = column.createDiv({ cls: "budget-dashboard__person-header" });
	header.createSpan({ text: person.name });

	if (!view.hidden.has("investments")) {
		renderSection(column, person, "investments", view.titles, callbacks, autoEditLocation);
		renderInvestmentChart(column, person);
	}
	if (person.ceilings.length > 0 && !view.hidden.has("ceilings")) {
		renderSection(column, person, "ceilings", view.titles, callbacks, autoEditLocation);
	}
}

function renderSection(
	column: HTMLElement,
	person: Person,
	section: ItemSection,
	titles: SectionTitles,
	callbacks: DashboardCallbacks,
	autoEditLocation: ItemLocation | null
): void {
	const sectionEl = column.createDiv({ cls: `budget-dashboard__section budget-dashboard__section--${section}` });
	// Titre renommable par clic, comme un libellé de ligne ; vidé, il revient au titre traduit.
	const heading = sectionEl.createEl("h4");
	createEditableLabel(heading, sectionTitle(section, titles), (next) => callbacks.onSectionTitleChange(section, next), false);
	if (isHideableSection(section)) {
		const hideButton = heading.createEl("button", {
			cls: "budget-dashboard__hide-section",
			attr: { "aria-label": t().hideSection },
		});
		setIcon(hideButton, "eye-off");
		preventFocusLoss(hideButton);
		hideButton.addEventListener("click", () => callbacks.onSectionHiddenChange(section, true));
	}

	const items = person[section] as LineItem[];
	items.forEach((item, index) => {
		const location: ItemLocation = { kind: "personItem", section, personId: person.id, index };
		renderItemRow(sectionEl, item, location, callbacks, locationsEqual(location, autoEditLocation));
	});

	const total = isMonthlySection(section) ? sumMonthlyItems(items) : sumLineItems(items);
	const isPercent = isPercentSection(section);
	const footer = sectionEl.createDiv({ cls: "budget-dashboard__section-footer" });

	// Une moyenne de zéro ligne n'est pas une donnée, juste un 0 fabriqué - on
	// ne l'affiche pas. Un total en devise sur une liste vide reste correct.
	if (!(isPercent && items.length === 0)) {
		const aggregate = isPercent ? total / items.length : total;
		const aggregateLabel = isPercent ? t().average : t().total;
		footer.createDiv({
			cls: "budget-dashboard__total",
			text: labelled(aggregateLabel, formatSectionValue(section, aggregate)),
		});
	}

	const addButton = footer.createEl("button", { cls: "budget-dashboard__add-item", text: t().add });
	preventFocusLoss(addButton);
	addButton.addEventListener("click", () => callbacks.onAddItem({ kind: "personItem", section, personId: person.id }));
}

interface DonutSegment {
	label: string;
	amount: number;
	color: string;
}

/**
 * Donut + légende génériques, en pur CSS (conic-gradient) - pas de librairie
 * de charts. Partagé par les investissements et la répartition des dépenses.
 *
 * `legendSegments` peut différer de `segments` : le donut lui-même reste
 * lisible avec un nombre limité de parts (au-delà, plus aucune couleur n'est
 * distinguable), mais la légende peut lister chaque ligne individuellement
 * avec son propre pourcentage - rien n'est perdu, juste regroupé visuellement
 * dans le camembert.
 */
function renderDonut(
	box: HTMLElement,
	segments: DonutSegment[],
	total: number,
	legendSegments: DonutSegment[] = segments
): void {
	const donut = box.createDiv({ cls: "budget-dashboard__donut" });
	const stops: string[] = [];
	let cursor = 0;
	segments.forEach((segment) => {
		const share = Math.max(0, segment.amount) / total;
		const start = cursor * 360;
		cursor += share;
		const end = cursor * 360;
		stops.push(`${segment.color} ${start}deg ${end}deg`);
	});
	donut.style.background = `conic-gradient(${stops.join(", ")})`;

	const legend = box.createDiv({ cls: "budget-dashboard__invest-legend" });
	legendSegments.forEach((segment) => {
		const share = (Math.max(0, segment.amount) / total) * 100;

		const legendItem = legend.createDiv({ cls: "budget-dashboard__invest-legend-item" });
		const dot = legendItem.createSpan({ cls: "budget-dashboard__invest-dot" });
		dot.style.background = segment.color;
		legendItem.createSpan({ text: `${segment.label} - ${formatAmount(segment.amount)} (${formatPercent(share)})` });
	});
}

/* Palette catégorielle fixe pour les lignes d'investissement (Assurance vie,
   PEA, ...) - distincte de celle de la barre de répartition Revenus/Dépenses/
   Épargne pour ne pas laisser croire que les couleurs se correspondent d'un
   graphique à l'autre. Validée CVD + contraste clair/sombre via
   dataviz/scripts/validate_palette.js (un seul jeu de couleurs, déjà conforme
   aux deux thèmes). Au-delà de 4 lignes les couleurs se répètent - acceptable
   ici vu le nombre réaliste de supports d'investissement par personne. */
const INVESTMENT_PALETTE = ["#3D8FC4", "#C4551A", "#8B5FA8", "#007A5E"];

function renderInvestmentChart(column: HTMLElement, person: Person): void {
	const items = person.investments;
	const total = sumLineItems(items);
	const box = column.createDiv({ cls: "budget-dashboard__invest-chart" });

	if (items.length === 0 || total <= 0) {
		box.createDiv({
			cls: "budget-dashboard__invest-empty",
			text: t().noInvestments,
		});
		return;
	}

	const segments: DonutSegment[] = items.map((item, index) => ({
		label: item.label,
		amount: item.amount,
		color: INVESTMENT_PALETTE[index % INVESTMENT_PALETTE.length],
	}));
	renderDonut(box, segments, total);
}

/* Tous les postes >= EXPENSE_COLOR_MIN_SHARE sont coloriés individuellement,
   sans plafond - au-delà de la taille de la palette, ça cycle. Choix demandé
   explicitement : au-delà de ~6 couleurs, certaines paires deviennent plus
   dures à distinguer en vision daltonienne ou en thème sombre (vérifié avec
   le validateur), mais ce jeu de 9 couleurs reste correct en vision normale
   et en thème clair - accepté en connaissance de cause plutôt que de
   regrouper des postes qui pèsent plus de 2%. */
const EXPENSE_PALETTE = [
	"#0A9490",
	"#C2255C",
	"#B8860B",
	"#4A5A99",
	"#C0392B",
	"#3F7D20",
	"#5B4B8A",
	"#D6708F",
	"#8A5A1E",
];
const EXPENSE_OTHER_COLOR = "#9AA0A6";
const EXPENSE_COLOR_MIN_SHARE = 0.02;

function renderExpenseChart(column: HTMLElement, person: Person): void {
	// Lignes annuelles ramenées au mois, pour qu'une assurance annuelle ne pèse pas douze fois son poids.
	const items = person.expenses
		.map((item) => ({ label: item.label, amount: monthlyAmount(item) }))
		.sort((a, b) => b.amount - a.amount);
	const total = sumLineItems(items);
	const box = column.createDiv({ cls: "budget-dashboard__invest-chart" });

	if (items.length === 0 || total <= 0) {
		box.createDiv({
			cls: "budget-dashboard__invest-empty",
			text: t().noExpenses,
		});
		return;
	}

	// `items` est trié par montant décroissant, donc les postes >= au seuil
	// forment toujours un préfixe de la liste - pas besoin de filtrer puis
	// re-trier, juste de compter combien qualifient.
	const coloredCount = items.filter((item) => item.amount / total >= EXPENSE_COLOR_MIN_SHARE).length;

	const top = items.slice(0, coloredCount);
	const rest = items.slice(coloredCount);
	const restSum = sumLineItems(rest);

	const donutSegments: DonutSegment[] = top.map((item, index) => ({
		label: item.label,
		amount: item.amount,
		color: EXPENSE_PALETTE[index % EXPENSE_PALETTE.length],
	}));
	if (restSum > 0) {
		donutSegments.push({ label: `${t().others} (${rest.length})`, amount: restSum, color: EXPENSE_OTHER_COLOR });
	}

	// Chaque ligne individuellement, même celles regroupées dans la part
	// "Autres" du donut - leur pastille reprend la couleur grise de cette
	// part pour montrer visuellement à quel groupe elles appartiennent.
	const legendSegments: DonutSegment[] = items.map((item, index) => ({
		label: item.label,
		amount: item.amount,
		color: index < coloredCount ? EXPENSE_PALETTE[index % EXPENSE_PALETTE.length] : EXPENSE_OTHER_COLOR,
	}));

	renderDonut(box, donutSegments, total, legendSegments);
}

function setupDragAndDrop(row: HTMLElement, location: ItemLocation, callbacks: DashboardCallbacks): void {
	row.draggable = true;

	row.addEventListener("dragstart", (event) => {
		event.dataTransfer?.setData("application/json", JSON.stringify(location));
		if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
		row.addClass("budget-dashboard__row--dragging");
	});

	row.addEventListener("dragend", () => row.removeClass("budget-dashboard__row--dragging"));

	row.addEventListener("dragenter", (event) => {
		event.preventDefault();
		row.addClass("budget-dashboard__row--drag-over");
	});

	row.addEventListener("dragover", (event) => {
		event.preventDefault();
		if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
	});

	row.addEventListener("dragleave", () => row.removeClass("budget-dashboard__row--drag-over"));

	row.addEventListener("drop", (event) => {
		event.preventDefault();
		row.removeClass("budget-dashboard__row--drag-over");

		const raw = event.dataTransfer?.getData("application/json");
		if (!raw) return;

		let source: unknown;
		try {
			source = JSON.parse(raw);
		} catch {
			return;
		}

		// Un dépôt peut venir d'une autre appli : on n'accepte que nos propres positions de ligne.
		if (!isItemLocation(source) || !sameList(source, location)) return;
		callbacks.onMoveItem(source, indexOf(location));
	});
}

function renderItemRow(
	sectionEl: HTMLElement,
	item: LineItem,
	location: ItemLocation,
	callbacks: DashboardCallbacks,
	autoEdit: boolean
): void {
	const row = sectionEl.createDiv({ cls: "budget-dashboard__row" });
	setupDragAndDrop(row, location, callbacks);
	row.createSpan({ cls: "budget-dashboard__drag-handle", text: "⠿", attr: { "aria-hidden": "true" } });

	const isExpense = location.kind === "personItem" && location.section === "expenses";
	const isMonthly = location.kind === "personItem" && isMonthlySection(location.section);
	const isCeiling = location.kind === "personItem" && location.section === "ceilings";
	const isYearly = isMonthly && item.yearly === true;

	if (isExpense) {
		createRowToggle(row, "budget-dashboard__cc-toggle", "CC", t().sharedCharge, (item as ExpenseItem).cc === true, (cc) =>
			callbacks.onCCChange(location, cc)
		);
	}

	createEditableLabel(row, item.label, (label) => callbacks.onLabelChange(location, label), autoEdit);
	if (isMonthly) {
		createRowToggle(row, "budget-dashboard__yearly-toggle", t().yearlyToggle, t().yearlyAmount, isYearly, (yearly) =>
			callbacks.onYearlyChange(location, yearly)
		);
	}
	createEditableAmount(row, item.amount, (amount) => callbacks.onAmountChange(location, amount), isCeiling ? "percent" : "money");
	if (isYearly) {
		row.createSpan({ cls: "budget-dashboard__monthly-hint", text: `${formatAmount(monthlyAmount(item))}${t().perMonth}` });
	}

	const removeButton = row.createEl("button", { cls: "budget-dashboard__remove", text: "×" });
	preventFocusLoss(removeButton);
	removeButton.addEventListener("click", () => callbacks.onRemoveItem(location));

	if (isCeiling) {
		const track = sectionEl.createDiv({ cls: "budget-dashboard__ceiling-track" });
		const fill = track.createDiv({ cls: "budget-dashboard__ceiling-fill" });
		fill.style.width = `${Math.max(0, Math.min(100, item.amount))}%`;
	}
}

/** Pastille à cocher d'une ligne (CC, /an) : révélée au survol, toujours visible une fois cochée. */
function createRowToggle(
	row: HTMLElement,
	cls: string,
	text: string,
	title: string,
	active: boolean,
	onChange: (active: boolean) => void
): void {
	const toggle = row.createEl("label", { cls: `${cls}${active ? " is-active" : ""}`, title });
	const checkbox = toggle.createEl("input", { type: "checkbox" });
	checkbox.checked = active;
	checkbox.addEventListener("change", () => onChange(checkbox.checked));
	toggle.createSpan({ text });
}

interface AllocationSegment {
	key: "expenses" | "savings" | "resteAVivre";
	cls: string;
}

const ALLOCATION_SEGMENTS: AllocationSegment[] = [
	{ key: "expenses", cls: "is-expenses" },
	{ key: "savings", cls: "is-savings" },
	{ key: "resteAVivre", cls: "is-reste" },
];

function renderSynthesis(column: HTMLElement, synthesis: PersonSynthesis, titles: SectionTitles): void {
	const box = column.createDiv({ cls: "budget-dashboard__synthesis" });
	box.createDiv({ text: labelled(t().leftToLiveOn, formatAmount(synthesis.resteAVivre)) });
	box.createDiv({ text: labelled(t().savingsRate, formatPercent(synthesis.tauxEpargne)) });

	renderAllocationBar(box, synthesis, titles);
}

/** Les parts Dépenses et Épargne reprennent le titre renommé de leur section ; le reste à vivre n'est pas une section. */
function allocationLabel(key: AllocationSegment["key"], titles: SectionTitles): string {
	return key === "resteAVivre" ? t().allocation.resteAVivre : (titles[key] ?? t().allocation[key]);
}

function renderAllocationBar(box: HTMLElement, synthesis: PersonSynthesis, titles: SectionTitles): void {
	const income = synthesis.income;
	const bar = box.createDiv({ cls: "budget-dashboard__allocation-bar" });
	const legend = box.createDiv({ cls: "budget-dashboard__allocation-legend" });

	ALLOCATION_SEGMENTS.forEach(({ key, cls }) => {
		const label = allocationLabel(key, titles);
		const rawValue = synthesis[key];
		const widthValue = Math.max(0, rawValue);
		const pct = income > 0 ? (widthValue / income) * 100 : 0;

		const segment = bar.createDiv({ cls: `budget-dashboard__allocation-segment ${cls}` });
		segment.style.width = `${pct}%`;
		segment.setAttribute("aria-label", labelled(label, formatAmount(rawValue)));

		const legendItem = legend.createDiv({ cls: "budget-dashboard__allocation-legend-item" });
		legendItem.createSpan({ cls: `budget-dashboard__allocation-dot ${cls}` });
		legendItem.createSpan({ text: `${label} - ${formatAmount(rawValue)}` });
	});
}

function renderCommonColumn(
	container: HTMLElement,
	blocks: CommonBlock[],
	callbacks: DashboardCallbacks,
	autoEditLocation: ItemLocation | null
): void {
	const column = container.createDiv({ cls: "budget-dashboard__common" });

	blocks.forEach((block, blockIndex) => {
		const blockEl = column.createDiv({ cls: "budget-dashboard__block" });
		const header = blockEl.createDiv({ cls: "budget-dashboard__block-header" });
		createEditableLabel(header, block.title, (title) => callbacks.onCommonBlockTitleChange(blockIndex, title), false);
		const removeBlockButton = header.createEl("button", { cls: "budget-dashboard__remove", text: "×" });
		preventFocusLoss(removeBlockButton);
		removeBlockButton.addEventListener("click", () => callbacks.onRemoveCommonBlock(blockIndex));

		block.items.forEach((item, itemIndex) => {
			const location: ItemLocation = { kind: "commonItem", blockIndex, itemIndex };
			renderItemRow(blockEl, item, location, callbacks, locationsEqual(location, autoEditLocation));
		});

		const addItemButton = blockEl.createEl("button", { cls: "budget-dashboard__add-item", text: t().add });
		preventFocusLoss(addItemButton);
		addItemButton.addEventListener("click", () => callbacks.onAddItem({ kind: "commonItem", blockIndex }));
	});

	const addBlockButton = column.createEl("button", { cls: "budget-dashboard__add-block", text: t().addBlock });
	preventFocusLoss(addBlockButton);
	addBlockButton.addEventListener("click", () => callbacks.onAddCommonBlock());
}

/**
 * Remplace `span` par `input` le temps d'une édition. Entrée ou quitter le champ valide,
 * Échap annule. `commit` renvoie false quand il n'y a rien à enregistrer (valeur inchangée
 * ou invalide) : le texte d'origine revient sans réécrire la note.
 */
function openInlineEditor(span: HTMLElement, input: HTMLInputElement, commit: () => boolean): void {
	let cancelled = false;
	span.replaceWith(input);
	input.focus();
	input.addEventListener("keydown", (event) => {
		if (event.key === "Enter") input.blur();
		if (event.key === "Escape") {
			// Sans ça, Obsidian traiterait aussi Échap (sortie de l'éditeur, fermeture d'un panneau...).
			event.preventDefault();
			event.stopPropagation();
			cancelled = true;
			input.blur();
		}
	});
	input.addEventListener(
		"blur",
		() => {
			if (cancelled || !commit()) input.replaceWith(span);
		},
		{ once: true }
	);
}

function createEditableLabel(row: HTMLElement, value: string, onChange: (value: string) => void, autoEdit: boolean): void {
	const span = row.createSpan({ cls: "budget-dashboard__label", text: value });

	const openEditor = () => {
		const input = createEl("input", { type: "text", value });
		openInlineEditor(span, input, () => {
			if (input.value === value) return false;
			onChange(input.value);
			return true;
		});
	};

	span.addEventListener("click", openEditor);

	if (autoEdit) {
		openEditor();
	}
}

function createEditableAmount(
	row: HTMLElement,
	value: number,
	onChange: (value: number) => void,
	unit: "money" | "percent" = "money"
): void {
	const formatter = unit === "percent" ? formatPercent : formatAmount;
	const span = row.createSpan({ cls: "budget-dashboard__amount", text: formatter(value) });
	span.addEventListener("click", () => {
		const input = createEl("input", { type: "number", value: String(value) });
		input.step = unit === "percent" ? "1" : "0.01";
		if (unit === "percent") {
			input.min = "0";
			input.max = "100";
		}
		openInlineEditor(span, input, () => {
			const parsed = parseAmountInput(input.value);
			if (parsed === null || parsed === value) return false;
			onChange(parsed);
			return true;
		});
	});
}
