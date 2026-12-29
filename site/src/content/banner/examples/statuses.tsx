import { Banner, BannerTitle } from '@celados/glaze/banner'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	grid: {
		display: 'grid',
		gridTemplateColumns: {
			default: '1fr',
			'@media (min-width: 640px)': 'repeat(2, 1fr)',
		},
		columnGap: 12,
		rowGap: 20,
		width: '100%',
		maxWidth: 560,
	},
	column: { display: 'flex', flexDirection: 'column', gap: 8 },
	label: {
		paddingInline: 4,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
	},
})

const statuses = ['default', 'info', 'success', 'warning', 'error'] as const
const labels = {
	default: 'Default',
	info: 'Info',
	success: 'Success',
	warning: 'Warning',
	error: 'Error',
}

export default function BannerStatuses() {
	return (
		<div {...stylex.attrs(s.grid)}>
			<For each={['low', 'high'] as const}>
				{(contrast) => (
					<div {...stylex.attrs(s.column)}>
						<span {...stylex.attrs(s.label)}>
							{contrast === 'low' ? 'Low contrast' : 'High contrast'}
						</span>
						<For each={statuses}>
							{(status) => (
								<Banner status={status} contrast={contrast}>
									<BannerTitle>{labels[status]}</BannerTitle>
								</Banner>
							)}
						</For>
					</div>
				)}
			</For>
		</div>
	)
}
