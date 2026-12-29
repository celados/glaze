import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	ControlledCase,
	GuideCase,
	HandbookCase,
	KeyboardOpenCase,
	LongCase,
	PrimitivesCase,
	ScaledCase,
} from './toc-cases'

// FF's TableOfContents: a rail of bars in the margin, one per heading, that
// opens into the list of headings. Rest on the rail (or Tab into it) to open
// it, click a section to scroll there, scroll the pane and watch the dark bar
// follow. KeyboardOpen renders the open list at rest; hover, mid-open and
// reduced-motion states are driven by the e2e (tests/storybook/toc.spec.ts,
// reduced motion as `reducedMotion: 'reduce'` over Default).
const meta = { title: 'Fluid/Toc' } satisfies Meta

export default meta

/** FF's Guide: one level, the rail on the left of a pane that scrolls on its own. */
export const Default = reviewStory(() => <GuideCase />, { case: 'fluid-toc' })

/** Keyboard focus on the third link: the list open around that row and lit there. */
export const KeyboardOpen = reviewStory(() => <KeyboardOpenCase />, {
	case: 'fluid-toc',
	mode: 'keyboard-open',
})

/** `createHeadings` reads h2 and h3 off the article; the rail on the right, the list opening leftward. */
export const SideRight = reviewStory(() => <HandbookCase />, {
	case: 'fluid-toc',
	mode: 'side-right',
})

/** The compact step: bars 8px apart, 24px rows, 10px indents. */
export const Compact = reviewStory(() => <GuideCase size="compact" />, {
	case: 'fluid-toc',
	mode: 'compact',
})

/** Forty headings in a 300px pane: the rail is cut to the view, keeps the mark at its middle and fades at an edge with more past it. */
export const LongList = reviewStory(() => <LongCase />, {
	case: 'fluid-toc',
	mode: 'long-list',
})

/** The app tracks the current section (`activeId`): the segmented control moves the mark. */
export const Controlled = reviewStory(() => <ControlledCase />, {
	case: 'fluid-toc',
	mode: 'controlled',
})

/** On a stage drawn at 75%: opening, the mark and clicks read the drawn distances. */
export const Scaled = reviewStory(() => <ScaledCase />, {
	case: 'fluid-toc',
	mode: 'scaled',
})

/** Built from `@celados/glaze/primitives/toc` alone: the app's own ticks on `createHeadings` and `createToc`. */
export const Primitives = reviewStory(() => <PrimitivesCase />, {
	case: 'fluid-toc',
	mode: 'primitives',
})
