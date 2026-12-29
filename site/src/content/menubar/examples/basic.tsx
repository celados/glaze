import { IconCopy, IconPencil, IconTrash } from '@celados/glaze/icons'
import {
	Menu,
	MenuCheckboxItem,
	MenuContent,
	MenuGroup,
	MenuGroupLabel,
	MenuItem,
	MenuRadioGroup,
	MenuRadioItem,
	MenuSeparator,
	MenuSub,
	MenuSubContent,
	MenuSubTrigger,
	MenuTrigger,
} from '@celados/glaze/menu'
import { Menubar } from '@celados/glaze/menubar'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
	readout: { margin: 0, fontSize: size.text, color: colors.mutedForeground },
})

const recent = ['Q3 roadmap', 'Launch checklist', 'Offsite notes']

export default function MenubarBasic() {
	const [picked, setPicked] = createSignal('nothing yet')
	return (
		<div {...stylex.props(s.column)}>
			<Menubar aria-label="Application">
				<Menu onAction={setPicked}>
					<MenuTrigger>File</MenuTrigger>
					<MenuContent>
						<MenuItem value="new" label="New Document" shortcut="mod+n" />
						<MenuItem value="open" label="Open…" shortcut="mod+o" />
						<MenuSub>
							<MenuSubTrigger label="Open Recent" />
							<MenuSubContent>
								<For each={recent}>
									{(name) => <MenuItem value={name} label={name} />}
								</For>
							</MenuSubContent>
						</MenuSub>
						<MenuSeparator />
						<MenuItem value="print" label="Print…" shortcut="mod+p" />
					</MenuContent>
				</Menu>
				<Menu onAction={setPicked}>
					<MenuTrigger>Edit</MenuTrigger>
					<MenuContent>
						<MenuItem value="undo" label="Undo" shortcut="mod+z" disabled />
						<MenuItem value="redo" label="Redo" shortcut="mod+shift+z" />
						<MenuSeparator />
						<MenuItem value="cut" label="Cut" icon={IconPencil} />
						<MenuItem value="copy" label="Copy" icon={IconCopy} />
						<MenuItem
							value="delete"
							label="Delete"
							icon={IconTrash}
							destructive
						/>
					</MenuContent>
				</Menu>
				<Menu>
					<MenuTrigger>View</MenuTrigger>
					<MenuContent>
						<MenuCheckboxItem value="ruler" label="Show Ruler" />
						<MenuCheckboxItem
							value="word-count"
							label="Show Word Count"
							defaultChecked
						/>
						<MenuSeparator />
						<MenuGroup>
							<MenuGroupLabel>Appearance</MenuGroupLabel>
							<MenuRadioGroup defaultValue="system">
								<MenuRadioItem value="light" label="Light" />
								<MenuRadioItem value="dark" label="Dark" />
								<MenuRadioItem value="system" label="System" />
							</MenuRadioGroup>
						</MenuGroup>
					</MenuContent>
				</Menu>
			</Menubar>
			<p {...stylex.props(s.readout)}>Picked: {picked()}</p>
		</div>
	)
}
