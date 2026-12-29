import { button } from '@celados/glaze/stylex/button'
import { Title } from '@solidjs/meta'
import * as stylex from '@stylexjs/stylex'

import { CopyPromptButton } from '../components/copy-prompt'
import { BentoGrid } from '../components/home/bento'
import { PageHeading, PageTitle } from '../components/page-heading'
import { pageHeader } from '../styles/page-header'

import '@celados/glaze/reveal.css'

const s = stylex.create({
	// FF's hero column: 24px in, the description 8px under the title row and
	// the buttons 16px under it.
	hero: { paddingInline: 24 },
	lede: { marginTop: 8 },
	link: { color: 'inherit' },
	// A narrow screen moves a whole button down; a label never breaks.
	actions: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: 8,
		marginTop: 16,
	},
	// Storybook is a desktop workbench: phones skip the button.
	wide: {
		display: { default: 'none', '@media (min-width: 640px)': 'contents' },
	},
	bento: {
		maxWidth: 1200,
		marginInline: 'auto',
		paddingInline: 24,
		paddingBottom: 64,
		boxSizing: 'border-box',
	},
})

export default function Home() {
	// reveal-landing-subtle (the Reveal page's preset), as on FF's home: the
	// hero plays on load, and each tile rises with the scroll (`.reveal-scroll`).
	return (
		<div class="reveal-landing-subtle">
			<Title>Glaze</Title>
			<header {...stylex.attrs(pageHeader.column, s.hero)}>
				<PageHeading href="/">
					<PageTitle>Glaze</PageTitle>
				</PageHeading>
				<p {...stylex.attrs(pageHeader.description, s.lede)}>
					Refined Solid components on{' '}
					<a
						href="https://www.fluidfunctionalism.com"
						rel="external"
						{...stylex.attrs(s.link)}
					>
						Fluid Functionalism
					</a>
					's design and UI SDK.
				</p>
				<div {...stylex.attrs(s.actions)}>
					<CopyPromptButton size="compact" />
					<a
						href="/docs"
						link
						{...button({ variant: 'secondary', size: 'compact' })}
					>
						Learn more
					</a>
					{/* Storybook is a desktop workbench: phones skip it. The wrapper
					    hides it; the button keeps its own display. */}
					<span {...stylex.attrs(s.wide)}>
						<a
							href="/storybook/"
							rel="external"
							{...button({ variant: 'ghost', size: 'compact' })}
						>
							Storybook
						</a>
					</span>
				</div>
			</header>
			<div {...stylex.attrs(s.bento)}>
				<BentoGrid />
			</div>
		</div>
	)
}
