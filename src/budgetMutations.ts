import {
	BudgetData,
	CommonBlock,
	HideableSection,
	ItemLocation,
	ItemSection,
	LineItem,
	Person,
	SectionTitles,
	isMonthlySection,
} from "./types";

function replaceAt<T>(items: T[], index: number, updater: (item: T) => T): T[] {
	return items.map((item, i) => (i === index ? updater(item) : item));
}

function removeAt<T>(items: T[], index: number): T[] {
	return items.filter((_, i) => i !== index);
}

function moveWithinArray<T>(items: T[], fromIndex: number, toIndex: number): T[] {
	if (
		fromIndex === toIndex ||
		fromIndex < 0 ||
		fromIndex >= items.length ||
		toIndex < 0 ||
		toIndex >= items.length
	) {
		return items;
	}
	const next = [...items];
	const [moved] = next.splice(fromIndex, 1);
	next.splice(toIndex, 0, moved);
	return next;
}

function withPersonItems(person: Person, section: ItemSection, transform: (items: LineItem[]) => LineItem[]): Person {
	switch (section) {
		case "income":
			return { ...person, income: transform(person.income) };
		case "savings":
			return { ...person, savings: transform(person.savings) };
		case "versementCommun":
			return { ...person, versementCommun: transform(person.versementCommun) };
		case "expenses":
			return { ...person, expenses: transform(person.expenses) };
		case "investments":
			return { ...person, investments: transform(person.investments) };
		case "ceilings":
			return { ...person, ceilings: transform(person.ceilings) };
	}
}

function withPerson(data: BudgetData, personId: string, transform: (person: Person) => Person): BudgetData {
	return {
		...data,
		people: data.people.map((person) => (person.id === personId ? transform(person) : person)),
	};
}

function withCommonBlockItems(data: BudgetData, blockIndex: number, transform: (items: LineItem[]) => LineItem[]): BudgetData {
	return {
		...data,
		commonBlocks: data.commonBlocks.map((block, index) =>
			index === blockIndex ? { ...block, items: transform(block.items) } : block
		),
	};
}

export function updateItemAmount(data: BudgetData, location: ItemLocation, amount: number): BudgetData {
	if (location.kind === "personItem") {
		return withPerson(data, location.personId, (person) =>
			withPersonItems(person, location.section, (items) =>
				replaceAt(items, location.index, (item) => ({ ...item, amount }))
			)
		);
	}
	return withCommonBlockItems(data, location.blockIndex, (items) =>
		replaceAt(items, location.itemIndex, (item) => ({ ...item, amount }))
	);
}

export function updateItemLabel(data: BudgetData, location: ItemLocation, label: string): BudgetData {
	if (location.kind === "personItem") {
		return withPerson(data, location.personId, (person) =>
			withPersonItems(person, location.section, (items) =>
				replaceAt(items, location.index, (item) => ({ ...item, label }))
			)
		);
	}
	return withCommonBlockItems(data, location.blockIndex, (items) =>
		replaceAt(items, location.itemIndex, (item) => ({ ...item, label }))
	);
}

/**
 * Renomme une section pour toutes les personnes. Un titre vide ou égal au titre par défaut
 * retire le titre personnalisé : le titre par défaut suit alors la langue d'Obsidian.
 */
export function updateSectionTitle(data: BudgetData, section: ItemSection, title: string, defaultTitle: string): BudgetData {
	const { sectionTitles, ...rest } = data;
	const titles: SectionTitles = { ...sectionTitles };
	const trimmed = title.trim();
	if (trimmed.length === 0 || trimmed === defaultTitle) {
		delete titles[section];
	} else {
		titles[section] = trimmed;
	}
	return Object.keys(titles).length > 0 ? { ...rest, sectionTitles: titles } : rest;
}

/** Masque ou réaffiche une section pour toutes les personnes ; la clé disparaît du bloc quand plus rien n'est masqué. */
export function setSectionHidden(data: BudgetData, section: HideableSection, hidden: boolean): BudgetData {
	const { hiddenSections, ...rest } = data;
	const others = (hiddenSections ?? []).filter((candidate) => candidate !== section);
	const next = hidden ? [...others, section] : others;
	return next.length > 0 ? { ...rest, hiddenSections: next } : rest;
}

