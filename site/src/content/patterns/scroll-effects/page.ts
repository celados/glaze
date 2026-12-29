import source0 from '~/patterns/effects/scroll-effects?pattern'
import source1 from '~/patterns/effects/smooth-scroll?pattern'

import type { DocPageData } from '../../types'

import { mergeSources } from '../merge'
import Parallax from './examples/parallax'
import parallaxCode from './examples/parallax.tsx?code'
import Reveal from './examples/reveal'
import revealCode from './examples/reveal.tsx?code'
import Smooth from './examples/smooth'
import smoothCode from './examples/smooth.tsx?code'

const page: DocPageData = {
	intro: `Two folders: \`smooth-scroll\` (Lenis behind a Solid context) and \`scroll-effects\`, which reads it. Without a \`SmoothScroll\` above them, the effects follow the page’s native scroll.`,
	sections: [
		{
			title: 'Reveal',
			text: `\`ScrollReveal\` fades, lifts (\`y\`) and unblurs (\`blur\`) its children when they enter the viewport; \`once={false}\` replays it each time. Scroll the page to see it.`,
			example: { Component: Reveal, code: revealCode },
		},
		{
			title: 'Parallax and progress',
			text: `\`Parallax\` moves its children at \`speed\` times the scroll (negative moves against it). \`ScrollProgress\` draws how far the page has scrolled, as a bar or (\`variant="circle"\`) a ring.`,
			example: { Component: Parallax, code: parallaxCode },
		},
		{
			title: 'Smooth scroll',
			text: `\`SmoothScroll\` eases wheel and touch scrolling; \`root={false}\` gives it its own box instead of the page. \`ScrollTo\` jumps to a selector, an element or an offset with the same easing, and \`ScrollProgress\` inside follows that box.`,
			example: { Component: Smooth, code: smoothCode },
		},
	],
	source: mergeSources(source0, source1),
}

export default page
