import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import { button } from '@celados/glaze/stylex/button'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	form: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
	readout: { margin: 0, fontSize: size.text, color: colors.mutedForeground },
})

export default function SegmentedControlForm() {
	const [submitted, setSubmitted] = createSignal('')
	return (
		<form
			{...stylex.attrs(s.form)}
			onSubmit={(event) => {
				event.preventDefault()
				const data = new FormData(event.currentTarget)
				setSubmitted(`units=${String(data.get('units'))}`)
			}}
		>
			<SegmentedControl aria-label="Units" name="units" defaultValue="metric">
				<SegmentedControlItem value="metric" label="Metric" />
				<SegmentedControlItem value="imperial" label="Imperial" />
			</SegmentedControl>
			<button type="submit" {...button({ variant: 'secondary' })}>
				Save
			</button>
			<p {...stylex.attrs(s.readout)}>{submitted()}</p>
		</form>
	)
}
