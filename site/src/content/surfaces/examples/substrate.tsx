import { IconClock, IconLock, IconStar } from '@celados/glaze/icons'
import { Listbox, ListboxItem } from '@celados/glaze/listbox'
import { surface, surfaceStyleList } from '@celados/glaze/stylex/surface'
import { text } from '@celados/glaze/stylex/text'
import { SurfaceProvider, useSurface } from '@celados/glaze/surface'
import { colors, font, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	grid: {
		display: 'grid',
		gridTemplateColumns: {
			default: '1fr',
			'@media (min-width: 640px)': 'repeat(3, 1fr)',
		},
		gap: 12,
		width: '100%',
	},
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	panel: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		padding: 16,
		borderRadius: shape.container,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: `color-mix(in srgb, ${colors.border} 40%, transparent)`,
	},
	readout: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		paddingInline: 4,
		paddingBottom: 16,
	},
	line: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		fontSize: 11,
		lineHeight: '14px',
		fontFamily: font.mono,
	},
	gap: { paddingTop: 4 },
	chip: {
		width: 12,
		height: 12,
		flexShrink: 0,
		borderRadius: 3,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	value: { marginInlineStart: 'auto', color: colors.foreground },
	fill: (color: string) => ({ backgroundColor: color }),
})

/** The dark ladder, to label the demo with raw color values. */
const hex: Record<number, string> = {
	1: '#171717',
	2: '#1E1E1E',
	3: '#252525',
	4: '#2C2C2C',
	5: '#333333',
	6: '#3A3A3A',
	7: '#414141',
	8: '#484848',
}

const scenarios = [
	{ substrate: 1, label: 'On the page' },
	{ substrate: 3, label: 'Inside a popover' },
	{ substrate: 5, label: 'Inside a dialog' },
]

/** A menu panel: two levels above whatever it sits on, read from context. */
function Menu() {
	const level = Math.min(useSurface() + 2, 8)
	return (
		<Listbox
			aria-label="Library"
			defaultValue="favorites"
			styles={surfaceStyleList({ level, shadow: 3 })}
		>
			<ListboxItem value="favorites" label="Favorites" icon={IconStar} />
			<ListboxItem value="recents" label="Recents" icon={IconClock} />
			<ListboxItem value="private" label="Private" icon={IconLock} />
		</Listbox>
	)
}

function Swatch(props: { label: string; value: string; hex?: string }) {
	return (
		<span {...text({ tone: 'muted' }, s.line)}>
			{props.hex && <span {...stylex.props(s.chip, s.fill(props.hex))} />}
			{props.label}
			<span {...stylex.props(s.value)}>{props.value}</span>
		</span>
	)
}

export default function SurfacesSubstrate() {
	return (
		<div {...stylex.props(s.grid)}>
			<For each={scenarios}>
				{(scenario) => {
					const menu = hex[Math.min(scenario.substrate + 2, 8)]!
					return (
						<div {...stylex.props(s.column)}>
							<div
								{...surface({ level: scenario.substrate, shadow: 1 }, s.panel)}
							>
								<span {...text({ role: 'caption', weight: 'semibold' })}>
									{scenario.label}
								</span>
								<SurfaceProvider value={scenario.substrate}>
									<Menu />
								</SurfaceProvider>
							</div>
							<div {...stylex.props(s.readout)}>
								<Swatch
									label="BG"
									value={hex[scenario.substrate]!}
									hex={hex[scenario.substrate]}
								/>
								<Swatch label="Menu" value={menu} hex={menu} />
								<span {...stylex.props(s.gap)}>
									<Swatch label="Hover" value="+6%" />
								</span>
								<Swatch label="Selected" value="+10%" />
							</div>
						</div>
					)
				}}
			</For>
		</div>
	)
}
