import { LineItem, Person, PersonSynthesis, PersonTotals } from "./types";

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

export function computeSynthesis(person: Person): PersonSynthesis {
	const totals = computeTotals(person);
	const resteAVivre = totals.income - totals.expenses - totals.versementCommun - totals.savings;
	const tauxEpargne = totals.income === 0 ? 0 : (totals.savings / totals.income) * 100;
	const tauxResteRevenu = totals.income === 0 ? 0 : (resteAVivre / totals.income) * 100;

	return { ...totals, resteAVivre, tauxEpargne, tauxResteRevenu };
}
