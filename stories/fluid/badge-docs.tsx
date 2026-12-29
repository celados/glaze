import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { Badge } from '../../src/components/badge'
import {
	badgeDocsColors,
	badgeDocsColorsFrame,
	badgeDocsSolid,
} from '../../verification/fluid/docs-data/badge'
import { hueColor } from '../../verification/fluid/hue-colors'

// The sections of the FF Badge docs page (app/docs/badge/page.tsx): Solid, Dot
// and Colors. The reference cases render the page's own JSX
// (the removed FF reference app's docs/badge.tsx).

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
	colors: { display: 'flex', flexDirection: 'column', gap: 12 },
})

const capitalize = (color: string) =>
	color.charAt(0).toUpperCase() + color.slice(1)

export function BadgeSolidExample() {
	return (
		<div {...stylex.attrs(s.row)}>
			<For each={badgeDocsSolid}>
				{(badge) => <Badge color={hueColor(badge.color)}>{badge.label}</Badge>}
			</For>
		</div>
	)
}

export function BadgeDotExample() {
	return (
		<div {...stylex.attrs(s.row)}>
			<For each={badgeDocsSolid}>
				{(badge) => (
					<Badge variant="dot" color={hueColor(badge.color)}>
						{badge.label}
					</Badge>
				)}
			</For>
		</div>
	)
}

export function BadgeColorsExample() {
	return (
		<div
			style={`width: ${badgeDocsColorsFrame.width}px`}
			data-docs-frame
			{...stylex.attrs(s.colors)}
		>
			<div {...stylex.attrs(s.row)}>
				<For each={badgeDocsColors}>
					{(color) => (
						<Badge color={hueColor(color)}>{capitalize(color)}</Badge>
					)}
				</For>
			</div>
			<div {...stylex.attrs(s.row)}>
				<For each={badgeDocsColors}>
					{(color) => (
						<Badge variant="dot" color={hueColor(color)}>
							{capitalize(color)}
						</Badge>
					)}
				</For>
			</div>
		</div>
	)
}
