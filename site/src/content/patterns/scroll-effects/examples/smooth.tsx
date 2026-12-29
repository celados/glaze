import { button } from '@celados/glaze/stylex/button'
import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { ScrollProgress, ScrollTo } from '~/patterns/effects/scroll-effects'
import { SmoothScroll } from '~/patterns/effects/smooth-scroll'

const s = stylex.create({
	frame: {
		position: 'relative',
		width: 'min(100%, 420px)',
		borderRadius: 16,
		overflow: 'hidden',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
	},
	// The smooth scroller owns its element; its nav jumps between sections, so
	// the bar is hidden (no platform scrollbar).
	scroller: { height: 260, overflowY: 'auto', scrollbarWidth: 'none' },
	content: { display: 'flex', flexDirection: 'column', gap: 12, padding: 16 },
	nav: { display: 'flex', gap: 8 },
	section: {
		minHeight: 180,
		padding: 16,
		borderRadius: 12,
		backgroundColor: colors.muted,
		fontSize: typography.fontSize3,
	},
})

const chapters = ['Intro', 'Setup', 'Usage', 'Notes']

export default function SmoothScrollExample() {
	return (
		<div {...stylex.props(s.frame)}>
			{/* root={false}: Lenis drives this box, not the page. */}
			<SmoothScroll root={false} styles={s.scroller}>
				<ScrollProgress fixed={false} height={3} />
				<div {...stylex.props(s.content)}>
					<div {...stylex.props(s.nav)}>
						<For each={chapters}>
							{(chapter) => (
								<ScrollTo
									to={`#chapter-${chapter.toLowerCase()}`}
									offset={-16}
									{...button({ variant: 'secondary', size: 'compact' })}
								>
									{chapter}
								</ScrollTo>
							)}
						</For>
					</div>
					<For each={chapters}>
						{(chapter) => (
							<section
								id={`chapter-${chapter.toLowerCase()}`}
								{...stylex.props(s.section)}
							>
								{chapter}
							</section>
						)}
					</For>
				</div>
			</SmoothScroll>
		</div>
	)
}
