import { App, Plugin, PluginSettingTab, Setting, SettingDefinitionItem } from "obsidian";
import { CURRENCIES, Currency, DEFAULT_CURRENCY, isCurrency } from "./format";
import { t } from "./i18n";

const CURRENCY_KEY = "currency";

/** Ce dont l'onglet a besoin du plugin : lire la devise et la changer. */
export interface CurrencySettingHost extends Plugin {
	getCurrency(): Currency;
	changeCurrency(currency: Currency): Promise<void>;
}

/**
 * Obsidian 1.13+ affiche l'onglet à partir de getSettingDefinitions() (et indexe le réglage
 * dans la recherche) ; les versions antérieures, dès minAppVersion 1.8.7, appellent display().
 */
export class BudgetSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private readonly host: CurrencySettingHost
	) {
		super(app, host);
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				name: t().currency,
				desc: t().currencyDescription,
				control: { type: "dropdown", key: CURRENCY_KEY, options: CURRENCIES, defaultValue: DEFAULT_CURRENCY },
			},
		];
	}

	getControlValue(key: string): unknown {
		return key === CURRENCY_KEY ? this.host.getCurrency() : undefined;
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		if (key === CURRENCY_KEY && isCurrency(value)) await this.host.changeCurrency(value);
	}

	display(): void {
		this.containerEl.empty();
		new Setting(this.containerEl)
			.setName(t().currency)
			.setDesc(t().currencyDescription)
			.addDropdown((dropdown) =>
				dropdown
					.addOptions(CURRENCIES)
					.setValue(this.host.getCurrency())
					.onChange((value) => this.setControlValue(CURRENCY_KEY, value))
			);
	}
}
