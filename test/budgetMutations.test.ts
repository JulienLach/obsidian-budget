import { describe, expect, it } from "vitest";
import {
	addCommonBlock,
	addItem,
	addPerson,
	moveItem,
	removeCommonBlock,
	removeItem,
	removePerson,
	setSectionHidden,
	updateCommonBlockTitle,
	updateItemAmount,
	updateItemCC,
	updateItemLabel,
	updateItemYearly,
	updatePersonColor,
	updatePersonName,
	updateSectionTitle,
} from "../src/budgetMutations";
import { BudgetData } from "../src/types";

function baseData(): BudgetData {
	return {
		people: [
			{
				id: "alice",
				name: "Alice",
				color: "#4f8ef7",
				income: [{ label: "Salaire", amount: 2000 }],
				expenses: [{ label: "Loyer", amount: 600, cc: true }],
				versementCommun: [],
				savings: [{ label: "Épargne", amount: 300 }],
				investments: [{ label: "PEA", amount: 1000 }],
				ceilings: [{ label: "LDDS", amount: 50 }],
			},
		],
		commonBlocks: [{ title: "Frais annuels", items: [{ label: "CT", amount: 35 }] }],
	};
}

describe("updateItemAmount / updateItemLabel", () => {
	it("modifie le montant d'un poste d'une personne sans muter l'original", () => {
		const data = baseData();
		const next = updateItemAmount(data, { kind: "personItem", section: "income", personId: "alice", index: 0 }, 2500);

		expect(next.people[0].income[0].amount).toBe(2500);
		expect(data.people[0].income[0].amount).toBe(2000);
	});

	it("modifie le libellé d'un poste commun", () => {
		const data = baseData();
		const next = updateItemLabel(data, { kind: "commonItem", blockIndex: 0, itemIndex: 0 }, "Contrôle technique");

		expect(next.commonBlocks[0].items[0].label).toBe("Contrôle technique");
	});

	it("préserve le badge cc lors d'une modification de montant", () => {
		const data = baseData();
		const next = updateItemAmount(data, { kind: "personItem", section: "expenses", personId: "alice", index: 0 }, 650);

		expect(next.people[0].expenses[0].cc).toBe(true);
	});
});

describe("updateItemCC", () => {
	it("coche une dépense comme charge commune", () => {
		const data = baseData();
		const next = updateItemCC(data, { kind: "personItem", section: "expenses", personId: "alice", index: 0 }, false);

		expect(next.people[0].expenses[0].cc).toBe(false);
		expect(data.people[0].expenses[0].cc).toBe(true);
	});

	it("ignore les sections income/savings (pas de notion de cc)", () => {
		const data = baseData();
		const next = updateItemCC(data, { kind: "personItem", section: "income", personId: "alice", index: 0 }, true);

		expect(next).toEqual(data);
	});

	it("ignore les postes de blocs communs (pas de notion de cc)", () => {
		const data = baseData();
		const next = updateItemCC(data, { kind: "commonItem", blockIndex: 0, itemIndex: 0 }, true);

		expect(next).toEqual(data);
	});
});

describe("updateItemYearly", () => {
	it("passe une ligne mensuelle à l'année sans changer le montant saisi", () => {
		const data = baseData();
		const next = updateItemYearly(data, { kind: "personItem", section: "expenses", personId: "alice", index: 0 }, true);

		expect(next.people[0].expenses[0]).toEqual({ label: "Loyer", amount: 600, cc: true, yearly: true });
		expect(data.people[0].expenses[0].yearly).toBeUndefined();
	});

	it("retire la clé yearly quand la ligne repasse au mois", () => {
		const data = updateItemYearly(baseData(), { kind: "personItem", section: "savings", personId: "alice", index: 0 }, true);
		const next = updateItemYearly(data, { kind: "personItem", section: "savings", personId: "alice", index: 0 }, false);

		expect(next.people[0].savings[0]).toEqual({ label: "Épargne", amount: 300 });
	});

	it("ignore les investissements, les plafonds et les blocs communs (pas des montants mensuels)", () => {
		const data = baseData();

		expect(updateItemYearly(data, { kind: "personItem", section: "investments", personId: "alice", index: 0 }, true)).toBe(data);
		expect(updateItemYearly(data, { kind: "personItem", section: "ceilings", personId: "alice", index: 0 }, true)).toBe(data);
		expect(updateItemYearly(data, { kind: "commonItem", blockIndex: 0, itemIndex: 0 }, true)).toBe(data);
	});
});

