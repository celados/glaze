import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import {
	thinkingDisclosureStyles as d,
	thinkingTriggerMarker,
} from '../styles/collapsible.stylex'
import { sizeThemes } from '../styles/theme-names'
import { thinkingStepsStyles as s } from '../styles/thinking-steps.stylex'
import { toSolid } from './compose'

// `@celados/glaze/stylex/thinking-steps`: the Fluid Functionalism ThinkingSteps
// look, one function per part. The raw styles are
// src/styles/thinking-steps.stylex.ts and the disclosure's in
// src/styles/collapsible.stylex.ts (`thinkingDisclosureStyles`).
//
// The structure the selectors assume (the contract):
//
//   <Collapsible {...root()}>                    UI SDK's Collapsible
//     <CollapsibleTrigger {...trigger()}>        `data-open` while open
//       <span {...labelCell()}>
//         <span {...labelGrid()}>
//           <span aria-hidden {...ghost()}>Thinking</span>  the bold sizer
//           <span {...labelText()}>Thinking</span>          semibold when open
//         </span>                                (`labelRunning()`: shimmers)
//         <span {...meta()}>2.4s</span>          optional, muted
//         <IconChevronRight {...chevron()} />    turns on the trigger's
//       </span>                                  `data-open`
//     </CollapsibleTrigger>
//     <CollapsiblePanel keepMounted {...panel()}>  height on UI SDK's
//       <div {...inner()}>                         `--collapsible-panel-height`
//         <div {...content()}>
//           <div {...step()}>                    `attachThinkingStep`
//             <div data-thinking-step-body {...stepBody()}>
//               <div {...row()}>
//                 <div {...iconColumn()}><div {...iconBox()}><Icon {...icon()} /></div>
//                   <div {...line()} /></div>   the connector, not on the last
//                 <div {...text()}>
//                   <span {...labelRow()}><span {...label()} /><span {...stepMeta()} /></span>
//                   <span {...description()} />
//                 </div>
//   …
//
// - `trigger` and `detailsTrigger` carry the thinking trigger marker: the
//   chevron and label read the trigger's `:hover` and `data-open`
//   (`when.ancestor`), so they must sit inside it.
// - A nested disclosure is `details` / `detailsTrigger` / `detailsChevron` /
//   `detailsBody` (+ `detail` lines) on the same Collapsible parts.

export type ThinkingStepsStyleOptions = {
	/** Pins the rows to one density step; omitted, the region's size theme. */
	size?: SizeName
	/** A step: it is in progress, the label shimmers. */
	active?: boolean
	/** A step: it failed, the label and glyph read in the danger color. */
	error?: boolean
	/** A step: planned, not started; a muted label at the normal weight. */
	upcoming?: boolean
}

type ThinkingStepsPart =
	| 'root'
	| 'trigger'
	| 'labelCell'
	| 'labelGrid'
	| 'ghost'
	| 'labelText'
	| 'labelRunning'
	| 'meta'
	| 'chevron'
	| 'panel'
	| 'inner'
	| 'content'
	| 'step'
	| 'stepBody'
	| 'row'
	| 'iconColumn'
	| 'iconBox'
	| 'icon'
	| 'dotBox'
	| 'dot'
	| 'line'
	| 'text'
	| 'labelRow'
	| 'label'
	| 'stepMeta'
	| 'description'
	| 'details'
	| 'detailsTrigger'
	| 'detailsChevron'
	| 'detailsBody'
	| 'detail'
	| 'sources'
	| 'source'
	| 'image'
	| 'picture'
	| 'caption'

const parts: readonly ThinkingStepsPart[] = [
	'root',
	'trigger',
	'labelCell',
	'labelGrid',
	'ghost',
	'labelText',
	'labelRunning',
	'meta',
	'chevron',
	'panel',
	'inner',
	'content',
	'step',
	'stepBody',
	'row',
	'iconColumn',
	'iconBox',
	'icon',
	'dotBox',
	'dot',
	'line',
	'text',
	'labelRow',
	'label',
	'stepMeta',
	'description',
	'details',
	'detailsTrigger',
	'detailsChevron',
	'detailsBody',
	'detail',
	'sources',
	'source',
	'image',
	'picture',
	'caption',
]

/** The ordered StyleX styles of each part. */
export function thinkingStepsStyleList(
	options: ThinkingStepsStyleOptions = {},
): Record<ThinkingStepsPart, StyleXStyles[]> {
	const list = {
		root: [
			options.size ? sizeThemes[options.size] : null,
			s.disclosure,
			s.root,
		],
		trigger: [thinkingTriggerMarker, d.trigger],
		labelCell: [d.labelCell],
		labelGrid: [s.labelGrid],
		ghost: [s.stack, s.ghost],
		labelText: [s.stack, d.labelText],
		labelRunning: [s.stack, d.labelText, s.shimmer],
		meta: [s.meta],
		chevron: [d.chevron, s.headerChevron],
		panel: [d.panel],
		inner: [s.inner],
		content: [s.content],
		step: [s.step],
		stepBody: [s.stepBody],
		row: [s.row],
		iconColumn: [s.iconColumn],
		iconBox: [s.iconBox],
		icon: [
			s.icon,
			options.error ? s.iconError : null,
			options.upcoming ? s.iconUpcoming : null,
		],
		dotBox: [s.dotBox],
		dot: [s.dot],
		line: [s.line],
		text: [s.text],
		labelRow: [s.labelRow],
		label: [
			s.label,
			options.error ? s.labelError : null,
			options.upcoming ? s.labelUpcoming : null,
			options.active ? s.shimmer : null,
		],
		stepMeta: [s.meta],
		description: [s.description],
		details: [s.disclosure, s.details],
		detailsTrigger: [thinkingTriggerMarker, d.trigger, s.detailsTrigger],
		detailsChevron: [d.chevron, s.detailsChevron],
		detailsBody: [s.detailsBody],
		detail: [s.detail],
		sources: [s.sources],
		source: [s.source],
		image: [s.image],
		picture: [s.picture],
		caption: [s.caption],
	}
	return list as unknown as Record<ThinkingStepsPart, StyleXStyles[]>
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type ThinkingStepsPartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The ThinkingSteps look as part functions, one per element of the structure
 * above. The step, source and image entrances are
 * `@celados/glaze/motion/thinking-steps`.
 */
export function thinkingStepsStyle(
	options?: ThinkingStepsStyleOptions,
): Record<ThinkingStepsPart, ThinkingStepsPartStyle> {
	const list = thinkingStepsStyleList(options)
	const bound = {} as Record<ThinkingStepsPart, ThinkingStepsPartStyle>
	for (const part of parts)
		bound[part] = (...styles) => toSolid(stylex.props(...list[part], ...styles))
	return bound
}
