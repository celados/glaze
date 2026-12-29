// Types for the `glaze-stylex` plugin (stylex-interaction.js). The plugin has
// no imports, so its rule objects stay opaque here instead of pulling in
// ESLint's types.

/**
 * The hover gate every recipe writes as a literal key: `{ default: null,
 * [canHover]: value }`.
 */
export declare const canHover: '@media (hover: hover) and (pointer: fine)'

export type GlazeStylexRule =
	| 'focus-outline'
	| 'gated-hover'
	| 'gated-press'
	| 'media-siblings'
	| 'no-conflicting-attrs'
	| 'no-module-var-read'
	| 'no-raw-props-spread'

/** Every rule at `error`: spread into an Oxlint `rules` object. */
export declare const recommendedRules: Readonly<
	Record<`glaze-stylex/${GlazeStylexRule}`, 'error'>
>

export interface GlazeOptions {
	/** Globs the rules apply to: the app code that writes StyleX recipes. */
	files: string[]
	/** Globs under `files` the rules skip (the override's `excludeFiles`). */
	exclude?: string[]
}

/**
 * A `Contribution` of `@celados/harness`, written out so this package needs no
 * harness install to type-check (tests/types/glaze-preset.ts proves the two
 * stay assignable).
 */
export interface GlazeContribution {
	name: 'glaze'
	jsPlugins: string[]
	overrides: {
		files: string[]
		excludeFiles?: string[]
		rules: Record<`glaze-stylex/${GlazeStylexRule}`, 'error'>
	}[]
}

/**
 * The `@celados/harness` preset: `harness(..., glaze({ files }))` adds this
 * plugin and turns every rule on for `files`.
 */
export declare function glaze(options: GlazeOptions): GlazeContribution

export interface GlazeStylexPlugin {
	readonly meta: { readonly name: 'glaze-stylex' }
	readonly rules: Readonly<Record<GlazeStylexRule, unknown>>
	readonly configs: {
		/** ESLint flat config: the plugin and `recommendedRules` together. */
		readonly recommended: {
			readonly name: 'glaze-stylex/recommended'
			readonly plugins: { readonly 'glaze-stylex': GlazeStylexPlugin }
			readonly rules: typeof recommendedRules
		}
	}
}

declare const plugin: GlazeStylexPlugin
export default plugin
