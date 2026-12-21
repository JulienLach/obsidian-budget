import { labelled, t } from "./i18n";
import {
	BudgetData,
	CommonBlock,
	ExpenseItem,
	HideableSection,
	ITEM_SECTIONS,
	LineItem,
	Person,
	SectionTitles,
	isHideableSection,
} from "./types";

export const BUDGET_BLOCK_LANGUAGE = "budget";

export class BudgetParseError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "BudgetParseError";
	}
}

export class StaleBlockError extends Error {
	constructor() {
		super(t().staleBlock);
		this.name = "StaleBlockError";
	}
}

type JsonObject = Record<string, unknown>;

// Le bloc est du JSON écrit à la main : chaque champ est vérifié avant usage, et un objet
// inattendu devient {} pour que les champs inconnus restent copiables tels quels.
function asObject(value: unknown): JsonObject {
	return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as JsonObject) : {};
}

function stringOr(value: unknown, fallback: string): string {
	return typeof value === "string" ? value : fallback;
}

function listOf<T>(value: unknown, convert: (item: unknown) => T): T[] {
	return Array.isArray(value) ? value.map(convert) : [];
}

function toLineItem(value: unknown): LineItem {
	const source = asObject(value);
	return {
		...source,
		label: stringOr(source.label, ""),
		amount: typeof source.amount === "number" ? source.amount : 0,
	};
}

/** Ligne d'une section mensuelle : `yearly` n'est gardé que s'il vaut true. */
function toMonthlyItem(value: unknown): LineItem {
	const item = toLineItem(value);
	if (asObject(value).yearly === true) {
		item.yearly = true;
	} else {
		delete item.yearly;
	}
	return item;
}

function toExpenseItem(value: unknown): ExpenseItem {
	const item: ExpenseItem = toMonthlyItem(value);
	if (asObject(value).cc === true) {
		item.cc = true;
	} else {
		delete item.cc;
	}
	return item;
}

function toPerson(value: unknown): Person {
	const source = asObject(value);
	return {
		...source,
		id: stringOr(source.id, ""),
		name: stringOr(source.name, ""),
		color: stringOr(source.color, "#888888"),
		income: listOf(source.income, toMonthlyItem),
		expenses: listOf(source.expenses, toExpenseItem),
		versementCommun: listOf(source.versementCommun, toMonthlyItem),
		savings: listOf(source.savings, toMonthlyItem),
		investments: listOf(source.investments, toLineItem),
		ceilings: listOf(source.ceilings, toLineItem),
	};
}

function toCommonBlock(value: unknown): CommonBlock {
	const source = asObject(value);
	return {
		...source,
		title: stringOr(source.title, ""),
		items: listOf(source.items, toLineItem),
	};
}

/** Garde seulement les titres non vides des sections connues ; null s'il n'en reste aucun. */
function toSectionTitles(value: unknown): SectionTitles | null {
	const source = asObject(value);
	const titles: SectionTitles = {};
	for (const section of ITEM_SECTIONS) {
		const title = source[section];
		if (typeof title === "string" && title.trim().length > 0) titles[section] = title.trim();
	}
	return Object.keys(titles).length > 0 ? titles : null;
}

/** Garde les sections masquables connues, sans doublon ; null s'il n'en reste aucune. */
function toHiddenSections(value: unknown): HideableSection[] | null {
	const sections = listOf(value, (item) => item).filter((item): item is HideableSection =>
		typeof item === "string" && isHideableSection(item)
	);
	const unique = [...new Set(sections)];
	return unique.length > 0 ? unique : null;
}

function dedupePersonIds(people: Person[]): Person[] {
	const seen = new Set<string>();
	return people.map((person, index) => {
		const isUnique = person.id.length > 0 && !seen.has(person.id);
		const id = isUnique ? person.id : `person-${index}`;
		seen.add(id);
		return isUnique ? person : { ...person, id };
	});
}

export function parseBudgetBlock(raw: string): BudgetData {
	let parsed: unknown;
	try {
		parsed = JSON.parse(raw);
	} catch (error) {
		throw new BudgetParseError(labelled(t().invalidJson, (error as Error).message));
	}

	if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
		throw new BudgetParseError(t().notAnObject);
	}

	const root = asObject(parsed);
	const { sectionTitles: rawTitles, hiddenSections: rawHidden, ...rest } = root;
	const data: BudgetData = {
		...rest,
		people: dedupePersonIds(listOf(root.people, toPerson)),
		commonBlocks: listOf(root.commonBlocks, toCommonBlock),
	};
	const sectionTitles = toSectionTitles(rawTitles);
	if (sectionTitles) data.sectionTitles = sectionTitles;
	const hiddenSections = toHiddenSections(rawHidden);
	if (hiddenSections) data.hiddenSections = hiddenSections;
	return data;
}

export function serializeBudgetData(data: BudgetData): string {
	return JSON.stringify(data, null, 2);
}

export function replaceBlockContent(
	fullText: string,
	lineStart: number,
	lineEnd: number,
	newInnerContent: string
): string {
	const lines = fullText.split("\n");
	const openFence = lines[lineStart];
	const closeFence = lines[lineEnd];
	const isValidFence = (line: string | undefined) => typeof line === "string" && line.trim().startsWith("```");

	if (!isValidFence(openFence) || !isValidFence(closeFence)) {
		throw new StaleBlockError();
	}

	const before = lines.slice(0, lineStart + 1);
	const after = lines.slice(lineEnd);
	return [...before, ...newInnerContent.split("\n"), ...after].join("\n");
}
