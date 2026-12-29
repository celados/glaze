import { ColorPickerPopover } from '@celados/glaze/color-picker'
import { button } from '@celados/glaze/stylex/button'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, Show } from 'solid-js'

const s = stylex.create({
	// FF's "+ Add fill": a dashed outline in place of the removed fill.
	add: {
		boxSizing: 'border-box',
		borderWidth: 1,
		borderStyle: 'dashed',
		borderColor: colors.border,
		color: { default: colors.mutedForeground, ':hover': colors.foreground },
	},
})

export default function ColorPickerRemovable() {
	const [fill, setFill] = createSignal<string | null>('#6B97FF')
	return (
		<Show
			when={fill()}
			fallback={
				<button
					type="button"
					{...button({ variant: 'ghost' }, s.add)}
					onClick={() => setFill('#6B97FF')}
				>
					+ Add fill
				</button>
			}
		>
			{(color) => (
				<ColorPickerPopover
					aria-label="Fill"
					triggerLabel="Fill"
					value={color()}
					onValueChange={(next) => setFill(next)}
					onRemove={() => setFill(null)}
				/>
			)}
		</Show>
	)
}
