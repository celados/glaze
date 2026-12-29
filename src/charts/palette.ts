// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/palette.ts at 9bdabac.
// bklit's categorical palette: five entries, so a 6-cycle would desync after index 5.
/** Default five-color categorical chart palette (`--chart-1` through `--chart-5`). */
export const CHART_PALETTE = [
	'var(--chart-1)',
	'var(--chart-2)',
	'var(--chart-3)',
	'var(--chart-4)',
	'var(--chart-5)',
] as const
