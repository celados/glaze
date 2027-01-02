// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/erased-types.ts at 9bdabac.
import type {
	ChartInteractionController,
	ChartMark,
	ChartPoint,
} from '@tanstack/charts'

// Lists of marks, points and controllers hold entries with different datum / scale generics; only `any` accepts them all.
export type AnyMark = ChartMark<any, any, any, any, any, any, any>
export type AnyInteraction = ChartInteractionController<any, any, any>
export type AnyPoint = ChartPoint<any, any, any>

export { erase } from './erase'
