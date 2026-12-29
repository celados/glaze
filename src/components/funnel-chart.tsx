// bklit's FunnelChart (ported from bklit-tanstack-charts, MIT, migrated/charts/funnel-chart.tsx at 9bdabac). It has no carrier children, so its props are the migration's.
import type { FunnelChartProps } from '../charts/funnel'

import { FunnelShell } from '../charts/funnel'

export type {
	FunnelChartProps,
	FunnelGradientStop,
	FunnelGridOptions,
	FunnelLabelAlign,
	FunnelLabelOrientation,
	FunnelStage,
} from '../charts/funnel'

/**
 * Funnel chart that shows how a value narrows across ordered stages, such as a sales pipeline. Each stage is drawn as a segment with halo rings, sized relative to the first stage, with its value, percentage and name.
 * Hovering or keyboard-focusing a stage pops it out and dims the others. Server-rendered; the entrance plays after hydration.
 */
export function FunnelChart(props: FunnelChartProps) {
	return <FunnelShell {...props} />
}
