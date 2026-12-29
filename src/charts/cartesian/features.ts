// The optional cartesian features (overlays, event markers, the Background fill), wired directly.
// The migration registered them from the carrier modules an app imported, to keep unused builders
// out of a bundle; Glaze's data props reach every feature, so the chart imports them outright.
import type { ChildTable } from '../table'

import { installMarkerSprings } from '../../motion/chart/marker-springs'
import { backgroundCss, backgroundMarks } from './background'
import { buildOverlays, chartMarkerProps } from './overlays'

export const overlaysFor = buildOverlays

export const markerListsFor = (table: ChildTable) =>
	chartMarkerProps(table).map((m) => m.items)

export const installMarkers = installMarkerSprings

export const backgroundMarksFor = backgroundMarks

export const backgroundCssFor = backgroundCss
