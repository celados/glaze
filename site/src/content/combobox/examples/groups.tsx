import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
} from '@celados/glaze/combobox'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({ column: { width: 288, maxWidth: '100%' } })

export default function ComboboxGroups() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Combobox
				items={[
					{
						type: 'group',
						label: 'Meta-frameworks',
						items: [
							{ value: 'next', label: 'Next.js' },
							{ value: 'solidstart', label: 'SolidStart' },
						],
					},
					{ type: 'separator' },
					{
						type: 'group',
						label: 'Static',
						items: [
							{ value: 'astro', label: 'Astro' },
							{ value: 'eleventy', label: '11ty' },
						],
					},
				]}
			>
				<ComboboxInput aria-label="Framework" placeholder="Search…" />
				<ComboboxContent />
			</Combobox>
		</div>
	)
}
