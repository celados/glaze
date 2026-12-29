// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/cartesian/reference-area-resources.tsx at 9bdabac.
// ReferenceArea pattern fills (bklit reference-area.tsx:152-168) in the hidden defs host (kit/resource-host), the Background's seam:
// the renderer emits no <pattern> resource (UPSTREAM-GAPS #6).
import { createMemo } from 'solid-js'

import type { ChildTable } from '../table'
import type { ChartMargin } from '../theme'
import type { ReferencePatternProps } from './reference-pattern'

import { renderPatternPreset } from '../pattern/pattern-preset-render'
import { ResourceHost } from '../resource-host'
import { scopedResourceId } from '../resource-ids'
import { propsFor } from '../table'
import { referencePatternId, usesReferencePattern } from './reference-pattern'

interface ReferenceAreaResourcesProps {
	readonly table: ChildTable
	readonly uid: string
	readonly margin: ChartMargin
}

export function ReferenceAreaResources(props: ReferenceAreaResourcesProps) {
	const patterned = createMemo(() =>
		propsFor<ReferencePatternProps>(props.table, 'referenceArea').flatMap(
			(r, i) =>
				usesReferencePattern(r) && r.pattern !== undefined
					? [{ r, id: referencePatternId(i) }]
					: [],
		),
	)
	// bklit's tiles start at the plot origin (the pattern lives in the margin-translated plot group); the native rect is in svg space.
	return (
		<ResourceHost
			idPrefix={props.uid}
			resources={patterned().map(({ r, id }) =>
				renderPatternPreset(
					r.pattern ?? 'diagonal',
					scopedResourceId(props.uid, id),
					{
						color: r.patternColor ?? 'var(--chart-foreground-muted)',
						scale: r.patternScale ?? 1,
						strokeWidth: r.patternStrokeWidth,
						radius: r.patternRadius,
						complement: r.patternComplement,
						fill: r.patternFill,
						dotFill: r.patternDotFill,
						tileBackground: r.patternTileBackground,
					},
					`translate(${props.margin.left} ${props.margin.top})`,
				),
			)}
		/>
	)
}
