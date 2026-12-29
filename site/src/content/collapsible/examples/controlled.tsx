import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
	createCollapsibleController,
} from '@celados/glaze/collapsible'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: 320,
		maxWidth: '100%',
	},
	codes: { margin: 0, fontVariantNumeric: 'tabular-nums' },
	toggle: { alignSelf: 'flex-start' },
})

export default function CollapsibleControlled() {
	const codes = createCollapsibleController()
	const [open, setOpen] = createSignal(false)
	return (
		<div {...stylex.props(s.column)}>
			<button
				type="button"
				{...button({ variant: 'secondary' }, s.toggle)}
				onClick={() => codes.toggle()}
			>
				{open() ? 'Hide' : 'Show'} recovery codes
			</button>
			<Collapsible open={open()} onOpenChange={setOpen} controller={codes}>
				<CollapsibleTrigger label="Recovery codes" />
				<CollapsiblePanel>
					<p {...stylex.props(s.codes)}>7KQ2-M9XD · P4TR-8HZC · L2WN-5QJA</p>
				</CollapsiblePanel>
			</Collapsible>
		</div>
	)
}
