import { Checkbox } from '@celados/glaze/checkbox'
import { button } from '@celados/glaze/stylex/button'
import { text } from '@celados/glaze/stylex/text'
import { Switch } from '@celados/glaze/switch'
import { spacing } from '@celados/glaze/tokens.stylex'
import * as blue from '@celados/glaze/tokens/brands/blue.stylex'
import * as jade from '@celados/glaze/tokens/brands/jade.stylex'
import * as violet from '@celados/glaze/tokens/brands/violet.stylex'
import { brandDefault } from '@celados/glaze/tokens/themes.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	brands: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
		gap: spacing.space5,
		width: '100%',
	},
	brand: { display: 'grid', gap: spacing.space3, justifyItems: 'start' },
})

// `system` bundles follow the page's mode; `light` / `dark` pin one.
const brands = [
	{ name: 'brandDefault', bundle: brandDefault },
	{ name: 'blue.system', bundle: blue.system },
	{ name: 'violet.system', bundle: violet.system },
	{ name: 'jade.system', bundle: jade.system },
]

export default function ThemingBrands() {
	return (
		<div {...stylex.props(s.brands)}>
			<For each={brands}>
				{(brand) => (
					<div {...stylex.props(...brand.bundle, s.brand)}>
						<span {...text({ role: 'caption', tone: 'muted' })}>
							{brand.name}
						</span>
						<button type="button" {...button()}>
							Publish
						</button>
						<Switch label="Sync" defaultChecked />
						<Checkbox label="Notify" defaultChecked />
					</div>
				)}
			</For>
		</div>
	)
}
