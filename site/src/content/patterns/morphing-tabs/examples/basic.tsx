import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { MorphingTabs } from '~/patterns/blocks/morphing-tabs'

const s = stylex.create({
	root: { width: '100%' },
	room: {
		position: 'relative',
		minHeight: 240,
		overflow: 'hidden',
		backgroundImage: `radial-gradient(circle at 1px 1px, ${colors.border} 1px, transparent 1.5px)`,
		backgroundSize: '4.8rem 4.8rem',
		paddingInline: 28,
		paddingBlock: 32,
	},
	eyebrow: {
		margin: 0,
		fontSize: 10.88,
		fontWeight: 600,
		textTransform: 'uppercase',
		letterSpacing: '.24em',
		color: colors.mutedForeground,
	},
	title: {
		margin: 0,
		marginTop: 12,
		fontSize: 36,
		lineHeight: '40px',
		fontWeight: 300,
		letterSpacing: '-.055em',
		color: colors.foreground,
	},
	detail: {
		margin: 0,
		marginTop: 16,
		maxWidth: 448,
		fontSize: 14,
		lineHeight: '24px',
		color: colors.mutedForeground,
	},
	hint: {
		marginTop: 32,
		display: 'flex',
		alignItems: 'center',
		gap: 12,
		fontSize: 12,
		fontWeight: 500,
		color: colors.mutedForeground,
	},
	dot: (color: string) => ({
		width: 8,
		height: 8,
		borderRadius: 999,
		backgroundColor: color,
	}),
})

const rooms = [
	{
		id: 'room-2',
		eyebrow: 'quiet focus',
		title: 'Room 2',
		detail:
			'A small space for the work that needs a little more air around it.',
		color: '#db5b2f',
	},
	{
		id: 'general',
		eyebrow: 'shared space',
		title: 'General',
		detail:
			'The common room for notes, links and the ideas that are still finding their shape.',
		color: '#1bb273',
	},
	{
		id: 'archive',
		eyebrow: 'kept close',
		title: 'Archive',
		detail:
			'Past rooms stay available without competing with the conversations in motion.',
		color: '#7a6de2',
	},
]

export default function MorphingTabsBasic() {
	const [items, setItems] = createSignal(
		rooms.map((room) => ({
			id: room.id,
			label: room.title,
			content: (
				<div {...stylex.props(s.room)}>
					<p {...stylex.props(s.eyebrow)}>{room.eyebrow}</p>
					<h3 {...stylex.props(s.title)}>{room.title}</h3>
					<p {...stylex.props(s.detail)}>{room.detail}</p>
					<div {...stylex.props(s.hint)}>
						<span {...stylex.props(s.dot(room.color))} />
						drag any room to reorder
					</div>
				</div>
			),
		})),
	)
	const [value, setValue] = createSignal<string | null>('room-2')
	return (
		<MorphingTabs
			items={items()}
			value={value()}
			onValueChange={setValue}
			onOrderChange={(ids) =>
				setItems((current) =>
					ids.flatMap((id) => current.filter((item) => item.id === id)),
				)
			}
			onClose={(id) =>
				setItems((current) => {
					const next = current.filter((item) => item.id !== id)
					if (id === value()) setValue(next[0]?.id ?? null)
					return next
				})
			}
			ariaLabel="Rooms"
			class={stylex.props(s.root).class}
		/>
	)
}
