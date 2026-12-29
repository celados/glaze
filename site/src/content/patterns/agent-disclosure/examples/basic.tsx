import { IconChevronDown } from '@celados/glaze/icons'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { AgentDisclosure } from '~/patterns/agents/agent-disclosure'

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	root: { width: '100%', maxWidth: 480 },
	toggle: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 6,
		borderWidth: 0,
		padding: 0,
		backgroundColor: 'transparent',
		fontSize: 14,
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		cursor: 'pointer',
	},
	chevron: { transitionProperty: 'rotate', transitionDuration: '200ms' },
	turned: { rotate: '180deg' },
	thoughts: {
		margin: 0,
		paddingTop: 8,
		paddingLeft: 12,
		borderLeftWidth: 2,
		borderLeftStyle: 'solid',
		borderLeftColor: colors.border,
		fontSize: 14,
		lineHeight: '22px',
		color: colors.mutedForeground,
	},
})

export default function AgentDisclosureBasic() {
	const [open, setOpen] = createSignal(false)
	return (
		<div {...stylex.props(s.root)}>
			<button
				type="button"
				aria-expanded={open() ? 'true' : 'false'}
				aria-controls="thoughts"
				onClick={() => setOpen(!open())}
				{...stylex.props(s.toggle)}
			>
				Thought for 12 seconds
				<IconChevronDown
					size={14}
					{...stylex.props(s.chevron, open() && s.turned)}
				/>
			</button>
			<AgentDisclosure id="thoughts" open={open()}>
				<p {...stylex.props(s.thoughts)}>
					The request asks for a summary of last week’s incidents. Two of them
					share a root cause in the retry queue, so I will group them and lead
					with the fix that landed on Thursday, then list the one that is still
					open.
				</p>
			</AgentDisclosure>
		</div>
	)
}
