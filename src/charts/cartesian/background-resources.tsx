// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/cartesian/background-resources.tsx at 9bdabac.
// The Background preset's <pattern> in a hidden defs host (kit/resource-host), the same seam funnel and heatmap use.
import { Show } from 'solid-js'

import type { ChildTable } from '../table'

import { renderPatternPreset } from '../pattern/pattern-preset-render'
import { ResourceHost } from '../resource-host'
import { scopedResourceId } from '../resource-ids'
import { activeBackground, BACKGROUND_PATTERN_ID } from './background'

interface BackgroundResourcesProps {
	readonly table: ChildTable
	readonly uid: string
}

/** bklit background.tsx:91-100: the preset rendered with the Background's own color, scale and tile options. */
export function BackgroundResources(props: BackgroundResourcesProps) {
	const background = () => activeBackground(props.table)
	return (
		<Show when={background()}>
			{(b) => (
				<ResourceHost
					idPrefix={props.uid}
					resources={renderPatternPreset(
						b().pattern ?? 'diagonal',
						scopedResourceId(props.uid, BACKGROUND_PATTERN_ID),
						{
							color: b().color ?? 'var(--chart-grid)',
							complement: b().complement,
							dotFill: b().dotFill,
							fill: b().fill,
							radius: b().radius,
							scale: b().scale ?? 1,
							strokeWidth: b().strokeWidth,
							tileBackground: b().tileBackground,
						},
					)}
				/>
			)}
		</Show>
	)
}
