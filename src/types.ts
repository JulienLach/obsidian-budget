export interface LineItem {
	label: string;
	amount: number;
}

export interface ExpenseItem extends LineItem {
	cc?: boolean;
}

export interface Person {
	id: string;
	name: string;
	color: string;
	income: LineItem[];
	expenses: ExpenseItem[];
	versementCommun: LineItem[];
	savings: LineItem[];
}

export interface CommonBlock {
	title: string;
	items: LineItem[];
}

export interface BudgetData {
	people: Person[];
	commonBlocks: CommonBlock[];
}

export interface PersonTotals {
	income: number;
	expenses: number;
	versementCommun: number;
	savings: number;
}

export interface PersonSynthesis extends PersonTotals {
	resteAVivre: number;
	tauxEpargne: number;
	tauxResteRevenu: number;
}

export type ItemSection = "income" | "expenses" | "versementCommun" | "savings";

export type ItemLocation =
	| { kind: "personItem"; section: ItemSection; personId: string; index: number }
	| { kind: "commonItem"; blockIndex: number; itemIndex: number };
