import { Select, SelectContent, SelectTrigger } from '@celados/glaze/select'
import { button } from '@celados/glaze/stylex/button'
import { text } from '@celados/glaze/stylex/text'
import { Switch } from '@celados/glaze/switch'
import { size, spacing } from '@celados/glaze/tokens.stylex'
import { sizes } from '@celados/glaze/tokens/sizes.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	regions: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
		gap: spacing.space6,
		width: '100%',
	},
	region: { display: 'grid', gap: spacing.space3, alignContent: 'start' },
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: size.gap,
	},
})

const regions = [
	{ label: 'sizes.default', bundle: sizes.default },
	{ label: 'sizes.compact', bundle: sizes.compact },
]

export default function SizesRegion() {
	return (
		<div {...stylex.props(s.regions)}>
			<For each={regions}>
				{(region) => (
					// One bundle on the region: everything inside follows, the
					// Select's list included.
					<div {...stylex.props(...region.bundle, s.region)}>
						<span {...text({ role: 'caption', tone: 'muted' })}>
							{region.label}
						</span>
						<span {...text({ role: 'title' })}>Issues</span>
						<div {...stylex.props(s.row)}>
							<Select items={['Open', 'Closed', 'All']} defaultValue="Open">
								<SelectTrigger aria-label="Status" />
								<SelectContent />
							</Select>
							<button type="button" {...button({ variant: 'secondary' })}>
								Export
							</button>
						</div>
						<Switch label="Show archived" />
						<span {...text({ role: 'caption', tone: 'muted' })}>
							12 open · updated 3 minutes ago
						</span>
					</div>
				)}
			</For>
		</div>
	)
}
