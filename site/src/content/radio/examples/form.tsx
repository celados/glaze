import { Radio, RadioGroup } from '@celados/glaze/radio'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	form: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: 288,
		maxWidth: '100%',
	},
	row: { display: 'flex', alignItems: 'center', gap: 8 },
})

export default function RadioForm() {
	const [submitted, setSubmitted] = createSignal('')
	return (
		<form
			{...stylex.attrs(s.form)}
			onSubmit={(event) => {
				event.preventDefault()
				const data = new FormData(event.currentTarget)
				setSubmitted(`size=${String(data.get('size'))}`)
			}}
		>
			<RadioGroup aria-label="Size" name="size" defaultValue="m">
				<Radio index={0} value="s" label="Small" />
				<Radio index={1} value="m" label="Medium" />
				<Radio index={2} value="l" label="Large" />
			</RadioGroup>
			<div {...stylex.attrs(s.row)}>
				<button type="submit" {...button()}>
					Order
				</button>
				<button type="reset" {...button({ variant: 'secondary' })}>
					Reset
				</button>
				<output>{submitted()}</output>
			</div>
		</form>
	)
}
