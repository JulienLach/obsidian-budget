import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_CURRENCY, formatAmount, formatPercent, isCurrency, parseAmountInput, setCurrency } from "../src/format";
import { setLanguage } from "../src/i18n";

// Le français sépare les milliers par une espace insécable fine : on compare à Intl plutôt qu'à un littéral.
function expected(value: number, locale: string, currency: string): string {
	return value.toLocaleString(locale, { style: "currency", currency });
}

describe("formatAmount", () => {
	afterEach(() => {
		setCurrency(DEFAULT_CURRENCY);
		setLanguage("en");
	});

	it("affiche les montants en euros par défaut", () => {
		expect(formatAmount(1200)).toBe("€1,200.00");
	});

	it("utilise la devise choisie", () => {
		setCurrency("USD");
		expect(formatAmount(1200)).toBe("$1,200.00");

		setCurrency("GBP");
		expect(formatAmount(1200)).toBe("£1,200.00");
	});

	it("garde les séparateurs de la langue d'Obsidian quelle que soit la devise", () => {
		setLanguage("fr");
		setCurrency("USD");
		expect(formatAmount(1200)).toBe(expected(1200, "fr-FR", "USD"));
	});
});

describe("formatPercent", () => {
	it("affiche un pourcentage avec une décimale", () => {
		expect(formatPercent(15)).toBe("15.0%");
	});
});

describe("isCurrency", () => {
	it("accepte les devises proposées dans les réglages", () => {
		expect(isCurrency("EUR")).toBe(true);
		expect(isCurrency("GBP")).toBe(true);
	});

	it("refuse une devise inconnue, en minuscules ou qui n'est pas du texte", () => {
		expect(isCurrency("XYZ")).toBe(false);
		expect(isCurrency("JPY")).toBe(false);
		expect(isCurrency("eur")).toBe(false);
		expect(isCurrency("toString")).toBe(false);
		expect(isCurrency(undefined)).toBe(false);
	});
});

describe("parseAmountInput", () => {
	it("lit un montant saisi, décimales et négatifs compris", () => {
		expect(parseAmountInput("1200")).toBe(1200);
		expect(parseAmountInput("49.55")).toBe(49.55);
		expect(parseAmountInput("-20")).toBe(-20);
		expect(parseAmountInput("0")).toBe(0);
	});

	it("renvoie null pour un champ vide ou invalide, pour garder l'ancien montant", () => {
		expect(parseAmountInput("")).toBeNull();
		expect(parseAmountInput("abc")).toBeNull();
		expect(parseAmountInput("Infinity")).toBeNull();
	});
});
