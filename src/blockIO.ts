import { BudgetData, CommonBlock, ExpenseItem, LineItem, Person } from "./types";

export const BUDGET_BLOCK_LANGUAGE = "budget";

// Ouverture de bloc seule sur sa ligne : exclut ```budget-old ou une mention inline.
const BUDGET_BLOCK_OPENING = new RegExp("^```" + BUDGET_BLOCK_LANGUAGE + "\\s*$", "m");

export function containsBudgetBlock(content: string): boolean {
	return BUDGET_BLOCK_OPENING.test(content);
}

export class BudgetParseError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "BudgetParseError";
	}
}

export class StaleBlockError extends Error {
	constructor() {
		super(
			"Le bloc a changé de position dans la note depuis le dernier rendu ; écriture annulée pour éviter de corrompre la note."
		);
		this.name = "StaleBlockError";
	}
}

function spreadableSource(value: any): Record<string, unknown> {
	return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function toLineItem(value: any): LineItem {
	return {
		...spreadableSource(value),
		label: typeof value?.label === "string" ? value.label : "",
		amount: typeof value?.amount === "number" ? value.amount : 0,
	};
}

function toExpenseItem(value: any): ExpenseItem {
	const item: ExpenseItem = toLineItem(value);
	if (value?.cc === true) {
		item.cc = true;
	} else {
		delete item.cc;
	}
	return item;
}

function toPerson(value: any): Person {
	return {
		...spreadableSource(value),
		id: typeof value?.id === "string" ? value.id : "",
		name: typeof value?.name === "string" ? value.name : "",
		color: typeof value?.color === "string" ? value.color : "#888888",
		income: Array.isArray(value?.income) ? value.income.map(toLineItem) : [],
		expenses: Array.isArray(value?.expenses) ? value.expenses.map(toExpenseItem) : [],
		versementCommun: Array.isArray(value?.versementCommun) ? value.versementCommun.map(toLineItem) : [],
		savings: Array.isArray(value?.savings) ? value.savings.map(toLineItem) : [],
		investments: Array.isArray(value?.investments) ? value.investments.map(toLineItem) : [],
		ceilings: Array.isArray(value?.ceilings) ? value.ceilings.map(toLineItem) : [],
	};
}

function toCommonBlock(value: any): CommonBlock {
	return {
		...spreadableSource(value),
		title: typeof value?.title === "string" ? value.title : "",
		items: Array.isArray(value?.items) ? value.items.map(toLineItem) : [],
	};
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
	let parsed: any;
	try {
		parsed = JSON.parse(raw);
	} catch (error) {
		throw new BudgetParseError(`JSON invalide : ${(error as Error).message}`);
	}

	if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
		throw new BudgetParseError("Le bloc doit contenir un objet JSON avec les clés people/commonBlocks.");
	}

	return {
		...spreadableSource(parsed),
		people: dedupePersonIds(Array.isArray(parsed.people) ? parsed.people.map(toPerson) : []),
		commonBlocks: Array.isArray(parsed.commonBlocks) ? parsed.commonBlocks.map(toCommonBlock) : [],
	};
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
