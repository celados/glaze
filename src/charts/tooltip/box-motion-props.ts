// Public chart options, independent of the optional chart engine.
import type { SpringConfig } from '../types'

export type TooltipBoxMotionProps = {
	readonly springConfig?: SpringConfig
	readonly matchCrosshair?: boolean
	readonly damping?: number
	readonly boxSpringConfig?: SpringConfig
}
