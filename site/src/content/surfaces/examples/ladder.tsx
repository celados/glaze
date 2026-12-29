import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { surface } from '@celados/glaze/stylex/surface'
import { text } from '@celados/glaze/stylex/text'
import { colors, font, shape } from '@celados/glaze/tokens.stylex'
import { themes } from '@celados/glaze/tokens/themes.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16, width: '100%' },
	theme: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		colorScheme: colors.scheme,
	},
	label: { fontSize: 11, lineHeight: '14px' },
	panel: {
		borderRadius: shape.container,
		backgroundColor: colors.background,
	},
	row: { display: 'flex', gap: 12, padding: 16, width: 'max-content' },
	chip: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 8,
	},
	swatch: { width: 56, height: 56, borderRadius: shape.container },
	level: { fontSize: 11, lineHeight: '14px', fontFamily: font.mono },
})

const levels = [1, 2, 3, 4, 5, 6, 7, 8] as const

function Ladder(props: { name: string; theme: 'dark' | 'light' }) {
	return (
		<div {...stylex.attrs(...themes[props.theme], s.theme)}>
			<span {...text({ tone: 'muted', weight: 'semibold' }, s.label)}>
				{props.name}
			</span>
			<ScrollArea styles={s.panel}>
				<ScrollAreaViewport role="region" aria-label={`${props.name} ladder`}>
					<ScrollAreaContent>
						<div {...stylex.attrs(s.row)}>
							<For each={levels}>
								{(level) => (
									<div {...stylex.attrs(s.chip)}>
										<div {...surface({ level }, s.swatch)} />
										<span {...text({ tone: 'muted' }, s.level)}>{level}</span>
									</div>
								)}
							</For>
						</div>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar orientation="horizontal" />
			</ScrollArea>
		</div>
	)
}

export default function SurfacesLadder() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Ladder name="Dark" theme="dark" />
			<Ladder name="Light" theme="light" />
		</div>
	)
}
