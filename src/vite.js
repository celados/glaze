import { Features } from 'lightningcss'

/** Keep the document reset below recipes regardless of stylesheet arrival order. */
export const layers = { before: ['reset'], prefix: 'stylex' }

/**
 * `defineVars` defaults land on `:root`, which matches nothing inside a shadow
 * root. Giving those rules `:host` too sets the defaults on the shadow host,
 * where the subtree inherits them; in a document `:host` matches nothing. Only
 * the selector is rewritten: returning whole rules makes Lightning CSS re-read
 * their `var()` values.
 */
export const shadowHostVisitor = {
	Selector(selector) {
		if (
			selector.length === 1 &&
			selector[0].type === 'pseudo-class' &&
			selector[0].kind === 'root'
		)
			return [
				selector,
				[{ type: 'pseudo-class', kind: 'host', selectors: null }],
			]
	},
}

/**
 * Pass the application's absolute root, not Glaze's installation directory.
 *
 * Set `shadowRoot` when the built CSS is mounted only inside shadow roots (an
 * extension content script, for example). It stays off by default: in a shadow
 * root under a themed document, host-level defaults would replace the inherited
 * theme.
 *
 * @param {string} rootDir
 * @param {{ shadowRoot?: boolean }} [options]
 */
export function viteOptions(rootDir, { shadowRoot = false } = {}) {
	return {
		lightningcssOptions: {
			// Token-driven color-scheme cannot initialize Lightning CSS's fallback flags.
			exclude: Features.LightDark,
			...(shadowRoot && { visitor: shadowHostVisitor }),
		},
		useCSSLayers: layers,
		// An invalid property or value fails the build instead of shipping a rule
		// the browser drops (StyleX's default is 'silent').
		propertyValidationMode: 'throw',
		unstable_moduleResolution: { type: 'commonJS', rootDir },
	}
}
