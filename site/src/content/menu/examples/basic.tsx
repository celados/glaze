import {
	IconClock,
	IconLock,
	IconSquareLibrary,
	IconStar,
	IconUsers,
} from '@celados/glaze/icons'
import { Listbox, ListboxItem } from '@celados/glaze/listbox'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

const items = [
	{ label: 'Teamspaces', icon: IconSquareLibrary },
	{ label: 'Recents', icon: IconClock },
	{ label: 'Favorites', icon: IconStar },
	{ label: 'Shared', icon: IconUsers },
	{ label: 'Private', icon: IconLock },
]

export default function MenuBasic() {
	const [selected, setSelected] = createSignal<string | null>('Teamspaces')
	return (
		<div {...stylex.attrs(s.column)}>
			<Listbox
				aria-label="Library"
				deselectable
				value={selected()}
				onValueChange={setSelected}
			>
				<For each={items}>
					{(item) => (
						<ListboxItem
							value={item.label}
							label={item.label}
							icon={item.icon}
						/>
					)}
				</For>
			</Listbox>
		</div>
	)
}
