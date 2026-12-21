import { t } from "./i18n";

// Formatage des montants et pourcentages. main.ts appelle setCurrency() au chargement et
// quand le réglage change. Ce module n'importe pas "obsidian" pour rester testable sous Vitest.

/** Devises proposées dans les réglages, volontairement limitées aux plus courantes : code ISO 4217 → libellé du menu. */
export const CURRENCIES = {
	EUR: "EUR (€)",
	USD: "USD ($)",
	GBP: "GBP (£)",
	CHF: "CHF",
} as const;

export type Currency = keyof typeof CURRENCIES;

export const DEFAULT_CURRENCY: Currency = "EUR";

export function isCurrency(value: unknown): value is Currency {
	return typeof value === "string" && Object.keys(CURRENCIES).includes(value);
}

let currentCurrency: Currency = DEFAULT_CURRENCY;

export function setCurrency(currency: Currency): void {
	currentCurrency = currency;
}

/** Montant dans la devise choisie, avec les séparateurs de la langue d'Obsidian. */
export function formatAmount(value: number): string {
	return value.toLocaleString(t().numberLocale, { style: "currency", currency: currentCurrency });
}

/** Montant tapé dans un champ ; null si vide ou invalide, pour garder l'ancien montant plutôt que 0. */
export function parseAmountInput(raw: string): number | null {
	const parsed = Number.parseFloat(raw);
	return Number.isFinite(parsed) ? parsed : null;
}

/** `value` est déjà un pourcentage (15 pour 15 %). */
export function formatPercent(value: number): string {
	return (value / 100).toLocaleString(t().numberLocale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
