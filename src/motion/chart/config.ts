// The springs the chart hover parts ride (bklit's ChartConfig). Ported from bklit-tanstack-charts (MIT)
// migrated/charts/kit/cartesian/chart-config.tsx at 9bdabac; the React provider is not ported: a
// chart takes its springs as props (`tooltip.springConfig`, `tooltip.boxSpringConfig`).
import type { SpringConfig } from '../../charts/types'

import {
	CROSSHAIR_SPRING,
	HIGHLIGHT_SPRING,
	TOOLTIP_BOX_SPRING,
} from './springs'

interface ChartConfigValue {
	/**
	 * Spring for the crosshair, tooltip dots and date pill.
	 * @default { stiffness: 300, damping: 30 }
	 */
	tooltipSpring: SpringConfig
	/**
	 * Spring for the floating tooltip panel.
	 * @default { stiffness: 100, damping: 20 }
	 */
	tooltipBoxSpring: SpringConfig
	/**
	 * Spring for the hover highlight band on line and area charts.
	 * @default { stiffness: 180, damping: 28 }
	 */
	highlightSpring: SpringConfig
}

export const DEFAULT_CHART_CONFIG: ChartConfigValue = {
	tooltipSpring: CROSSHAIR_SPRING,
	tooltipBoxSpring: TOOLTIP_BOX_SPRING,
	highlightSpring: HIGHLIGHT_SPRING,
}
