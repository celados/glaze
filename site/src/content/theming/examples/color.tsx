import { button } from '@celados/glaze/stylex/button'
import { Switch } from '@celados/glaze/switch'
import { spacing } from '@celados/glaze/tokens.stylex'
import * as blue from '@celados/glaze/tokens/brands/blue.stylex'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { display: 'grid', gap: spacing.space4, justifyItems: 'center' },
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		justifyContent: 'center',
		gap: spacing.space2,
	},
})

// A blue region: `color` sets one component apart from the region's brand.
export default function ThemingColor() {
	return (
		<div {...stylex.attrs(...blue.system, s.column)}>
			<div {...stylex.attrs(s.row)}>
				<button type="button" {...button()}>
					Publish
				</button>
				<button type="button" {...button({ color: 'gray' })}>
					Save draft
				</button>
				<button type="button" {...button({ color: 'danger' })}>
					Delete
				</button>
				<button type="button" {...button({ highContrast: true })}>
					High contrast
				</button>
			</div>
			<div {...stylex.attrs(s.row)}>
				<Switch label="Brand" defaultChecked />
				<Switch label="Success" color="success" defaultChecked />
				<Switch label="Gray" color="gray" defaultChecked />
			</div>
		</div>
	)
}
