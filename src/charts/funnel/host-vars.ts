// Ported from bklit-tanstack-charts (MIT) migrated/charts/funnel/host-vars.ts at 9bdabac.
// The prop-derived numbers funnel.css reads, as custom properties on the host (hover and entrance state are never props of the definition).
import { toCssEase } from '../../motion/chart/enter-transition'
import { range } from '../range'

/** funnel.css carries one index rule per stage up to this count. */
const MAX_STAGES = 24
const MAX_LAYERS = 8

/** Per-layer resting transform of a hot ring (`--gc-hot<layer>`): the scale on the pop axis, precomputed so no hover rule evaluates a calc. */
const funnelHoverVars = (
	layers: number,
	horizontal: boolean,
	pop: (layer: number, layers: number) => number,
): Record<string, string> => {
	const vars: [string, string][] = []
	for (const layer of range(Math.min(layers, MAX_LAYERS))) {
		const scale = 1 + pop(layer, layers)
		vars.push([
			`--gc-hot${layer}`,
			horizontal ? `scale(1, ${scale})` : `scale(${scale}, 1)`,
		])
	}
	return Object.fromEntries<string>(vars)
}

interface FunnelEntranceInput {
	readonly horizontal: boolean
	readonly staggerDelaySec: number
	readonly durationSec: number
	readonly ease: readonly number[] | undefined
}

/** Entrance duration, easing, grow origin and stage stagger (the stage index is `--gc-fi` in funnel.css). */
const funnelEntranceVars = (
	input: Readonly<FunnelEntranceInput>,
): Record<string, string> =>
	Object.fromEntries<string>([
		['--gc-e-dur', `${Math.round(input.durationSec * 1000)}ms`],
		['--gc-e-ease', toCssEase(input.ease)],
		['--gc-e-origin', input.horizontal ? '0% 50%' : '50% 0%'],
		['--gc-e-stagger', `${Math.round(input.staggerDelaySec * 1000)}ms`],
	])

export { funnelEntranceVars, funnelHoverVars, MAX_STAGES }
