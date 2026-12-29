import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import { comboboxStyles as c } from '../styles/combobox.stylex'
import { commandStyles as m } from '../styles/command.stylex'
import { fluidHoverStyles } from '../styles/fluid-hover.stylex'
import { kbdStyles } from '../styles/kbd.stylex'
import { scrollFadeStyles as fade } from '../styles/scroll-fade.stylex'
import { selectStyles as s } from '../styles/select.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

/** A part's style list: StyleX's `StyleXStyles` rejects nested conditions. */
const ordered = (...styles: unknown[]) => styles as StyleXStyles[]

// `@celados/glaze/stylex/command`: the Fluid Functionalism command menu look,
// one function per part, on UI SDK's Command (`@celados/glaze/primitives/command`).
// The raw styles are src/styles/command.stylex.ts, with the Select's rows.
//
// The structure the selectors assume (the contract):
//
//   <Command {...root()}>                          the panel
//     <div {...field()}>                           the field row
//       <Icon {...glass()} />
//       <CommandInput {...input()} />
//     </div>
//     <div data-command-bar {...bar()}>             CommandTabs
//       <div {...barTabs()}><Tabs size="compact" /></div>
//     </div>
//     <div data-command-bar {...filters()}>         CommandFilters
//       <div {...filterControls()}>…</div>         compact controls
//     </div>
//     <CommandEmpty {...empty()} />
//     <CommandList {...list()}>                    the box, at most 300px
//       <ScrollArea styles={scrollArea}>           Glaze's ScrollArea: pass the
//         <ScrollAreaViewport styles={scrollViewport}>   lists of
//           <ScrollAreaContent styles={scrollContent}    `commandStyleList()`
//             ref={motion((el) => attachFluidHover(el, {
//               rows: '[role="option"]', follow: 'data-highlighted',
//               highlight: highlight() }))}>
//       <CommandItem {...item()}>
//         <CommandItemIcon {...itemIcon()}><Icon {...itemIconGlyph()} /></CommandItemIcon>
//         <CommandItemText {...itemText()}><mark {...mark()} /></CommandItemText>
//         or, with a description ({ described: true }):
//         <span {...itemLabel()}>
//           <CommandItemText {...itemText()} /><span {...itemDescription()} />
//         </span>
//         <CommandShortcut {...shortcut()}>       one cap per key
//           <kbd {...shortcutKey()}>⌘</kbd>
//         </CommandShortcut>
//         <svg {...pageGlyph()} />                 a command that opens a page
//       </CommandItem>
//       <CommandGroup {...group()}><CommandGroupLabel {...groupLabel()} />…</CommandGroup>
//       <CommandSeparator {...separator()} />
//           </ScrollAreaContent>
//         </ScrollAreaViewport>
//         <ScrollAreaScrollbar />
//       </ScrollArea>
//     </CommandList>
//     <div {...footer()}>                           CommandFooter
//       <span {...footerHint()}>Select <KeyCaps /></span>
//       <span {...footerAction()}><span {...footerActionText()} /><KeyCaps /></span>
//     </div>
//   </Command>
//
// In a dialog (FF's CommandMenuDialog) the dialog is the surface. Three style
// lists (`const l = commandStyleList()`) compose after the dialog's parts and
// the menu's root:
//
//   <DialogContent {...d.content(l.dialog)}>       top held, height capped
//     <ScrollAreaContent                           the dialog's body: no
//       styles={[...dialogStyleList().body, l.dialogBody]}>  padding, cap kept
//       <Command {...look.root(l.dialogRoot)}>     no panel of its own
//
// With Glaze's styled parts: `<DialogContent width="lg" closeButton={false}
// styles={l.dialog} contentStyles={l.dialogBody}>` around
// `<Command styles={l.dialogRoot}>`.
//
// - A row lights through `data-highlighted` (focus stays in the field): its
//   ink brightens, and the fill is one surface sliding under the rows on the
//   list (`highlight`, `@celados/glaze/motion/fluid-hover`), not a per-row
//   fill. It dims through `data-disabled` / `data-pending`: its parts sit
//   inside it.
// - `empty` shows only while UI SDK marks it `data-empty` or `data-loading`.
// - `pageGlyph` mirrors under an ancestor `[dir="rtl"]`.
// - The field and each header row (`data-command-bar`) draw a hairline under
//   them unless another header row follows: the last one closes the header.

