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
				icon: () => <IconCheck {...stylex.props(s.icon)} />,
				tone: 'success',
			},
			{
				id: 'pin',
				label: 'Pin',
				icon: () => <IconPin {...stylex.props(s.icon)} />,
				tone: 'primary',
			},
		],
		rightActions: SwipeAction[] = [
			{
				id: 'later',
				label: 'Later',
				icon: () => <IconClock3 {...stylex.props(s.icon)} />,
				tone: 'warning',
			},
			{
				id: 'trash',
				label: 'Trash',
				icon: () => <IconTrash {...stylex.props(s.icon)} />,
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
				<div {...stylex.props(s.leading)}>
					<IconFileText {...stylex.props(s.icon)} />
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
				<div {...stylex.props(s.leading)}>
					<IconMail {...stylex.props(s.icon)} />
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
				<div {...stylex.props(s.leading)}>
					<IconUserRound {...stylex.props(s.icon)} />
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
				<div {...stylex.props(s.leading)}>
					<IconFlag {...stylex.props(s.icon)} />
				</div>
			),
			leftActions,
			rightActions,
		},
	]
	const [items, setItems] = createSignal(initial),
		[last, setLast] = createSignal('Ready')
	return (
		<div {...stylex.props(s.swipeStage)}>
			<div {...stylex.props(s.card)}>
				<div {...stylex.props(s.header)}>
					<div>
						<p {...stylex.props(s.title)}>Priority queue</p>
						<p {...stylex.props(s.subtitle)}>{last()}</p>
					</div>
					<button
						type="button"
						onClick={() => {
							setItems(initial)
							setLast('Queue restored')
						}}
						{...stylex.props(s.reset)}
					>
						<IconRotateCcw {...stylex.props(s.smallIcon)} />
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
				<div {...stylex.props(s.footer)}>
					<span>{items().length} open</span>
					<span>Today</span>
				</div>
			</div>
		</div>
	)
}
