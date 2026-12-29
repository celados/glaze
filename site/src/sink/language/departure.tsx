import { DatePicker } from '@celados/glaze/date-picker'
import { Field, FieldDescription, FieldLabel } from '@celados/glaze/field'
import * as stylex from '@stylexjs/stylex'
import { datePattern } from '@ui-sdk/core/date'

const s = stylex.create({
	root: { width: '100%', maxWidth: 230 },
})

/** Type the date in Swiss order, or open the calendar from the button. */
export default function Departure() {
	return (
		<div {...stylex.props(s.root)}>
			<Field>
				<FieldLabel>Train from Zürich</FieldLabel>
				<DatePicker locale="de-CH" defaultValue="2026-12-18" />
				<FieldDescription>
					Type it like {datePattern('de-CH').example}
				</FieldDescription>
			</Field>
		</div>
	)
}
