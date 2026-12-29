import source0 from '~/patterns/blocks/knockout-wheel?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`rounds\` are the same rounds as the Knockout Bracket's; the wheel puts the first round on the outer ring and the champion at the hub, lighting the champion's path. \`initialRound\` drops the rounds before it. Hovering or focusing a mark names its match in a UI SDK \`Tooltip\` and lights it; on a touch screen a tap pins the caption instead. Arrow keys walk the wheel: Up toward the hub (the match the winner went on to), Down to a match it came from, Left and Right around a ring. Screen readers get the matches as lists, one per round.`,
			example: { Component: Basic, code: basicCode },
		},
	],
	source: source0,
}

export default page
