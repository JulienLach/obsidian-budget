import { describe, expect, it } from "vitest";
import {
	computeHouseholdIncome,
	computeSynthesis,
	computeTotals,
	monthlyAmount,
	sumLineItems,
	sumMonthlyItems,
} from "../src/budgetMath";
import { BudgetData, Person } from "../src/types";

const alice: Person = {
	id: "alice",
	name: "Alice",
	color: "#4f8ef7",
	income: [{ label: "Salaire", amount: 2000 }],
	expenses: [
		{ label: "Loyer", amount: 600, cc: true },
		{ label: "Alimentation", amount: 200 },
	],
	versementCommun: [],
	savings: [{ label: "Épargne mensuelle", amount: 300 }],
	investments: [],
	ceilings: [],
};

describe("sumLineItems", () => {
	it("additionne les montants d'une liste de postes", () => {
		expect(sumLineItems([{ label: "a", amount: 10 }, { label: "b", amount: 5.5 }])).toBe(15.5);
	});

	it("retourne 0 pour une liste vide", () => {
		expect(sumLineItems([])).toBe(0);
	});
});

describe("monthlyAmount / sumMonthlyItems", () => {
	it("ramène une ligne annuelle au mois et laisse une ligne mensuelle telle quelle", () => {
		expect(monthlyAmount({ label: "Assurance", amount: 600, yearly: true })).toBe(50);
		expect(monthlyAmount({ label: "Loyer", amount: 600 })).toBe(600);
	});

	it("additionne lignes mensuelles et lignes annuelles ramenées au mois", () => {
		expect(
			sumMonthlyItems([
				{ label: "Loyer", amount: 600 },
				{ label: "Taxe foncière", amount: 1200, yearly: true },
			])
		).toBe(700);
	});
});

describe("computeTotals", () => {
	it("calcule les totaux revenus/dépenses/versement commun/épargne d'une personne", () => {
		const totals = computeTotals(alice);
		expect(totals.income).toBe(2000);
		expect(totals.expenses).toBe(800);
		expect(totals.versementCommun).toBe(0);
		expect(totals.savings).toBe(300);
	});
});

describe("computeSynthesis", () => {
	it("calcule reste à vivre, taux d'épargne et taux reste/revenu", () => {
		const synthesis = computeSynthesis(alice);
		expect(synthesis.resteAVivre).toBe(900);
		expect(synthesis.tauxEpargne).toBe(15);
		expect(synthesis.tauxResteRevenu).toBe(45);
	});

	it("n'inclut pas le versement compte commun dans le reste à vivre (suivi à part, hors calcul)", () => {
		const withVersement: Person = { ...alice, versementCommun: [{ label: "Compte commun", amount: 150 }] };
		const synthesis = computeSynthesis(withVersement);
		expect(synthesis.resteAVivre).toBe(900);
		expect(synthesis.tauxResteRevenu).toBe(45);
	});

	it("compte les lignes annuelles pour un douzième dans les totaux et le reste à vivre", () => {
		const withYearly: Person = {
			...alice,
			income: [...alice.income, { label: "Prime", amount: 1200, yearly: true }],
			expenses: [...alice.expenses, { label: "Assurance auto", amount: 480, yearly: true }],
		};
		const synthesis = computeSynthesis(withYearly);
		expect(synthesis.income).toBe(2100);
		expect(synthesis.expenses).toBe(840);
		expect(synthesis.resteAVivre).toBe(960);
	});

	it("ne divise pas par zéro quand le revenu est nul", () => {
		const noIncome: Person = { ...alice, income: [] };
		const synthesis = computeSynthesis(noIncome);
		expect(synthesis.tauxEpargne).toBe(0);
		expect(synthesis.tauxResteRevenu).toBe(0);
	});
});

describe("computeHouseholdIncome", () => {
	const bob: Person = {
		id: "bob",
		name: "Bob",
		color: "#ea9257",
		income: [{ label: "Salaire", amount: 3000 }],
		expenses: [{ label: "Loyer", amount: 400 }],
		versementCommun: [],
		savings: [{ label: "Épargne", amount: 100 }],
		investments: [],
		ceilings: [],
	};

	it("additionne les revenus de toutes les personnes du foyer", () => {
		const data: BudgetData = { people: [alice, bob], commonBlocks: [] };
		expect(computeHouseholdIncome(data)).toBe(5000);
	});

	it("ramène au mois les revenus annuels", () => {
		const withBonus: Person = { ...bob, income: [...bob.income, { label: "Prime", amount: 2400, yearly: true }] };
		const data: BudgetData = { people: [alice, withBonus], commonBlocks: [] };
		expect(computeHouseholdIncome(data)).toBe(5200);
	});

	it("retourne 0 pour un foyer sans personne", () => {
		const data: BudgetData = { people: [], commonBlocks: [] };
		expect(computeHouseholdIncome(data)).toBe(0);
	});
});
