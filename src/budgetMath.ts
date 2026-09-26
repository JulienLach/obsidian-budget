import { BudgetData, LineItem, Person, PersonSynthesis, PersonTotals } from "./types";

export function sumLineItems(items: LineItem[]): number {
	return items.reduce((total, item) => total + item.amount, 0);
}

export function computeTotals(person: Person): PersonTotals {
	return {
		income: sumLineItems(person.income),
		expenses: sumLineItems(person.expenses),
		versementCommun: sumLineItems(person.versementCommun),
		savings: sumLineItems(person.savings),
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

/** Revenus cumulés de tout le foyer (somme des revenus de chaque personne). */
export function computeHouseholdIncome(data: BudgetData): number {
	return data.people.reduce((sum, person) => sum + sumLineItems(person.income), 0);
}
