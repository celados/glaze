import source0 from '~/patterns/effects/cylinder-carousel?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`itemSize\` and \`visibleItems\` set the geometry, \`variant\` bends it \`concave\` (the default) or \`convex\`, and \`onIndexChange\` reports the front item. \`snap\`, \`autoRotate\` and \`dragSpeed\` tune the motion.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