describe("moveItem", () => {
	function multiItemData(): BudgetData {
		return {
			people: [
				{
					id: "alice",
					name: "Alice",
					color: "#4f8ef7",
					income: [
						{ label: "A", amount: 1 },
						{ label: "B", amount: 2 },
						{ label: "C", amount: 3 },
					],
					expenses: [],
					versementCommun: [],
					savings: [],
					investments: [],
					ceilings: [],
				},
			],
			commonBlocks: [
				{
					title: "Bloc",
					items: [
						{ label: "X", amount: 1 },
						{ label: "Y", amount: 2 },
						{ label: "Z", amount: 3 },
					],
				},
			],
		};
	}

	it("déplace un poste d'une personne vers un index ultérieur", () => {
		const data = multiItemData();
		const next = moveItem(data, { kind: "personItem", section: "income", personId: "alice", index: 0 }, 2);

		expect(next.people[0].income.map((item) => item.label)).toEqual(["B", "C", "A"]);
	});

	it("déplace un poste d'une personne vers un index antérieur sans muter l'original", () => {
		const data = multiItemData();
		const next = moveItem(data, { kind: "personItem", section: "income", personId: "alice", index: 2 }, 0);

		expect(next.people[0].income.map((item) => item.label)).toEqual(["C", "A", "B"]);
		expect(data.people[0].income.map((item) => item.label)).toEqual(["A", "B", "C"]);
	});

	it("déplace un poste d'un bloc commun", () => {
		const data = multiItemData();
		const next = moveItem(data, { kind: "commonItem", blockIndex: 0, itemIndex: 0 }, 1);

		expect(next.commonBlocks[0].items.map((item) => item.label)).toEqual(["Y", "X", "Z"]);
	});

	it("ne fait rien si l'index de destination est identique", () => {
		const data = multiItemData();
		const next = moveItem(data, { kind: "personItem", section: "income", personId: "alice", index: 1 }, 1);

		expect(next).toEqual(data);
	});

	it("ignore un index de destination hors limites", () => {
		const data = multiItemData();
		const next = moveItem(data, { kind: "personItem", section: "income", personId: "alice", index: 0 }, 99);

		expect(next).toEqual(data);
	});
});

describe("removeItem", () => {
	it("retire un poste d'une personne", () => {
		const data = baseData();
		const next = removeItem(data, { kind: "personItem", section: "savings", personId: "alice", index: 0 });

		expect(next.people[0].savings).toEqual([]);
	});

	it("retire un poste d'un bloc commun", () => {
		const data = baseData();
		const next = removeItem(data, { kind: "commonItem", blockIndex: 0, itemIndex: 0 });

		expect(next.commonBlocks[0].items).toEqual([]);
	});
});

describe("addItem", () => {
	it("ajoute un poste à une section d'une personne", () => {
		const data = baseData();
		const next = addItem(data, { kind: "personItem", section: "income", personId: "alice" }, { label: "Prime", amount: 100 });

		expect(next.people[0].income).toHaveLength(2);
		expect(next.people[0].income[1]).toEqual({ label: "Prime", amount: 100 });
	});

	it("ajoute un poste à un bloc commun", () => {
		const data = baseData();
		const next = addItem(data, { kind: "commonItem", blockIndex: 0 }, { label: "Révision", amount: 300 });

		expect(next.commonBlocks[0].items).toHaveLength(2);
	});
});

describe("addPerson / removePerson", () => {
	it("ajoute une personne", () => {
		const data = baseData();
		const next = addPerson(data, {
			id: "bob",
			name: "Bob",
			color: "#ff0000",
			income: [],
			expenses: [],
			versementCommun: [],
			savings: [],
			investments: [],
			ceilings: [],
		});

		expect(next.people).toHaveLength(2);
	});

	it("retire une personne par id", () => {
		const data = baseData();
		const next = removePerson(data, "alice");

		expect(next.people).toEqual([]);
	});
});

