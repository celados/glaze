import source0 from '~/patterns/effects/image-viewer?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`images\` carry \`src\`, \`alt\` and the intrinsic \`width\` and \`height\` (the stage keeps that ratio before the picture loads), an optional \`caption\` and a smaller \`thumbnail\`. \`value\` and \`onValueChange\` hold the open index, or \`null\`; \`columns\` and \`aspectRatio\` shape the grid. UI SDK's modal \`Dialog\` owns focus, Escape and the scroll lock, and focus returns to the thumbnail of the picture last shown.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
