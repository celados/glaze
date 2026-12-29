import { harness, ignore, plugin, rules, solid, stylex } from '@celados/harness'
import { defineConfig } from 'vite-plus'

import { recommendedRules } from './src/lint/stylex-interaction.js'
import { tasks } from './tooling/tasks.js'

// Lint and format configuration for `vp lint` / `vp fmt`, from
// @celados/harness. Nothing is built from this file: the component browser is
// Storybook (.storybook/vite.config.ts). Glaze's own checks (generators,
// boundaries, the DOM contract) run beside it as `lint:scripts`.
export default defineConfig({
	...harness(
		solid({
			files: [
				'src/**',
				'patterns/**',
				'stories/**',
				'tests/**',
				'.storybook/**',
				'tooling/**',
				'site/**',
			],
			// textControllerRef/replacementRef/compactMotion track `read` in an
			// effect's compute phase; motion()'s attach runs once at mount, like
			// onSettled, and takes accessors for anything that must stay live.
			reactivity: {
				customReactiveFunctions: [
					'composeProps',
					'motion',
					'textControllerRef',
					'replacementRef',
					'compactMotion',
					'registerRadioItem',
				],
			},
		}),
		stylex({ files: ['**/*.{ts,tsx}'] }),
		rules({
			files: ['**/*.{ts,tsx}'],
			rules: {
				'@stylexjs/enforce-extension': 'off',
				'@stylexjs/no-legacy-contextual-styles': 'off',
			},
			reason:
				'Recipes ship as `./styles/*.stylex.ts` exports and nest conditions inside a property, the only form the compiler takes.',
		}),
		rules({
			files: ['site/**/*.tsx', 'stories/**/*.tsx'],
			rules: { '@stylexjs/no-conflicting-props': 'off' },
			reason:
				'Demos size and place their static-styled boxes with a `style` beside the spread; the library and the patterns may not.',
		}),
		// Glaze's own plugin, published as `@celados/glaze/lint` (the `glaze()`
		// preset consumers use), loaded from source with per-directory scoping.
		plugin('./src/lint/stylex-interaction.js'),
		// Rules for Glaze's own source only, not published.
		plugin('./tooling/lint/glaze-repo.js'),
		rules({
			// Hover, press and focus rules of the stylex-authoring skill; every
			// StyleX recipe lives under src/styles.
			files: ['src/styles/**/*.ts', 'stories/**/*.{ts,tsx}'],
			rules: {
				'glaze-stylex/gated-hover': 'error',
				'glaze-stylex/gated-press': 'error',
				'glaze-stylex/media-siblings': 'error',
				'glaze-stylex/focus-outline': 'error',
			},
		}),
		rules({
			// Patterns are copied into apps, which lint them with the full
			// `glaze()` preset and StyleX's own rules: hold them to that here, or a
			// copy fails the app's check.
			files: ['patterns/**/*.{ts,tsx}'],
			rules: {
				...recommendedRules,
				'@stylexjs/enforce-extension': 'error',
				'@stylexjs/no-legacy-contextual-styles': 'error',
			},
		}),
		rules({
			// A module-level read of an imported var survives compilation and
			// drags the vars module into runtime JS; patterns copy in under the
			// same rule.
			files: [
				'src/styles/**/*.ts',
				'src/stylex/**/*.ts',
				'patterns/**/*.stylex.ts',
			],
			rules: { 'glaze-stylex/no-module-var-read': 'error' },
		}),
		rules({
			// FF's type roles are size + line height (docs/fluid-port.md, Typography).
			files: ['src/styles/**/*.ts', 'src/stylex/**/*.ts'],
			rules: { 'glaze-repo/type-pair': 'error' },
		}),
		rules({
			files: ['src/components/**/*.tsx'],
			rules: { 'glaze-stylex/no-conflicting-attrs': 'error' },
		}),
		rules({
			// Scrolling regions use ScrollArea (AGENTS.md, Standing rules); the
			// rendered guard is tests/native-scrollbars.ts.
			files: [
				'src/**/*.{ts,tsx}',
				'patterns/**/*.{ts,tsx}',
				'site/src/**/*.{ts,tsx}',
				'stories/**/*.{ts,tsx}',
			],
			rules: { 'glaze-repo/native-scroll': 'error' },
		}),
		rules({
			// E2E specs must settle transitions/springs before capturing a computed
			// value after a negative poll (docs/storybook.md#e2e).
			files: ['tests/**/*.spec.ts'],
			rules: { 'glaze-repo/no-unsettled-style-capture': 'error' },
		}),
		ignore(
			// Glaze for Flutter: its own toolchain (dart format, flutter analyze)
			// and workflow (.github/workflows/flutter.yml).
			'flutter/**',
			// Licenses and upstream notices.
			'**/vendor/**',
			'storybook-static/**',
			'test-results/**',
			'verification/results/**',
		),
		// Generator outputs: their --check modes compare bytes with the
		// generator, so the formatter must not rewrite them.
		ignore({
			fmt: [
				'skills/glaze/references/**',
				'src/components/icons.tsx',
				'verification/**/*.json',
				'flutter/glaze/tool/glaze.tokens.json',
				'src/styles/brands/**',
				'src/styles/grays/**',
				'src/styles/theme-catalog.ts',
				'src/styles/system-shadows.stylex.ts',
				'src/styles/system-themes.stylex.ts',
				'src/styles/gray-roles.stylex.ts',
				'src/styles/status.stylex.ts',
				'src/styles/status-scales.stylex.ts',
				'src/styles/status-roles.stylex.ts',
				'src/styles/status-scale-themes.stylex.ts',
				'src/styles/status-themes.stylex.ts',
				'src/reveal.css',
				'.storybook/brand-swatches.ts',
			],
		}),
	),
	run: { tasks },
})
