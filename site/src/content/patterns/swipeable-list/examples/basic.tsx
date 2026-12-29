import {
	IconCheck,
	IconClock3,
	IconFileText,
	IconFlag,
	IconMail,
	IconPin,
	IconRotateCcw,
	IconTrash,
	IconUserRound,
} from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	SwipeableList,
	type SwipeAction,
	type SwipeableListItem,
} from '~/patterns/blocks/swipeable-list'

const s = stylex.create({
	card: {
		width: '100%',
		maxWidth: 384,
		borderRadius: 32,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.background,
		padding: 12,
		boxShadow: '0 25px 50px -12px rgb(0 0 0 / .25)',
	},
	header: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		marginBottom: 12,
		paddingInline: 4,
	},
	title: { margin: 0, fontSize: 14, fontWeight: 600, color: colors.foreground },
	subtitle: { margin: 0, fontSize: 12, color: colors.mutedForeground },
	icon: { width: 16, height: 16 },
	leading: {
		display: 'grid',
		width: 40,
		height: 40,
		placeItems: 'center',
		borderRadius: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		color: colors.mutedForeground,
	},
	footer: {
		display: 'flex',
		justifyContent: 'space-between',
		marginTop: 12,
		paddingInline: 4,
		fontSize: 11,
		fontWeight: 500,
		color: colors.mutedForeground,
	},
})

// Actions render their icon when they are revealed: functions, not elements.
const leftActions: SwipeAction[] = [
	{
		id: 'done',
		label: 'Done',
		icon: () => <IconCheck {...stylex.attrs(s.icon)} />,
		tone: 'success',
	},
	{
		id: 'pin',
		label: 'Pin',
		icon: () => <IconPin {...stylex.attrs(s.icon)} />,
		tone: 'primary',
	},
]
const rightActions: SwipeAction[] = [
	{
		id: 'later',
		label: 'Later',
		icon: () => <IconClock3 {...stylex.attrs(s.icon)} />,
		tone: 'warning',
	},
	{
		id: 'trash',
		label: 'Trash',
		icon: () => <IconTrash {...stylex.attrs(s.icon)} />,
		tone: 'danger',
	},
]

export default function SwipeableListBasic() {
	const row = (
		id: string,
		title: string,
		description: string,
		meta: string,
		Icon: typeof IconMail,
	): SwipeableListItem => ({
		id,
		title,
		description,
		meta,
		leading: (
			<div {...stylex.attrs(s.leading)}>
				<Icon {...stylex.attrs(s.icon)} />
			</div>
		),
		leftActions,
		rightActions,
	})
	const initial = [
		row(
			'brief',
			'Launch brief',
			'Finalize the announcement copy',
			'9:41',
			IconFileText,
		),
		row(
			'feedback',
			'Client feedback',
			'Three comments need a response',
			'11:08',
			IconMail,
		),
		row(
			'review',
			'Design review',
			'Check spacing before handoff',
			'13:20',
			IconUserRound,
		),
		row(
			'incident',
			'Flagged run',
			'Retry queue has one failed job',
			'Now',
			IconFlag,
		),
	]
	const [items, setItems] = createSignal(initial)
	const [last, setLast] = createSignal('Swipe a row either way')
	return (
		<div {...stylex.attrs(s.card)}>
			<div {...stylex.attrs(s.header)}>
				<div>
					<p {...stylex.attrs(s.title)}>Priority queue</p>
					<p {...stylex.attrs(s.subtitle)}>{last()}</p>
				</div>
				<button
					type="button"
					onClick={() => {
						setItems(initial)
						setLast('Queue restored')
					}}
					{...button({ variant: 'ghost', size: 'compact', leadingIcon: true })}
				>
					<IconRotateCcw {...stylex.attrs(s.icon)} />
					Reset
				</button>
			</div>
			<SwipeableList
				items={items()}
				onAction={({ item, action }) => {
					setLast(`${action.label} · ${item.title}`)
					if (action.id === 'trash')
						setItems((current) =>
							current.filter((entry) => entry.id !== item.id),
						)
				}}
			/>
			<div {...stylex.attrs(s.footer)}>
				<span>{items().length} open</span>
				<span>Today</span>
			</div>
		</div>
	)
}