describe("updatePersonColor", () => {
	it("modifie la couleur d'une personne sans muter l'original", () => {
		const data = baseData();
		const next = updatePersonColor(data, "alice", "#ff0000");

		expect(next.people[0].color).toBe("#ff0000");
		expect(data.people[0].color).toBe("#4f8ef7");
	});

	it("ignore un personId inexistant", () => {
		const data = baseData();
		const next = updatePersonColor(data, "nonexistent", "#ff0000");

		expect(next).toEqual(data);
	});
});

describe("addCommonBlock / removeCommonBlock", () => {
	it("ajoute un bloc commun", () => {
		const data = baseData();
		const next = addCommonBlock(data, { title: "Investissements", items: [] });

		expect(next.commonBlocks).toHaveLength(2);
	});

	it("retire un bloc commun par index", () => {
		const data = baseData();
		const next = removeCommonBlock(data, 0);

		expect(next.commonBlocks).toEqual([]);
	});
});

describe("sections investments / ceilings", () => {
	it("modifie le montant d'une ligne d'investissement", () => {
		const data = baseData();
		const next = updateItemAmount(data, { kind: "personItem", section: "investments", personId: "alice", index: 0 }, 1500);

		expect(next.people[0].investments[0].amount).toBe(1500);
		expect(data.people[0].investments[0].amount).toBe(1000);
	});

	it("modifie le taux de remplissage d'un plafond d'épargne", () => {
		const data = baseData();
		const next = updateItemAmount(data, { kind: "personItem", section: "ceilings", personId: "alice", index: 0 }, 80);

		expect(next.people[0].ceilings[0].amount).toBe(80);
	});

	it("ajoute une ligne d'investissement", () => {
		const data = baseData();
		const next = addItem(data, { kind: "personItem", section: "investments", personId: "alice" }, { label: "Assurance vie", amount: 3000 });

		expect(next.people[0].investments).toHaveLength(2);
		expect(next.people[0].investments[1]).toEqual({ label: "Assurance vie", amount: 3000 });
	});

	it("retire une ligne de plafond d'épargne", () => {
		const data = baseData();
		const next = removeItem(data, { kind: "personItem", section: "ceilings", personId: "alice", index: 0 });

		expect(next.people[0].ceilings).toEqual([]);
	});

	it("déplace une ligne d'investissement", () => {
		const data = baseData();
		const withTwo = addItem(data, { kind: "personItem", section: "investments", personId: "alice" }, { label: "Livret", amount: 500 });
		const next = moveItem(withTwo, { kind: "personItem", section: "investments", personId: "alice", index: 1 }, 0);

		expect(next.people[0].investments.map((item) => item.label)).toEqual(["Livret", "PEA"]);
	});
});

describe("Edge cases: out-of-range and non-existent IDs", () => {
	it("updateItemAmount with out-of-range index returns data unchanged", () => {
		const data = baseData();
		const next = updateItemAmount(data, { kind: "personItem", section: "income", personId: "alice", index: 999 }, 2500);

		expect(next).toEqual(data);
		expect(next.people[0].income[0].amount).toBe(2000);
	});

	it("removeItem with non-existent personId returns data unchanged", () => {
		const data = baseData();
		const next = removeItem(data, { kind: "personItem", section: "income", personId: "nonexistent", index: 0 });

		expect(next).toEqual(data);
		expect(next.people[0].income).toHaveLength(1);
	});

	it("addItem targeting non-existent blockIndex silently drops item", () => {
		const data = baseData();
		const next = addItem(data, { kind: "commonItem", blockIndex: 999 }, { label: "Ghost", amount: 100 });

		expect(next).toEqual(data);
		expect(next.commonBlocks[0].items).toHaveLength(1);
	});

	it("addItem targeting non-existent personId silently drops item", () => {
		const data = baseData();
		const next = addItem(data, { kind: "personItem", section: "income", personId: "nonexistent" }, { label: "Ghost", amount: 100 });

		expect(next).toEqual(data);
		expect(next.people).toHaveLength(1);
	});

	it("updateItemLabel with out-of-range itemIndex returns common block unchanged", () => {
		const data = baseData();
		const next = updateItemLabel(data, { kind: "commonItem", blockIndex: 0, itemIndex: 999 }, "New Label");

		expect(next.commonBlocks[0].items).toEqual(data.commonBlocks[0].items);
		expect(next.commonBlocks[0].items[0].label).toBe("CT");
	});
});

