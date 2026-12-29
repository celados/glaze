import {
	NumberInput,
	NumberInputControl,
	NumberInputGroup,
	NumberInputScrubArea,
} from '@celados/glaze/number-input'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const channels = [
	{ label: 'X position', handle: 'X', defaultValue: 120 },
	{ label: 'Y position', handle: 'Y', defaultValue: 48 },
	{ label: 'Width', handle: 'W', defaultValue: 320, min: 0 },
	{ label: 'Height', handle: 'H', defaultValue: 240, min: 0 },
]

const s = stylex.create({
	grid: {
		display: 'grid',
		gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
		gap: 8,
		width: 288,
		maxWidth: '100%',
	},
	handle: { width: 12, textAlign: 'center', color: colors.mutedForeground },
})

export default function NumberInputChannels() {
	return (
		<div {...stylex.props(s.grid)}>
			<For each={channels}>
				{(channel) => (
					<NumberInput defaultValue={channel.defaultValue} min={channel.min}>
						<NumberInputGroup>
							<NumberInputScrubArea pixelsPerStep={1}>
								<span aria-hidden="true" {...stylex.props(s.handle)}>
									{channel.handle}
								</span>
							</NumberInputScrubArea>
							<NumberInputControl aria-label={channel.label} />
						</NumberInputGroup>
					</NumberInput>
				)}
			</For>
		</div>
	)
}
