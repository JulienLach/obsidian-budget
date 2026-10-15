import { describe, expect, it } from "vitest";
import {
	BudgetParseError,
	containsBudgetBlock,
	parseBudgetBlock,
	replaceBlockContent,
	serializeBudgetData,
	StaleBlockError,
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
					versementCommun: [{ label: "Compte commun", amount: 150 }],
					savings: [{ label: "Épargne", amount: 300 }],
					investments: [{ label: "PEA", amount: 5000 }],
					ceilings: [{ label: "LDDS", amount: 40 }],
				},
			],
			commonBlocks: [{ title: "Frais annuels", items: [{ label: "CT", amount: 35 }] }],
		});

		const data = parseBudgetBlock(raw);

		expect(data.people).toHaveLength(1);
		expect(data.people[0].name).toBe("Alice");
		expect(data.people[0].expenses[0].cc).toBe(true);
		expect(data.people[0].versementCommun[0].amount).toBe(150);
		expect(data.people[0].investments[0].amount).toBe(5000);
		expect(data.people[0].ceilings[0].amount).toBe(40);
		expect(data.commonBlocks[0].title).toBe("Frais annuels");
	});

	it("applique des valeurs par défaut sur un schéma incomplet", () => {
		const data = parseBudgetBlock(JSON.stringify({ people: [{ name: "Bob" }] }));

		expect(data.people[0].income).toEqual([]);
		expect(data.people[0].expenses).toEqual([]);
		expect(data.people[0].versementCommun).toEqual([]);
		expect(data.people[0].savings).toEqual([]);
		expect(data.people[0].investments).toEqual([]);
		expect(data.people[0].ceilings).toEqual([]);
		expect(data.commonBlocks).toEqual([]);
	});

	it("lève une BudgetParseError sur un JSON invalide", () => {
		expect(() => parseBudgetBlock("{ people: ")).toThrow(BudgetParseError);
	});

	it("lève une BudgetParseError si la racine n'est pas un objet", () => {
		expect(() => parseBudgetBlock("[]")).toThrow(BudgetParseError);
	});

	it("attribue des ids distincts et non vides à des personnes sans id ou avec un id dupliqué", () => {
		const data = parseBudgetBlock(
			JSON.stringify({
				people: [{ name: "A" }, { name: "B" }],
			})
		);

		expect(data.people).toHaveLength(2);
		expect(data.people[0].id.length).toBeGreaterThan(0);
		expect(data.people[1].id.length).toBeGreaterThan(0);
		expect(data.people[0].id).not.toBe(data.people[1].id);
	});

	it("préserve un champ ajouté à la main sur un item après un aller-retour parse/serialize/parse", () => {
		const raw = JSON.stringify({
			people: [
				{
					id: "alice",
					name: "Alice",
					color: "#4f8ef7",
					income: [{ label: "Salaire", amount: 2000, note: "annuel" }],
					expenses: [],
					savings: [],
				},
			],
			commonBlocks: [],
		});

		const roundTripped = parseBudgetBlock(serializeBudgetData(parseBudgetBlock(raw)));

		expect((roundTripped.people[0].income[0] as unknown as { note: string }).note).toBe("annuel");
	});

	it("supprime la clé cc quand elle vaut explicitement false", () => {
		const data = parseBudgetBlock(
			JSON.stringify({
				people: [
					{
						id: "alice",
						name: "Alice",
						color: "#4f8ef7",
						income: [],
						expenses: [{ label: "Loyer", amount: 600, cc: false }],
						savings: [],
					},
				],
			})
		);

		expect("cc" in data.people[0].expenses[0]).toBe(false);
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
					versementCommun: [],
					savings: [],
					investments: [],
					ceilings: [],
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
			"```budget",
			'{"people":[]}',
			"```",
			"Fin de note",
		].join("\n");

		const result = replaceBlockContent(fullText, 1, 3, '{\n  "people": []\n}');

		expect(result).toBe(
			["# Note", "```budget", "{", '  "people": []', "}", "```", "Fin de note"].join("\n")
		);
	});

	it("lève une StaleBlockError si les lignes indiquées ne pointent plus sur les fences", () => {
		const fullText = [
			"# Note",
			"```budget",
			'{"people":[]}',
			"```",
			"Fin de note",
		].join("\n");

		expect(() => replaceBlockContent(fullText, 2, 4, '{\n  "people": []\n}')).toThrow(StaleBlockError);
	});
});

describe("containsBudgetBlock", () => {
	it("détecte un bloc budget dans une note", () => {
		const content = ["# Budget", "", "```budget", '{ "people": [] }', "```"].join("\n");

		expect(containsBudgetBlock(content)).toBe(true);
	});

	it("ignore une note sans bloc budget", () => {
		expect(containsBudgetBlock("# Notes\n\n```js\nconst a = 1;\n```")).toBe(false);
	});

	it("ignore un bloc dont le langage commence seulement par budget", () => {
		expect(containsBudgetBlock("```budget-old\n{}\n```")).toBe(false);
	});

	it("ignore le mot budget hors d'une ouverture de bloc", () => {
		expect(containsBudgetBlock("Voir le ```budget``` dans le texte")).toBe(false);
	});
});
