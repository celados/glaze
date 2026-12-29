import { Button } from '@celados/glaze/button'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const variants = [
	{ variant: 'primary', label: 'Primary' },
	{ variant: 'secondary', label: 'Secondary' },
	{ variant: 'tertiary', label: 'Tertiary' },
	{ variant: 'ghost', label: 'Ghost' },
	{ variant: 'destructive', label: 'Delete' },
] as const

const s = stylex.create({
	// The frame hugs the inline row; the full-width column takes its width.
	frame: {
		display: 'flex',
		flexDirection: 'column',
		gap: 32,
		width: 'fit-content',
		maxWidth: '100%',
	},
	row: { display: 'flex', alignItems: 'center', gap: 8 },
	column: { display: 'flex', flexDirection: 'column', gap: 8 },
	full: { width: '100%' },
})

export default function ButtonVariants() {
	return (
		<div {...stylex.attrs(s.frame)}>
			<div {...stylex.attrs(s.row)}>
				<For each={variants}>
					{(item) => <Button variant={item.variant} label={item.label} />}
				</For>
			</div>
			<div {...stylex.attrs(s.column)}>
				<For each={variants}>
					{(item) => (
						<Button variant={item.variant} label={item.label} styles={s.full} />
					)}
				</For>
			</div>
		</div>
	)
}
