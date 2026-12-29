import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
} from '@celados/glaze/combobox'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

const frameworks = [
	{ value: 'next', label: 'Next.js' },
	{ value: 'sveltekit', label: 'SvelteKit' },
	{ value: 'nuxt', label: 'Nuxt' },
	{ value: 'remix', label: 'Remix' },
	{ value: 'astro', label: 'Astro' },
	{ value: 'solidstart', label: 'SolidStart' },
	{ value: 'qwik', label: 'Qwik City' },
]

export default function ComboboxBasic() {
	const [framework, setFramework] = createSignal<string | null>(null)
	return (
		<div {...stylex.attrs(s.column)}>
			<Combobox
				autoHighlight
				items={frameworks}
				value={framework()}
				onValueChange={setFramework}
			>
				<ComboboxInput
					aria-label="Framework"
					placeholder="Select a framework…"
				/>
				<ComboboxContent emptyText="No framework found." />
			</Combobox>
		</div>
	)
}
