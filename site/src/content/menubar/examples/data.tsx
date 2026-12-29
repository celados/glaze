import {
	Menu,
	MenuContent,
	MenuTrigger,
	type MenuData,
} from '@celados/glaze/menu'
import { Menubar } from '@celados/glaze/menubar'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
	readout: { margin: 0, fontSize: size.text, color: colors.mutedForeground },
})

const file: MenuData = [
	{ value: 'new', label: 'New File', shortcut: 'mod+alt+n' },
	{ value: 'open', label: 'Open…' },
	{ type: 'separator' },
	{
		type: 'submenu',
		label: 'Share',
		items: [
			{ value: 'email', label: 'Email link' },
			{ value: 'messages', label: 'Messages' },
		],
	},
]

export default function MenubarFromData() {
	const [picked, setPicked] = createSignal('nothing yet')
	return (
		<div {...stylex.attrs(s.column)}>
			<Menubar aria-label="Application">
				<Menu items={file} onAction={setPicked}>
					<MenuTrigger>File</MenuTrigger>
					<MenuContent />
				</Menu>
				<Menu items={['Undo', 'Redo']} onAction={setPicked}>
					<MenuTrigger>Edit</MenuTrigger>
					<MenuContent />
				</Menu>
			</Menubar>
			<p {...stylex.attrs(s.readout)}>Picked: {picked()}</p>
		</div>
	)
}
