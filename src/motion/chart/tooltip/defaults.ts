// Chart-engine tooltip defaults; the public theme module stays peer-free.
import { TOOLTIP_OFFSET } from '../../../charts/theme'
import { REST_PX } from '../spring-curve'
import { TOOLTIP_BOX_SPRING } from '../springs'
import { bklitTooltipPlacement } from './tooltip-portal'

/** Native tooltip presence + movement transition (`tooltip.motion` takes a bare transition, NOT a `{ transition }` definition).
 * bklit TooltipBox follows the pointer with tooltipBoxSpring 100/20. */
export const TOOLTIP_MOTION = {
	type: 'spring',
	...TOOLTIP_BOX_SPRING,
	restSpeed: REST_PX.speed,
	restDelta: REST_PX.delta,
} as const

/** bklit TooltipBox placement: panel top aligned with the plot top, `offset` px right of the focused x, flipping left when `x + width + offset` passes the chart width
 * (position-only portal, container-relative). */
export const BKLIT_TOOLTIP_PLACEMENT = {
	// Declarative anchor: the renderer then skips repainting the tooltip while the pointer moves within one focused point.
	anchor: { x: 'value', y: 'plot-top' },
	offset: TOOLTIP_OFFSET,
	portal: bklitTooltipPlacement({ pinTop: true }),
} as const
