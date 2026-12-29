import { Button } from '@celados/glaze/button'
import {
	IconFileText,
	IconHome,
	IconPlus,
	IconSettings,
	IconUser,
} from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { CommandPalette } from '~/patterns/blocks/command-palette'

const c = stylex.create({
	preview: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 12,
		minHeight: 200,
		width: '100%',
	},
	ran: { margin: 0, fontSize: 13, opacity: 0.7 },
})

export default function CommandPaletteBasic() {
	const [open, setOpen] = createSignal(false)
	const [ran, setRan] = createSignal('nothing yet')
	const item = (id: string, label: string, group: string) => ({
		id,
		label,
		group,
		onSelect: () => setRan(label),
	})
	return (
		<div {...stylex.attrs(c.preview)}>
			<Button
				variant="secondary"
				label="Open command palette"
				onClick={() => setOpen(true)}
			/>
			<p {...stylex.attrs(c.ran)}>Ran: {ran()} · ⌘J / Ctrl J toggles it</p>
			<CommandPalette
				open={open()}
				onOpenChange={setOpen}
				shortcut="mod+j"
				items={[
					{
						...item('home', 'Go to Home', 'Navigation'),
						icon: IconHome,
						hint: 'G H',
					},
					{
						...item('profile', 'Open profile', 'Navigation'),
						icon: IconUser,
						hint: 'G P',
					},
					{ ...item('settings', 'Settings', 'Navigation'), icon: IconSettings },
					{
						...item('new-doc', 'Create document', 'Actions'),
						icon: IconFileText,
						hint: '⌘ N',
					},
					{
						...item('new-project', 'New project', 'Actions'),
						icon: IconPlus,
						hint: '⌘ ⇧ N',
					},
				]}
			/>
		</div>
	)
}
