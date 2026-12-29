import type { JSX } from '@solidjs/web'

import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from '@celados/glaze/popover'
import { button } from '@celados/glaze/stylex/button'
import { surface } from '@celados/glaze/stylex/surface'
import { SurfaceProvider, useSurface } from '@celados/glaze/surface'
import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	panel: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: 8,
		width: 280,
		maxWidth: '100%',
		padding: 16,
		boxSizing: 'border-box',
		borderRadius: 16,
	},
	title: { margin: 0, fontVariationSettings: font.semibold },
	text: { margin: 0, color: colors.mutedForeground },
})

/**
 * A raised part of your own: 2 levels above whatever it sits on, telling what
 * it holds where they sit.
 */
function Raised(props: { children: JSX.Element }) {
	const level = useSurface() + 2
	return (
		<div {...surface({ level, scope: true }, s.panel)}>
			<SurfaceProvider value={level}>{props.children}</SurfaceProvider>
		</div>
	)
}

export default function SurfaceRaisedPart() {
	return (
		<Raised>
			<p {...stylex.props(s.title)}>Shipping</p>
			<p {...stylex.props(s.text)}>
				The popover opens 2 levels above this panel.
			</p>
			<Popover>
				<PopoverTrigger
					render={(props) => (
						<button {...props} {...button({ variant: 'secondary' })}>
							Delivery window
						</button>
					)}
				/>
				<PopoverContent>
					<PopoverTitle>Tuesday, 9 AM to noon</PopoverTitle>
					<PopoverDescription>
						On the page this would be level 3; here it is level 5.
					</PopoverDescription>
				</PopoverContent>
			</Popover>
		</Raised>
	)
}
