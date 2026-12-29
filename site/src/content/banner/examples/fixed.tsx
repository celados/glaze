import {
	Banner,
	BannerAction,
	BannerActions,
	BannerTitle,
} from '@celados/glaze/banner'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const rule = `color-mix(in oklab, ${colors.border} 60%, transparent)`

const s = stylex.create({
	page: {
		display: 'flex',
		flexDirection: 'column',
		width: '100%',
		maxWidth: 560,
		height: 300,
		overflow: 'hidden',
		borderRadius: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: rule,
		backgroundColor: colors.background,
	},
	header: {
		display: 'flex',
		alignItems: 'center',
		gap: 16,
		height: 44,
		flexShrink: 0,
		paddingInline: 16,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: rule,
	},
	nav: { display: 'flex', alignItems: 'center', gap: 12 },
	logo: { width: 20, height: 20, borderRadius: 6 },
	avatar: { width: 24, height: 24, marginLeft: 'auto', borderRadius: '50%' },
	bar: (width: number | string, height: number) => ({
		width,
		height,
		borderRadius: 9999,
	}),
	muted: { backgroundColor: colors.muted },
	// The content scrolls under the banner; the banner stays put.
	// It scrolls in a ScrollArea.
	body: {
		display: 'flex',
		flexDirection: 'column',
		flexGrow: 1,
		minHeight: 0,
	},
	fill: { flexGrow: 1, flexShrink: 1, minHeight: 0, height: 'auto' },
	content: { display: 'flex', flexDirection: 'column', gap: 12, padding: 20 },
})

const rows = [92, 84, 88, 60, 95, 78, 86, 70, 50, 90, 82, 94, 66, 88, 74, 58]

// Between the header and the content that scrolls.
export default function BannerFixed() {
	return (
		<div {...stylex.attrs(s.page)}>
			<div aria-hidden="true" {...stylex.attrs(s.header)}>
				<span {...stylex.attrs(s.logo, s.muted)} />
				<span {...stylex.attrs(s.nav)}>
					<span {...stylex.attrs(s.bar(40, 10), s.muted)} />
					<span {...stylex.attrs(s.bar(48, 10), s.muted)} />
					<span {...stylex.attrs(s.bar(36, 10), s.muted)} />
				</span>
				<span {...stylex.attrs(s.avatar, s.muted)} />
			</div>
			<Banner variant="fixed" status="warning" dismissible>
				<BannerTitle>Registry maintenance tonight at 22:00 UTC</BannerTitle>
				<BannerActions>
					<BannerAction>Details</BannerAction>
				</BannerActions>
			</Banner>
			<ScrollArea styles={s.body}>
				<ScrollAreaViewport styles={s.fill}>
					<ScrollAreaContent>
						<div aria-hidden="true" {...stylex.attrs(s.content)}>
							<span {...stylex.attrs(s.bar('33.333%', 12), s.muted)} />
							<For each={rows}>
								{(width) => (
									<span {...stylex.attrs(s.bar(`${width}%`, 10), s.muted)} />
								)}
							</For>
						</div>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
		</div>
	)
}
