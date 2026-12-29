import {
	Banner,
	BannerAction,
	BannerActions,
	BannerDescription,
	BannerTitle,
} from '@celados/glaze/banner'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 520,
	},
})

export default function BannerActionsExample() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Banner status="info">
				<BannerTitle>Enjoying Glaze?</BannerTitle>
				<BannerActions>
					<BannerAction variant="primary">Star on GitHub</BannerAction>
					<BannerAction>Share</BannerAction>
					<BannerAction variant="ghost">Later</BannerAction>
				</BannerActions>
			</Banner>
			<Banner status="info">
				<BannerTitle>The registry has new components</BannerTitle>
				<BannerDescription>
					Run the install command again to pull the latest versions.
				</BannerDescription>
				<BannerActions>
					<BannerAction variant="primary">Copy command</BannerAction>
					<BannerAction>What's new</BannerAction>
					<BannerAction variant="ghost">Later</BannerAction>
				</BannerActions>
			</Banner>
		</div>
	)
}
