import { IconBell, IconBookmark, IconCalendar } from '@celados/glaze/icons'
import { Listbox, ListboxItem } from '@celados/glaze/listbox'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function ListboxIcons() {
	return (
		<div {...stylex.props(s.column)}>
			<Listbox aria-label="Notify" defaultValue="bell">
				<ListboxItem value="bell" label="Alerts" icon={IconBell} />
				<ListboxItem value="calendar" label="Events" icon={IconCalendar} />
				<ListboxItem value="bookmark" label="Saved" icon={IconBookmark} />
			</Listbox>
		</div>
	)
}