export function updateItemCC(data: BudgetData, location: ItemLocation, cc: boolean): BudgetData {
	if (location.kind !== "personItem" || location.section !== "expenses") {
		return data;
	}
	return withPerson(data, location.personId, (person) => ({
		...person,
		expenses: replaceAt(person.expenses, location.index, (item) => ({ ...item, cc })),
	}));
}

/** Bascule une ligne mensuelle entre montant mensuel et annuel ; le montant saisi ne change pas. */
export function updateItemYearly(data: BudgetData, location: ItemLocation, yearly: boolean): BudgetData {
	if (location.kind !== "personItem" || !isMonthlySection(location.section)) {
		return data;
	}
	return withPerson(data, location.personId, (person) =>
		withPersonItems(person, location.section, (items) =>
			replaceAt(items, location.index, (item) => {
				const { yearly: _previous, ...rest } = item;
				return yearly ? { ...rest, yearly: true } : rest;
			})
		)
	);
}

export function moveItem(data: BudgetData, location: ItemLocation, toIndex: number): BudgetData {
	if (location.kind === "personItem") {
		return withPerson(data, location.personId, (person) =>
			withPersonItems(person, location.section, (items) => moveWithinArray(items, location.index, toIndex))
		);
	}
	return withCommonBlockItems(data, location.blockIndex, (items) =>
		moveWithinArray(items, location.itemIndex, toIndex)
	);
}

export function removeItem(data: BudgetData, location: ItemLocation): BudgetData {
	if (location.kind === "personItem") {
		return withPerson(data, location.personId, (person) =>
			withPersonItems(person, location.section, (items) => removeAt(items, location.index))
		);
	}
	return withCommonBlockItems(data, location.blockIndex, (items) => removeAt(items, location.itemIndex));
}

export type AddItemTarget =
	| { kind: "personItem"; section: ItemSection; personId: string }
	| { kind: "commonItem"; blockIndex: number };

export function addItem(data: BudgetData, target: AddItemTarget, item: LineItem): BudgetData {
	if (target.kind === "personItem") {
		return withPerson(data, target.personId, (person) =>
			withPersonItems(person, target.section, (items) => [...items, item])
		);
	}
	return withCommonBlockItems(data, target.blockIndex, (items) => [...items, item]);
}

export function updatePersonColor(data: BudgetData, personId: string, color: string): BudgetData {
	return withPerson(data, personId, (person) => ({ ...person, color }));
}

/** Un nom vide est ignoré : une colonne sans nom ne serait plus identifiable. */
export function updatePersonName(data: BudgetData, personId: string, name: string): BudgetData {
	const trimmed = name.trim();
	return trimmed.length > 0 ? withPerson(data, personId, (person) => ({ ...person, name: trimmed })) : data;
}

/** Un titre vide est ignoré : un bloc sans titre ne serait plus identifiable. */
export function updateCommonBlockTitle(data: BudgetData, blockIndex: number, title: string): BudgetData {
	const trimmed = title.trim();
	if (trimmed.length === 0) return data;
	return {
		...data,
		commonBlocks: data.commonBlocks.map((block, index) => (index === blockIndex ? { ...block, title: trimmed } : block)),
	};
}

export function addPerson(data: BudgetData, person: Person): BudgetData {
	return { ...data, people: [...data.people, person] };
}

export function removePerson(data: BudgetData, personId: string): BudgetData {
	return { ...data, people: data.people.filter((person) => person.id !== personId) };
}

export function addCommonBlock(data: BudgetData, block: CommonBlock): BudgetData {
	return { ...data, commonBlocks: [...data.commonBlocks, block] };
}

export function removeCommonBlock(data: BudgetData, blockIndex: number): BudgetData {
	return { ...data, commonBlocks: data.commonBlocks.filter((_, index) => index !== blockIndex) };
}