export type CommandStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * The row carries a description: `itemText` hugs the label so the
	 * description follows it.
	 */
	described?: boolean
}

type CommandPart =
	| 'root'
	| 'field'
	| 'glass'
	| 'input'
	| 'empty'
	| 'list'
	| 'scrollArea'
	| 'scrollViewport'
	| 'scrollContent'
	| 'highlight'
	| 'item'
	| 'itemIcon'
	| 'itemIconGlyph'
	| 'itemText'
	| 'itemLabel'
	| 'itemDescription'
	| 'mark'
	| 'shortcut'
	| 'shortcutKey'
	| 'pageGlyph'
	| 'group'
	| 'groupLabel'
	| 'separator'
	| 'bar'
	| 'barTabs'
	| 'filters'
	| 'filterControls'
	| 'footer'
	| 'footerHint'
	| 'footerAction'
	| 'footerActionText'
	| 'dialog'
	| 'dialogBody'
	| 'dialogRoot'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function commandStyleList(
	options: CommandStyleOptions = {},
): Record<CommandPart, StyleXStyles[]> {
	return {
		root: ordered(options.size ? sizeThemes[options.size] : null, m.panel),
		field: ordered(m.field),
		glass: ordered(m.glass),
		input: ordered(m.input),
		empty: ordered(m.empty),
		list: ordered(m.list),
		scrollArea: ordered(m.scrollRoot),
		scrollViewport: ordered(m.scrollViewport, fade.fade, s.fadeSize),
		scrollContent: ordered(fluidHoverStyles.list, m.scrollContent),
		highlight: ordered(fluidHoverStyles.highlight, s.highlight),
		item: ordered(s.row, m.row),
		itemIcon: ordered(s.rowIcon),
		itemIconGlyph: ordered(s.rowIconGlyph),
		itemText: ordered(s.rowText, options.described ? m.itemTextHug : null),
		itemLabel: ordered(m.itemLabel),
		itemDescription: ordered(m.itemDescription),
		mark: ordered(c.mark),
		shortcut: ordered(kbdStyles.group, m.shortcut),
		shortcutKey: ordered(kbdStyles.cap),
		pageGlyph: ordered(m.pageGlyph),
		group: ordered(s.group),
		groupLabel: ordered(s.groupLabel),
		separator: ordered(s.separator),
		bar: ordered(m.bar),
		barTabs: ordered(m.barTabs),
		filters: ordered(m.bar, m.filters),
		filterControls: ordered(sizeThemes.compact, m.controls),
		footer: ordered(m.footer),
		footerHint: ordered(m.footerHint),
		footerAction: ordered(m.footerAction),
		footerActionText: ordered(m.footerActionText),
		dialog: ordered(m.dialog),
		dialogBody: ordered(m.dialogBody),
		dialogRoot: ordered(m.dialogRoot),
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type CommandPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Fluid Functionalism command menu look as part functions, one per element
 * of the structure above; each part takes extra StyleX styles, which compose
 * after its own and win conflicts:
 *
 * `const look = commandStyle(); <Command {...look.root()}><div
 * {...look.field()}><CommandInput {...look.input()} /></div>…</Command>`
 */
export function commandStyle(
	options?: CommandStyleOptions,
): Record<CommandPart, CommandPartStyle> {
	const list = commandStyleList(options)
	const parts = {} as Record<CommandPart, CommandPartStyle>
	for (const part of Object.keys(list) as CommandPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
