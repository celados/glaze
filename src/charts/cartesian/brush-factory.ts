// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/cartesian/brush-factory.ts at 9bdabac.
// The native `brushX` factory. The migration registered it from ChartBrush so charts that never import a brush do not bundle d3-brush; Glaze's `brush` data prop
// reaches every chart, so it is imported outright (as `features.ts` does for the overlays).
import { brushX } from '@tanstack/charts/interaction/brush'

export type BrushXFactory = typeof brushX

export const getBrushX = (): BrushXFactory => brushX
