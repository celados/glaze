import source0 from '~/patterns/effects/border-beam?pattern'

import type { DocPageData } from '../../types'

import Composer from './examples/composer'
import composerCode from './examples/composer.tsx?code'
import Pulse from './examples/pulse'
import pulseCode from './examples/pulse.tsx?code'

const page: DocPageData = {
	intro: `The beam engine is vendored from Libraries.dev (\`vendor/beam\`, with its MIT \`LICENSE\`); \`BorderBeam\` attaches it to the element it wraps, so the wrapped surface keeps its own shape and focus styles.`,
	sections: [
		{
			title: 'Traveling beam',
			text: `\`variant\` is \`rotate\` (the default, for cards), \`compact\` (for small round buttons) or \`line\` (a glow along the bottom edge). \`active\` turns the beam off and on; \`radius\` matches the wrapped surface’s corners. Stop the generation with the round button.`,
			example: { Component: Composer, code: composerCode },
		},
		{
			title: 'Pulse',
			text: `\`pulse-inner\` breathes inside the border, \`pulse-outside\` blooms beyond it. \`tone\` picks a palette: \`colorful\`, \`mono\`, \`ocean\`, \`sunset\`, \`forest\`, \`candy\`, \`ice\` or \`gold\`.`,
			example: { Component: Pulse, code: pulseCode },
		},
	],
	source: source0,
}

export default page
