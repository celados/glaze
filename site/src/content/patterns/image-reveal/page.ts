import source0 from '~/patterns/effects/image-reveal?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `While \`src\` is empty the shader plays the \`preset\` (\`organic\`, \`mechanic\` or \`sweep\`) and the root is \`aria-busy\`; give it a \`src\` and the effect resolves into the picture. Reduced motion, a failed load and software WebGL keep the plain image; \`loading\` keeps it generating while a \`src\` waits, \`paused\` holds the animation and \`onError\` reports a failed load.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
