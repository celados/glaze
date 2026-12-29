import { Avatar } from '@celados/glaze/avatar'
import { Field, FieldControl, FieldLabel } from '@celados/glaze/field'
import { triggerMenuStyle } from '@celados/glaze/stylex/trigger-menu'
import {
	TriggerMenu,
	TriggerMenuContent,
	TriggerMenuEmpty,
	TriggerMenuInput,
	TriggerMenuList,
	TriggerMenuStatus,
	type TriggerMenuDataItem,
} from '@celados/glaze/trigger-menu'
import * as stylex from '@stylexjs/stylex'
import { TriggerMenuItem } from '@ui-sdk/solid/trigger-menu'
import { For } from 'solid-js'

import { initialsOf, text } from './shared'

const readers = [
	{ value: 'priya', label: 'Priya Raman' },
	{ value: 'oskar', label: 'Oskar Lind' },
	{ value: 'hana', label: 'Hana Mori' },
	{ value: 'leo', label: 'Leo Brandt' },
	{ value: 'ama', label: 'Ama Owusu' },
]

const s = stylex.create({
	club: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: '100%',
		maxWidth: 270,
		minWidth: 0,
	},
	book: { marginTop: -4 },
	item: { gap: 8 },
})

/** Type @ to mention a reader. */
export default function ClubNote() {
	const look = triggerMenuStyle()
	return (
		<div {...stylex.props(s.club)}>
			<TriggerMenu triggers={[{ char: '@', items: readers }]}>
				<Field>
					<FieldLabel>Tuesday book club</FieldLabel>
					<span {...stylex.props(text.sub, s.book)}>
						The Salt Archive · ch. 9
					</span>
					<FieldControl
						render={(control) => (
							<TriggerMenuInput
								{...control}
								defaultValue="Finished the lighthouse chapter. "
								placeholder="Type @ to mention a reader"
							/>
						)}
					/>
				</Field>
				<TriggerMenuStatus />
				<TriggerMenuContent>
					<TriggerMenuEmpty>No reader by that name.</TriggerMenuEmpty>
					<TriggerMenuList>
						{(state) => (
							<For each={state.items as TriggerMenuDataItem[]}>
								{(item) => (
									<TriggerMenuItem
										value={item.value}
										label={item.label}
										{...look.item(s.item)}
									>
										<Avatar
											aria-hidden="true"
											name={item.label}
											initials={initialsOf(item.label)}
											size="sm"
										/>
										<span {...look.itemLabel()}>{item.label}</span>
									</TriggerMenuItem>
								)}
							</For>
						)}
					</TriggerMenuList>
				</TriggerMenuContent>
			</TriggerMenu>
			<span {...stylex.props(text.sub)}>Type @ to mention · 5 readers</span>
		</div>
	)
}
