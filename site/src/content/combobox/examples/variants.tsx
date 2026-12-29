import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
} from '@celados/glaze/combobox'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
	field: { width: 200 },
})

const frameworks = [
	{ value: 'next', label: 'Next.js' },
	{ value: 'sveltekit', label: 'SvelteKit' },
	{ value: 'nuxt', label: 'Nuxt' },
	{ value: 'remix', label: 'Remix' },
	{ value: 'astro', label: 'Astro' },
	{ value: 'solid', label: 'SolidStart' },
	{ value: 'qwik', label: 'Qwik City' },
]

export default function ComboboxVariants() {
	const [bordered, setBordered] = createSignal<string | null>(null)
	const [borderless, setBorderless] = createSignal<string | null>(null)
	return (
		<div {...stylex.props(s.row)}>
			{/* Bordered (default): framed at rest. */}
			<div {...stylex.props(s.field)}>
				<Combobox
					items={frameworks}
					value={bordered()}
					onValueChange={setBordered}
				>
					<ComboboxInput aria-label="Bordered" placeholder="Bordered" />
					<ComboboxContent emptyText="No framework found." />
				</Combobox>
			</div>
			{/* Borderless: invisible at rest. */}
			<div {...stylex.props(s.field)}>
				<Combobox
					items={frameworks}
					value={borderless()}
					onValueChange={setBorderless}
				>
					<ComboboxInput
						aria-label="Borderless"
						placeholder="Borderless"
						variant="borderless"
					/>
					<ComboboxContent emptyText="No framework found." />
				</Combobox>
			</div>
		</div>
	)
}
