import {
	Field,
	FieldControl,
	FieldDescription,
	FieldLabel,
} from '@celados/glaze/field'
import { IconCheck, IconPlus } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { brand } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import { ui } from './shared'

const requestChips = ['Late check-in', 'Quiet room', 'Extra pillows']
const limit = 200

const s = stylex.create({
	root: { width: '100%', maxWidth: 262 },
	count: {
		marginTop: 0,
		fontVariantNumeric: 'tabular-nums',
		color: { default: null, ':is([data-full])': brand.accent },
	},
	chips: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 },
})

/** The textarea grows with the note; a chip appends its request once. */
export default function Requests() {
	const [note, setNote] = createSignal(
		'Arriving on the 23:40 train from Milan.',
	)
	return (
		<Field name="requests" styles={s.root}>
			<div {...stylex.props(ui.head)}>
				<FieldLabel>Special requests</FieldLabel>
				<FieldDescription
					styles={s.count}
					data-full={note().length >= 180 ? '' : undefined}
				>
					{note().length}/{limit}
				</FieldDescription>
			</div>
			<FieldControl
				render={(props) => <textarea {...props} />}
				value={note()}
				onInput={(event) => setNote(event.currentTarget.value)}
				maxlength={limit}
				placeholder="Anything that helps the hotel prepare"
			/>
			<div {...stylex.props(s.chips)}>
				<For each={requestChips}>
					{(chip) => (
						<button
							type="button"
							{...button({
								variant: 'secondary',
								size: 'compact',
								leadingIcon: true,
							})}
							disabled={note().includes(chip)}
							onClick={() =>
								setNote((current) =>
									`${current.trim()} ${chip}.`.trim().slice(0, limit),
								)
							}
						>
							<Show
								when={note().includes(chip)}
								fallback={
									<IconPlus aria-hidden="true" {...buttonStyle().icon()} />
								}
							>
								<IconCheck aria-hidden="true" {...buttonStyle().icon()} />
							</Show>
							{chip}
						</button>
					)}
				</For>
			</div>
		</Field>
	)
}
