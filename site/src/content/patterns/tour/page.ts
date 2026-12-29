import source0 from '~/patterns/blocks/tour?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basicCode from './examples/basic.tsx?code'
import Status from './examples/status'
import statusCode from './examples/status.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Basic',
			text: `\`createTour({ steps })\` holds the sequence and \`<Tour tour={tour} />\` draws it; \`tour.start({ returnFocus: event.currentTarget })\` opens the first step (\`step\` opens another). A step with a \`target\` is a modal UI SDK Popover beside that element, which shows through a cut-out in the scrim, ringed by a hairline; a step without one is a modal Dialog centered over the scrim. Focus moves into each card and, when the tour ends, returns to \`returnFocus\` (pass the clicked button: Safari does not focus it on click), else to what had focus at \`start\`; Escape, the ✕ or a press outside the card ends it.`,
			example: { Component: Basic, code: basicCode },
		},
		{
			title: 'Status and labels',
			text: `\`onStatusChange\` reports \`started\`, then how the tour ended: \`completed\` (Finish), \`skipped\` (Skip on the first step), \`dismissed\` (the ✕, Escape, an outside press) or \`not-found\` (a step's target was missing or hidden, or left the page or hid while its step showed). \`side\` and \`align\` place a target step's card; \`labels\` renames the actions and the progress text.`,
			example: { Component: Status, code: statusCode },
		},
	],
	source: source0,
}

export default page
