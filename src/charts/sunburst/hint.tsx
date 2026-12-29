// Ported from bklit-tanstack-charts (MIT) migrated/charts/sunburst/hint.tsx at 9bdabac.
import type { JSX } from '@solidjs/web'

import type { ArcDatum, Focus } from './arcs'

import { cssOf } from '../style'

const HINT_STYLE = cssOf({ minHeight: 20 })

/** State passed to a custom `hint.render` function on `SunburstChart`. */
export interface SunburstHintContext {
	/** The default hint text for the current state. */
	readonly hintText: string
	/** The hovered arc, or `null`. */
	readonly hoveredArc: ArcDatum | null
	/** The currently focused node. */
	readonly focus: Focus
}

/** Props for configuring the hint below the sunburst (`hint` prop on `SunburstChart`). */
export interface SunburstHintProps {
	/** Class name of the hint element. */
	readonly class?: string
	/** Custom hint renderer receiving the hint context. Defaults to the hovered path or zoom instructions. */
	readonly render?: (context: SunburstHintContext) => JSX.Element
}

const hintTextFor = (hoveredArc: ArcDatum | null, focus: Focus): string => {
	if (hoveredArc) {
		return hoveredArc.trail.join('  ›  ')
	}
	return focus.depth === 0
		? 'Click a segment to zoom in · hover to inspect'
		: 'Click the center to zoom out'
}

interface SunburstHintViewProps extends SunburstHintProps {
	readonly focus: Focus
	readonly hoveredArc: ArcDatum | null
}

/** Hint text below the chart: the hovered path, or instructions for zooming. Announced politely to screen readers. */
export function SunburstHint(props: SunburstHintViewProps) {
	const hintText = () => hintTextFor(props.hoveredArc, props.focus)
	const content = (): JSX.Element =>
		props.render
			? props.render({
					focus: props.focus,
					hintText: hintText(),
					hoveredArc: props.hoveredArc,
				})
			: hintText()
	return (
		<div
			aria-live="polite"
			class={props.class ?? 'bk-sb-hint'}
			style={HINT_STYLE}
		>
			{content()}
		</div>
	)
}
