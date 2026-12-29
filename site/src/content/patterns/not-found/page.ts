import source0 from '~/patterns/screens/not-found?pattern'

import type { DocPageData } from '../../types'

import Glitch from './examples/glitch'
import glitchCode from './examples/glitch.tsx?code'
import Magnetic from './examples/magnetic'
import magneticCode from './examples/magnetic.tsx?code'
import Spotlight from './examples/spotlight'
import spotlightCode from './examples/spotlight.tsx?code'
import Stacked from './examples/stacked'
import stackedCode from './examples/stacked.tsx?code'
import Terminal from './examples/terminal'
import terminalCode from './examples/terminal.tsx?code'

const page: DocPageData = {
	intro: `Every variant takes the same props, all optional: \`code\`, \`title\`, \`description\`, and the two links (\`homeHref\` / \`homeLabel\`, \`browseHref\` / \`browseLabel\`). \`NOT_FOUND_DEFAULTS\` holds the defaults.`,
	sections: [
		{
			title: 'Stacked',
			text: `\`NotFoundStacked\`: the code, title and links stacked in the middle.`,
			example: { Component: Stacked, code: stackedCode },
		},
		{
			title: 'Magnetic',
			text: `\`NotFoundMagnetic\`: the digits lean toward the pointer.`,
			example: { Component: Magnetic, code: magneticCode },
		},
		{
			title: 'Spotlight',
			text: `\`NotFoundSpotlight\`: a light follows the pointer across the page.`,
			example: { Component: Spotlight, code: spotlightCode },
		},
		{
			title: 'Glitch',
			text: `\`NotFoundGlitch\`: the code shifts through a glitch.`,
			example: { Component: Glitch, code: glitchCode },
		},
		{
			title: 'Terminal',
			text: `\`NotFoundTerminal\`: the miss reads as a shell session.`,
			example: { Component: Terminal, code: terminalCode },
		},
	],
	source: source0,
}

export default page
