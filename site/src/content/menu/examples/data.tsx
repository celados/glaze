import {
	Menu,
	MenuContent,
	MenuTrigger,
	type MenuData,
} from '@celados/glaze/menu'
import { button } from '@celados/glaze/stylex/button'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	row: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
	readout: { margin: 0, fontSize: size.text, color: colors.mutedForeground },
})

const items: MenuData = [
	{ value: 'open', label: 'Open…', shortcut: 'mod+o' },
	{ type: 'separator' },
	{
		type: 'checkbox',
		value: 'toolbar',
		label: 'Toolbar',
		defaultChecked: true,
	},
	{
		type: 'radio-group',
		name: 'sort',
		label: 'Sort by',
		defaultValue: 'name',
		items: [
			{ value: 'name', label: 'Name' },
			{ value: 'date', label: 'Date modified' },
		],
	},
	{ type: 'submenu', label: 'Share', items: ['Copy link', 'Email'] },
]

export default function MenuFromData() {
	const [picked, setPicked] = createSignal('nothing yet')
	return (
		<div {...stylex.props(s.row)}>
			<Menu items={items} onAction={(value) => setPicked(value)}>
				<MenuTrigger
					render={(props) => (
						<button {...props} {...button({ variant: 'secondary' })}>
							Options
						</button>
					)}
				/>
				<MenuContent />
			</Menu>
			<p {...stylex.props(s.readout)}>Picked: {picked()}</p>
		</div>
	)
}
