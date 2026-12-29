import { RadialShell, type RadialChartProps } from '../charts/radial'
export type {
	RadialChartProps,
	RadialLayer,
	RadialSeries,
	RadialCenter,
	RadialDotPattern,
} from '../charts/radial'
/** Radial data layers with animated entrances, keyboard selection, a center statistic and legend. */
export function RadialChart(props: RadialChartProps) {
	return <RadialShell {...props} />
}
