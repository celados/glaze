import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	SwipeableList,
	type SwipeAction,
	type SwipeableListItem,
} from '../../patterns/blocks/swipeable-list'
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
} from '../../src/components/icons'
import { interactivePreviewStyles as s } from './interactive-preview.stylex'
export function SwipeableListPreview() {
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
		],
		rightActions: SwipeAction[] = [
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
	const initial: SwipeableListItem[] = [
		{
			id: 'brief',
			title: 'Launch brief',
			description: 'Finalize the announcement copy',
			meta: '9:41',
			leading: (
				<div {...stylex.attrs(s.leading)}>
					<IconFileText {...stylex.attrs(s.icon)} />
				</div>
			),
			leftActions,
			rightActions,
		},
		{
			id: 'feedback',
			title: 'Client feedback',
			description: 'Three comments need a response',
			meta: '11:08',
			leading: (
				<div {...stylex.attrs(s.leading)}>
					<IconMail {...stylex.attrs(s.icon)} />
				</div>
			),
			leftActions,
			rightActions,
		},
		{
			id: 'review',
			title: 'Design review',
			description: 'Check spacing before handoff',
			meta: '13:20',
			leading: (
				<div {...stylex.attrs(s.leading)}>
					<IconUserRound {...stylex.attrs(s.icon)} />
				</div>
			),
			leftActions,
			rightActions,
		},
		{
			id: 'incident',
			title: 'Flagged run',
			description: 'Retry queue has one failed job',
			meta: 'Now',
			leading: (
				<div {...stylex.attrs(s.leading)}>
					<IconFlag {...stylex.attrs(s.icon)} />
				</div>
			),
			leftActions,
			rightActions,
		},
	]
	const [items, setItems] = createSignal(initial),
		[last, setLast] = createSignal('Ready')
	return (
		<div {...stylex.attrs(s.swipeStage)}>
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
						{...stylex.attrs(s.reset)}
					>
						<IconRotateCcw {...stylex.attrs(s.smallIcon)} />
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
		</div>
	)
}
