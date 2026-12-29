import { For } from 'solid-js'

import type {
	IconComponent,
	IconComponentProps,
} from '../../src/primitives/icon'

import {
	fixtureIcons,
	type FixtureIconName,
} from '../../verification/fluid/fixture-data'

// The same Lucide markup the FF reference fixture renders (stroke attributes on
// the <svg>), so glyph rasterization is identical on both sides.
function icon(name: FixtureIconName): IconComponent {
	return (props: IconComponentProps) => (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={props.size ?? 16}
			height={props.size ?? 16}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width={props.strokeWidth ?? 2}
			stroke-linecap="round"
			stroke-linejoin="round"
			class={props.class}
			style={props.style}
			aria-hidden="true"
		>
			<For each={fixtureIcons[name]}>
				{(shape) =>
					shape.tag === 'path' ? (
						<path d={shape.d} />
					) : shape.tag === 'rect' ? (
						<rect
							x={shape.x}
							y={shape.y}
							width={shape.width}
							height={shape.height}
							rx={shape.rx}
						/>
					) : (
						<circle cx={shape.cx} cy={shape.cy} r={shape.r} />
					)
				}
			</For>
		</svg>
	)
}

export const fixtureIcon = Object.fromEntries(
	Object.keys(fixtureIcons).map((name) => [
		name,
		icon(name as FixtureIconName),
	]),
) as Record<FixtureIconName, IconComponent>
