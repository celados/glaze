import type { JSX } from '@solidjs/web'

import { surface } from '@celados/glaze/stylex/surface'
import { text } from '@celados/glaze/stylex/text'
import { SurfaceProvider, useSurface } from '@celados/glaze/surface'
import { shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	stage: {
		width: '100%',
	},
	box: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		padding: 20,
		borderRadius: shape.container,
	},
	page: {
		width: '100%',
		maxWidth: 480,
		marginInline: 'auto',
		boxSizing: 'border-box',
	},
})

/**
 * A panel that settles 2 levels above whatever it sits in, and tells
 * what it holds where it is. The shadow stays its own, so a popover still
 * reads as a popover three layers down.
 */
function Elevated(props: { label: string; children?: JSX.Element }) {
	const level = Math.min(useSurface() + 2, 8)
	return (
		<div {...surface({ level, scope: true }, s.box)}>
			<span {...text({ role: 'caption', tone: 'muted' })}>{props.label}</span>
			<SurfaceProvider value={level}>{props.children}</SurfaceProvider>
		</div>
	)
}

export default function SurfacesElevated() {
	return (
		<div {...stylex.attrs(s.stage)}>
			<div {...surface({ level: 1 }, s.box, s.page)}>
				<span {...text({ role: 'caption', tone: 'muted' })}>Page</span>
				<SurfaceProvider value={1}>
					<Elevated label="Card">
						<Elevated label="Popover">
							<Elevated label="Menu" />
						</Elevated>
					</Elevated>
				</SurfaceProvider>
			</div>
		</div>
	)
}
