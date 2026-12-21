import { afterEach, describe, expect, it } from "vitest";
import { labelled, setLanguage, stringsFor, t } from "../src/i18n";

describe("stringsFor", () => {
	it("renvoie le français pour une app Obsidian en français", () => {
		expect(stringsFor("fr").monthlyBudget).toBe("Budget mensuel");
		expect(stringsFor("FR").monthlyBudget).toBe("Budget mensuel");
	});

	it("renvoie l'anglais pour toute autre langue", () => {
		expect(stringsFor("en").monthlyBudget).toBe("Monthly budget");
		expect(stringsFor("de").monthlyBudget).toBe("Monthly budget");
		expect(stringsFor("").monthlyBudget).toBe("Monthly budget");
	});
});

describe("setLanguage / labelled", () => {
	afterEach(() => setLanguage("en"));

	it("utilise l'anglais par défaut", () => {
		expect(t().add).toBe("+ Add");
		expect(labelled("Total", "€12.00")).toBe("Total: €12.00");
	});

	it("met une espace avant les deux-points en français", () => {
		setLanguage("fr");
		expect(t().add).toBe("+ Ajouter");
		expect(labelled("Total", "12,00 €")).toBe("Total : 12,00 €");
	});

	it("fournit la locale de formatage des nombres de chaque langue", () => {
		const amount = 2850;
		expect(amount.toLocaleString(stringsFor("en").numberLocale, { style: "currency", currency: "EUR" })).toBe("€2,850.00");
		expect(amount.toLocaleString(stringsFor("fr").numberLocale, { style: "currency", currency: "EUR" })).toMatch(
			/^2\s850,00\s€$/
		);
	});
});

describe("messages de confirmation", () => {
	it("nomment la ligne, la personne ou le bloc supprimé dans chaque langue", () => {
		expect(stringsFor("fr").confirmRemoveItem("Électricité")).toBe("Supprimer la ligne « Électricité » ?");
		expect(stringsFor("en").confirmRemoveItem("Electricity")).toBe('Remove the "Electricity" line?');
		expect(stringsFor("fr").confirmRemovePerson("Alice")).toBe("Supprimer Alice et toutes ses lignes ?");
		expect(stringsFor("en").confirmRemovePerson("Alice")).toBe("Remove Alice and all their lines?");
		expect(stringsFor("fr").confirmRemoveBlock("Frais annuels")).toBe("Supprimer le bloc « Frais annuels » et toutes ses lignes ?");
		expect(stringsFor("en").confirmRemoveBlock("Annual costs")).toBe('Remove the "Annual costs" block and all its lines?');
	});
});
