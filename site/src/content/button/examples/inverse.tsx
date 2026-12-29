import { Button } from '@celados/glaze/button'
import { IconArrowRight } from '@celados/glaze/icons'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	// A dark band in a page of either mode (imagery, a hero).
	band: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: 8,
		padding: 16,
		borderRadius: 12,
		backgroundColor: '#0B1020',
		color: '#F5F5F5',
	},
})

export default function ButtonInverse() {
	return (
		<div {...stylex.props(s.band)}>
			<span>Ready to ship?</span>
			<Button variant="inverse" label="Deploy" />
			<Button
				variant="inverse"
				trailingIcon={IconArrowRight}
				label="Continue"
			/>
		</div>
	)
}
