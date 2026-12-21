import { ItemSection } from "./types";

// Libellés de l'interface. main.ts appelle setLanguage(getLanguage()) au chargement :
// français si Obsidian est en français, anglais pour toutes les autres langues.
// Ce module n'importe pas "obsidian" pour rester testable sous Vitest.

const fr = {
	numberLocale: "fr-FR",
	/** Séparateur libellé/valeur : le français met une espace avant les deux-points. */
	colon: " : ",
	sections: {
		income: "Revenus",
		expenses: "Dépenses",
		versementCommun: "Versement compte commun",
		savings: "Épargne",
		investments: "Investissements",
		ceilings: "Plafonds d'épargne",
	} satisfies Record<ItemSection, string>,
	allocation: { expenses: "Dépenses", savings: "Épargne", resteAVivre: "Reste à vivre" },
	monthlyBudget: "Budget mensuel",
	investments: "Investissements",
	otherCosts: "Frais annexes",
	expenseBreakdown: "Répartition des dépenses",
	householdTotal: "Total foyer",
	income: "Revenus",
	total: "Total",
	average: "Moyenne",
	leftToLiveOn: "Reste à vivre",
	savingsRate: "Taux d'épargne",
	others: "Autres",
	sharedCharge: "Charge commune",
	yearlyToggle: "/an",
	yearlyAmount: "Montant annuel, compté pour un douzième par mois",
	perMonth: "/mois",
	hideSection: "Masquer la section pour tout le monde",
	hiddenSections: "Sections masquées",
	showSection: "Afficher la section",
	addPerson: "+ Ajouter une personne",
	add: "+ Ajouter",
	addBlock: "+ Ajouter un bloc",
	noInvestments: "Aucun investissement renseigné pour l'instant.",
	noExpenses: "Aucune dépense renseignée pour l'instant.",
	newPerson: "Nouvelle personne",
	newItem: "Nouveau poste",
	newBlock: "Nouveau bloc",
	remove: "Supprimer",
	cancel: "Annuler",
	confirmRemoveItem: (label: string) => `Supprimer la ligne « ${label} » ?`,
	confirmRemovePerson: (name: string) => `Supprimer ${name} et toutes ses lignes ?`,
	confirmRemoveBlock: (title: string) => `Supprimer le bloc « ${title} » et toutes ses lignes ?`,
	insertDashboard: "Insérer un dashboard",
	openBudget: "Ouvrir le budget",
	currency: "Devise",
	currencyDescription: "Devise utilisée pour afficher tous les montants du dashboard.",
	noBudgetNote: "Ouvrez une première fois la note qui contient votre budget : ce bouton l'ouvrira ensuite directement.",
	noteNotFound: "Budget : impossible de retrouver la note pour enregistrer les modifications.",
	blockNotFound:
		"Budget : impossible de localiser le bloc dans la note (note renommée, aperçu, ou bloc intégré ailleurs) ; modification non enregistrée.",
	saveFailed: "Budget : échec de l'enregistrement",
	cannotRender: "Impossible d'afficher le dashboard",
	invalidJson: "JSON invalide",
	notAnObject: "Le bloc doit contenir un objet JSON avec les clés people/commonBlocks.",
	staleBlock:
		"Le bloc a changé de position dans la note depuis le dernier rendu ; écriture annulée pour éviter de corrompre la note.",
	template: { personName: "Alice", salary: "Salaire", rent: "Loyer", monthlySavings: "Épargne mensuelle" },
};

export type Strings = typeof fr;

const en: Strings = {
	numberLocale: "en-US",
	colon: ": ",
	sections: {
		income: "Income",
		expenses: "Expenses",
		versementCommun: "Joint account transfer",
		savings: "Savings",
		investments: "Investments",
		ceilings: "Savings ceilings",
	},
	allocation: { expenses: "Expenses", savings: "Savings", resteAVivre: "Left to live on" },
	monthlyBudget: "Monthly budget",
	investments: "Investments",
	otherCosts: "Other costs",
	expenseBreakdown: "Expense breakdown",
	householdTotal: "Household total",
	income: "Income",
	total: "Total",
	average: "Average",
	leftToLiveOn: "Left to live on",
	savingsRate: "Savings rate",
	others: "Other",
	sharedCharge: "Shared charge",
	yearlyToggle: "/yr",
	yearlyAmount: "Yearly amount, counted as one twelfth per month",
	perMonth: "/mo",
	hideSection: "Hide the section for everyone",
	hiddenSections: "Hidden sections",
	showSection: "Show the section",
	addPerson: "+ Add a person",
	add: "+ Add",
	addBlock: "+ Add a block",
	noInvestments: "No investments yet.",
	noExpenses: "No expenses yet.",
	newPerson: "New person",
	newItem: "New item",
	newBlock: "New block",
	remove: "Remove",
	cancel: "Cancel",
	confirmRemoveItem: (label: string) => `Remove the "${label}" line?`,
	confirmRemovePerson: (name: string) => `Remove ${name} and all their lines?`,
	confirmRemoveBlock: (title: string) => `Remove the "${title}" block and all its lines?`,
	insertDashboard: "Insert dashboard",
	openBudget: "Open budget",
	currency: "Currency",
	currencyDescription: "Currency used to display every amount of the dashboard.",
	noBudgetNote: "Open the note that contains your budget once: this button will then open it directly.",
	noteNotFound: "Budget: could not find the note to save the changes.",
	blockNotFound:
		"Budget: could not locate the block in the note (renamed note, preview, or embedded block); change not saved.",
	saveFailed: "Budget: save failed",
	cannotRender: "Could not display the dashboard",
	invalidJson: "Invalid JSON",
	notAnObject: "The block must contain a JSON object with people/commonBlocks keys.",
	staleBlock: "The block moved in the note since the last render; write cancelled to avoid corrupting the note.",
	template: { personName: "Alice", salary: "Salary", rent: "Rent", monthlySavings: "Monthly savings" },
};

let current: Strings = en;

export function stringsFor(language: string): Strings {
	return language.toLowerCase().startsWith("fr") ? fr : en;
}

export function setLanguage(language: string): void {
	current = stringsFor(language);
}

/** Libellés de la langue active. */
export function t(): Strings {
	return current;
}

/** "Total : 12 €" en français, "Total: €12" en anglais. */
export function labelled(label: string, value: string): string {
	return `${label}${current.colon}${value}`;
}
