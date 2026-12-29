import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { sizeThemes } from '../styles/theme-names'
import { tokenInputStyles as t } from '../styles/token-input.stylex'
import { toSolid } from './compose'

/** A part's style list: StyleX's `StyleXStyles` rejects nested conditions. */
const ordered = (...styles: unknown[]) => styles as StyleXStyles[]

// `@celados/glaze/stylex/token-input`: the Fluid Functionalism token input
// look, one function per part, on UI SDK's TokenInput
// (`@celados/glaze/primitives/token-input`). The raw styles are
// src/styles/token-input.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <TokenInput renderToken={(token) =>
//     <TokenInputToken {...token()}>                  a chip in the text
//       <Icon {...tokenIcon()} />
//       <span {...tokenText()}>{token.label}</span>
//       <TokenInputTokenRemove {...remove()}><svg {...removeIcon()} /></…>
//     </TokenInputToken>}>
//     <TokenInputEditor {...editor()} placeholder="…" />  the field box
//   </TokenInput>
//
// - The editor shows its placeholder through `::before` while UI SDK marks it
//   `data-empty`, and reads `aria-invalid`, `data-disabled` and `:focus`.
// - A token reads `data-selected`, `data-pending` and `data-unresolved`; its
//   remove glyph hides while it is `data-readonly` or `data-disabled`.

export type TokenInputStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
}

type TokenInputPart =
	| 'editor'
	| 'token'
	| 'tokenIcon'
	| 'tokenText'
	| 'remove'
	| 'removeIcon'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function tokenInputStyleList(
	options: TokenInputStyleOptions = {},
): Record<TokenInputPart, StyleXStyles[]> {
	return {
		editor: ordered(options.size ? sizeThemes[options.size] : null, t.editor),
		token: ordered(t.token),
		tokenIcon: ordered(t.tokenIcon),
		tokenText: ordered(t.tokenText),
		remove: ordered(t.remove),
		removeIcon: ordered(t.removeIcon),
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type TokenInputPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid Functionalism token input look as part functions, one per element
 * of the structure above; each part takes extra StyleX styles, which compose
 * after its own and win conflicts:
 *
 * `const look = tokenInputStyle(); <TokenInputEditor {...look.editor()} />`
 */
export function tokenInputStyle(
	options?: TokenInputStyleOptions,
): Record<TokenInputPart, TokenInputPartStyle> {
	const list = tokenInputStyleList(options)
	const parts = {} as Record<TokenInputPart, TokenInputPartStyle>
	for (const part of Object.keys(list) as TokenInputPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
