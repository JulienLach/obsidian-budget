import { BudgetData, CommonBlock, ExpenseItem, LineItem, Person } from "./types";

export const BUDGET_BLOCK_LANGUAGE = "budget-dashboard";

export class BudgetParseError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "BudgetParseError";
	}
}

function toLineItem(value: any): LineItem {
	return {
		label: typeof value?.label === "string" ? value.label : "",
		amount: typeof value?.amount === "number" ? value.amount : 0,
	};
}

function toExpenseItem(value: any): ExpenseItem {
	const item: ExpenseItem = toLineItem(value);
	if (value?.cc === true) item.cc = true;
	return item;
}

function toPerson(value: any): Person {
	return {
		id: typeof value?.id === "string" ? value.id : "",
		name: typeof value?.name === "string" ? value.name : "",
		color: typeof value?.color === "string" ? value.color : "#888888",
		income: Array.isArray(value?.income) ? value.income.map(toLineItem) : [],
		expenses: Array.isArray(value?.expenses) ? value.expenses.map(toExpenseItem) : [],
		savings: Array.isArray(value?.savings) ? value.savings.map(toLineItem) : [],
	};
}

function toCommonBlock(value: any): CommonBlock {
	return {
		title: typeof value?.title === "string" ? value.title : "",
		items: Array.isArray(value?.items) ? value.items.map(toLineItem) : [],
	};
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
		people: Array.isArray(parsed.people) ? parsed.people.map(toPerson) : [],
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
	const before = lines.slice(0, lineStart + 1);
	const after = lines.slice(lineEnd);
	return [...before, ...newInnerContent.split("\n"), ...after].join("\n");
}
