import { BudgetData, LineItem, Person, PersonSynthesis, PersonTotals } from "./types";

export function sumLineItems(items: LineItem[]): number {
	return items.reduce((total, item) => total + item.amount, 0);
}

export const MONTHS_PER_YEAR = 12;

/** Montant d'une ligne ramené au mois : une ligne annuelle compte pour un douzième. */
export function monthlyAmount(item: LineItem): number {
	return item.yearly === true ? item.amount / MONTHS_PER_YEAR : item.amount;
}

/** Total mensuel d'une section mensuelle, lignes annuelles ramenées au mois. */
export function sumMonthlyItems(items: LineItem[]): number {
	return items.reduce((total, item) => total + monthlyAmount(item), 0);
}

export function computeTotals(person: Person): PersonTotals {
	return {
		income: sumMonthlyItems(person.income),
		expenses: sumMonthlyItems(person.expenses),
		versementCommun: sumMonthlyItems(person.versementCommun),
		savings: sumMonthlyItems(person.savings),
	};
}

function synthesisFromTotals(totals: PersonTotals): PersonSynthesis {
	const resteAVivre = totals.income - totals.expenses - totals.savings;
	const tauxEpargne = totals.income === 0 ? 0 : (totals.savings / totals.income) * 100;
	const tauxResteRevenu = totals.income === 0 ? 0 : (resteAVivre / totals.income) * 100;

	return { ...totals, resteAVivre, tauxEpargne, tauxResteRevenu };
}

export function computeSynthesis(person: Person): PersonSynthesis {
	return synthesisFromTotals(computeTotals(person));
}

function addTotals(a: PersonTotals, b: PersonTotals): PersonTotals {
	return {
		income: a.income + b.income,
		expenses: a.expenses + b.expenses,
		versementCommun: a.versementCommun + b.versementCommun,
		savings: a.savings + b.savings,
	};
}

/** Synthèse du foyer : totaux de toutes les personnes additionnés, puis les mêmes calculs que pour une personne. */
export function computeHouseholdSynthesis(data: BudgetData): PersonSynthesis {
	const empty: PersonTotals = { income: 0, expenses: 0, versementCommun: 0, savings: 0 };
	return synthesisFromTotals(data.people.map(computeTotals).reduce(addTotals, empty));
}
