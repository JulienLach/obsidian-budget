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

/** Synthèse agrégée sur l'ensemble du foyer (toutes les personnes additionnées) — même forme que `computeSynthesis`, pour être réutilisée par les mêmes composants de rendu. */
export function computeHouseholdSynthesis(data: BudgetData): PersonSynthesis {
	const totals = data.people.reduce<PersonTotals>(
		(sum, person) => {
			const personTotals = computeTotals(person);
			return {
				income: sum.income + personTotals.income,
				expenses: sum.expenses + personTotals.expenses,
				versementCommun: sum.versementCommun + personTotals.versementCommun,
				savings: sum.savings + personTotals.savings,
			};
		},
		{ income: 0, expenses: 0, versementCommun: 0, savings: 0 }
	);

	return synthesisFromTotals(totals);
}
