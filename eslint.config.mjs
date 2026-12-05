import { defineConfig, globalIgnores } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";

// Config recommandée du linter officiel d'Obsidian, celui qu'utilise la revue automatique du catalogue.
// Les tests sont ignorés comme le fait le scanner : ils tournent sous Node, pas dans Obsidian.
export default defineConfig([
	globalIgnores(["node_modules", "main.js", "esbuild.config.mjs", "test"]),
	...obsidianmd.configs.recommended,
	{
		languageOptions: {
			parserOptions: {
				projectService: { allowDefaultProject: ["eslint.config.*"] },
			},
		},
	},
]);
