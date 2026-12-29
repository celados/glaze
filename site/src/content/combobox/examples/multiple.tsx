import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
} from '@celados/glaze/combobox'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 360, maxWidth: '100%' } })

const frameworks = [
	{ value: 'next', label: 'Next.js' },
	{ value: 'sveltekit', label: 'SvelteKit' },
	{ value: 'nuxt', label: 'Nuxt' },
	{ value: 'remix', label: 'Remix' },
	{ value: 'astro', label: 'Astro' },
	{ value: 'solidstart', label: 'SolidStart' },
	{ value: 'qwik', label: 'Qwik City' },
]

export default function ComboboxMultiple() {
	const [stack, setStack] = createSignal<string[]>(['next', 'astro'])
	return (
		<div {...stylex.attrs(s.column)}>
			<Combobox
				multiple
				items={frameworks}
				value={stack()}
				onValueChange={setStack}
			>
				<ComboboxInput
					aria-label="Frameworks"
					placeholder="Add frameworks…"
					clearable
				/>
				<ComboboxContent emptyText="No framework found." />
			</Combobox>
		</div>
	)
}
