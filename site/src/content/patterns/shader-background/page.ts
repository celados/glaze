import source0 from '~/patterns/effects/shader-background?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	intro: `The shaders are Paper Design’s (\`@paper-design/shaders\`, with their license and notice in \`shaders/\`), one resolver per shader; \`ShaderBackground\` mounts the one named by \`variant\` and passes it the rest of its props as parameters.`,
	sections: [
		{
			title: 'Variants',
			text: `\`variant\` picks the shader; each runs with its preset until you pass its parameters (\`colors\`, \`speed\`, \`distortion\`…). \`width\` and \`height\` size the canvas; children sit on top.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
