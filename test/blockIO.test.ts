import { describe, expect, it } from "vitest";
import {
	BudgetParseError,
	parseBudgetBlock,
	replaceBlockContent,
	serializeBudgetData,
} from "../src/blockIO";
import { BudgetData } from "../src/types";

describe("parseBudgetBlock", () => {
	it("parse un JSON complet et valide", () => {
		const raw = JSON.stringify({
			people: [
				{
					id: "alice",
					name: "Alice",
					color: "#4f8ef7",
					income: [{ label: "Salaire", amount: 2000 }],
					expenses: [{ label: "Loyer", amount: 600, cc: true }],
					savings: [{ label: "Épargne", amount: 300 }],
				},
			],
			commonBlocks: [{ title: "Frais annuels", items: [{ label: "CT", amount: 35 }] }],
		});

		const data = parseBudgetBlock(raw);

		expect(data.people).toHaveLength(1);
		expect(data.people[0].name).toBe("Alice");
		expect(data.people[0].expenses[0].cc).toBe(true);
		expect(data.commonBlocks[0].title).toBe("Frais annuels");
	});

	it("applique des valeurs par défaut sur un schéma incomplet", () => {
		const data = parseBudgetBlock(JSON.stringify({ people: [{ name: "Bob" }] }));

		expect(data.people[0].income).toEqual([]);
		expect(data.people[0].expenses).toEqual([]);
		expect(data.people[0].savings).toEqual([]);
		expect(data.commonBlocks).toEqual([]);
	});

	it("lève une BudgetParseError sur un JSON invalide", () => {
		expect(() => parseBudgetBlock("{ people: ")).toThrow(BudgetParseError);
	});

	it("lève une BudgetParseError si la racine n'est pas un objet", () => {
		expect(() => parseBudgetBlock("[]")).toThrow(BudgetParseError);
	});
});

describe("serializeBudgetData", () => {
	it("produit un JSON ré-analysable identique aux données d'origine", () => {
		const data: BudgetData = {
			people: [
				{
					id: "alice",
					name: "Alice",
					color: "#4f8ef7",
					income: [{ label: "Salaire", amount: 2000 }],
					expenses: [],
					savings: [],
				},
			],
			commonBlocks: [],
		};

		const serialized = serializeBudgetData(data);
		expect(parseBudgetBlock(serialized)).toEqual(data);
	});
});

describe("replaceBlockContent", () => {
	it("remplace uniquement les lignes internes du bloc, fences comprises", () => {
		const fullText = [
			"# Note",
			"```budget-dashboard",
			'{"people":[]}',
			"```",
			"Fin de note",
		].join("\n");

		const result = replaceBlockContent(fullText, 1, 3, '{\n  "people": []\n}');

		expect(result).toBe(
			["# Note", "```budget-dashboard", "{", '  "people": []', "}", "```", "Fin de note"].join("\n")
		);
	});
});
