import { Checkbox } from '@celados/glaze/checkbox'
import {
	Resizable,
	ResizableHandle,
	ResizablePanel,
} from '@celados/glaze/resizable'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	stack: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: 420,
		maxWidth: '100%',
	},
	split: {
		height: 180,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
		color: colors.foreground,
	},
	panel: { padding: 16, overflow: 'hidden' },
	inbox: { backgroundColor: colors.card },
})

export default function ResizableDisabled() {
	const [locked, setLocked] = createSignal(false)
	return (
		<div {...stylex.attrs(s.stack)}>
			<Checkbox
				label="Lock layout"
				checked={locked()}
				onCheckedChange={(next) => setLocked(next === true)}
			/>
			<Resizable disabled={locked()} styles={s.split}>
				<ResizablePanel minSize={15} styles={s.panel}>
					Pinned
				</ResizablePanel>
				<ResizableHandle disabled aria-label="Resize pinned" />
				<ResizablePanel minSize={15} styles={[s.panel, s.inbox]}>
					Inbox
				</ResizablePanel>
				<ResizableHandle aria-label="Resize inbox" />
				<ResizablePanel minSize={15} styles={s.panel}>
					Message
				</ResizablePanel>
			</Resizable>
		</div>
	)
}
