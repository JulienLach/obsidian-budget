import { describe, expect, it } from "vitest";
import { computeHouseholdIncome, computeSynthesis, computeTotals, sumLineItems } from "../src/budgetMath";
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

	it("retourne 0 pour un foyer sans personne", () => {
		const data: BudgetData = { people: [], commonBlocks: [] };
		expect(computeHouseholdIncome(data)).toBe(0);
	});
});
