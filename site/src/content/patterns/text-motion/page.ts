import source0 from '~/patterns/effects/text-motion?pattern'

import type { DocPageData } from '../../types'

import Cascade from './examples/cascade'
import cascadeCode from './examples/cascade.tsx?code'
import Chromatic from './examples/chromatic'
import chromaticCode from './examples/chromatic.tsx?code'
import DigitSwap from './examples/digit-swap'
import digitswapCode from './examples/digit-swap.tsx?code'
import Loader from './examples/loader'
import loaderCode from './examples/loader.tsx?code'
import Numbers from './examples/numbers'
import numbersCode from './examples/numbers.tsx?code'
import Reveal from './examples/reveal'
import revealCode from './examples/reveal.tsx?code'
import Scramble from './examples/scramble'
import scrambleCode from './examples/scramble.tsx?code'
import Shimmer from './examples/shimmer'
import shimmerCode from './examples/shimmer.tsx?code'

const page: DocPageData = {
	intro: `One folder, one component per effect. Each renders its settled text on the server, so the page reads the same before the motion starts.`,
	sections: [
		{
			title: 'Reveal',
			text: `\`TextReveal\` brings words in one by one, with a blur and a lift; an array is one line per item. \`delay\`, \`stagger\`, \`blur\` and \`yOffset\` tune it.`,
			example: { Component: Reveal, code: revealCode },
		},
		{
			title: 'Scramble',
			text: `\`TextScramble\` decodes each new \`text\` through random glyphs.`,
			example: { Component: Scramble, code: scrambleCode },
		},
		{
			title: 'Cascade',
			text: `\`TextCascade\` drops each new \`text\` in letter by letter.`,
			example: { Component: Cascade, code: cascadeCode },
		},
		{
			title: 'Shimmer',
			text: `\`TextShimmer\` sweeps a highlight across its text, for a loading label; \`duration\` sets the pace.`,
			example: { Component: Shimmer, code: shimmerCode },
		},
		{
			title: 'Chromatic reveal',
			text: `\`ChromaticTextReveal\` cycles \`words\` after a fixed \`prefix\`, each one arriving through a split of color.`,
			example: { Component: Chromatic, code: chromaticCode },
		},
		{
			title: 'Numbers',
			text: `\`AnimatedNumber\` counts up to \`value\` when it scrolls into view; \`NumberTicker\` rolls each digit to a new \`value\`. Both take \`format\`.`,
			example: { Component: Numbers, code: numbersCode },
		},
		{
			title: 'Digit swap',
			text: `\`DigitSwap\` swaps characters in place; \`animationKey\` starts a swap and \`direction\` sets which way they roll. \`suffixLength\` keeps the last characters still.`,
			example: { Component: DigitSwap, code: digitswapCode },
		},
		{
			title: 'Loader',
			text: `\`Loader\` draws one of seventeen small loading animations (\`variant\`) at \`size\`.`,
			example: { Component: Loader, code: loaderCode },
		},
	],
	source: source0,
}

export default page
