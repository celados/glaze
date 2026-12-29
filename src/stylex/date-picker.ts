import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'
import type { ControlVariant } from './control-frame'

import { datePickerStyles as s } from '../styles/date-picker.stylex'
import { sizeThemes } from '../styles/theme-names'
import { buttonStyleList } from './button'
import { calendarStyleList } from './calendar'
import { toSolid } from './compose'
import { controlFrameStyleList } from './control-frame'
import { popoverStyleList } from './popover'

// `@celados/glaze/stylex/date-picker`: the Date Picker look, one function per
// part, over UI SDK's date picker parts (`@celados/glaze/primitives/
// date-picker`). The box is the control frame's (`stylex/control-frame`), the
// panel the popover's (`stylex/popover`) and the calendar inside it the
// Calendar's (`stylex/calendar`); src/styles/date-picker.stylex.ts adds the
// rest.
//
// The structure the selectors assume (the contract):
//
//   <DatePicker {...root()}>                         UI SDK's root
//     <ControlFrame {...frame()}>                    the box, the popup's anchor
//       <DatePickerInput {...input()} data-frame-control />
//       <span {...dash()}>–</span>                   range: the end's input next
//       <DatePickerInput end {...input()} data-frame-control />
//       <DatePickerClear {...clear()}><svg {...actionIcon()} /></DatePickerClear>
//       <FrameTick {...tick()} path={tickPath()} />
//       <DatePickerTrigger {...trigger()}><svg {...actionIcon()} /></…>
//     </ControlFrame>
//     <DatePickerContent {...content()}>             the popover panel
//       <ScrollArea {...scroll()}>                   Popover's body parts: the
//         <ScrollAreaViewport {...viewport()}>       body scrolls inside the
//           <ScrollAreaContent {...body()}>          panel on a short screen
//             <div {...header()}>…Previous, Heading, Next as the Calendar's…</div>
//             <div {...months()}><CalendarGrid {...grid()}>…the Calendar's days…</…></div>
//             <div {...presets()}><DatePickerPreset {...preset()} />…</div>
//           …
//         <ScrollAreaScrollbar />
//     </DatePickerContent>
//   </DatePicker>
//
// - The box reads its inputs through `:has(> [data-frame-control])`: they
//   must be the frame's direct children (focus ring, invalid ring, disabled).
// - The calendar parts are the Calendar's, with its day marker on `day`.
// - The panel moves as every popover on `data-starting-style` /
//   `data-ending-style`; as a sheet, UI SDK moves it.

export type DatePickerStyleOptions = {
	/** Pins one density step; omitted, the region's size theme applies. */
	size?: SizeName
	/**
	 * How the control's frame is drawn: `'bordered'` (the default),
	 * `'borderless'`, or `'underline'` (editorial bottom rule only).
	 */
	variant?: ControlVariant
}

type DatePickerPart =
	| 'root'
	| 'frame'
	| 'input'
	| 'dash'
	| 'clear'
	| 'trigger'
	| 'actionIcon'
	| 'tick'
	| 'tickPath'
	| 'content'
	| 'scroll'
	| 'viewport'
	| 'body'
	| 'header'
	| 'heading'
	| 'nav'
	| 'navIcon'
	| 'months'
	| 'grid'
	| 'weekday'
	| 'day'
	| 'band'
	| 'mark'
	| 'presets'
	| 'preset'

/**
 * The ordered StyleX styles of each part, for composing two parts' looks on one
 * element. The style functions are these lists through `stylex.props`, the
 * app's styles last.
 */
export function datePickerStyleList(
	options: DatePickerStyleOptions = {},
): Record<DatePickerPart, StyleXStyles[]> {
	const frame = controlFrameStyleList({ variant: options.variant })
	const calendar = calendarStyleList()
	const popover = popoverStyleList({ size: options.size })
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.root,
		] as StyleXStyles[],
		frame: frame.frame,
		input: frame.control,
		dash: [s.dash],
		clear: [...frame.action, s.clear] as StyleXStyles[],
		trigger: frame.action,
		actionIcon: frame.actionIcon,
		tick: frame.tick,
		tickPath: frame.tickPath,
		content: [...popover.content, s.content] as StyleXStyles[],
		scroll: popover.scroll,
		viewport: popover.viewport,
		body: [...popover.body, s.body] as StyleXStyles[],
		header: calendar.header,
		heading: calendar.heading,
		nav: calendar.nav,
		navIcon: calendar.navIcon,
		months: calendar.months,
		grid: calendar.grid,
		weekday: calendar.weekday,
		day: calendar.day,
		band: calendar.band,
		mark: calendar.mark,
		presets: [s.presets],
		preset: [
			...buttonStyleList({ variant: 'ghost', size: 'compact' }).root,
			s.presetSelected,
		] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type DatePickerPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The Date Picker look as part functions, one per element of the structure
 * above: `const d = datePickerStyle(); <DatePicker {...d.root()}><ControlFrame
 * {...d.frame()}><DatePickerInput {...d.input()} data-frame-control />…`
 */
export function datePickerStyle(
	options?: DatePickerStyleOptions,
): Record<DatePickerPart, DatePickerPartStyle> {
	const list = datePickerStyleList(options)
	const parts = {} as Record<DatePickerPart, DatePickerPartStyle>
	for (const part of Object.keys(list) as DatePickerPart[])
		parts[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return parts
}