describe("updateSectionTitle", () => {
	const DEFAULT_TITLE = "Versement compte commun";

	it("enregistre un titre personnalisé sans muter l'original", () => {
		const data = baseData();
		const next = updateSectionTitle(data, "versementCommun", "Virement épargne", DEFAULT_TITLE);

		expect(next.sectionTitles).toEqual({ versementCommun: "Virement épargne" });
		expect(data.sectionTitles).toBeUndefined();
	});

	it("retire les espaces autour du titre", () => {
		const next = updateSectionTitle(baseData(), "income", "  Salaires  ", "Revenus");

		expect(next.sectionTitles).toEqual({ income: "Salaires" });
	});

	it("garde les titres des autres sections", () => {
		const data = { ...baseData(), sectionTitles: { income: "Salaires" } };
		const next = updateSectionTitle(data, "savings", "Mise de côté", "Épargne");

		expect(next.sectionTitles).toEqual({ income: "Salaires", savings: "Mise de côté" });
	});

	it("revient au titre par défaut quand le titre est vidé", () => {
		const data = { ...baseData(), sectionTitles: { income: "Salaires", versementCommun: "Virement épargne" } };
		const next = updateSectionTitle(data, "versementCommun", "   ", DEFAULT_TITLE);

		expect(next.sectionTitles).toEqual({ income: "Salaires" });
	});

	it("ne stocke pas le titre par défaut, pour qu'il suive la langue d'Obsidian", () => {
		const next = updateSectionTitle(baseData(), "versementCommun", DEFAULT_TITLE, DEFAULT_TITLE);

		expect(next).not.toHaveProperty("sectionTitles");
	});

	it("retire sectionTitles du bloc quand plus aucun titre n'est personnalisé", () => {
		const data = { ...baseData(), sectionTitles: { income: "Salaires" } };
		const next = updateSectionTitle(data, "income", "", "Revenus");

		expect(next).not.toHaveProperty("sectionTitles");
	});
});

describe("updatePersonName", () => {
	it("renomme une personne sans muter l'original", () => {
		const data = baseData();
		const next = updatePersonName(data, "alice", "  Alice Martin ");

		expect(next.people[0].name).toBe("Alice Martin");
		expect(next.people[0].id).toBe("alice");
		expect(data.people[0].name).toBe("Alice");
	});

	it("garde le nom actuel quand le nouveau est vide", () => {
		const data = baseData();

		expect(updatePersonName(data, "alice", "   ")).toBe(data);
	});
});

describe("updateCommonBlockTitle", () => {
	it("renomme un bloc commun sans toucher à ses lignes", () => {
		const data = baseData();
		const next = updateCommonBlockTitle(data, 0, " Frais de voiture ");

		expect(next.commonBlocks[0].title).toBe("Frais de voiture");
		expect(next.commonBlocks[0].items).toEqual(data.commonBlocks[0].items);
		expect(data.commonBlocks[0].title).toBe("Frais annuels");
	});

	it("garde le titre actuel quand le nouveau est vide", () => {
		const data = baseData();

		expect(updateCommonBlockTitle(data, 0, "")).toBe(data);
	});
});

describe("setSectionHidden", () => {
	it("masque une section sans toucher à ses lignes", () => {
		const data = baseData();
		const next = setSectionHidden(data, "ceilings", true);

		expect(next.hiddenSections).toEqual(["ceilings"]);
		expect(next.people).toBe(data.people);
		expect(data.hiddenSections).toBeUndefined();
	});

	it("ne duplique pas une section déjà masquée", () => {
		const data = { ...baseData(), hiddenSections: ["versementCommun" as const] };

		expect(setSectionHidden(data, "versementCommun", true).hiddenSections).toEqual(["versementCommun"]);
	});

	it("réaffiche une section et garde les autres masquées", () => {
		const data = { ...baseData(), hiddenSections: ["versementCommun" as const, "investments" as const] };

		expect(setSectionHidden(data, "versementCommun", false).hiddenSections).toEqual(["investments"]);
	});

	it("retire hiddenSections du bloc quand plus rien n'est masqué", () => {
		const data = { ...baseData(), hiddenSections: ["ceilings" as const] };

		expect(setSectionHidden(data, "ceilings", false)).not.toHaveProperty("hiddenSections");
	});
});
