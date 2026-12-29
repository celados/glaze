import {
	IconAlignCenter,
	IconAlignLeft,
	IconAlignRight,
	IconBold,
	IconItalic,
	IconUnderline,
} from '@celados/glaze/icons'
import { toggleStyle } from '@celados/glaze/stylex/toggle'
import { ToggleGroup } from '@celados/glaze/toggle'
import { colors, font } from '@celados/glaze/tokens.stylex'
import { Toolbar, ToolbarSeparator } from '@celados/glaze/toolbar'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { Toggle } from '@ui-sdk/solid/toggle'
import { createSignal, For } from 'solid-js'

type Align = 'left' | 'center' | 'right'

const marksList = [
	{ value: 'bold', label: 'Bold', icon: IconBold },
	{ value: 'italic', label: 'Italic', icon: IconItalic },
	{ value: 'underline', label: 'Underline', icon: IconUnderline },
] as const
const aligns: { value: Align; label: string; icon: typeof IconAlignLeft }[] = [
	{ value: 'left', label: 'Align left', icon: IconAlignLeft },
	{ value: 'center', label: 'Align center', icon: IconAlignCenter },
	{ value: 'right', label: 'Align right', icon: IconAlignRight },
]

const s = stylex.create({
	format: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 18,
		width: '100%',
	},
	sample: {
		width: '100%',
		maxWidth: 260,
		margin: 0,
		fontSize: 26,
		lineHeight: 1.15,
		fontVariationSettings: {
			default: font.normal,
			':is([data-bold])': font.bold,
		},
		fontStyle: { default: 'normal', ':is([data-italic])': 'italic' },
		textDecorationLine: {
			default: 'none',
			':is([data-underline])': 'underline',
		},
		textAlign: {
			default: 'left',
			':is([data-align="center"])': 'center',
			':is([data-align="right"])': 'right',
		},
		color: colors.cardForeground,
	},
})

/** One tab stop: two toggle groups in a toolbar, the arrows move across both. */
export default function Formatting() {
	const [marks, setMarks] = createSignal<string[]>(['bold'])
	const [align, setAlign] = createSignal<Align[]>(['left'])
	const tool = toggleStyle({ iconOnly: true })
	return (
		<div {...stylex.attrs(s.format)}>
			<Toolbar aria-label="Formatting" surface>
				<ToggleGroup
					multiple
					aria-label="Text style"
					value={marks()}
					onValueChange={(value) => {
						setMarks(value)
					}}
				>
					<For each={marksList}>
						{(mark) => {
							const Icon = dynamic(() => mark.icon)
							return (
								<Toggle
									value={mark.value}
									aria-label={mark.label}
									{...tool.toggle()}
								>
									<Icon aria-hidden="true" {...tool.icon()} />
								</Toggle>
							)
						}}
					</For>
				</ToggleGroup>
				<ToolbarSeparator />
				<ToggleGroup<Align>
					aria-label="Alignment"
					value={align()}
					deselectable={false}
					onValueChange={(value) => {
						setAlign(value)
					}}
				>
					<For each={aligns}>
						{(item) => {
							const Icon = dynamic(() => item.icon)
							return (
								<Toggle
									value={item.value}
									aria-label={item.label}
									{...tool.toggle()}
								>
									<Icon aria-hidden="true" {...tool.icon()} />
								</Toggle>
							)
						}}
					</For>
				</ToggleGroup>
			</Toolbar>
			<p
				{...stylex.attrs(s.sample)}
				data-bold={marks().includes('bold') ? '' : undefined}
				data-italic={marks().includes('italic') ? '' : undefined}
				data-underline={marks().includes('underline') ? '' : undefined}
				data-align={align()[0]}
			>
				The quick brown fox
			</p>
		</div>
	)
}
