import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
} from '@celados/glaze/combobox'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 12 },
	column: { width: 240, maxWidth: '100%' },
})

const frameworks = [
	{ value: 'next', label: 'Next.js' },
	{ value: 'sveltekit', label: 'SvelteKit' },
	{ value: 'nuxt', label: 'Nuxt' },
	{ value: 'remix', label: 'Remix' },
	{ value: 'astro', label: 'Astro' },
	{ value: 'solidstart', label: 'SolidStart' },
	{ value: 'qwik', label: 'Qwik City' },
]

export default function ComboboxStates() {
	const [framework, setFramework] = createSignal<string | null>(null)
	return (
		<div {...stylex.props(s.row)}>
			<div {...stylex.props(s.column)}>
				<Combobox
					items={frameworks}
					value={framework()}
					onValueChange={setFramework}
				>
					<ComboboxInput
						aria-label="Framework"
						placeholder="Select a framework…"
						error={framework() ? undefined : 'Pick a framework to continue.'}
					/>
					<ComboboxContent />
				</Combobox>
			</div>
			<div {...stylex.props(s.column)}>
				<Combobox items={frameworks} disabled>
					<ComboboxInput aria-label="Disabled" placeholder="Disabled" />
					<ComboboxContent />
				</Combobox>
			</div>
		</div>
	)
}
