// Ported from bklit-tanstack-charts (MIT) migrated/charts/sunburst/breadcrumb.tsx at 9bdabac.
import type { JSX } from '@solidjs/web'

import type { Focus } from './arcs'

/** One crumb of the drill-down trail. */
export interface SunburstBreadcrumbItem {
	/** Node id to pass to `zoomTo`. */
	readonly id: string
	/** Display name of the node (the root uses the name of `data`). */
	readonly label: string
	/** `true` for the node currently focused, which is the last crumb. */
	readonly isCurrent: boolean
}

/** Context passed to `breadcrumb.render` on `SunburstChart`. */
export interface SunburstBreadcrumbRenderContext {
	readonly items: readonly SunburstBreadcrumbItem[]
	readonly zoomTo: (id: string) => void
}

/** Props for the drill-down breadcrumb slot above the sunburst (`breadcrumb` prop on `SunburstChart`). */
export interface SunburstBreadcrumbProps {
	/** Class name of the wrapping `nav` element. */
	readonly class?: string
	/** Renders the breadcrumb UI from the current trail and `zoomTo`. */
	readonly render: (context: SunburstBreadcrumbRenderContext) => JSX.Element
}

/** Builds the drill-down trail (`items`, root first) for the focused node. */
export const buildSunburstBreadcrumbItems = (
	rootName: string,
	focus: Focus,
	focusById: ReadonlyMap<string, Focus>,
	rootId: string,
): SunburstBreadcrumbItem[] => {
	const crumbs: Focus[] = []
	let cur: Focus | undefined = focus
	while (cur) {
		crumbs.unshift(cur)
		cur = cur.parentId === null ? undefined : focusById.get(cur.parentId)
	}
	return crumbs.map((crumb, index) => ({
		id: crumb.id,
		isCurrent: index === crumbs.length - 1,
		label: crumb.id === rootId ? rootName : crumb.name,
	}))
}

interface SunburstBreadcrumbViewProps extends SunburstBreadcrumbProps {
	readonly items: readonly SunburstBreadcrumbItem[]
	readonly zoomTo: (id: string) => void
}

/** Slot above the chart for drill-down navigation. */
export function SunburstBreadcrumb(props: SunburstBreadcrumbViewProps) {
	return (
		<nav aria-label="Drill-down path" class={props.class ?? 'bk-sb-crumbs'}>
			{props.render({
				get items() {
					return props.items
				},
				zoomTo: props.zoomTo,
			})}
		</nav>
	)
}
