# Budget Dashboard

Plugin Obsidian qui affiche un budget prévisionnel fixe (plusieurs personnes +
frais communs) sous forme de dashboard visuel, directement dans une note —
sans base de données séparée, sans fichier caché : tout vit dans un bloc de
code Markdown que tu peux éditer à la main ou via le dashboard lui-même.

## Fonctionnalités

- Une colonne par personne (revenus / dépenses / épargne)
- Synthèse calculée automatiquement : reste à vivre, taux d'épargne, taux
  reste/revenu
- Badge `CC` pour repérer les charges communes
- Colonne "Frais annexes" : blocs libres (revenu commun, frais annuels,
  investissements...)
- Édition inline : clique sur un montant ou un libellé pour le modifier
- Rendu adapté à ton thème Obsidian (clair, sombre, thèmes tiers)

## Installation

### Depuis la marketplace communautaire

Recherche "Budget Dashboard" dans *Réglages → Plugins communautaires →
Parcourir*, puis installe et active.

### Installation manuelle

1. Télécharge `main.js`, `manifest.json` et `styles.css` depuis la dernière
   [release](../../releases)
2. Place-les dans `<ton-vault>/.obsidian/plugins/budget-dashboard/`
3. Recharge Obsidian et active le plugin dans *Réglages → Plugins
   communautaires*

## Utilisation

1. Ouvre la palette de commandes et lance **"Insérer un dashboard budget"** :
   ça insère un bloc `budget-dashboard` avec une personne d'exemple
2. Édite les montants/libellés directement en cliquant dessus dans le rendu
3. Ajoute des postes, des personnes ou des blocs communs via les boutons `+`

### Format des données

Le bloc `budget-dashboard` contient du JSON :

```json
{
  "people": [
    {
      "id": "alice",
      "name": "Alice",
      "color": "#4f8ef7",
      "income": [{ "label": "Salaire", "amount": 2000 }],
      "expenses": [{ "label": "Loyer", "amount": 600, "cc": true }],
      "savings": [{ "label": "Épargne mensuelle", "amount": 300 }]
    }
  ],
  "commonBlocks": [
    {
      "title": "Frais non comptés (annuels)",
      "items": [{ "label": "Contrôle technique", "amount": 35 }]
    }
  ]
}
```

`expenses[].cc` (optionnel) marque une charge commune et affiche le badge
`CC`. La synthèse (reste à vivre, taux d'épargne) est toujours recalculée,
jamais stockée.

## Licence

MIT — voir [LICENSE](LICENSE).
