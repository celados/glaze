import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { dialogStyles as s } from '../styles/dialog.stylex'
import { surfaceScope } from '../styles/elevation.stylex'
import { onPage } from '../styles/ground.stylex'
import { surfaceBg, surfaceShadow } from '../styles/surface.stylex'
import { sizeThemes } from '../styles/theme-names'
import { buttonStyleList } from './button'
import { toSolid } from './compose'
import { surfaceLevel } from './surface'

// `@celados/glaze/stylex/dialog`: the Fluid dialog, one function per part, for
// UI SDK's Dialog and AlertDialog (`@celados/glaze/primitives/dialog`,
// `primitives/alert-dialog`). The raw styles are src/styles/dialog.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <DialogBackdrop {...backdrop()} />     UI SDK's `data-slot="dialog-backdrop"`
//                                          (or `alert-dialog-backdrop`)
//   <DialogContent {...content()}>         `role="dialog"` (`alertdialog`)
//     <ScrollArea {...scroll()}>           UI SDK's ScrollArea, the panel's only
//       <ScrollAreaViewport {...viewport()}> child: the body scrolls inside the
//         <ScrollAreaContent {...body()}>  panel, which keeps its radius
//           <DialogTitle {...title()} />
//           <DialogDescription {...description()} />
//           …
//     </ScrollArea>
//     <DialogClose {...close()} aria-label="Close">  the built-in ✕ (optional),
//       <svg {...closeGlyph()} />                    a ghost icon button
//     </DialogClose>
//
// - States are UI SDK's attributes on the content and the backdrop:
//   `data-starting-style` and `data-ending-style` (enter and exit are CSS
//   transitions on them; UI SDK owns presence), and on a Dialog's content
//   `data-presentation` (`dialog` or `sheet`): a sheet is placed, moved and
//   swiped by UI SDK, so the centering and the pose skip it.
// - The content reads UI SDK's `--visual-viewport-height` and sets none of UI
//   SDK's own variables (`--dialog-stack`, `--keyboard-inset`, `--drawer-*`).
// - `--available-height` is not involved: `scroll` and `viewport` take the
//   panel's max height with `max-height: inherit`, so each must be the direct
//   child of the one before.
// - The content is a raised surface at `level`, its shadow at the same level
//   (FF's `surfaceClasses(dialogLevel)`), and sets the `layer` scope to `level`, so a menu or popover opened inside resolves
//   against it.

export type DialogStyleOptions = {
	/** Pins the panel to one density step; omitted, the region's size theme. */
	size?: SizeName
	/** The panel's width: `sm` (400px, the default), `lg` (540px), `xl` (880px). */
	width?: 'sm' | 'lg' | 'xl'
	/**
	 * The panel's surface level on FF's ladder (1 is the page), clamped to 1..8.
	 * Omitted, 5: four above the page.
	 */
	level?: number
}

type DialogPart =
	| 'backdrop'
	| 'content'
	| 'scroll'
	| 'viewport'
	| 'body'
	| 'close'
	| 'closeGlyph'
	| 'title'
	| 'description'

/**
 * The ordered StyleX styles of each part, for composing a part's look with
 * another component's on one element (`dialogStyleList().body` as a Glaze
 * `ScrollAreaContent`'s `styles`). The style functions are these lists through
 * `stylex.props`, the app's styles last.
 */
export function dialogStyleList(
	options: DialogStyleOptions = {},
): Record<DialogPart, StyleXStyles[]> {
	const level = surfaceLevel(options.level ?? 5)
	return {
		backdrop: [...onPage, s.backdrop] as StyleXStyles[],
		content: [
			...onPage,
			s.panel,
			s[options.width ?? 'sm'],
			s.motion,
			options.size ? sizeThemes[options.size] : null,
			surfaceBg[`l${level}`],
			surfaceShadow[`l${level}`],
			surfaceScope[level],
		] as StyleXStyles[],
		scroll: [s.scrollRoot] as StyleXStyles[],
		viewport: [s.viewport] as StyleXStyles[],
		body: [s.body] as StyleXStyles[],
		close: [
			...buttonStyleList({
				variant: 'ghost',
				size: 'compact',
				iconOnly: true,
			}).root,
			s.close,
		] as StyleXStyles[],
		closeGlyph: buttonStyleList().icon,
		title: [s.title] as StyleXStyles[],
		description: [s.description] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type DialogPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid dialog as part functions, one per element of the structure above.
 * Options apply to every part; each part takes extra StyleX styles (or a
 * `stylex.createTheme` theme), which compose after its own and win conflicts:
 *
 * `const d = dialogStyle({ width: 'lg' }); <DialogBackdrop {...d.backdrop()}
 * /><DialogContent {...d.content()}>…`
 *
 * The enter and exit are CSS on UI SDK's presence attributes; no motion
 * function is needed.
 */
export function dialogStyle(
	options?: DialogStyleOptions,
): Record<DialogPart, DialogPartStyle> {
	const list = dialogStyleList(options)
	const parts = {} as Record<DialogPart, DialogPartStyle>
	for (const part of Object.keys(list) as DialogPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
