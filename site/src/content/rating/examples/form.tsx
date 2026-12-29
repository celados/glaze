import { Rating } from '@celados/glaze/rating'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	form: { display: 'flex', flexDirection: 'column', gap: 12 },
	row: { display: 'flex', alignItems: 'center', gap: 8 },
})

export default function RatingForm() {
	const [submitted, setSubmitted] = createSignal('')
	return (
		<form
			{...stylex.props(s.form)}
			onSubmit={(event) => {
				event.preventDefault()
				const data = new FormData(event.currentTarget)
				setSubmitted(`overall=${String(data.get('overall'))}`)
			}}
		>
			<Rating aria-label="Overall" name="overall" required />
			<div {...stylex.props(s.row)}>
				<button type="submit" {...button()}>
					Send review
				</button>
				<button type="reset" {...button({ variant: 'secondary' })}>
					Reset
				</button>
				<output>{submitted()}</output>
			</div>
		</form>
	)
}
