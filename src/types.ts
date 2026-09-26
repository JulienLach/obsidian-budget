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
	/** Amounts actually invested (assurance vie, PEA, ...) — feeds the investment doughnut, in euros. */
	investments: LineItem[];
	/** Regulated savings accounts (LDDS, LEP, Livret A, ...) — `amount` holds a 0-100 fill rate against the legal ceiling, not a euro value. */
	ceilings: LineItem[];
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

export type ItemSection = "income" | "expenses" | "versementCommun" | "savings" | "investments" | "ceilings";

export type ItemLocation =
	| { kind: "personItem"; section: ItemSection; personId: string; index: number }
	| { kind: "commonItem"; blockIndex: number; itemIndex: number };
