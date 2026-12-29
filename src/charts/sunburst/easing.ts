// Ported from bklit-tanstack-charts (MIT) migrated/charts/sunburst/easing.ts at 9bdabac.
import { cubicBezier } from '../../motion/chart/easing'

// bklit sunburst zoom (750ms) curve; the sweep uses the shared reveal curve.
export const ZOOM_EASING = cubicBezier(0.22, 1, 0.36, 1)
export const ZOOM_MS = 750
