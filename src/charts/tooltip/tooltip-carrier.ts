// Public chart options, independent of the optional chart engine.
import type { JSX } from '@solidjs/web'

import type { TooltipRow } from './tooltip-primitives'

type Datum = Record<string, unknown>

export type BklitTooltipCarrier = {
	readonly rows?: (point: Datum) => readonly TooltipRow[]
	readonly content?: (args: { point: Datum; index: number }) => JSX.Element
	readonly class?: string
	/** Extra content below the rows (bklit `<ChartTooltip>` children). */
	readonly footer?: JSX.Element
}
