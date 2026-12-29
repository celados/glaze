// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/resource-host.tsx at 9bdabac.
// Hidden defs host beside the chart svg; url(#id) paints resolve document-wide.
// React rewrote element trees (`scopeResourceIds`, `translatePatterns`); here the callers render the scoped ids and the tile transform directly,
// so nothing walks rendered nodes (the server renders strings, not elements).
import type { JSX } from '@solidjs/web'

import { children, Show } from 'solid-js'

const RESOURCE_HOST_STYLE = 'height:0;overflow:hidden;position:absolute;width:0'

interface ResourceHostProps {
	readonly idPrefix: string
	readonly resources: JSX.Element
}

// Renders consumer defs (patterns, masks, gradients) once per mount.
export function ResourceHost(props: ResourceHostProps) {
	const resolved = children(() => props.resources)
	return (
		<Show when={resolved.toArray().length > 0}>
			<svg
				aria-hidden="true"
				{...{ focusable: 'false' }}
				height={0}
				id={`${props.idPrefix}-resources`}
				style={RESOURCE_HOST_STYLE}
				width={0}
			>
				<defs>{resolved()}</defs>
			</svg>
		</Show>
	)
}
