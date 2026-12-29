// bklit's Gauge (ported from bklit-tanstack-charts, MIT, migrated/charts/gauge.tsx at 9bdabac) as `GaugeChart`. It has no carrier children, so its props are the migration's.
import type { GaugeChartProps } from '../charts/gauge'

import { GaugeShell } from '../charts/gauge'

export type {
	GaugeChartProps,
	GaugeLabelAlign,
	GaugeLabelPlacement,
	GaugeOrientation,
	GaugeStatFormat,
} from '../charts/gauge'

/**
 * Notch gauge that shows a 0 to 100 `value`, as an arc (default) or a horizontal track (`orientation="linear"`). Set `centerValue` to add a label with an animated number.
 * Omit `width` and `height` to fill the parent. The gauge is server-rendered and plays its entrance after hydration.
 */
export function GaugeChart(props: GaugeChartProps) {
	return <GaugeShell {...props} />
}
