import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
	ComboboxItem,
} from '@celados/glaze/combobox'
import {
	IconClock,
	IconLock,
	IconMail,
	IconSearch,
	IconStar,
	IconUsers,
} from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

const views = [
	{ value: 'shared', label: 'Shared with me', icon: IconUsers },
	{ value: 'starred', label: 'Starred', icon: IconStar },
	{ value: 'recent', label: 'Recent', icon: IconClock },
	{ value: 'private', label: 'Private', icon: IconLock },
	{ value: 'inbox', label: 'Inbox', icon: IconMail },
]

export default function ComboboxIcons() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Combobox items={views}>
				<ComboboxInput
					aria-label="View"
					icon={IconSearch}
					placeholder="Jump to view…"
					clearable
				/>
				<ComboboxContent emptyText="No view matches.">
					<For each={views}>
						{(view) => (
							<ComboboxItem
								value={view.value}
								label={view.label}
								icon={view.icon}
							/>
						)}
					</For>
				</ComboboxContent>
			</Combobox>
		</div>
	)
}
