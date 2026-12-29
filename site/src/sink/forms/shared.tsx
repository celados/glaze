import { Spinner } from '@celados/glaze/spinner'
import { colors, font, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

export const wait = (ms: number) =>
	new Promise<void>((resolve) => setTimeout(resolve, ms))

/** A press handler for a submit Button: pending only when the form is valid, so invalid forms still show their errors. */
export const submitWhenValid = (
	event: { currentTarget: EventTarget },
	work: () => Promise<void>,
) => {
	const form = (event.currentTarget as HTMLElement).closest('form')
	if (form && !form.checkValidity()) return
	return work()
}

/** A spinner beside a status line; a pending Button draws its own. */
export function Busy(props: { size?: number }) {
	return <Spinner size={props.size ?? 14} label={false} />
}

/** Shared looks: a field's label row with its error at the end, mono figures. */
export const ui = stylex.create({
	head: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: 8,
		minWidth: 0,
	},
	error: { marginTop: 0 },
	mono: { fontFamily: font.mono },
	muted: { color: colors.mutedForeground },
	caption: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	row: { display: 'inline-flex', alignItems: 'center', gap: 6 },
})
