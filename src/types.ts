export interface LineItem {
	label: string;
	amount: number;
	/** Sections mensuelles seulement : `amount` est un montant annuel, compté pour amount / 12 dans les totaux. */
	yearly?: boolean;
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
	/** Amounts actually invested (assurance vie, PEA, ...) - feeds the investment doughnut, in the chosen currency. */
	investments: LineItem[];
	/** Regulated savings accounts (LDDS, LEP, Livret A, ...) - `amount` holds a 0-100 fill rate against the legal ceiling, not a money value. */
	ceilings: LineItem[];
}

export interface CommonBlock {
	title: string;
	items: LineItem[];
}

export interface BudgetData {
	people: Person[];
	commonBlocks: CommonBlock[];
	/** Titres de section renommés depuis le dashboard, communs à toutes les personnes. Une section absente garde son titre traduit. */
	sectionTitles?: SectionTitles;
	/** Sections masquées depuis le dashboard, pour toutes les personnes. Leurs lignes restent dans le bloc. */
	hiddenSections?: HideableSection[];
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

export const ITEM_SECTIONS = ["income", "expenses", "versementCommun", "savings", "investments", "ceilings"] as const;

export type ItemSection = (typeof ITEM_SECTIONS)[number];

/** Sections en montants mensuels, les seules dont une ligne peut être saisie à l'année. */
export const MONTHLY_SECTIONS = ["income", "expenses", "versementCommun", "savings"] as const satisfies readonly ItemSection[];

export function isMonthlySection(section: ItemSection): boolean {
	return (MONTHLY_SECTIONS as readonly ItemSection[]).includes(section);
}

export type SectionTitles = Partial<Record<ItemSection, string>>;

/** Sections hors du calcul de la synthèse : les masquer ne laisse aucun montant invisible dans le reste à vivre. */
export const HIDEABLE_SECTIONS = ["versementCommun", "investments", "ceilings"] as const satisfies readonly ItemSection[];

export type HideableSection = (typeof HIDEABLE_SECTIONS)[number];

export function isHideableSection(section: string): section is HideableSection {
	return (HIDEABLE_SECTIONS as readonly string[]).includes(section);
}

export type ItemLocation =
	| { kind: "personItem"; section: ItemSection; personId: string; index: number }
	| { kind: "commonItem"; blockIndex: number; itemIndex: number };
