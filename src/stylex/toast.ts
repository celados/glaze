import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { onPage } from '../styles/ground.stylex'
import { surfaceBg, surfaceShadow } from '../styles/surface.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toastStyles as s } from '../styles/toast.stylex'
import { buttonStyleList } from './button'
import { toSolid } from './compose'
import { surfaceLevel } from './surface'

// `@celados/glaze/stylex/toast`: the Fluid toast stack, one function per part,
// for UI SDK's Toast (`@celados/glaze/primitives/toast`). The raw styles are
// src/styles/toast.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <ToastRegion {...region()}>            `data-slot="toast-region"`, with
//     (UI SDK's `<ol>`)                    `data-side`, `data-align`,
//       <Toast {...toast()}>               `data-expanded`; each toast `<li>`
//         <svg {...glyph()}><g {...glyphStroke()} /></svg>   with `data-type`
//         <div {...text()}>
//           <ToastTitle {...title()} />
//           <ToastDescription {...description()} />
//         </div>
//         <div {...actions()}>
//           <ToastAction {...action()} />
//           <ToastClose {...cancel()} />
//         </div>
//         <ToastClose {...close()}><svg {...closeGlyph()} /></ToastClose>
//       </Toast>
//
// - The stack is laid out from UI SDK's variables (`--toast-front-height`,
//   `--toast-stack-height`, `--toast-count` on the region; `--toast-index`,
//   `--toast-offset`, `--toast-height`, `--toast-swipe-x` / `-y` on a toast)
//   and attributes (`data-front`, `data-expanded`, `data-swiping`,
//   `data-starting-style`, `data-ending-style`); nothing here sets them. A
//   toast must be a descendant of the region (its side and alignment are read
//   through `:is([data-side="top"] *)`), and the glyph a descendant of the
//   toast (its color through `:is([data-type="…"] *)`).
// - A toast is a raised surface at `level` with the level-3 shadow.

export type ToastStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The toasts' surface level on FF's ladder (1 is the page), clamped to 1..8.
	 * Omitted, 3.
	 */
	level?: number
}

type ToastPart =
	| 'region'
	| 'toast'
	| 'glyph'
	| 'glyphStroke'
	| 'text'
	| 'title'
	| 'description'
	| 'actions'
	| 'action'
	| 'cancel'
	| 'close'
	| 'closeGlyph'

/** The ordered StyleX styles of each part. */
export function toastStyleList(
	options: ToastStyleOptions = {},
): Record<ToastPart, StyleXStyles[]> {
	const level = surfaceLevel(options.level ?? 3)
	return {
		region: [
			...onPage,
			s.region,
			options.size ? sizeThemes[options.size] : null,
		] as StyleXStyles[],
		toast: [
			s.toast,
			surfaceBg[`l${level}`],
			surfaceShadow.l3,
		] as StyleXStyles[],
		glyph: [s.glyph] as StyleXStyles[],
		glyphStroke: [s.glyphStroke] as StyleXStyles[],
		text: [s.text] as StyleXStyles[],
		title: [s.title] as StyleXStyles[],
		description: [s.description] as StyleXStyles[],
		actions: [s.actions] as StyleXStyles[],
		action: buttonStyleList({ variant: 'secondary', size: 'compact' }).root,
		cancel: buttonStyleList({ variant: 'ghost', size: 'compact' }).root,
		close: [s.close] as StyleXStyles[],
		closeGlyph: [s.closeGlyph] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type ToastPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid toast stack as part functions, one per element of the structure
 * above: `const t = toastStyle(); <ToastRegion {...t.region()}>{() => <Toast
 * {...t.toast()}>…</Toast>}</ToastRegion>`. The stack's moves, the enter and
 * the exit are CSS on UI SDK's variables and attributes; no motion function is
 * needed.
 */
export function toastStyle(
	options?: ToastStyleOptions,
): Record<ToastPart, ToastPartStyle> {
	const list = toastStyleList(options)
	const parts = {} as Record<ToastPart, ToastPartStyle>
	for (const part of Object.keys(list) as ToastPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
